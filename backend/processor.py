from config import Config
from defs import *
from tools import *
import time
from datetime import datetime, timedelta
import configparser
from db import DataBase
import logging
from client import Client
import threading
from user import User
from coin import Coin
from chronos import Chronos
from transaction import *

REFRESH_PAYMENTS_SLEEP = 10
PROCESSOR_VERSION = '0.1'

class Processor:

    dueDT:datetime
    disableOperating:bool = True
    dueTimeHour:int
    dueTimeMinute:int
    isExit = False
    dbName = None
    db = None
    client = None


    def __init__(self, config:configparser):

        self.isDev = config.getboolean('Main','dev')
        self.update_transfers = config.getboolean('Processor','updateTransfers')
        logging.info(f'Processor update transfers:{self.update_transfers}')

        self.sleep = int( config['Processor']['sleep'] )
        self.flexible_mature_days = int( config['Processor']['flexibleMatureDays'] )
        (self.dueTimeHour,self.dueTimeMinute)  = Config.time(config, 'Processor','accrual' )

        self.chron = Chronos(config )

        self.db = DataBase( address= config['DB']['ip'],
                            port = config['DB']['port'],
                            user= config['DB']['user'], 
                            password= config['DB']['pass'],
                            chron= self.chron )

        self.dbName = config['DB']['name']

        # Create client
        self.client = Client( config.getboolean('Client','available'), 
                            config['Client']['ep'], 
                            config['Client']['port'], 
                            config['Client']['key'],
                            config.getboolean('Client','canWithdraw') )

        # Init earn user
        self.earn_id = int(config['Users']['earn'])

    def calculateReward(apr:float, amount:float, days:int = 1)->float:
        return apr * (1.0/36500.0) * amount * float(days)

    ############################################################################################
    ### Internal process
    ############################################################################################
    def __process(self)->bool:

        # logging.debug(f'==>Processing started.')

        isFinished = True

        result = self.db.queryRead("SELECT id, user_id FROM stakes WHERE active = True;")
        for row in result:
            stake_id = int( row[0] )
            user_id = int( row[1] )
            info = self.db.getStakeInfo(stake_id, True, True, True)
            date_mat = DataBase.str2date(info['date_mat'] )

            now = self.chron.now()

            if date_mat > now:
                # not matured (not ready to process)
                continue;

            is_fixed = bool(info['fixed'])
            if is_fixed:
                days_mat = int(info['maturity'])
            else:
                # Flexible will be from earn.conf file
                days_mat = self.flexible_mature_days

            coin_id = info['coin_id']
            redemption = int( info['redemption'])
            amount = float(info['amount'])
            pre_amount = float(info['pre_amount'])

            # Do not calculate rewards for minimum amount
            if (amount + pre_amount) < float(info['min']):
                continue

            #Calculate the reward
            reward = Processor.calculateReward( float(info['apr']), amount, float(days_mat))

            if is_fixed:
                ### FIXED
                logging.debug(f'FIXED u={user_id}, s={stake_id}, c={coin_id}, a={amount}, pa={pre_amount}, r={reward}')

                if not self.db.unstake( stake_id, amount, 0.0, reward, 0.0, False ):
                    self.db.rollback()
                    logging.error(f'Unstaking {stake_id}')
                    continue

                # Generate reward transaction
                if not self.db.transaction(user_id, stake_id, TransactionKind.Reward, reward, 0, date_mat ):
                    self.db.rollback()
                    logging.error(f'Unstaking reward transaction {stake_id}')
                    continue

                # Generate payment transaction
                if not self.db.transaction(user_id, stake_id, TransactionKind.Payment, amount + reward, redemption, date_mat ):
                    self.db.rollback()
                    logging.error(f'Unstaking reward transaction {stake_id}')
                    continue

                logging.info(f'$=> Payment transaction:{coin_id} amount:{amount} to:{user_id} on stake:{stake_id}!')

                logging.debug(f'FIXED OK')
            else:

                ### FLEXIBLE
                logging.debug(f'FLEXIBLE u={user_id}, s={stake_id}, c={coin_id}, a={amount}, pa={pre_amount}, r={reward}' )

                # Store current mature date to save it in transaction
                date_mat_current = date_mat

                # Calculate the new maturity date
                dt = date_mat + timedelta(days=days_mat)

                # Build mature date from maturity days and accrual time
                date_mat = datetime( year=dt.year, month= dt.month, day= dt.day, hour= self.chron.accrualHour, minute=self.chron.accrualMinute )

                # Rise unfinished flag and repeate the whole procedure again
                if date_mat <= now:
                    isFinished = False

                # Flexible - add reward to the staking amount
                # add pre-amount to current amount, then increment clear pre-amount
                if not self.db.queryWrite( 'UPDATE stakes SET '
                                        'amount = amount + pre_amount + %s, pre_amount = 0.0, reward_all = reward_all + %s, '
                                        'reward_last = %s, date_mat = %s WHERE id = %s;',
                                            (reward, reward, reward, date_mat, stake_id,), False):
                    self.db.rollback()
                    logging.error(f'Adding amount to flexible staking with id = {stake_id}')
                    continue

                # Generate reward transaction
                if not self.db.transaction(user_id, stake_id, TransactionKind.Reward, reward, 0, date_mat_current ):
                    self.db.rollback()
                    logging.error(f'Staking reward {stake_id}')
                    continue

                logging.debug(f'FLEXIBLE OK' )


            # commit all changes
            self.db.commit()

        # if it's not finished - call it again
        return isFinished

        # logging.debug(f'<==Processing finished.')

    ############################################################################################
    ### Update stats
    ############################################################################################
    # Sum all unpaid transations by users
    def __createDailyStats(self):
        result = self.db.queryRead('SELECT user_id, profile_id, amount FROM stakes;')
        if result is None:
            logging.error('Updating daily stats DB.')
            return False

        request = str( 'INSERT INTO stats_daily '
                '(user_id, profile_id, staking, dt) '
                ' VALUES( %s,%s,%s,%s );' )

        now = self.chron.now()

        for stats in result:
            if not self.db.queryWrite( request, (stats[0], stats[1], stats[2], now, ), True ):
                logging.error('Inserting daily stats.')
                return False

        return True


    ############################################################################################
    ### Update payments
    ############################################################################################
    # Sum all unpaid transations by users
    def __processPayments(self):
        coinsInfo = Coin.makeDict(self.db, True)

        result = self.db.queryRead('SELECT id, email FROM users;')

        if result is None:
            logging.error(f'Reading db for payment processing (users).')
            return

        # Make emails list
        emails = {}
        for row in result:
            emails[row[0]] = row[1]

        # Get current time
        now = self.chron.now()

        # Gather all unpayed transactions after now
        result = self.db.queryRead('SELECT t.id, t.user_id, t.amount, p.coin_id '
                                'FROM transactions AS t '
                                'JOIN stakes AS s ON t.stake_id = s.id '
                                'JOIN profiles AS p ON s.profile_id = p.id '
                                ' WHERE t.kind = %s AND t.payed = false AND t.dt_end <= %s;',
                                (TransactionKind.Payment, now,) )
        if result is None:
            logging.error(f'Reading db for payment processing.')
            return

        # Sum up all the transactions per user
        # first element of the list is amount, next elements are transactions id's
        users = {}
        for row in result:
            tran_id = int( row[0] )
            user_id = int( row[1] )
            amount = float( row[2] )
            coin_id = int( row[3] )

            if user_id not in users:
                users[user_id] = {}

            if coin_id not in users[user_id]:
                ls = list()
                ls.append(amount)
                ls.append(tran_id)
                users[user_id][coin_id] = ls
            else:
                coin = users[user_id][coin_id]
                coin[0] += amount
                coin.append(tran_id)

        # Pay to all unpaid users
        for user_id in users.keys():
            
            # Get destination (user email)
            if user_id not in emails:
                logging.error(f'{__file__}:{__name__}:{LINE()}:User with ID={user_id} not existing in emails DB!')
                continue;

            user_email = emails[user_id]

            coins = users[user_id]
            for coin_id in coins.keys():
                coin = coinsInfo[coin_id]
                ls = coins[coin_id]
                amount = ls[0]

                # if amount is below min amount skip this transaction
                if amount < coin.min_amount:
                    logging.warning(f'{__file__}:{__name__}:{LINE()}:User:{user_id}, coin:{coin_id}, amount:{amount} less then minimun for the transaction {coin.min_amount}. Canceling...')
                    continue

                # Send money to the user
                isOk, result = self.client.sendCrypto( src_token=self.earn.changex_token, 
                                                        dst_email=user_email, 
                                                        amount= amount, 
                                                        currency=coin.abbr, 
                                                        blockchain= coin.bchain )

                # Send money to the user
                if not isOk:
                    logging.error(f'{__file__}:{__name__}:{LINE()}:*** Paying to user:{user_email}, amount:{amount} {coin.abbr}.')
                    self.db.logsError('Paying failed', amount= amount, user_id= user_id, coin_id= coin_id )
                    continue

                # Store the transfer in the DB
                transfer = Transfer(status3thParty=result, coin_id=coin_id, user_src=self.earn.id, user_dst=user_id )
                transfer_id = self.db.createTransfer(transfer)
                if transfer_id is None:
                    logging.error(f'{__file__}:{__name__}:{LINE()}:DB error:{user_email}, amount:{amount} {coin.abbr}.')
                    self.db.logsError('Paying failed', amount= amount, user_id= user_id, coin_id= coin_id )
                    continue

                # Here the result containing information about sending status
                # and if it is not failed with response status != 200  (like 422)
                # for insufficient money in the wallet, or below minimum, or above maximum
                # it's in state pending
                logging.info(f'User paiment$:{result}')
                self.db.logsInfo( msg= f'Payment status: {result}', user_id=user_id, coin_id= coin_id )

                # Mark all transactions in the list as payed
                for i in range(1, len(ls)):
                    tran_id = ls[i]
                    if not self.db.queryWrite('UPDATE transactions SET payed = true, transfer_id=%s WHERE id = %s', (transfer_id, tran_id,)):
                        logging.error(f'****** {__file__}:{__name__}:{LINE()}:Payed money to user:{user_id}, coin:{coin_id}, amount:{amount}, but db failed!!!')
                        self.db.logsError('Writing DB failed', amount= amount, user_id= user_id, coin_id= coin_id )
                        continue

############################################################################################
## Update status of crypto transfers
    def __updateTransfers(self):

        # gather all
        rows = self.db.queryRead("SELECT id, id_ext, user_src FROM transfers WHERE finished= false;")
        if rows is None:
            logging.error(f'{__file__}:{__name__}:{LINE()}:DB failed updating transfers!')
            return

        for row in rows:
            id = int(row[0])
            id_ext = str(row[1])
            user_id = row[2]
            token = self.client.getToken(user_id)
            if token is None:
                logging.error(f'{__file__}:{__name__}:{LINE()}:Obtaining token for user:{user_id}!')
                continue
            isOk, result = self.client.updateCrypto(token, id_ext)

            if not isOk:
                logging.warning(f'{__file__}:{__name__}:{LINE()}:Crypto transaction updating failed:{id}!')
                continue

            t = Transfer(result)
            rows = self.db.queryWrite("UPDATE transfers SET finished=%s, result=%s, dt_end=CURRENT_TIMESTAMP WHERE id= %s;", (t.isFinished(), t.result, id))

############################################################################################
    def refreshThread(self):
        while True:
            if not self.db.connection:
                logging.info('Refresh Thread DB not connected. Waiting...')
            else:
                if self.update_transfers:
                    self.__updateTransfers()
                self.__processPayments()
            time.sleep(REFRESH_PAYMENTS_SLEEP)

    ############################################################################################
    ### Initialize
    def init(self, config)->bool:
        if not self.db.connect(self.dbName):
            logging.error(f'Connection to DB {self.dbName}.')
            return False
        
        # Test time with a remote clock
        syncUTC = config.getboolean( 'Processor', 'syncUTC' )
        if syncUTC and not self.chron.checkUTC():
            logging.error('**** Critical! Remote UTC check failed!')
            return False

        token = None
        if self.client.available:
            token = self.client.getToken(self.earn_id)
            if token is None:
                logging.error('**** Critical! Token to client not available!')
                return False

        self.earn = User( self.earn_id, '', '', token, config['Users']['earn_mail'], False )

        # new thread for refreshing payments
        self.threading_lock = threading.Lock() # for rereading global data
        threading.Thread(target=self.refreshThread, daemon=True).start()
        return True

    ############################################################################################
    ### Operate: main function
    ############################################################################################
    def operate(self)->bool:

        # Do not enable accumulation block rewards routine
        # if it's not started with systemd
        self.disableOperating = not Tools.isSystemd()

        # get current datetime
        now = self.chron.now()

        # Set due hour and minute
        self.dueDT = datetime( hour=self.dueTimeHour, minute=self.dueTimeMinute, day=now.day, month=now.month, year=now.year )
        logging.info(f'Due time set to:{self.dueDT}')

        # Main operational cycle
        while not self.isExit:

            now = self.chron.now()
            # logging.debug(f'{now} > {self.dueDT}')
            if now > self.dueDT:
                logging.info(f'============================= Due time ==================================')

                try:
                    # process interest and payment until it's not done
                    # if processor is not working for days
                    while not self.__process():
                        logging.info('---------------- Repeating processing, days missing! ---------------------')

                    logging.info(f'============================= Due time over ==============================')
                    self.__createDailyStats()
                except Exception as e:
                    logging.error(f'******* Crashed!: {e}')

                # Export current db after processing
                # currently is stopped because it has to be optimized for very big tables
                # and will be used manualy
                # self.db.export(self.chron.now().strftime(LOG_DATE_TIME_FORMAT), True)

                # calculate nex due time
                next = self.dueDT + timedelta(days=1)
                self.dueDT = datetime(day=next.day, month=next.month, year = next.year,
                                    hour=self.dueTimeHour, minute=self.dueTimeMinute)

                # Save due date in the 'last' file
                if not Chronos.setLastTime(self.dueDT):
                    logging.error('Chronos saving last file.')

            self.chron.update(self.sleep)
            # end cycle

        return True


    def testTransfer(self, amount:float):
        isOk, result = self.client.sendCrypto( self.earn.changex_token, 'ivants@xchange.bg', amount, "ETH", "ETH" )
        if not isOk:
            self.db.logsError(msg= result, amount= amount )
        print( f'{"Done!" if isOk else "Failed!"} Result = {result}' )


@backtrace
def processor():
    # Load config
    config = Config.open()
    if config is None:
        print("Error config file! Bye!")
        exit()

    # In dev or production mode
    is_dev = config.getboolean('Main','dev')

    configLogging('processof', is_dev)
    logging.info('Processor ====================================================')

    print(f'Processor v{PROCESSOR_VERSION} is starting in dir {Tools.currentDir()}')

    # Creating log directory
    if not Tools.createDir(LOG_DIR):
        print('ERROR! Cannot create log directory. Aborting...')
        return -1

    # Creating export directory
    if not Tools.createDir(EXPORT_DIR):
        logging.error('Cannot create export directory!')

    processor = Processor(config)

    if not processor.init(config):
        logging.error('*** Fatal initializing processor! Bye!')
        return False

    #processor.testTransfer(0.05) # trash
    #return  # trash

    processor.operate()


processor()