from defs import *
import logging
import psycopg
from tools import *
from datetime import datetime, timedelta
import json
from chronos import Chronos
import os
from config import Config
import traceback
from enum import Enum
from transaction import *


NL = '\n'
DB_DT_FORMAT = '%d/%m/%y %H:%M:%S'
DB_DATE_FORMAT = '%d.%m.%y'
DB_EXPORT_EXT = 'earntb'
DB_EXPORT_HEAD = 'Earn DB tables'
class DataBase:

    # Init data base with address, port, user name and password
    def __init__(self, address: str, port: int, user: str, password: str, chron:Chronos ):
        self.address = address
        self.port = port
        self.user = user
        self.password = password
        self.connection = None
        self.cursor = None
        self.chron = chron

    # Then connect 
    def connect(self, dbname:str)->bool:
        try:
            self.connection = psycopg.connect( 
                host = self.address, 
                port = self.port, 
                user = self.user,
                password = self.password,
                dbname = dbname )
            
            self.dbname = dbname

            self.cursor = self.connection.cursor()

            print("DB:MySQL Connected.")
        except psycopg.Error as e:
            print( e )
            return False
        return True
    
    def reconnect(self)->bool:
        if self.connection.closed:
            logging.warning(f'DB disconnected. Trying to reconnect...')
            if self.dbname is None:
                logging.error('DB Cannot reconnect when dbname is not available!')
                return False
            else:
                return self.connect(self.dbname)
        return True

    # Make a query and return tuple with json and error string.
    # if error occured json will be None
    def query(self, isModify, isCommit, cmd: str, args = None ):

        if not self.reconnect():
            return None

        try:
            with self.connection.cursor() as cursor:

                if args:
                    cursor.execute(cmd, args)
                else:
                    cursor.execute(cmd)

                if isModify and isCommit:
                    self.connection.commit()

                if cursor.description:
                    return cursor.fetchall()

        except psycopg.Error as e:
            self.connection.rollback()
            call_stack = traceback.format_exc()
            logging.error( call_stack )
            return None

        except Exception as e:
            call_stack = traceback.format_exc()
            logging.error( call_stack )
            return None

        return True


    # Print preview of the query
    def queryPreview( self, cmd: str, args = None )->str:
        try:
            '''
            # mogrify no longer supported
            with self.connection.cursor() as cursor:
                result = cursor.mogrify(cmd, args)
                return result.decode()
            '''
            return cmd % tuple(map(repr, args))

        except Exception as e:
            self.connection.rollback()
            call_stack = traceback.format_exc()
            return call_stack

        return "<No data>"


    def queryRead( self, cmd: str, args = None ):
        return self.query(isModify=False, isCommit=True, cmd=cmd, args=args );

    def queryWrite( self, cmd: str, args = None, isCommit = True ):
        return self.query(isModify=True, isCommit=isCommit, cmd=cmd, args=args );

    def execStr(self, isWrite:bool, cmd: str):
        return self.query(True, True, cmd)

    def execFile(self, isWrite:bool, pathToFile: str):
        cmd = Tools.fileReadAll(pathToFile)
        if not cmd:
            logging.error(f'DB error: Reading file {pathToFile}')
            return False
        return self.execStr(isWrite, cmd)

    def date2str(dt:datetime)->str:
        return dt.strftime(DB_DATE_FORMAT)

    def dt2str(dt:datetime)->str:
        return dt.strftime(DB_DT_FORMAT)

    def str2date(dt:str)->datetime:
        return datetime.strptime(dt, DB_DT_FORMAT)


    def commit(self):
        self.connection.commit()

    def rollback(self):
        self.connection.rollback()

    def getUsers(self):
        result = self.queryRead("SELECT * FROM users;")
        if None == result:
            logging.error(f'{__file__}:{__name__}:{LINE()}')
            return None

        ls = list()
        for row in result:
            ls.append({
                'id' : row[0],
                'id_ext' : row[1],
                'valid' : int(row[2]),
                'tier': row[3],
                'email': row[4]
            })

        return ls


    def getStakeInfo(self, stake_id:int, full_date = True, is_mail = False, is_pre_amount = False):

        mail_row = ""
        join_user_row = ""
        if is_mail:
            mail_row = ",u.email"
            join_user_row = "JOIN users AS u ON s.user_id = u.id"

        query_text = str( "SELECT p.id, p.is_fixed, p.redemption, p.maturity, p.penalty, p.apr, p.min_amount, "
                    "s.amount, s.pre_amount, s.date_start, s.date_mat, s.reward_all, s.reward_last, s.active, s.user_id, "
                    "c.id, c.abbr "
                    f"{mail_row} "
                    "FROM profiles AS p "
                    "JOIN stakes AS s ON s.profile_id = p.id "
                    "JOIN coins AS c ON p.coin_id = c.id "
                    f"{join_user_row} "
                    "WHERE s.id = %s;")

        result = self.queryRead(query_text, (stake_id,) )

        if None == result:
            logging.error(f'{__file__}:{__name__}:{LINE()}')
            return None

        if len(result) < 1:
            return ''
        
        row = result[0]

        result_email = ''
        if is_mail:
            result_email = row[17]

        if full_date:
            dateStart = DataBase.dt2str(row[9])
            dateMat = DataBase.dt2str(row[10])
        else:
            dateStart = DataBase.date2str(row[9])
            dateMat = DataBase.date2str(row[10])

        returnObj = {
            'profile_id': row[0],
            'fixed': row[1],
            'redemption': row[2],
            'maturity':row[3],
            'penalty': row[4],
            'apr' : row[5],
            'min' : row[6],
            'amount': row[7],
            'pre_amount': row[8],
            'date_start': dateStart,
            'date_mat': dateMat,
            'reward_all': row[11],
            'reward_last': row[12],
            'active' : row[13],
            'user_id' : row[14],
            'coin_id' : row[15],
            'coin_abbr' : row[16],
            'email' : result_email
        }

        if not is_pre_amount:
            returnObj['amount'] = float(returnObj['amount']) + float(returnObj['pre_amount'])
            del returnObj['pre_amount']

        return returnObj

    def activeStakingProfiesCount(self, coin_id):
        ''' Returns active staking profiles for specified coin by ID'''

        result = self.queryRead( 'SELECT COUNT(coin_id) FROM profiles '
                            'WHERE valid = true AND coin_id = %s;',
                            (coin_id,) )
        if result is None:
            logging.error(f'{__file__}:{__name__}:{LINE()}: Profiles error on coin:{coin_id}')
            return None

        return int(result[0][0])

    def getUserCoinStakes(self, user_id, coin_id):
        ''' Get couple of values of staking and rewards for specified user and coin by ID's.'''

        result = self.queryRead( 
            'SELECT SUM(s.amount), SUM(s.pre_amount) FROM stakes AS s '
            'JOIN profiles AS p ON s.profile_id = p.id '
            'WHERE s.active=true AND s.user_id = %s AND p.coin_id = %s;',
            (user_id, coin_id,) )

        if result is None:
            logging.error(f'{__file__}:{__name__}:{LINE()}: Stats error on user:{user_id} and coin:{coin_id}')
            return (None, None, None)

        staking = 0.0
        if result[0][0] is not None:
            amount = float(result[0][0])
            pre_amount = float(result[0][1])
            staking = amount + pre_amount

        result = self.queryRead( 
            'SELECT SUM(s.reward_all), SUM(s.reward_last) FROM stakes AS s '
            'JOIN profiles AS p ON s.profile_id = p.id '
            'WHERE s.user_id = %s AND p.coin_id = %s;',
            (user_id, coin_id,) )

        if result is None:
            logging.error(f'{__file__}:{__name__}:{LINE()}: Stats error on user:{user_id} and coin:{coin_id}')
            return (None, None, None)

        rewards =  0.0
        if result[0][0] is not None:
            rewards =  float(result[0][0])

        rewards_last = 0.0
        if result[0][1] is not None:
            rewards_last =  float(result[0][1])

        return (staking, rewards, rewards_last)


    def transaction( self, user_id: int, stake_id: int, type:TransactionKind, amount: float, redemption:int = 0, start:datetime = None ):

        # if Processor is speeding up (sumilation that runs faster)
        # get current time from it
        if start is None:
            start = self.chron.now()

        end = self.chron.fromNow(redemption)

        logging.debug(f'Transaction({type}): {start} -> {end}')

        return self.queryWrite('INSERT INTO transactions (user_id, stake_id, kind, amount, dt, dt_end ) VALUES( %s, %s, %s, %s, %s, %s );', 
                                (user_id, stake_id, type, amount, start, end, ), False )


    def unstake( self, stake_id:int, amount:float, pre_amount:float, reward:float, fee:float, active:bool )->bool:

        # remove amount from staking record
        result = self.queryWrite("UPDATE stakes SET "
            "active = %s, amount = amount - %s, pre_amount = pre_amount - %s, reward_all = reward_all + %s, reward_last = %s, fee_all = fee_all + %s, fee_last = %s "
            " WHERE id = %s RETURNING user_id;", 
            (active, amount, pre_amount, reward, reward, fee, fee, stake_id,), False)
        if not result:
            logging.error(f'{__file__}:{__name__}:{LINE()}')
            return False

        user_id = result[0][0]

        # Create unstaking reward
        if not self.transaction( user_id=user_id, stake_id=stake_id, type=TransactionKind.Unstake, amount=amount ):
            logging.error(f'{__file__}:{__name__}:{LINE()}')
            return False

        return True
    ########################################################################################
    # Statistics
    ########################################################################################
    # Get transactions    
    def statsTrans(self, profile_id:int, coin_id:int, now:datetime, period:str, offset:int):

        (start, end) = Tools.calculateTimePeriod(now, period, offset)

        if profile_id > 0:
            rows = self.queryRead(str('SELECT t.kind, t.amount, t.dt_end '
                        'FROM transactions AS t '
                        'JOIN stakes AS s ON t.stake_id = s.id '
                        'WHERE s.profile_id = %s AND '
                        'dt_end >= %s AND dt_end < %s;'),
                        (profile_id, start, end, ))
        else:
            rows = self.queryRead(str('SELECT t.kind, t.amount, t.dt_end '
                        'FROM transactions AS t '
                        'JOIN stakes AS s ON t.stake_id = s.id '
                        'JOIN profiles AS p ON s.profile_id = p.id '
                        'WHERE p.coin_id = %s AND '
                        'dt_end >= %s AND dt_end < %s;'),
                        (coin_id, start, end, ))

        if rows is None:
            logging.error(f'{__file__}:{__name__}:{LINE()}')
            return None

        mode = 0
        if period == 'week':
            mode = 1
        elif period == 'month':
            mode = 2
        elif period == 'year':
            mode = 3

        dt = start

        sumS = 0.0
        sumU = 0.0
        sumR = 0.0
        sumF = 0.0
        sumP = 0.0

        listS = list()
        listU = list()
        listR = list()
        listF = list()
        listP = list()
        
        ticks = list()

        # read all rows in the array
        tickStr = ''
        for row in rows:
            kind = TransactionKind(row[0])
            amount = row[1] 
            rdt = row[2]

            readyToStore = False
            if mode == 0:
                if rdt.second > dt.second:
                    tickStr = f'{rdt.hour}:{rdt.minute}:{rdt.second}'
                    readyToStore = True
            elif mode == 1 or mode == 2:
                #week or month
                if rdt.day > dt.day:
                    tickStr = dt.strftime(DATE_FORMAT)
                    readyToStore = True
            else :
                #year
                if rdt.month > dt.month:
                    tickStr = dt.strftime(DATE_FORMAT)
                    readyToStore = True


            if readyToStore:
                ticks.append ( tickStr )
                listS.append(sumS)
                listU.append(sumU)
                listR.append(sumR)
                listF.append(sumF)
                listP.append(sumP)

                sumS = 0.0
                sumU = 0.0
                sumR = 0.0
                sumF = 0.0
                sumP = 0.0
                dt = rdt

            if kind == TransactionKind.Stake:
                sumS += amount
            elif kind == TransactionKind.Unstake:
                sumU += amount
            elif kind == TransactionKind.Reward:
                sumR += amount
            elif kind == TransactionKind.Penalty:
                sumF += amount
            else:
                sumP += amount


        result = {}
        result['from'] = start.strftime(DATE_FORMAT)
        result['to'] = end.strftime(DATE_FORMAT)
        result['ticks'] = ticks
        result['s'] = listS
        result['u'] = listU
        result['r'] = listR
        result['f'] = listF
        result['p'] = listP

        return json.dumps(result)
    ########################################################################################
    # Get stakes
    def statsStakes(self, profile_id:int, coin_id:int, now:datetime, period:str, offset:int):

        (start, end) = Tools.calculateTimePeriod(now, period, offset)

        if profile_id > 0:
            rows = self.queryRead( 'SELECT staking, dt FROM stats_daily '
                                    'WHERE profile_id = %s AND dt >= %s AND dt < %s;',
                                    (profile_id, start, end, ))
        else:
            rows = self.queryRead( 'SELECT s.staking, s.dt FROM stats_daily AS s '
                                    'JOIN profiles AS p ON s.profile_id = p.id '
                                    'WHERE p.coin_id = %s AND s.dt >= %s AND s.dt < %s;',
                                    (coin_id, start, end, ))

        if rows is None:
            logging.error(f'{__file__}:{__name__}:{LINE()}')
            return None

        line = list()
        ticks = list()

        for row in rows:
            line.append( str(row[0]) )
            dt = row[1]
            ticks.append( dt.strftime(DATE_FORMAT) )

        result = {}
        result['from'] = start.strftime(DATE_FORMAT)
        result['to'] = end.strftime(DATE_FORMAT)
        result['ticks'] = ticks
        result['line'] = line

        return json.dumps(result)

    ########################################################################################
    # Crypto transfer
    def createTransfer(self, t:Transfer)->int:
        result = self.queryWrite("INSERT INTO transfers (coin_id, user_src, user_dst, id_ext, result, finished) VALUES(%s, %s, %s, %s, %s, %s) RETURNING id;", 
                                (t.coin_id, t.user_src, t.user_dst, t.id, t.result, t.isFinished(), ))
        if not result:
            return None
        return int(result[0][0])

    ########################################################################################
    # Add specific logs to database
    def logs( self, kind, msg:str, amount = 0.0, coin_id = 0, user_id = 0, stake_id = 0 )->bool:
        result = self.queryWrite( 'INSERT INTO logs (kind, amount, user_id, coin_id, stake_id, msg) '
                                    'VALUES (%s, %s, %s, %s, %s, %s);', (kind, amount, user_id, coin_id, stake_id, msg,));
        if result is None:
            logging.error(f'{__file__}:{__name__}:Writing error in DB!' )
            return False

        return True
    
    def logsError( self, msg:str, amount = 0.0, coin_id = 0, user_id = 0, stake_id = 0 )->bool:
        return self.logs(0, msg, amount, coin_id, user_id, stake_id)

    def logsWarning( self, msg:str, amount = 0.0, coin_id = 0, user_id = 0, stake_id = 0 )->bool:
        return self.logs(1, msg, amount, coin_id, user_id, stake_id)

    def logsInfo( self, msg:str, amount = 0.0, coin_id = 0, user_id = 0, stake_id = 0 )->bool:
        return self.logs(3, msg, amount, coin_id, user_id, stake_id)
    ########################################################################################
    # Export all database into file
    def exportTables(self, name:str, compress:bool = True)->bool:
        path = f'{EXPORT_DIR}/{name}.{DB_EXPORT_EXT}'
        try:
            with open(path, 'w', encoding="utf-8") as file:
                print(f'Creating export in:{path}...')

                file.write(f'{DB_EXPORT_HEAD},{VERSION}{NL}')

                # Read all public tables names
                queryStr = """SELECT tablename FROM pg_catalog.pg_tables WHERE "schemaname" = 'public';"""
                tables = self.queryRead( queryStr )
                if tables is None:
                    logging.error(f'{__file__}:{__name__}:Exporting tables')
                    return False

                # Read all public colums names
                for table in tables:
                    tableName = table[0]

                    queryStr = f""" SELECT column_name FROM information_schema.columns WHERE "table_schema" = 'public' AND "table_name" = '{tableName}'; """
                    cols = self.queryRead( queryStr )
                    if cols is None:
                        logging.error(f'{__file__}{__name__}')
                        return False

                    columns = [col[0] for col in cols]

                    queryStr = f"SELECT * FROM {tableName};"
                    rows = self.queryRead( queryStr )
                    if rows is None:
                        logging.error(f'{__file__}{__name__}')
                        return False

                    # Write table name and rows count
                    file.write(f'{tableName},{len(rows)}{NL}')

                    # Write columns names
                    colStr = ','.join(columns)
                    if file.write(colStr + NL) == 0:
                        logging.error(f'{__file__}{__name__}')
                        return False

                    # Write rows
                    for row in rows:
                        rowStr = ','.join(str(element) for element in row)
                        if file.write(rowStr + NL) == 0:
                            logging.error(f'{__file__}{__name__}')
                            return False

                print( f'Done!')
                if compress:
                    print( f'Compressing...')
                    return Tools.compress(path, True)

                return True
        except Exception as e:
            logging.error(f'Writing file "{path}". Exception: {e}')
            return False
        return False

    ########################################################################################
    # Export all database into file
    def importTables(self, path:str)->bool:

        (head, tail) = os.path.split(path)
        if tail is None:
            print( 'Error: missing file name')
            return False
        nameParts = tail.split('.')
        partsCount = len( nameParts )
        if partsCount <= 1:
            print( f'Error: missing file name extension(s).')
            return False
        suffix = nameParts[-1]

        isCompressed = False
        if partsCount <= 2:
            if suffix != DB_EXPORT_EXT:
                print( f'Error: missing file name extension (.{DB_EXPORT_EXT}).')
                return False
        elif suffix == 'gz':
            isCompressed = True
            if nameParts[-2] != DB_EXPORT_EXT:
                print( f'Error: missing file name sub extension (.{DB_EXPORT_EXT}).')
                return False
            if not Tools.decompress(path):
                print( 'Error: While decompressing the file.')
                return False
            path = path.removesuffix(f'.gz')

        try:
            class ImportStage(Enum):
                INFO = 1
                TNAME = 2
                TCOLS = 3
                TROWS = 3

            stage = ImportStage.INFO
            tableName = ''
            cols = None
            rowsCount = 0
            currentRow = 0

            with open(path, 'r', encoding="utf-8") as file:

                for line in file:
                    match(stage):
                        case ImportStage.INFO:
                            parts = line.split(',')
                            if len(parts) < 2:
                                print('Error: Missin info section in import file!')
                                return False
                            if parts[0] != DB_EXPORT_HEAD:
                                print('Error: This is not an Earm DB import file!')
                                return False
                            print(f'Importing version {parts[1]}:{path}...')
                            stage = ImportStage.TNAME
                            break
                        case ImportStage.TNAME:
                            parts = line.split(',')
                            tableName = parts[0]
                            rowsCount = int( parts[1] )
                            stage = ImportStage.TCOLS
                            break
                        case ImportStage.TCOLS:
                            cols = line
                            stage = ImportStage.TROWS
                            currentRow = 0
                            break
                        case ImportStage.TROWS:
                            queryStr = f'INSERT INTO {tableName} ({cols}) VALUES ({line});'
                            result = self.queryWrite(queryStr)
                            if result is None:
                                print(f'Error: Writing row {currentRow} into {tableName}!')
                                return False
                            currentRow += 1
                            if currentRow >= rowsCount:
                                stage = ImportStage.TNAME
                                break

                    print(f'Importing {path} done!')
                    if isCompressed:
                        os.remove(path)

        except Exception as e:
            print(f'Error: Reading file "{path}". Exception: {e}')
            return False
        return False



    ########################################################################################

    @backtrace
    def createProfiles(self, jsonStr:str)->bool:

        profiles = json.loads(jsonStr)

        rows = self.queryRead('SELECT id, abbr FROM coins;')
        if rows is None:
            logging.error(f'{__file__}:{__name__}:Reading coins from DB')

        coins = {}
        for row in rows:
            coins[row[1]] = int(row[0])

        for profile in profiles:

            abbr = profile['abbr']
            if abbr not in coins:
                logging.error(f'{__file__}:{__name__}:{abbr} is not in coins from DB. Skipping...')
                continue

            coin_id = coins[abbr]

            result = None
            if profile['fixed']:
                # FIXED
                result = self.queryWrite( 'INSERT INTO profiles '
                                        '(valid, is_fixed, coin_id, apr, '
                                        'min_amount, redemption, maturity, penalty) '
                                        'VALUES (%s, %s, %s, %s, %s, %s, %s, %s);',
                                        (profile['valid'], profile['fixed'], coin_id, profile['apr'],
                                        profile['min'], profile['redemption'], profile['maturity'], profile['penalty'],) )
            else:
                # FLEXIBLE
                result = self.queryWrite( 'UPDATE profiles SET '
                                        'valid = %s, is_fixed = %s, coin_id = %s, '
                                        'apr = %s, min_amount = %s, redemption = %s, '
                                        'maturity = %s, penalty = %s '
                                        'WHERE is_fixed = %s AND coin_id = %s;',
                                        (profile['valid'], profile['fixed'], coin_id, 
                                        profile['apr'], profile['min'], profile['redemption'], 
                                        profile['maturity'], profile['penalty'], 
                                        False, coin_id,) )

            if result is None:
                logging.error(f'{__file__}:{__name__}:Profile for {abbr}')
                return False

        return True
    
    ########################################################################################
    # Init data base
    ########################################################################################
    def init(self, is_dev)->bool:
        path = f'{Tools.currentDir()}/db/init.sql'
        if not self.execFile(True, path):
            return False
        
        if is_dev:
            result = self.queryWrite(  "INSERT INTO admins (nick, pwd) VALUES "
                    "('admin', '9af15b336e6a9619928537df30b2e6a2376569fcf9d7e773eccede65606529a0');" )
            if result is None:
                print('Error adding admin profile!')
                return False
            else:
                print('Adding admin profile: user:admin, pass:0000')

        print('Creating profiles...')
        jsonStr = Tools.fileReadAll(PROFILES_FILE)
        return self.createProfiles(jsonStr)

    ########################################################################################
    # Admin calls - Add and Rm (Remove)
    ########################################################################################

    def adminAdd(self, name:str, password:str)->bool:
        if password is None or len(password) == 0:
            password = Tools.generatePassword()

        passHash = Tools.sha256(password)
        result = self.queryWrite( 'INSERT INTO admins (nick, pwd) VALUES (%s, %s);', (name, passHash,) )
        if result is None:
            logging.error(f'{__file__}:{__name__}:Error adding admin {name}!')
            return False
        print(f'Admin "{name}" added with password:{password},{passHash}')
        return True

    def adminPwd(self, name:str, password:str)->bool:
        if password is None or len(password) == 0:
            password = Tools.generatePassword()

        passHash = Tools.sha256(password)
        result = self.queryWrite( 'UPDATE admins SET pwd=%s WHERE nick=%s;', (passHash,name, ) )
        if result is None:
            logging.error(f'{__file__}:{__name__}:Error changinf password of admin "{name}"!')
            return False
        print(f'Admin "{name}" password changed to: "{password}"!')
        return True

    def adminList(self)->list:
        result = self.queryRead( 'SELECT nick, pwd FROM admins;' )
        if result is None:
            logging.error(f'{__file__}:{__name__}:Error listing admins!')
            return None
        ls = list()
        for row in result:
            ls.append(f'{row[0]},{row[1]}')
        return ls


