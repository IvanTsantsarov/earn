VERSION = '0.7'

from config import Config
from tools import *
from client import Client
from defs import *
import configparser
from datetime import datetime, timedelta
from db import DataBase
import json
import logging
from server import Server, SERVER_DT_FORMAT, SQL_MAX_RESULT_ROWS
from flask import request
from http import HTTPStatus
from user import User


class PanelAdmin(Server):

    def addRoutes(self):
        
        super().addRoutes()

        #######################################################################################
        ## Admin login
        @self.app.route('/admin/admin/login', methods=['POST'])
        def putAdminLogin():
            '''
                Desc:
                    Login as admin at <URL/admin>
                Example:
                    http://<URL>:><PORT>/api/admin/login
                    Headers:
                        name:<nick name>
                        pass:<password>

                Return:
                    Token string for the new admin session
                    Http response code is:
                        401 when error login
                        200 when login is ok
            '''

            address = self.getRemoteAddress()

            if not self.floodProtect():
                logging.debug(f'Flood from {address}')
                return 'Too many requests', HTTPStatus.TOO_MANY_REQUESTS

            nick = None
            pwd = None

            try:
                nick = request.headers['name']
                pwd = request.headers['pass']
            except:
                return 'Missing login info', HTTPStatus.BAD_REQUEST

            result = self.db.queryRead("SELECT * FROM admins WHERE nick = %s AND pwd = %s;", (nick, pwd,))

            if not result:
                return 'Error login info', HTTPStatus.NOT_ACCEPTABLE

            token = self.sessionNew(result[0][0], '', self.getRemoteAddress(), 'EUR', self.earn_user.changex_token, True)
            return token, HTTPStatus.OK

        #######################################################################################
        ## Update main window
        #@profile
        @self.app.route('/admin/user/main', methods=['GET'])
        def getUserMain():
            admin = self.sessionCheck()
            if None == admin :
                return 'Session invalid', HTTPStatus.UNAUTHORIZED

            a = self.parseArgs( {'user_id':int}, 
                            True, self.is_dev )
            if a.error:
                return a.error, HTTPStatus.BAD_REQUEST

            user = User(a.user_id, '', 'EUR', self.earn_user.changex_token, '', False )
            return self.userMain(user)

        #######################################################################################
        ## Get existing staking profiles
        @self.app.route('/admin/admin/profiles', methods=['GET'])
        def getAdminProfiles():
            '''
                Desc:
                    Get aall existing profiles
                Example:
                    http://<URL>:><PORT>/api/admin/profiles
                    Headers:
                Return
                    {
                        Http response 200 when OK
                        and 400 with a string
                        and JSON array:
                        [
                            {
                                id:integer,
                                valid:True/False
                                fixed:True/False,
                                abbr:str,
                                apr:float,
                                min:float,
                                redemption:int,
                                maturity:int,
                                penalty:float
                            }, ...
                        ]
            '''
            user = self.sessionCheck()
            if None == user :
                return 'Session invalid', HTTPStatus.UNAUTHORIZED

            result = self.db.queryRead('SELECT  p.id, p.valid, p.is_fixed, c.abbr, p.apr, '
                                        'p.min_amount, p.redemption, p.maturity, p.penalty '
                                        'FROM profiles as p JOIN coins AS c ON c.id = p.coin_id;')
            if None == result:
                logging.error(f'{__file__}:{__name__}:{LINE()}')
                return self.error('Quering profiles from admin.'), HTTPStatus.INTERNAL_SERVER_ERROR

            ls = list()
            for row in result:
                rec = { 
                    'id' : row[0],
                    'valid' : bool(row[1]),
                    'fixed' : bool(row[2]),
                    'abbr' : row[3],
                    'apr' : row[4],
                    'min' : row[5],
                    'redemption' : row[6],
                    'maturity' : row[7],
                    'penalty' : row[8]
                }

                ls.append(rec)

            return json.dumps(ls), HTTPStatus.OK

        #######################################################################################
        ## Get existing staking profile
        @self.app.route('/admin/admin/profile', methods=['GET'])
        def getAdminProfile():
            '''
                Desc:
                    Get an existing profile with specified id
                Example:
                    http://<URL>:><PORT>/api/admin/profile?id=<profile id>
                    Headers:
                Return
                    {
                        Http response 200 when OK
                        and 400 with a string
                        and JSON:
                        {
                            id:integer,
                            valid:True/False
                            fixed:True/False,
                            abbr:str,
                            apr:float,
                            min:float,
                            redemption:int,
                            maturity:int,
                            penalty:float
                        }

                    }
            '''
            user = self.sessionCheck()
            if None == user :
                return 'Session invalid', HTTPStatus.UNAUTHORIZED

            a = self.parseArgs( {'profile_id':int}, 
                            True, self.is_dev )
            if a.error:
                return a.error, HTTPStatus.BAD_REQUEST

            result = self.db.queryRead('SELECT  p.id, p.valid, p.is_fixed, c.abbr, p.apr, '
                                        'p.min_amount, p.redemption, p.maturity, p.penalty '
                                        'FROM profiles as p JOIN coins AS c ON c.id = p.coin_id '
                                        'WHERE p.id = %s', (a.profile_id,))
            if not result:
                logging.error(f'{__file__}:{__name__}:{LINE()}')
                return self.error('Quering specified profile from admin.'), HTTPStatus.INTERNAL_SERVER_ERROR

            row = result[0]
            rec = {
                'id' : row[0],
                'valid' : bool(row[1]),
                'fixed' : bool(row[2]),
                'abbr' : row[3],
                'apr' : row[4],
                'min' : row[5],
                'redemption' : row[6],
                'maturity' : row[7],
                'penalty' : row[8]
            }

            return json.dumps(rec), HTTPStatus.OK

        #######################################################################################
        ## New staking profile
        @self.app.route('/admin/admin/profile', methods=['PUT'])
        def putNewProfile():
            '''
                Desc:
                    Create new profile.
                Example:
                    http://<URL>:><PORT>/api/admin/profile
                    Body:
                        abbr:str,
                        fixed:True/False,
                        apr:float,
                        redemption:int,
                        maturity:int,
                        penalty:float
                        min:float
                Return:
                        Http response 200 when OK
                        and 400 with a string
            '''
            user = self.sessionCheck()
            if None == user :
                return 'Session invalid', HTTPStatus.UNAUTHORIZED


            body = None
            new_id = None

            try:
                body = request.get_json()

                abbr = body['abbr']

                if abbr not in self.coins:
                    return f'Coin not registered:{abbr}', HTTPStatus.NOT_IMPLEMENTED

                fixed = bool(body['fixed'])

                # Prevent creating of flexible profiles
                if not fixed:
                    return 'You cannot create Flexible profile from here. You can only edit it for now!', HTTPStatus.BAD_REQUEST

                apr = float( body['apr'] )

                if apr <= 0.0:
                    return 'APR must be positive (>0) !', HTTPStatus.BAD_REQUEST

                min = float( body['min'] )
                if min <= 0.0:
                    return 'Minimum amount must be positive (>0)!', HTTPStatus.BAD_REQUEST

                redemption = int( body['redemption'] )
                if redemption < 0:
                    return 'Redemption period must be positive or zero (>=0) !', HTTPStatus.BAD_REQUEST

                valid = bool( body['valid'] )

                maturity = 0
                penalty = 0.0
                if fixed:
                    maturity = int( body['maturity'] )
                    penalty = float( body['penalty'] )
                    if maturity <= 0:
                        return 'Maturity period (in days) must be positive (>0) !', HTTPStatus.BAD_REQUEST
                    if penalty < 0.0:
                        return 'Penalty must be positive or zero (>=0) !', HTTPStatus.BAD_REQUEST

                coin = self.coins[abbr]
                if min < coin.min_amount:
                    return f'Minimum amount ({min}) is less then minimum for the coin transaction ({coin.min_amount})!', HTTPStatus.BAD_REQUEST

                result = self.db.queryWrite( 'INSERT INTO profiles (valid, is_fixed, coin_id, apr, min_amount, redemption, maturity, penalty) VALUES '
                                            '(%s, %s, %s, %s, %s, %s, %s, %s) RETURNING id;', (valid, fixed, coin.id, apr, min, redemption, maturity, penalty,))

                if not result:
                    return 'Inserting values', HTTPStatus.INTERNAL_SERVER_ERROR

                new_id = int(result[0][0])
                logging.info(f'New staking profile created id:{new_id}, fixed:{fixed}, abbr:{abbr}, apr:{apr}.')

            except Exception as e:
                logging.error(f'{__file__}:{__name__}:{LINE()}:{e}')
                return f'On new profile:{e}, {body}', HTTPStatus.BAD_REQUEST

            return str(new_id), HTTPStatus.OK

        #######################################################################################
        ## Activate/deactivate staking profile
        @self.app.route('/admin/admin/profile', methods=['PATCH'])
        def patchActivateProfile():
            '''
                Desc:
                    Activate or deactivate staking profile.
                Example:
                    http://<URL>:><PORT>/api/admin/profile?id=<profile id>&valid=<1 or 0>
                Return:
                    Http response 200 when OK
                    and 400 with a string
            '''

            user = self.sessionCheck()
            if None == user :
                return 'Session invalid', HTTPStatus.UNAUTHORIZED

            # Check for all required arguments
            isOk, returnStr = Server.checkArgs( ['id'] )
            if not isOk:
                logging.error(f'{__file__}:{__name__}:{LINE()}:{returnStr}')
                return 'Missing ID of the profile.', HTTPStatus.BAD_REQUEST

            errStr, id = self.getInt('id')
            if None == id:
                logging.error(f'{__file__}:{__name__}:{LINE()}:{errStr}')
                return 'Wrong ID parameter.', HTTPStatus.BAD_REQUEST

            result = self.db.queryRead("SELECT is_fixed FROM profiles WHERE id=%s", (id,))
            if not result or len(result) < 1:
                return f'Profile with id={id} not found.', HTTPStatus.BAD_REQUEST

            is_fixed = bool(result[0][0])

            args = list()

            query = 'UPDATE profiles SET '
            isComma = False

            # valid
            errStr, valid = self.getBool('valid')
            if None != valid:
                query += 'valid = %s '
                args.append( valid )
                isComma = True

            # APR
            errStr, apr = self.getFloat('apr')
            if None != apr:
                if apr <= 0.0:
                    return 'APR must be positive (>0) !', HTTPStatus.BAD_REQUEST
                if is_fixed:
                    return 'Cannot edit APR of the fixed profile. Create a new one instead.', HTTPStatus.FORBIDDEN
                if isComma:
                    query += ','
                else:
                    isComma = True
                query += 'apr = %s '
                args.append(apr)
            else:
                if errStr:
                    return errStr,HTTPStatus.BAD_REQUEST

            # Minimum amount
            errStr, min_amount = self.getFloat('min_amount')
            if None != min_amount:
                if min_amount <= 0.0:
                    return 'Minimum amount must (>0)!', HTTPStatus.BAD_REQUEST
                if isComma:
                    query += ','
                else:
                    isComma = True

                query += 'min_amount = %s '
                args.append(min_amount)
            else:
                if errStr:
                    return errStr,HTTPStatus.BAD_REQUEST

            # Redemption period
            errStr, redemption = self.getInt('redemption')
            if None != redemption:
                if redemption < 0:
                    return 'Redemption period must be positive or zero (>=0) !', HTTPStatus.BAD_REQUEST

                if isComma:
                    query += ','
                query += 'redemption = %s '
                args.append(redemption)
            else:
                if errStr:
                    return errStr, HTTPStatus.BAD_REQUEST


            query += 'WHERE id = %s;'
            args.append(id)

            if not self.db.queryWrite(query, args ):
                return 'Error query db.', HTTPStatus.INTERNAL_SERVER_ERROR

            return 'Profile changed.', HTTPStatus.OK

        #######################################################################################
        ## Get transactions
        @self.app.route('/admin/admin/transactions', methods=['GET'])
        def getAdminTransactions():
            '''
                Desc:
                    Get transaction statics. All arguments can be skipped.
                    Kind arg can be: stake(0), unstake(1), reward(3) and penalty(4)
                    Date format: dd.mm.yy
                    apply_to_date:
                        0 - apply filter to Start date
                        1 - apply filter to End date
                        2 - apply filter to both dates


                Example:
                    http://<URL>:><PORT>/api/admin/transactions?user_id=<user id>&kind=<[0...4]>&from=<from date>&to=<to date>&apply_to_date=<0..2>&offset=<item pos>&count=<items count>
                Return
                [
                    {
                        user_id: int,
                        user: str,
                        kind: int # 0:stake, 1:unstake, 2:reward, 3:penalty
                        amount:float,
                        stake_id:int
                        time_start:timestamp    # when is started
                        time_end:timestamp  # when is goint to be finalized
                    }, ...
                ]

                    * Return datetime format: dd.mm.yy hh:mm:ss
            '''

            user = self.sessionCheck()
            if None == user :
                return 'Session invalid', HTTPStatus.UNAUTHORIZED

            a = self.parseArgs( {'offset':int, 'count':int}, 
                            True, self.is_dev )

            if a.error:
                return a.error, HTTPStatus.BAD_REQUEST


            query = ("SELECT t.id, t.user_id, t.stake_id, t.kind, t.amount, t.dt, t.dt_end, t.payed, tt.id_ext, "
                    "c.abbr, "
                    "u.email, "
                    "COUNT(*) OVER () AS total_rows "
                    "FROM transactions AS t " 
                    "LEFT JOIN transfers AS tt ON tt.id = t.transfer_id "
                    "JOIN stakes AS s ON s.id = t.stake_id "
                    "JOIN profiles AS p ON p.id = s.profile_id "
                    "JOIN coins AS c ON c.id = p.coin_id "
                    "JOIN users AS u ON u.id = t.user_id " )
            is_and = False

            # gather user_id
            if 'user_id' in request.args:
                errStr, user_id = self.getStr('user_id')
                if errStr:
                    return errStr, HTTPStatus.BAD_REQUEST 

                # search by user or email
                if user_id.find('@') < 0:
                    errStr, id = self.getInt('user_id')
                    if errStr:
                        return errStr, HTTPStatus.BAD_REQUEST 
                    query += f'WHERE t.user_id={id} '
                else:
                    query += f"WHERE u.email='{user_id}' "
                is_and = True

            # gather kind
            if 'kind' in request.args:
                errStr, kind = self.getInt('kind')
                if errStr:
                    return errStr, HTTPStatus.BAD_REQUEST 

                if is_and:
                    query += "AND "
                else:
                    query += "WHERE "
                    is_and = True

                query += f't.kind={kind} '

            # gather apply_to_date
            apply_to_date = 0
            if 'apply_to_date' in request.args:
                errStr, apply_to_date = self.getInt('apply_to_date')
                if errStr:
                    return errStr, HTTPStatus.BAD_REQUEST

            # gather date_from
            if 'from' in request.args:
                errStr, date_from = self.getStr('from')
                if errStr:
                    return errStr, HTTPStatus.BAD_REQUEST 

                if is_and:
                    query += "AND "
                else:
                    query += "WHERE "
                    is_and = True

                if 0 == apply_to_date :
                    query += f"t.dt>=TO_DATE('{date_from}', 'DD.MM.YYY') "
                elif 1 == apply_to_date :
                    query += f"t.dt_end>=TO_DATE('{date_from}', 'DD.MM.YYY') "
                else:
                    query += f"(t.dt>=TO_DATE('{date_from}', 'DD.MM.YYY') AND t.dt_end>=TO_DATE('{date_from}', 'DD.MM.YYY')) "

            # gather date_to
            if 'to' in request.args:
                errStr, date_to = self.getStr('to')
                if errStr:
                    return errStr, HTTPStatus.BAD_REQUEST 

                if is_and:
                    query += "AND "
                else:
                    query += "WHERE "
                    is_and = True

                if 0 == apply_to_date :
                    query += f"t.dt<=TO_DATE('{date_to}', 'DD.MM.YYY') "
                elif 1 == apply_to_date :
                    query += f"t.dt_end<=TO_DATE('{date_to}', 'DD.MM.YYY') "
                else:
                    query += f"(t.dt<=TO_DATE('{date_to}', 'DD.MM.YYY') AND t.dt_end<=TO_DATE('{date_to}', 'DD.MM.YYY')) "

            if a.count > SQL_MAX_RESULT_ROWS:
                a.count = SQL_MAX_RESULT_ROWS

            orderDirStr = ''
            # gather sorting order
            if 'oldest_first' in request.args:
                errStr, dir = self.getBool('oldest_first')
                if errStr:
                    return errStr, HTTPStatus.BAD_REQUEST 

                if dir:
                    orderDirStr = 'DESC'
                else:
                    orderDirStr = 'ASC'

            query += f'ORDER BY t.dt::TIMESTAMP {orderDirStr} NULLS LAST OFFSET {a.offset} LIMIT {a.count};'
            # make a querry
            result = self.db.queryRead(query)
            if result is None:
                logging.error(f'{__file__}:{__name__}:{LINE()}')
                return "Internal error", HTTPStatus.INTERNAL_SERVER_ERROR

            ls = list()
            for row in result:

                try:
                    from_str = row[5].strftime( SERVER_DT_FORMAT )
                    to_str = row[6].strftime( SERVER_DT_FORMAT )
                except Exception as e:
                    logging.error(f'{__file__}:{__name__}:{LINE()}', {e})
                    return 'Internal error', HTTPStatus.INTERNAL_SERVER_ERROR

                ext_id = row[8]
                if ext_id == '0':
                    ext_id = '-'

                rec = { 
                    'id' : int(row[0]),
                    'user_id' : int(row[1]),
                    'stake_id' : int(row[2]),
                    'kind' : int(row[3]),
                    'amount' : float(row[4]),
                    'dt' : from_str,
                    'dt_end' : to_str,
                    'payed' : row[7],
                    'ext_id' : ext_id,
                    'abbr': row[9],
                    'user': row[10],
                    'all': row[11]
                }

                ls.append(rec)

            return json.dumps(ls), HTTPStatus.OK

        #######################################################################################
        ## Get stake by ID
        @self.app.route('/admin/user/stake', methods=['GET'])
        def getAdminUserStake():
            user = self.sessionCheck()
            if None == user :
                return 'Session invalid', HTTPStatus.UNAUTHORIZED

            a = self.parseArgs( {'id':int }, 
                            True, self.is_dev )
            if a.error:
                return a.error, HTTPStatus.BAD_REQUEST

            info = self.db.getStakeInfo(a.id, False)
            if info is None:
                return "Obtaining staking info", HTTPStatus.INTERNAL_SERVER_ERROR

            return json.dumps(info), HTTPStatus.OK

        #######################################################################################
        ## Get users list
        @self.app.route('/admin/admin/users', methods=['GET'])
        def getAdminUsers():
            '''
                Desc:
                    Get users info. Screen will consists of two tables:
                        - Users table
                        - Per user info table
                Example:
                    [GET] http://<URL>:><PORT>/api/admin/users
                Return
                [
                    {
                        id: int,
                        id_ext: int,
                        valid:1/0,
                        email: str,
                        tier:int
                    }, ...
                ]
            '''

            user = self.sessionCheck()
            if None == user :
                return 'Session invalid', HTTPStatus.UNAUTHORIZED

            result = self.db.getUsers()
            if not result:
                return 'Internal error', HTTPStatus.INTERNAL_SERVER_ERROR

            return json.dumps(result), HTTPStatus.OK

        #######################################################################################
        ## Statistics
        #######################################################################################


        #######################################################################################
        ## Coins
        @self.app.route('/admin/stats/coins', methods=['GET'])
        def getStatsCoins():
            '''
                Desc:
                    Get coins and profiles
                Example:
                    [GET] http://<URL>:><PORT>/api/stats/coins
                Return
                [
                    {
                        coin_id:int,
                        abbr: str
                        profiles: [
                        {
                            fixed:boolean,
                            valid:boolean,
                            apr:float,
                            maturity:int
                        },...
                    },...
                ]
            '''

            user = self.sessionCheck()
            if None == user :
                return 'Session invalid', HTTPStatus.UNAUTHORIZED

            ls = list()
            for abbr in self.coins:
                coin = self.coins[abbr]

                record = {}
                record['id'] = coin.id
                record['abbr'] = coin.abbr

                result = self.db.queryRead('SELECT id, is_fixed, valid, apr, maturity FROM profiles WHERE coin_id = %s;', (coin.id,) )
                if None == result:
                    logging.error(f'{__file__}:{__name__}:{LINE()}')
                    return 'Internal error DB', HTTPStatus.INTERNAL_SERVER_ERROR

                profiles = list()
                for row in result:
                    profiles.append({
                        'id' : row[0],
                        'fixed' : row[1],
                        'valid' : row[2],
                        'apr' : row[3],
                        'maturity': row[4]
                    })

                record['profiles'] = profiles
                ls.append(record)

            return json.dumps(ls), HTTPStatus.OK

        #######################################################################################
        ## Coin
        @self.app.route('/admin/stats/coin', methods=['GET'])
        def getStatsCoin():
            '''
                Desc:
                    Get coins and profiles
                Example:
                    [GET] http://<URL>:><PORT>/api/stats/coin?abbr=<abbriviation>&profile=<profile id>&period=<day, week, month, year, all>&offset=<0, 1, 2...>
                Return
                [
                    {
                        coin_id:int,
                        abbr: str
                        profiles: [
                        {
                            fixed:boolean,
                            valid:boolean,
                            apr:float,
                            maturity:int
                        },...
                    },...
                ]
            '''

            user = self.sessionCheck()
            if None == user :
                return 'Session invalid', HTTPStatus.UNAUTHORIZED

            a = self.parseArgs( {'mode':int, 'profile':int, 'abbr':str, 'period':str, 'offset':int}, 
                            True, self.is_dev )
            if a.error:
                return a.error, HTTPStatus.BAD_REQUEST

            if a.abbr not in self.coins:
                return f'Coin {a.abbr} missing', HTTPStatus.BAD_REQUEST

            coin = self.coins[a.abbr]

            # Read last file for the last date processed
            now = self.chron.fromNow( days = 0, is_accrual = True)

            result = None
            if a.mode == 0:
                result = self.db.statsTrans(profile_id=a.profile, coin_id=coin.id, 
                                            now=now, period=a.period, offset=a.offset)
            else:
                result = self.db.statsStakes(profile_id=a.profile, coin_id=coin.id, 
                                            now=now, period=a.period, offset=a.offset)

            if result is None:
                return self.error('DB error'), HTTPStatus.INTERNAL_SERVER_ERROR

            return result, HTTPStatus.OK

        #######################################################################################
        ## Get amount that can be unstaken per specified day (automatic fixed and all)
        @self.app.route('/admin/budget/day', methods=['GET'])
        def getBudgetDay():
            '''
                Desc:
                    Get fixed stakes that will be payed after maturing and redemption 
                    time in "fixed" and sum of all stakes in field "all" for specified coin with abrreviation
                    Accrual hour and minute are in UTC
                Example:
                    [GET] http://<URL>:><PORT>/admin/budget/day?abbr=<abbriviation>&date=<DD.MM.YY>
                Returns
                {
                    abbr:str,
                    date:str,
                    accr_hour:int,
                    accr_minute:int,
                    fixed:float,
                    all:float
                }
            '''

            user = self.sessionCheck()
            if None == user :
                return 'Session invalid', HTTPStatus.UNAUTHORIZED

            a = self.parseArgs( {'abbr':str }, 
                            True, self.is_dev )
            if a.error:
                return a.error, HTTPStatus.BAD_REQUEST

            if a.abbr not in self.coins:
                return f'Coin {a.abbr} missing', HTTPStatus.BAD_REQUEST

            coin = self.coins[a.abbr]

            date = None
            if 'date' in request.args:
                errStr, date = self.getStr('date')
                if errStr:
                    return errStr, HTTPStatus.BAD_REQUEST 
            else:
                date = self.chron.now().strftime(DATE_FORMAT)


            # object that will be converted to json
            responseDict = {}
            responseDict['abbr'] = a.abbr
            responseDict['date'] = date
            responseDict['accr_hour'] = self.chron.accrualHour
            responseDict['accr_minute'] = self.chron.accrualMinute

            # build desired time for specified date
            dt = self.chron.now()
            dtNow = datetime(year= dt.year, month= dt.month, day= dt.day, 
                        hour= self.chron.accrualHour, minute= self.chron.accrualMinute)

            dt = datetime.strptime(date, DATE_FORMAT)
            dtEnd = datetime(year= dt.year, month= dt.month, day= dt.day, 
                        hour= self.chron.accrualHour, minute= self.chron.accrualMinute)

            if dtEnd < dtNow:
                return f'End date is from the past.', HTTPStatus.BAD_REQUEST

            deltaDays:timedelta  = dtEnd - dtNow
            deltaDay = timedelta(days=1)

            #############################################################
            ## Gather all fixed stakes that will be unstaken automaticaly
            fixedSum = 0.0
            while dtNow <= dtEnd :

                # Gather all fixed stakes that must be payed after specified datetime
                result = self.db.queryRead( "SELECT SUM(s.amount) "
                                            "FROM stakes AS s "
                                            "JOIN profiles AS p ON s.profile_id = p.id "
                                            "WHERE s.active = True AND "
                                            "p.coin_id = %s AND "
                                            "p.is_fixed = True AND "
                                            "(%s >= (s.date_mat + p.redemption * INTERVAL '1 day')) AND"
                                            "(%s < (s.date_mat + (p.redemption + 1) * INTERVAL '1 day'));", 
                                            (coin.id, dtNow, dtNow) )

                if result is None:
                    return self.error('DB error 1'), HTTPStatus.INTERNAL_SERVER_ERROR

                # Read sum of all fixed
                fixedSum += result[0][0] if result[0][0] is not None else 0.0

                # Increment date
                dtNow += deltaDay

            ###########################################################
            # Gather all fixed stakes that matures after end date
            # we don't calculate penalty fees
            result = self.db.queryRead( "SELECT SUM(s.amount) "
                                        "FROM stakes AS s "
                                        "JOIN profiles AS p ON s.profile_id = p.id "
                                        "WHERE s.active = True AND "
                                        "p.is_fixed = True AND "
                                        "p.coin_id = %s AND "
                                        "s.date_mat > %s;"
                                        , (coin.id, dtEnd) )

            if result is None:
                return self.error('DB error 2'), HTTPStatus.INTERNAL_SERVER_ERROR

            # Read sum of all fixed
            fixedSumPrematured = result[0][0] if result[0][0] is not None else 0.0

            ###############################################################################
            # Gather all flexible stakes and and APR to calculate accumulations to this day
            result = self.db.queryRead( "SELECT s.amount, p.apr "
                                        "FROM stakes AS s "
                                        "JOIN profiles AS p ON s.profile_id = p.id "
                                        "WHERE s.active = True AND "
                                        "p.is_fixed = False AND "
                                        "p.coin_id = %s;", (coin.id,) )

            if result is None:
                return self.error('DB error 2'), HTTPStatus.INTERNAL_SERVER_ERROR

            flexSum = 0.0
            days = deltaDays.days
            for row in result:
                amount = float(row[0])
                apr = float(row[1]) / 365.0
                value = amount * pow(1.0 + apr, days)
                flexSum += value

            # Add acumulated amount from flexible stakes
            responseDict['fixed'] = fixedSum
            responseDict['fixed_prem'] = fixedSumPrematured 
            responseDict['flex'] = flexSum

            # return json object
            return json.dumps(responseDict), HTTPStatus.OK

        #######################################################################################
        ## Get amount of specified coin in the wallet
        @self.app.route('/admin/budget/wallet', methods=['GET'])
        def getBudgetWallet():
            '''
                Desc:
                    Get current amount of specified coin in the wallet
                Example:
                    [GET] http://<URL>:><PORT>/admin/budget/wallet?abbr=<abbriviation>
                Returns
                {
                    abbr:str,
                    amount:float,
                    abbr_conv:str,
                    amount_conv:float
                }
            '''

            user = self.sessionCheck()
            if None == user :
                return 'Session invalid', HTTPStatus.UNAUTHORIZED

            a = self.parseArgs( {'abbr':str, 'abbr_conv': str }, 
                            True, self.is_dev )
            if a.error:
                return a.error, HTTPStatus.BAD_REQUEST

            if a.abbr not in self.coins:
                return f'Coin {a.abbr} missing', HTTPStatus.BAD_REQUEST

            coin = self.coins[a.abbr]

            # object that will be converted to json
            responseDict = {}
            responseDict['abbr'] = a.abbr
            responseDict['abbr_conv'] = user.currency

            amount = self.getWalletCoinBalance(coin) 
            responseDict['amount'] = str(amount) if amount is not None else 'invalid'

            (amount_conv, isOk) = self.convert(amount, a.abbr, user)
            responseDict['amount_conv'] = str(amount_conv) if isOk else 'invalid'

            # return json object
            return json.dumps(responseDict), HTTPStatus.OK

        #######################################################################################
        ## Get amount of specified coin in the wallet
        @self.app.route('/admin/logs', methods=['GET'])
        def getLogs():
            '''
                Desc:
                    Get logs from DB between two dates with specified user and coin abbriviation
                Example:
                    [GET] http://<URL>:><PORT>/admin/logs?abbr=<coin abbriviation>&user_id=<user id>&date_from=<date from>&date_to=<date to>
                Returns
                {
                    abbr:str,
                    amount:float,
                    abbr_conv:str,
                    amount_conv:float
                }
            '''

            user = self.sessionCheck()
            if None == user :
                return 'Session invalid', HTTPStatus.UNAUTHORIZED

            a = self.parseArgs( {'abbr':str, 'user_id': int, 'date_from':str, 'date_to':str }, 
                            True, self.is_dev )
            if a.error:
                return a.error, HTTPStatus.BAD_REQUEST

            if a.abbr not in self.coins:
                return f'Coin {a.abbr} missing', HTTPStatus.BAD_REQUEST

            user_str = ''
            if a.user_id > 0:
                user_str = f'AND user_id = {a.user_id}'

            coin_str = ''
            if len(a.abbr) > 0:
                coin = self.coins[a.abbr]
                coin_str = f'AND coin_id = {coin.id}'

            fromStr = datetime.strptime(a.date_from, DATE_FORMAT)
            toStr = datetime.strptime(a.date_to, DATE_FORMAT)
            rows = self.db.queryRead('SELECT l.dt, l.kind, l.amount, '
                                    ' c.abbr, '
                                    ' u.email, '
                                    ' p.is_fixed, p.apr '
                                    ' JOIN coins AS c ON c.id = l.coin_id '
                                    ' JOIN users AS u ON u.id = l.user_id '
                                    ' JOIN stakes AS s ON s.id = l.stake_id '
                                    ' JOIN profiles AS p ON p.id = s.profile_id '
                                    'FROM logs AS l '
                                    f'WHERE dt >= %s AND dt <= %s {user_str} {coin_str};',
                                    (fromStr, toStr,))
            if not rows:
                logging.error(f'{__file__}:{__name__}:Reading logs from DB!')

            # object that will be converted to json
            responseDict = {}
            responseDict['from'] = fromStr
            responseDict['to'] = toStr

            ls = list()
            for row in rows:
                rec = {}
                rec['dt'] = row[0]
                rec['kind'] = row[1]
                rec['amount'] = row[2]
                rec['abbr'] = row[3]
                rec['email'] = row[4]
                rec['fixed'] = row[5]
                rec['apr'] = row[6]
                ls.append(rec)

            responseDict['logs'] = ls

            # return json object
            return json.dumps(responseDict), HTTPStatus.OK


#######################################################################################
## Main
#######################################################################################
# Load config
config = Config.open()
if config is None:
    print("Error config file! Bye!")
    exit()

# in dev or production mode
is_dev = config.getboolean('Main','dev')

configLogging('admin', is_dev)
logging.info('Admin Panel ====================================================')

# Create server
adminPanel = PanelAdmin( 'admin', config, is_dev )

port = 'portDebug' if Tools.isDebug() else 'port'
print("Admin panel running...")

# Expose self.app to global variable app to be userful for WSGI
app =  adminPanel.app

module =  'panel_admin' if config.getboolean('Main', 'WSGI') else None
adminPanel.run(config['AdminPanel']['ip'], config['AdminPanel'][port], module, int(config['Processor']['flexibleMatureDays']) )

