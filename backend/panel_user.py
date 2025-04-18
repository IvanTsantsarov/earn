#######################################################################################
### Backend (User) API
#######################################################################################

from config import Config
from db import DataBase
from datetime import datetime, timedelta
from http import HTTPStatus
import json
import logging
from server import Server
from defs import *
from tools import *
from client import Client
from http import HTTPStatus
import math
from transaction import *


# If data received from iframe is older then this interval in seconds
# user will not be registered
SESSION_TIMEOUT = 10

class PanelUser(Server):

    # Returns tuple of (date_start, date_mature)
    def calculateMatureDate( self, maturity:int ):
        # Build accrrual start date from accrual time
        dt = self.chron.now() + timedelta(days=2)
        date_start = datetime( year=dt.year, month= dt.month, day= dt.day, hour= self.chron.accrualHour, minute=self.chron.accrualMinute )
        # Build mature date from maturity days and accrual time
        dt =  date_start + timedelta(days=maturity)
        date_mat = datetime( year=dt.year, month= dt.month, day= dt.day, hour= self.chron.accrualHour, minute=self.chron.accrualMinute )
        return (date_start, date_mat)

    def addRoutes(self):
        super().addRoutes()

        ## Register user
        @self.app.route('/api/user/register', methods=['PUT'])
        def putUserRegister():
            '''
            Desc:
                When new user rised from iFrame call this will create a session for it
            Example:
                http://<URL>:><PORT>/api/user/register?user_id=<user id>
            Return:
                Token string
            '''
            address = self.getRemoteAddress()
            
            if not self.floodProtect():
                logging.debug(f'Flood from {address}')
                return 'Too many requests', HTTPStatus.TOO_MANY_REQUESTS

            a = self.parseArgs( {'data':str, 'signature':str}, 
                            True, self.is_dev )
            if a.error:
                return a.error, HTTPStatus.BAD_REQUEST

            info = self.handshake(data=a.data, signature=a.signature)
            if None == info:
                return 'Access denied', HTTPStatus.NOT_ACCEPTABLE

            # prevent stealing cached iframe data in release
            if not self.is_dev:
                tm = int( info['time'] )
                now = int( self.chron.now().timestamp() )
                if (now - tm) > SESSION_TIMEOUT:
                    return 'Session expired', HTTPStatus.GONE

            user = info['user']
            user_id = user['id']
            user_email = user['email']
            currency =  user['preferenceCurrency']['symbol']
            changex_token = self.client.getToken(user_id)

            # register user in the DB
            result = self.db.queryRead('SELECT EXISTS(SELECT 1 FROM users WHERE id = %s);', (user_id,) )
            if None == result:
                return 'Register user', HTTPStatus.INTERNAL_SERVER_ERROR

            if not bool(result[0][0]):
                if not self.db.queryWrite('INSERT INTO users (id, email) VALUES(%s, %s);', (user_id,user_email,) ):
                    return 'Register user', HTTPStatus.INTERNAL_SERVER_ERROR

            token = self.sessionNew(user_id, user_email, address, currency, changex_token, False)
            return token, HTTPStatus.OK

        #######################################################################################
        ## Update main window
        #@profile
        @self.app.route('/api/user/main', methods=['GET'])
        def getUserMain():
            user = self.sessionCheck()
            if None == user :
                return 'Session invalid', HTTPStatus.UNAUTHORIZED

            return self.userMain(user)

        @self.app.route('/api/user/update', methods=['GET'])
        def getUserUpdate():
            '''
            Desc:
                When User is on the Main screen and update dynamic values
            Example:
                User: http://<URL>:><PORT>/api/user/update
                Admin: http://<URL>:><PORT>/api/user/update

            Returns:
                Common data (json fields):
                    1. Staking all (amount staking on this profile)
                    2. Rewards all (given rewards till last compound)
                    3. Rewards grow (earned from the last compound)
                    4. Coins(array):
                        4.1. Coin id (int for next requests)
                        4.2. Staking (float)
                        4.3. Rewards (float)
            '''

            user = self.sessionCheck()
            if None == user :
                return 'Session invalid', HTTPStatus.UNAUTHORIZED

            # info per coin
            array = list()

            staking_all = 0.0
            rewards_all = 0.0
            last_rewards = 0.0

            # Itterate coins to garher profiles
            for coin_abbr in self.coins:

                coin = self.coins[coin_abbr]

                # Check active staking profiles
                activeStaking = self.db.activeStakingProfiesCount(coin_id=coin.id)
                if activeStaking is None:
                    return 'DB error', HTTPStatus.INTERNAL_SERVER_ERROR

                # Not active staking profiles, skip the coin from showing
                if activeStaking < 1:
                    continue

                # Obtain header info
                (staking, rewards, last_reward) = self.db.getUserCoinStakes(user.id, coin.id)
                if staking is None:
                    return 'DB stakes info error', HTTPStatus.INTERNAL_SERVER_ERROR

                staking_fiat, isOk = self.convert( staking, coin.abbr, user)
                rewards_fiat, isOk = self.convert( rewards, coin.abbr, user)
                last_reward_conv, isOk = self.convert( last_reward, coin.abbr, user)
                last_rewards += last_reward_conv
                staking_all += staking_fiat
                rewards_all += rewards_fiat

                # Add coin staking row to the result
                # send also coin_id if user clicks on stake to request it with 
                array.append( { 'coin_id' : coin.id,
                                'staking' : staking,
                                'rewards' : rewards,
                                'rewards_value': rewards_fiat } )


            server_time = Tools.dtStrBg( self.chron.now() )
            if self.chron.speedup:
                server_time += '*'
            result = {  'staking_all' : staking_all,
                        'rewards_all' : rewards_all,
                        'rewards_grow' : last_rewards,
                        'fiat': user.currency,
                        'is_dev':self.is_dev,
                        'version':VERSION,
                        'time': server_time,
                        'coins' : array }

            return  json.dumps(result), HTTPStatus.OK

        #######################################################################################
        ## Get stake profiles
        @self.app.route('/api/user/stake/profiles', methods=['GET'])
        def getUserStakeProfiles():
            '''
            Desc:
                When user presses "stake" button - return stake profiles for selected coin
            Example:
                http://<URL>:><PORT>/api/user/stake/profiles?coin_id=<coin id>
            Returns:
                1. Balance (of the user)
                2. Profile id (of the staking)
                3. Is fixed (0/1)
                4. APR (int, %)
                5. Min amount
                6. Redemption (period is days of money return)
                7. Maturity  (days in integer)
                    For Fixed: 15 days, 30 days, 180 days
                    For Flexible: daily, weekly (7 days), bi-montly (14 days), monthly (28 days)
                8. Penalty (only for Fixed: floating point % fee of early )
            '''

            user = self.sessionCheck()
            if None == user :
                return 'Session invalid', HTTPStatus.UNAUTHORIZED

            a = self.parseArgs( {'coin_id':int}, 
                            True, self.is_dev )
            if a.error:
                return a.error, HTTPStatus.BAD_REQUEST

            # find propper balance
            coin = self.coinById(a.coin_id)
            if coin is None:
                logging.error(f'{__file__}:{__name__}:{LINE()}:Requested coin ID mising:{a.coin_id}.')
                return 'Bad argument', HTTPStatus.BAD_REQUEST

            balance = self.getCoinBalance(user, coin)

            if balance is None:
                return 'Bad argument', HTTPStatus.BAD_REQUEST

            result = self.db.queryRead('SELECT id, is_fixed, apr, min_amount, redemption, maturity, penalty '
                                    'FROM profiles WHERE coin_id = %s AND valid = true;', 
                                    (a.coin_id,))
            if not result:
                logging.error(f'{__file__}:{__name__}:{LINE()}')
                return 'Profiles missing', HTTPStatus.NO_CONTENT

            all = list()

            for profile in result:
                profile_min = profile[3]

                # choose bigger value between coin and profile minimum value
                min_amount = coin.min_amount if coin.min_amount > profile_min else profile_min

                is_fixed = profile[1]

                maturity = int(profile[5]) if is_fixed else self.flexible_mature_days
                (date_start, date_mat) = self.calculateMatureDate(maturity)

                all.append( {   'id':profile[0],
                                'fixed': is_fixed,
                                'apr': profile[2],
                                'min':min_amount,
                                'redemption': profile[4],
                                'maturity': maturity,
                                'penalty': profile[6],
                                'date_start': Tools.dtStrUTC(date_start),
                                'date_mat' : Tools.dtStrUTC(date_mat) } )


            return json.dumps({ 'balance': balance, 'profiles': all }), HTTPStatus.OK

        #######################################################################################
        ## Get stakes
        @self.app.route('/api/user/stakes', methods=['GET'])
        def getUserStakes():
            '''
            Desc:
                From Main windows User clicked unstake from one of the coins
            Example:
                http://<URL>:><PORT>/api/user/stakes?coin_id=<coin id>
            Returns:
                {
                    stakes : [
                        {
                            id: int
                            amount:float 
                            fixed:bool
                            apr: float
                            maturity : int
                            min:float
                        },
                        ...
                    ]
            '''

            user = self.sessionCheck()
            if None == user :
                return 'Session invalid', HTTPStatus.UNAUTHORIZED

            # Check for all required arguments
            a = self.parseArgs( {'coin_id':int}, 
                            True, self.is_dev )
            if a.error:
                return a.error, HTTPStatus.BAD_REQUEST


            stakes = self.db.queryRead("SELECT s.id, s.active, s.amount, p.is_fixed, p.apr, p.maturity, p.min_amount "
                                        "FROM stakes AS s "
                                        "JOIN profiles AS p ON s.profile_id = p.id "
                                        "WHERE s.active = true AND s.user_id = %s AND p.coin_id = %s;", 
                                        (user.id, a.coin_id,) )

            if None == stakes:
                return self.error('User stakes reading db.'), HTTPStatus.INTERNAL_SERVER_ERROR

            all = list()
            for stake in stakes:
                all.append({
                        'id' : int(stake[0]),
                        'active': bool(stake[1]),
                        'amount': float(stake[2]),
                        'fixed': bool(stake[3]),
                        'apr': float(stake[4]),
                        'maturity' : int(stake[5]),
                        'min' : float(stake[6])
                    })

            return json.dumps({'stakes': all}), HTTPStatus.OK

        #######################################################################################
        ## Get stake info
        @self.app.route('/api/user/stake', methods=['GET'])
        def getUserStake():
            '''
            Desc:
                Return json stake info
            Example:
                http://<URL>:><PORT>/api/user/stake?stake_id=< id>
            Returns:
                {   'fixed': bool
                    'penalty': float (%)
                    'maturity': int (days)
                    'amount': float (coins)
                    'date_mat': string (date and time in form dd.mm.yy hh:mm)
                    'active': bool (is active)
                }
            '''
            user = self.sessionCheck()
            if None == user :
                return 'Session invalid', HTTPStatus.UNAUTHORIZED

            # Check for all required arguments
            a = self.parseArgs( {'stake_id':int}, 
                            True, self.is_dev )
            if a.error:
                return a.error, HTTPStatus.BAD_REQUEST
            stakeObj = self.db.getStakeInfo(a.stake_id)
            if None == stakeObj:
                logging.error(f'{__file__}:{__name__}:{LINE()}')
                return 'Staking info.', HTTPStatus.INTERNAL_SERVER_ERROR

            return json.dumps(stakeObj), HTTPStatus.OK

        #######################################################################################
        ## Create a new stake
        @self.app.route('/api/user/stake', methods=['PUT'])
        def putUserStake():
            '''
            Desc:
                Must be called when user confirmed a stake
            Example:
                http://<URL>:><PORT>/api/user/stake?profile_id=<profile id>&amount=<amout of money>
            Returns:
                json {'error':'ok'} or different from 'ok' if error
            '''

            user = self.sessionCheck()
            if None == user :
                return 'Session invalid', HTTPStatus.UNAUTHORIZED

            # Check for all required arguments
            a = self.parseArgs( {'profile_id':int, 'amount':float}, 
                            True, self.is_dev )
            if a.error:
                return a.error, HTTPStatus.BAD_REQUEST


            result = self.db.queryRead('SELECT is_fixed, maturity, coin_id, min_amount '
                                        'FROM profiles WHERE id = %s;', (a.profile_id,))
            if not result:
                logging.error(f'{__file__}:{__name__}:{LINE()}')
                return 'Missing profiles.', HTTPStatus.BAD_REQUEST

            is_fixed = bool(result[0][0])

            coin_id = int(result[0][2])
            min_amount = float(result[0][3])

            coin = self.coinById(coin_id)
            if not coin:
                return 'Coin not in DB!', HTTPStatus.BAD_REQUEST

            if (a.amount <= 0.0) or (a.amount < min_amount) or (a.amount < coin.min_amount):
                return 'Unsifficient staking amount!', HTTPStatus.BAD_REQUEST

            # get user balance
            coin = self.coinById(coin_id)
            balance = self.getCoinBalance(user, coin)

            if None == balance:
                return 'Error obtainig balance.', HTTPStatus.INTERNAL_SERVER_ERROR

            if (not Tools.isDebug()) and a.amount > balance:
                return 'Insufficient balance.', HTTPStatus.NOT_ACCEPTABLE

            maturity = int(result[0][1]) if is_fixed else self.flexible_mature_days
            (date_start, date_mat) = self.calculateMatureDate(maturity )

            stake_id = 0
            is_new_stake = False
            if not is_fixed:
                ## FLEXIBLE:
                # should be only one record
                # If it's flexible try to find staking record by the profile id
                result = self.db.queryRead("SELECT id FROM stakes WHERE profile_id = %s AND user_id=%s;", (a.profile_id, user.id,))
                if not result:
                    is_new_stake = True
                else:
                    stake_id = result[0][0]
                    # If it's flexible and there is staking record - add staking money to current amount
                    if not self.db.queryWrite( "UPDATE stakes SET active = true, pre_amount = pre_amount + %s WHERE id = %s;", (a.amount, stake_id,), False ):
                        logging.error(f'{__file__}:{__name__}:{LINE()}')
                        return self.error('Flexible stake.'), HTTPStatus.INTERNAL_SERVER_ERROR

            # If it's fixed or it's flexible and staking record does not exist, create it
            if is_new_stake or is_fixed:
                    amount = a.amount if is_fixed else 0.0
                    pre_amount = 0.0 if is_fixed else a.amount

                    result = self.db.queryWrite("INSERT INTO stakes (user_id, profile_id, amount, pre_amount, date_start, date_mat ) VALUES( %s, %s, %s, %s, %s, %s ) RETURNING id;",
                                                                    (user.id, a.profile_id, amount, pre_amount, date_start, date_mat), False)
                    if not result:
                        self.db.rollback();
                        logging.error(f'{__file__}:{__name__}:{LINE()}')
                        return self.error('New stake.'), HTTPStatus.INTERNAL_SERVER_ERROR

                    stake_id = result[0][0]

            # Create transaction record for staking
            if not self.db.transaction( user_id=user.id, stake_id=stake_id, type=TransactionKind.Stake, amount=a.amount ):
                self.db.rollback();
                logging.error(f'{__file__}:{__name__}:{LINE()}')
                return self.error('Creating transaction.'), HTTPStatus.INTERNAL_SERVER_ERROR

            # Transfer from the user wallet to staking wallet
            # if fails - rollback, else commit
            if not self.stake(user, a.amount, coin.abbr):
                self.db.rollback()
                return self.error('Money transfer failed'), HTTPStatus.UNPROCESSABLE_ENTITY

            self.db.commit()
            logging.info(f'==>X User {user.id} STAKED {a.amount} {coin.abbr}')
            return self.error('ok'), HTTPStatus.OK
        #######################################################################################
        ## Unstake amount
        @self.app.route('/api/user/unstake', methods=['PUT'])
        def putUserUnstake():
            '''
                Desc:
                    User confirms unstake. If stake is fixed, amount can be empty string, but should be there
                Example:
                    http://<URL>:><PORT>/api/user/unstake?stake_id=<stake id>&amount=<amout of money>
            '''
            user = self.sessionCheck()
            if None == user :
                return 'Session invalid', HTTPStatus.UNAUTHORIZED

            # Check for all required arguments
            a = self.parseArgs( {'stake_id':int, 'amount':float}, 
                            True, self.is_dev )
            if a.error:
                return a.error, HTTPStatus.BAD_REQUEST

            # Obtain staking info
            stake = self.db.getStakeInfo(a.stake_id, True, False, True)
            if not stake:
                logging.error(f'{__file__}:{__name__}:{LINE()}')
                return self.error('Staking info.'), HTTPStatus.INTERNAL_SERVER_ERROR

            min_amount = float(stake['min'])
            coin_id = int(stake['coin_id'])

            coin = self.coinById(coin_id)
            if not coin:
                return 'Coin not in DB!', HTTPStatus.BAD_REQUEST

            # Check if unstaking less then minimum amount
            if (a.amount < min_amount) or (a.amount < coin.min_amount):
                return 'Amount is less than minimum value', HTTPStatus.NOT_ACCEPTABLE

            is_fixed = bool(stake['fixed'])
            currently_staking = float(stake['amount'])
            currently_prestaking = float(stake['pre_amount'])
            coin_abbr = str(stake['coin_abbr'])
            currently_staking_full = currently_staking + currently_prestaking

            active = True
            # if amount is greater then currently staking amount
            # or remaning is smaller then the minimum staking value -
            # deactivate staking record
            if (a.amount >= currently_staking_full) or ((currently_staking_full - a.amount) < min_amount):
                a.amount = currently_staking_full
                active = False # Deactivete if unstaking all the amount

            # deal with penalty if any
            # which is for sure LOL
            fee = 0.0
            if is_fixed:
                date_mat = datetime.strptime(stake['date_mat'], '%d/%m/%y %H:%M:%S')
                # if the mature day is after today - pay the penalty
                # this is almost everytime cause processor will unstake it automaticaly
                # but for sure if it's not working we will check the maturity date
                if date_mat > self.chron.now():

                    # calculate fee
                    fee = float(stake['penalty']) * a.amount * 0.01

                    # Create transaction  record for the penalty fee
                    if not self.db.transaction( user_id=user.id, stake_id=a.stake_id, type=TransactionKind.Penalty, amount=fee ):
                        self.db.rollback()
                        logging.error(f'{__file__}:{__name__}:{LINE()}')
                        return self.error('Penalty transaction'), HTTPStatus.INTERNAL_SERVER_ERROR

            # Unstake from pre-staking buffer
            # if pre-staking buffer is not enought - unstake from the main amount buffer
            unstake_amount = 0.0
            unstake_preamount = a.amount
            if a.amount > currently_prestaking:
                unstake_preamount = currently_prestaking
                unstake_amount = a.amount - currently_prestaking

            # trying to unstake
            if not self.db.unstake( stake_id=a.stake_id, amount=unstake_amount, pre_amount=unstake_preamount, reward=0.0, fee=fee, active=active):
                self.db.rollback()
                logging.error(f'{__file__}:{__name__}:{LINE()}')
                return self.error('Unstaking'), HTTPStatus.INTERNAL_SERVER_ERROR

            # if there is a fee to pay, substract it from the amount to send back
            if is_fixed:
                a.amount -= fee

            # Generate payment transaction
            if not self.db.transaction(user.id, a.stake_id, TransactionKind.Payment, a.amount, stake['redemption'] ):
                self.db.rollback()
                logging.error(f'Unstaking reward transaction {a.stake_id}')
                return self.error('Reward transaction'), HTTPStatus.INTERNAL_SERVER_ERROR

            self.db.commit()
            logging.info(f'<==X User {user.id} UNSTAKED {a.amount} {coin_abbr}.')
            return self.error('ok'), HTTPStatus.OK

        #######################################################################################
        ## Unstake amount
        @self.app.route('/api/user/transactions', methods=['GET'])
        def getUserTransactions():
            ''' Desc:
                    Get list with user transactions
                Example: 
                    [GET] /api/user/transactions?abbr=CHANGE&kind=2&start=23.11.22&end=14.02.31&page=0&limit=100
            '''
            user = self.sessionCheck()
            if None == user :
                return 'Session invalid', HTTPStatus.UNAUTHORIZED

            # Check for all required arguments
            a = self.parseArgs( {'abbr':str, 'kind':int, 'start':str, 'end':str, 'page':int, 'limit':int }, 
                            True, self.is_dev )

            if a.error:
                return f'Parameters parsing:{a.error}', HTTPStatus.BAD_REQUEST

            if a.limit < 1:
                return f'Limit too small ({a.limit})', HTTPStatus.BAD_REQUEST

            date_from = None
            date_to = None
            try:
                date_from = datetime.strptime(a.start, '%d.%m.%y')
                date_to = datetime.strptime(a.end, '%d.%m.%y')
            except Exception as e:
                err = f'Invalid date format:{e}'
                logging.error( err )
                return err, HTTPStatus.BAD_REQUEST

            date_to += timedelta(days=1)
            args_list = [user.id, date_from, date_to]

            coin_str = ''
            if a.abbr != 'all':
                coin_str = f'AND c.abbr = %s '
                args_list.append(a.abbr)

            kind_str = ''
            if a.kind >= 0:
                kind_str = f'AND t.kind = %s '
                args_list.append(a.kind)

            # Get results count
            query_str = str( f'FROM transactions AS t '
                                    'JOIN stakes AS s ON s.id = t.stake_id '
                                    'JOIN profiles AS p ON p.id = s.profile_id '
                                    'JOIN coins AS c ON c.id = p.coin_id '
                                    f'WHERE t.user_id = %s AND t.dt >= %s AND t.dt <= %s '
                                    f'{coin_str}'
                                    f'{kind_str}' )

            query_count = f'SELECT COUNT(t.id) {query_str};'
            # print('1============================\n' + self.db.queryPreview(query_count, tuple(args_list))+ '\n') # trash
            rows = self.db.queryRead(query_count, tuple(args_list) )
            if rows is None:
                return 'Internal db error count obtain', HTTPStatus.INTERNAL_SERVER_ERROR

            allCount = int( rows[0][0] )

            # Get results

            query_page = str( 'SELECT t.id, t.amount, t.kind, t.dt, t.dt_end, '
                            'c.abbr, p.is_fixed, p.maturity, p.apr, t.payed, t.stake_id '
                            f' {query_str} ORDER BY t.dt LIMIT %s OFFSET %s;' )
            args_list.extend( [a.limit, a.page * a.limit] )

            # print('2___________________________\n' + self.db.queryPreview(query_page, tuple(args_list)) + '\n') # trash
            rows = self.db.queryRead(query_page, tuple(args_list) )
            if rows is None:
                return 'Internal db error page obtain', HTTPStatus.INTERNAL_SERVER_ERROR

            # Read last file for the last date processed
            now = self.chron.now()

            ls = list()
            for row in rows:
                record = {}

                kind = int(row[2])
                end = row[4]

                record['id'] = int(row[0])
                record['amount'] = float(row[1])
                record['kind'] = kind
                record['start'] = row[3].strftime('%d/%m/%y %H:%M:%S')
                record['end'] = end.strftime('%d/%m/%y %H:%M:%S')

                record['abbr'] = row[5]
                record['fixed'] = bool(row[6])
                record['maturity'] = int(row[7])
                record['apr'] = float(row[8])
                payed = bool(row[9])
                record['stake_id'] = int(row[10])

                status = TransactionStatus.Aborted
                if now < end:
                    status = TransactionStatus.Pending
                else:
                    if kind == TransactionKind.Reward:
                        status = TransactionStatus.Accrued
                    else:    
                        status = TransactionStatus.Completed

                    if kind == TransactionKind.Payment:
                        if not payed:
                            status = TransactionStatus.WaitingPayment
                        else:
                            status = TransactionStatus.Paid
                record['status'] = status
                ls.append(record)

            result = { 'count' : allCount,
                'pages' :math.ceil(allCount / a.limit),
                'array': ls }

            return result, HTTPStatus.OK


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

configLogging('users', is_dev)
logging.info(f'User Panel {VERSION} ====================================================')
logging.info(f'Current working directory is:{Tools.currentDir()}')
# Create server
userPanel = PanelUser( 'users', config, is_dev )

port = 'portDebug' if Tools.isDebug() else 'port'
print("User panel running...")

# Expose self.app to global variable app to be userful for WSGI
app =  userPanel.app

module =  'panel_user' if config.getboolean('Main', 'WSGI') else None
userPanel.run(config['UserPanel']['ip'], config['UserPanel'][port], module, int(config['Processor']['flexibleMatureDays']) )