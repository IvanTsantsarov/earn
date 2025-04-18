import http.client
import configparser
import random
import logging
from user import User
from tools import *
#from data_test import HUMAN_NAMES
import time
from defs import *
import json
import subprocess
from tools import backtrace

SCRIPTS_TIMEOUT = 5

BOTS_FILE = "backend/bots.json"
REG_IVAN =  "data=eyJ1c2VyIjp7ImlkIjo0NCwiZW1haWwiOiJpdmFudHNAeGNoYW5nZS5iZyIsImxvY2FsZSI6ImVuIiwicHJlZmVyZW5jZUN1cnJlbmN5Ijp7ImlkIjoxLCJuYW1lIjoiRXVybyIsInN5bWJvbCI6IkVVUiJ9LCJ3YWxsZXRzIjpbeyJiYWxhbmNlIjoiMC4wMDAwMDAwMCIsImF2YWlsYWJsQmFsYW5jZSI6IjAuMDAwMDAwMDAiLCJjdXJyZW5jeSI6eyJpZCI6MywibmFtZSI6IkJpdGNvaW4iLCJzeW1ib2wiOiJCVEMifX0seyJiYWxhbmNlIjoiMS4wMDAwMDAwMCIsImF2YWlsYWJsQmFsYW5jZSI6IjEuMDAwMDAwMDAiLCJjdXJyZW5jeSI6eyJpZCI6NCwibmFtZSI6IkV0aGVyZXVtIiwic3ltYm9sIjoiRVRIIn19LHsiYmFsYW5jZSI6IjAuMDAwMDAwMDAiLCJhdmFpbGFibEJhbGFuY2UiOiIwLjAwMDAwMDAwIiwiY3VycmVuY3kiOnsiaWQiOjUsIm5hbWUiOiJMaXRlY29pbiIsInN5bWJvbCI6IkxUQyJ9fSx7ImJhbGFuY2UiOiIwLjAwMDAwMDAwIiwiYXZhaWxhYmxCYWxhbmNlIjoiMC4wMDAwMDAwMCIsImN1cnJlbmN5Ijp7ImlkIjoyNywibmFtZSI6IkFyYml0cnVtIiwic3ltYm9sIjoiQVJCIn19LHsiYmFsYW5jZSI6IjAuMDAwMDAwMDAiLCJhdmFpbGFibEJhbGFuY2UiOiIwLjAwMDAwMDAwIiwiY3VycmVuY3kiOnsiaWQiOjI2LCJuYW1lIjoiQ2hhbmdlIiwic3ltYm9sIjoiQ0hBTkdFIn19XX19&signature=2a38c7d419af0fe4914a27c9568f551ad07a9adeb26889462a02d5a5b8ea40d6"

class Rnd:

    @staticmethod
    def init(s:int):random.seed(s)

    @staticmethod
    def bool()->bool: return bool(random.randint(0 ,1))

    @staticmethod
    def float(value: float)->float: return random.random() * value

    @staticmethod
    def int(valuemin: int, valuemax: int)->int: return random.randint(valuemin, valuemax)

    @staticmethod
    def index(count: int)->int: 
        if count == 1:
            return 0
        return random.randint(0, count-1)


class UserStaker:

    def __init__(self, address:str, port:int, name:str, id:int, email:str, reg:str):
        self.__address = address
        self.__port = port
        self.__name = name
        self.__id = id
        self.__email = email
        self.__token = ''
        self.__headers = ''
        self.__body = ''
        self.__reg = reg

    @property
    def name(self):
        return self.__name

    @property
    def id(self):
        return self.__id

    def __errorAsJson(self, msg:str):
        result = { 'error': msg }
        return json.dumps(result)

    def __connect(self):
        try:
            # Using HTTPS (with SSL)
            # self.conn = http.client.HTTPSConnection(f'{self.__address}:{self.__port}', timeout=29 )

            # Using HTTP (without SSL)
            self.conn = http.client.HTTPConnection(f'{self.__address}:{self.__port}', timeout=29 )
            time.sleep(2)
        except http.client.HTTPException as e:
            logging.error(f'{__file__}:{__name__}:{LINE()}:{e}')
            return False
        except Exception as e:
            logging.error(f'{__file__}:{__name__}:{LINE()}:{e}')
            return False
        return True


    def request(self, type, path)->str:
        
        self.__headers = { 'User-Agent': 'IJH UnitTest',
                    'Accept':'*/*',
                    'Connection':'keep-alive',
                    'token':self.__token }

        # Connect first
        try:
            self.__connect()
        except Exception as e:
            msg = f'On connect:{e}'
            logging.error(msg)
            return self.__errorAsJson(msg)

        # Make request
        try:
            self.conn.request(method = type,
                            url = path,
                            body = self.__body,
                            headers = self.__headers)
        except Exception as e:
            msg = f'In request:{e}'
            logging.error(msg)
            self.conn.close()
            return self.__errorAsJson(msg)

        # Try to get response
        try:
            response = self.conn.getresponse()
            self.conn.close()
            return response.read().decode()
        except http.client.ResponseNotReady as e:
            msg = f'Response not ready:{e}'
            logging.error(msg)
        except Exception as e:
            msg = f'Get response:{e}'
            logging.error(msg)

        self.conn.close()
        return None

    def get(self, path):
        return self.request('GET', path)

    def post(self, path):
        return self.request('POST', path)

    def put(self, path):
        return self.request('PUT', path)

    def login(self)->bool:
        self.__token = self.put(f'/api/user/register?{self.__reg}')
        if not self.__token:
            logging.error('*** Login')
            return False
        return True

    def main(self):
        return self.get('/api/user/main')

    def profiles(self, coin_id):
        return self.get(f'/api/user/stake/profiles?coin_id={coin_id}')

    def stake(self, profile_id:int, amount:float):
        return self.put(f'/api/user/stake?profile_id={profile_id}&amount={amount}')

    def stakes(self, coinId)->list:
        return self.get(f'/api/user/stakes?coin_id={coinId}')

    def unstake(self, stake_id:int, amount:float):
        return self.put(f'/api/user/unstake?stake_id={stake_id}&amount={amount}')

    ########################################################################
    ## Strategy - returns true if make some move, False if pass
    ########################################################################
    def strategy(self)->bool:

        # Call main screen
        result = self.main()
        if (result is None) or ('error' in result):
            logging.error( 'User Main request failed!')
            return False

        print( result ) # trash
        o = json.loads(result)

        # Choose witch coin
        coins = o['coins']
        coinsCount = len(coins)
        coinIndex = Rnd.index(coinsCount)
        coin = coins[coinIndex]
        coinAbbr = coin['coin_abbr']    
        coinId = coin['coin_id']
        logging.info(f'The choise today is {coinAbbr}.')

        coinBalance = coin['balance']
        stakingBalance = coin['staking']

        if coinBalance <= 0.0 and stakingBalance <= 0.0:
            logging.info(f'{coinAbbr} no balance nether staking balance. Skipping...')
            return False

        # Get stakes
        result = self.stakes(coinId)
        o = json.loads(result)
        stakes = o['stakes']
        stakesCount = len(stakes)

        # Get staking profiles
        result = self.profiles(coinId)
        o = json.loads(result)
        profiles = o['profiles']
        profilesCount = len(profiles)

        # User can stake if have both profiles and coins
        canStake = profilesCount and coinBalance > 0.0

        # if contain both stakes and can stake - choose randomly
        if stakesCount and canStake:
            isStaking = Rnd.bool()
        else:
            if canStake:
                isStaking = True
            else:
                if not stakesCount:
                    logging.info(f'{coinAbbr} nothing to do. Skipping...')
                    return False
                # There is some stakes, let's unstake
                isStaking = False

        # Stake or unstake depending of the upper decision
        if isStaking:
            # Choose to stake today
            logging.info(f'Staking {coinAbbr}...')
            
            # Choose stake profile
            coinId = coin['coin_id']
            profileIndex = Rnd.index(profilesCount)
            profile = profiles[profileIndex]
            profile_id = profile['id']
            min_amount = profile['min']
            stakeAmount = min_amount + Rnd.float(coinBalance - min_amount)

            # Stake
            result = self.stake(profile_id, stakeAmount)
            msg = f'Staked {stakeAmount} {coinAbbr}!'
            if result:
                logging.info(msg)
            else:
                logging.error(msg)
        else:
            # Choose to unstake today
            logging.info(f'Unstaking {coinAbbr}...')

            stakeIndex = Rnd.index(stakesCount)
            stake = stakes[stakeIndex]
            stakeId = stake['id']
            stakeAmount = stake['amount']
            unstakeAmount = Rnd.float(stakeAmount)
            result = self.unstake(stakeId, unstakeAmount)

            msg = f'Unstaked {coinAbbr} {unstakeAmount} from {stakeAmount}!'
            if result:
                logging.info(msg)
            else:
                logging.error(msg)

        return True


class StakersHut:

    __pUser = None
    __pProcessor = None
    __users = list()

    def __init__(self):

        config = configparser.ConfigParser()
        config.read(CONFIG_FILE)
        self.__address = config['UserPanel']['ip']
        if Tools.isDebug():
            self.__port = config['UserPanel']['portDebug']
        else:
            self.__port = config['UserPanel']['port']

        if os.path.exists(BOTS_FILE):
            str = Tools.fileReadAll(BOTS_FILE)
            users = json.loads(str)
            for user in users:
                if user['active']:
                    reg = user['register']
                    if not len(reg):
                        reg = REG_IVAN
                    self.__users.append( UserStaker( self.__address, self.__port, user['name'], int(user['id']), user['email'], reg) ) 
        else:
            self.__users.append( UserStaker( self.__address, self.__port, 'Ivan', config['Users']['ivan'], config['Users']['ivan_mail'] ) )

    @staticmethod
    def runProcess(path:str, timeout:int):
        # Start other_script.py as a subprocess
        process = subprocess.Popen(["python3", path])
        logging.info(f'Starting {path} with PID: {process.pid}')

        # Let the other script run for a while (e.g., 5 seconds)
        time.sleep(timeout)

        if process.poll() is None:
            logging.info(f'Process {path} is stable.')
        else:
            logging.error(f'Process {path} died.')

        return process

    @staticmethod
    def terminateProcess(process, name):
        if process:
            logging.info(f"Process {name} terminating...")
            process.terminate()  # Terminate the process
            process.wait()       # Wait for the process to terminate
            logging.info(f"Process {name} terminated!")
        else:
            logging.info(f"Process {name} not available!")

    def __del__(self):
        StakersHut.terminateProcess(self.__pUser, 'User panel')
        StakersHut.terminateProcess(self.__pProcessor, 'Processor')


    def operate(self, startUserPanel:bool, startProcessor:bool)->bool:

        if startUserPanel:
            self.__pUser = StakersHut.runProcess('backend/panel_user.py', SCRIPTS_TIMEOUT)
            if not self.__pUser:
                return False

        if startProcessor:
            self.__pProcessor = StakersHut.runProcess('backend/processor.py', SCRIPTS_TIMEOUT)
            if not self.__pProcessor:
                return False

        for user in self.__users:

            if not user.login():
                return False

        logging.info('All started!')

        usersCount = len(self.__users)

        
        while(1):
            for index in range(0, usersCount):
                user = self.__users[index]
                print( f'Playing with {user.name}')
                if not user.strategy():
                    print( f'{user.name} ({user.id}) is pass.')

            time.sleep(1)


@backtrace
def settleDown():

    configLogging('test', True)
    logging.info('Test ========================================================')

    hut = StakersHut()

    startUserPanel = Tools.isDebug()
    startProcessor = Tools.isDebug()

    if not Tools.isDebug():
        args = sys.argv[1:]
        print( 'Hint:You can add as arguments and start both "userpanel" and/or "processor".' )
        print( 'Like: python3 statker.py userpanel processor' )
        startUserPanel = 'userpanel' in args
        startProcessor = 'processor' in args

    hut.operate(startUserPanel, startProcessor)

settleDown()