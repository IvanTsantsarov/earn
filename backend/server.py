from flask import Flask, request, send_from_directory, render_template, Response
from http import HTTPStatus
from flask_restx import Api
from flask_cors import CORS
from db import DataBase
from client import Client
from user import User
import json
import logging
from tools import *
from datetime import datetime, timedelta
from defs import *
import jwt
import re
import base64
import threading
import time
import math
from coin import Coin
from chronos import Chronos
from configparser import ConfigParser
import subprocess
from transaction import *

app = None

SESSION_DURATION = timedelta(hours=2)
SQL_MAX_RESULT_ROWS=500

SERVER_DT_FORMAT = '%d.%m.%y %H:%M:%S'
REFRESH_THREAD_SECONDS = 600

# FLOOD PROTECTION
SESSION_TIMEOUT = 20*60

FP_SECONDS_INTERVAL = 2
FP_ATTEMPTS_COUNT = 5
FP_ATTEMPTS_TIMEOUT = 10
MAX_FP_RECORDS_COUNT = 200

class Server:

    def __init__(self, name:str, config:ConfigParser, is_dev:bool ):
        self.name = name
        self.secret = config['Client']['key']
        self.is_dev = is_dev
        self.flexible_mature_days = 1

        # speedup simulation mode
        speedup = config.getboolean( 'Processor', 'speedup' )

        if speedup:
            print( 'Speedup is ON!')

        self.deltaRefresh = timedelta(seconds=180)

        self.chron = Chronos( config )

        # Create data base
        db = DataBase( address = config['DB']['ip'],
                port = config['DB']['port'],
                user = config['DB']['user'],
                password = config['DB']['pass'],
                chron = self.chron )

        if not db.connect('earn'):
            logging.error("Fatal error connecting DB!")
            return
        else:
            logging.info("Backend DB connected.")

        # Create client
        client = Client( config.getboolean('Client','available'), 
                        config['Client']['ep'], 
                        config['Client']['port'], 
                        config['Client']['key'], 
                        config.getboolean('Client','canWithdraw') )



        # user id in the data base - playing a role of the owner of the staking wallets
        earn_id = int(config['Users']['earn'])
        earn_token = client.getToken(earn_id)
        earn_mail = config['Users']['earn_mail']
        self.earn_user = User(earn_id, '', '', earn_token, earn_mail, False)

        # Sessions dict
        self.sessions = {}

        #Init Flask
        self.app = Flask(__name__)
        self.api = Api(self.app)

        # if not Tools.isDebug():
        #CORS(self.app)

        self.db = db
        self.client = client
        self.addRoutes()

        self.refreshCoinsInfo()

        self.requests = {} # flood protection
        
        if not self.createRates():
            logging.error('********* Can not obtain coin/currency rates!')
            # exit()

        self.threading_lock = threading.Lock() # for rereading global data

        # new thread for refreshing the data
        threading.Thread(target=self.refreshThread, daemon=True).start()

        # Creating log directory
        if not Tools.createDir(LOG_DIR):
            print('*** Cannot create log directory! Aborting...')
            return -1

        print(f'Using Python {sys.version}')
    
    def run(self, host, port, module = None, flexibleMatureDays = 1, debug=False):

        # Config CORS
        # configCORS = {r"/*": {"origins": f"http://{host}:{port}"}}
        configCORS = {r"/*": {"origins": f"http://localhost:3000"}}

        if Tools.isDebug():
            CORS(self.app, supports_credentials=True, resources=configCORS, origins="http://127.0.0.1:3000", allow_headers=["Content-Type", "Authorization", "X-Requested-With", "name"])
        else:
            CORS(self.app, resources=configCORS )

        logging.info(f'CORS is configured as: {configCORS}')

        self.flexible_mature_days = flexibleMatureDays
        logging.info(f'Flexible mature days:{self.flexible_mature_days}')
        if self.flexible_mature_days < 1:
            logging.warning('**** Flexible mature days is less then 1!')

        if Tools.isDebug() or not module:
            logging.info(f'### Embedded WSGI will be used. Working dir is:{Tools.workingDir()}')
            #app.run(host=host, port=port, debug=debug, ssl_context='adhoc') -- https enabled, when is not behind the proxy
            logging.info( f'Server listening on {host}:{port}...')
            self.app.run(host=host, port=port, debug=debug )
        else:
            """Starts Gunicorn as an external process."""
            logging.info(f'### Gunicorn will be used. Working dir is:{Tools.workingDir()}')
            cmd = [
                "gunicorn",
                "-w", "4",  # Number of workers
                "-b", f"{host}:{port}",  # Bind to all IPs on port 5000
                f"{module}:app"  # Import app from this file
            ]
            try:
                subprocess.run(args=cmd)
            except Exception as e:
                logging.error('*** Please, install WSGI "gunicorn"! ***')
                logging.error(f'Exception:{e}')

    def getRemoteAddress(self):
        return request.remote_addr

    def refreshCoinsInfo(self):
        ''' Gather all coins from the DB'''
        # logging.debug('Refreshing coins info from DB...')
        self.coins = Coin.makeDict(self.db, False)

    def coinById(self,id:int)->Coin:
        for key in self.coins:
            coin = self.coins[key]
            if id == coin.id:
                return coin
        return None
    
    class CurrencyRate:
        rate:float = -1.0
        last:datetime


    # Create clear self.ratio cache depending on balance 
    # ( available coins ) from 3th party partner
    def createRates(self)->bool:
        logging.info('Creating crypto/fiat rates...')

        # 3 component tuple ratio: ratio, time of last update and available flag
        self.rates = {} 

        fiats = self.client.getBalanceFiat(self.earn_user.changex_token)
        if fiats is None:
            logging.error('Failed to get fiat balance.')
            return False

        cryptos = self.client.getBalanceCrypto(self.earn_user.changex_token)
        if cryptos is None:
            logging.error('Failed to get crypto balance.')
            return False

        for crypto in cryptos:
            cryptoName = crypto['currency']['symbol']
            self.rates[cryptoName] = {}
            for fiat in fiats:
                fiatName = fiat['currency']['symbol']
                self.rates[cryptoName][fiatName] = (-1.0, None, True)

        logging.info('Crypto/fiat rates created.')
        return True

    # Convert given amount of specified crypto by abbriviation
    # if ratio in self.rates are too old or missing, request 
    # 3th party server for a new ratio
    # returns tuple (float, bool)
    def convert(self, amount:float, crypto:str, user:User )->tuple[float, bool]:
        ''' Converts amount of crypto to user`s favorit currency'''
        try:
            # read ratio
            (ratio, dt, available) = self.rates[crypto][user.currency]
        except Exception as e:
            # if crtypto pair is missing - mark it as unavailable to stop repeating error
            if crypto not in self.rates:
                self.rates[crypto] = {}
            self.rates[crypto][user.currency] = (0, datetime.now(), False)
            logging.error(f'*** Missing crypto pair: {crypto}->{user.currency}')
            return (0.0, False)

        try:
            if available and ( ratio < 0.0 or (dt + self.deltaRefresh) < datetime.now() ):
                # cache it
                ratio = self.client.convertCurrency( 1.0, crypto, user.currency)
                self.rates[crypto][user.currency] = (ratio, datetime.now(), True)
            return (amount * ratio, True)
        except Exception as e:
            # mark this ratio as not available and to not check it again
            self.rates[crypto][user.currency] = (0, datetime.now(), False)
            logging.error(f'*** Convert crypto pair: {crypto}->{user.currency}:{e}')
            return (0.0, False)

    def error(self, msg:str):
        return json.dumps({'Error': f'{msg}'})

    def date2str(dt:datetime)->str:
            return dt.strftime('%d/%m/%y %H:%M:%S')

    # Verify sha256 signature from iframe data and signature
    def handshake(self, data:str, signature:str):
        try:
            food = data.encode() + self.secret.encode()
            sha256 = hashlib.sha256()
            sha256.update(food)
            result = sha256.hexdigest()
            if signature != result:
                return None

            jsonObj = base64.b64decode(data)
            return json.loads(jsonObj)

        except Exception as e:
            logging.error(f'{__file__}:{__name__}:{LINE()}:{e}')
            return None

    def floodProtect(self)->bool:
        class RequestData:
            def __init__(self, tm:datetime, attempts:int = 0):
                self.time = tm
                self.attempts = attempts

        ''' Protect from requests flooding'''
        now = datetime.now()

        # Sanitize requests older then SESSION_TIMEOUT requests
        cleanKeys = list()
        for key in self.requests:
            r = self.requests[key]
            delta:timedelta = now - r.time
            if delta.total_seconds() > SESSION_TIMEOUT:
                cleanKeys.append(key)
            elif delta.total_seconds() > FP_ATTEMPTS_TIMEOUT:
                r.attempts = 0

        #clean gathered keys
        for key in cleanKeys:
            self.requests.pop(key)

        # check for existing address
        if request.remote_addr in self.requests:
            r = self.requests[request.remote_addr]
            delta:timedelta = now - r.time

            # increment attempts
            r.attempts += 1
            r.time = now

            # if time distance between last request is below specified interval
            # mark this request as flood attempt
            if delta.total_seconds() < FP_SECONDS_INTERVAL:
                return False

            # if too many attempts - return false
            if r.attempts > FP_ATTEMPTS_COUNT:
                return False
        else:
            # add new request
            self.requests[request.remote_addr] = RequestData(now)

        # Not too many requests recorded - it's fine
        if len(self.requests) < MAX_FP_RECORDS_COUNT:
            return True

        # Too many requests recorded - clear the oldest
        oldest = now
        oldestKey = None
        for key in self.requests:
            if None == oldestKey:
                oldestKey = key
            else:
                r = self.requests[key]
                if r.time > oldest:
                    oldest = r.time
                    oldestKey = key

        self.requests.pop(oldestKey)

        return True

    def refreshThread(self):
        ''' Stop all threads from requests and reread server data'''
        while True:
            time.sleep(REFRESH_THREAD_SECONDS)
            with self.threading_lock:
                self.refreshCoinsInfo()
                # self.refreshRates()

    def getCoinBalance(self, user:User, coin:Coin):
        '''Get user balance on specified crypto coin'''
        balances = self.client.getBalanceCrypto(user.changex_token)
        if None == balances:
            return None

        # find propper balance
        balance = None
        for b in balances:
            if b['currency']['symbol'] == coin.abbr:
                balance = b['availableBalance']
                break
        if balance is None:
            logging.error(f'{__file__}:{__name__}:{LINE()}: Coin ({coin.abbr}) is missing in 3th party db.')
            return None

        return float(balance)
    
    # Get balance of the wallet (Earn functional user)
    def getWalletCoinBalance(self, coin:Coin):
        return self.getCoinBalance(user= self.earn_user, coin= coin)

    def checkArgs(args:list[str]):
        ''' Check for specified list (args:list[]) of arguments and returs bool and a return string. '''

        for arg in args:
            if not arg in request.args:
                return False, json.dumps({'Error':f"No '{arg}' specified in request arguments!"})
        return True, None

    def getStr(self, argName:str):

        if argName not in request.args:
            return None, None

        result = 0
        try:
            result = request.args[argName]
        except Exception as e:
            return f'Bad argument "{argName}". {e}', None
        return '', re.sub("[^A-Za-z0-9\.\-_=\@]","",result)

    def getBool(self, argName:str)->tuple[str, bool]:

        if argName not in request.args:
            return None, None

        try:
            value = request.args[argName].lower()

            if value == 'true' or value == 'false':
                return {'', value == 'true' }
            return '', bool( int(value) )
        except Exception as e:
            return f'Bad argument "{argName}". {e}', None


    def getInt(self, argName:str):
        if argName not in request.args:
            return None, None

        result = 0
        try:
            result = int( request.args[argName] )
        except Exception as e:
            return f'Bad argument "{argName}". {e}', None
        if math.isnan(result):
            return f'Value {argName} is NaN', None
        return '', result

    def getFloat(self, argName:str):
        result = 0
        
        if argName not in request.args:
            return None, None
        
        try:
            result = float( request.args[argName] )
        except Exception as e:
            return f'Bad float argument "{argName}". {e}', None
        if math.isnan(result):
            return f'Value {argName} is NaN', None

        return '', result

    def parseArgs(self, arguments: dict, exact:bool = True, verbose:bool = False ):
        # Define a local function to act as an initializer (__init__ method)
        def init(self, **kwargs):
            self.error = ""  # Initialize error field as an empty string

            # Process the arguments dict, where each key is the attribute name and value is its type
            for attr_name, attr_type in arguments.items():
                value = request.args.get(attr_name)

                if value is None:
                    if exact:
                        if verbose:
                            self.error = f"Argument {attr_name} missing."
                        else:
                            self.error = 'Argument missing'

                        return  # Stop further processing
                    value = request.args.get(attr_name)  # Fetch from request.args
                else:
                    # if value is not None:
                    try:
                        if attr_type == bool:
                            # Special handling for booleans
                            value = value.lower() in ['true', '1', 'yes']
                        else:
                            value = attr_type(value)  # Convert value to the required type
                    except (ValueError, TypeError):
                        # If an error occurs, set the error field and exit immediately
                        if verbose:
                            self.error = f"Cannot convert {attr_name} to {attr_type.__name__}"
                        else:
                            self.error = "Argument type"

                        return  # Stop further processing

                # Set the attribute, even if it is None (in case of missing argument)
                setattr(self, attr_name, value)

        # Create the class dynamically using `type()`
        new_class = type(ARGUMENTS_CLASS, (object,), {
            '__init__': init,
        })

        return new_class()
    #######################################################################################
    ### Third-party access
    #######################################################################################
    def stake(self, user:User, amount:float, currency:str)->bool:
        coin:Coin = self.coins[currency]
        isOk, result = self.client.sendCrypto(src_token=user.changex_token, 
                                            dst_email=self.earn_user.email, 
                                            amount = amount, 
                                            currency = currency, 
                                            blockchain = coin.bchain )
        
        if isOk:
            t = Transfer(status3thParty=result, coin_id= coin.id, user_src= user.id, user_dst= self.earn_user.id)
            if not self.db.createTransfer(t):
                return False

        return  isOk

    # Sending money to the client only from payment processor!
    '''
    def unstake(self, user:User, amount:float, currency:str)->bool:
        coin:Coin = self.coins[currency]
        return self.client.sendCrypto(src_token=self.ear n_user.changex_token,
                                            dst_email=user.email,
                                            amount = amount,
                                            currency = currency,
                                            blockchain = coin.bchain )
    '''
    #######################################################################################
    ### User sessions
    #######################################################################################

    # Create new session
    def sessionNew(self, user_id:int, user_email:str, addr:str, currency:str, changex_token:str, is_admin:bool):
        data = {
            "id": user_id,
            "addr": addr, 
            "email": user_email,
            'currency' : currency,
            'changex_token' : changex_token,
            "is_admin": is_admin
        }

        token = jwt.encode(data, self.secret, algorithm="HS256")
        self.sessions.update( { token: datetime.now() } )
        logging.info( f'New session: user_id:{user_id}, address:{addr}, admin:{is_admin}' )
        return token

    def sessionActive(last)->bool:
        return (last + SESSION_DURATION) > datetime.now()

    # Check if session is still valid and if it is
    # update it with a current datetime
    def sessionCheck(self, remove=False):

        # get token from the header
        token = None
        try:
            token = request.headers['token']
        except:
            return None

        # if it is market for removal - remove it
        if remove:
            self.sessions.pop(token)
            return None

        # get last activite time
        last = None
        try:
            last = self.sessions[token]
        except Exception as e:
            return None

        # if session is still active - update it
        # and return user id
        if Server.sessionActive(last):
            self.sessions[token] = datetime.now()
            try:
                data = jwt.decode(token, self.secret, algorithms=['HS256'])
                return User( id = int(data['id']), 
                            addr = str(data['addr']), 
                            currency = str(data['currency']), 
                            changex_token = str(data['changex_token']), 
                            email = str(data['email']), 
                            is_admin = bool(data['is_admin']) )
            except Exception as e:
                logging.error(e)
                return None

        # if session is expired - remove it
        self.sessions.pop(token)
        return None

    #######################################################################################
    ## User main window (it's common request for user and admin, thats why is here)
    #@profile
    def userMain(self, user:User):
        '''
        Desc:
            When User Main window appeared this request must be sent.
        Example:
            User: http://<URL>:><PORT>/api/user/main
            Admin: http://<URL>:><PORT>/api/user/main

        Returns:
            Common data (json fields):
                1. Staking all (amount staking on this profile)
                2. Rewards all (given rewards till last compound)
                3. Rewards grow (earned from the last compound)
                4. Coins(array):
                    4.1. Coin id (int for next requests)
                    4.2. Coin abbreviation
                    4.3. Options (0/1) (0-flexible, 1-fixed, 2-both)
                    4.4. APR min value (int, %)
                    4.5. APR max value (int, %)
                    4.6. Staking (float)
                    4.7. Balance amount (float = Staking * exchange rate)
                    4.8. Rewards (float)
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
        for abbr in self.coins.keys():

            # Obtain coin
            coin = self.coins[abbr]

            # Check active staking profiles
            activeStaking = self.db.activeStakingProfiesCount(coin.id)
            if activeStaking is None:
                return 'DB error', HTTPStatus.INTERNAL_SERVER_ERROR

            # Not active staking profiles, skip the coind from showing
            if activeStaking < 1:
                continue

            # Do not add coin if there is an error converting result
            balance_value, isOk = self.convert(1, coin.abbr, user )
            if not isOk:
                continue

            profiles = self.db.queryRead( 
                'SELECT is_fixed, apr FROM profiles '
                'WHERE valid = %s AND coin_id = %s;',
                (True, coin.id,) )

            if profiles is None:
                logging.error(f'{__file__}:{__name__}:{LINE()}: Stakings DB error on user:{user.id} and coin:{coin.abbr}')
                return 'DB stakings error', HTTPStatus.INTERNAL_SERVER_ERROR

            # Skip adding coin
            if len(profiles) < 1:
                continue

            aprMin = 100
            aprMax = 0
            hasFixed = False
            hasFlexible = False

            # Gather profiles from each coin
            for profile in profiles:
                fixed = bool(profile[0])
                apr = float( profile[1])

                if fixed:
                    hasFixed = True
                else:
                    hasFlexible = True

                # Gather min and max apr
                if apr < aprMin:
                    aprMin = apr
                if apr > aprMax:
                    aprMax = apr

            options = 0
            if hasFixed and hasFlexible:
                options = 2
            elif hasFixed:
                options = 1

            # Obtain header info
            (staking, rewards, last_reward) = self.db.getUserCoinStakes(user.id, coin.id)
            if staking is None:
                return 'DB stats error', HTTPStatus.INTERNAL_SERVER_ERROR

            staking_fiat, isOk = self.convert( staking, coin.abbr, user)
            rewards_fiat, isOk = self.convert( rewards, coin.abbr, user)
            last_reward_conv, isOk = self.convert( last_reward, coin.abbr, user)
            last_rewards += last_reward_conv
            staking_all += staking_fiat
            rewards_all += rewards_fiat

            # Add coin staking row to the result
            # send also coin_id if user clicks on stake to request it with 
            array.append( { 'coin_id' : coin.id,
                            'coin_abbr':coin.abbr,
                            'options': options,
                            'apr_min' : aprMin,
                            'apr_max' : aprMax,
                            'staking' : staking,
                            'staking_value' : staking_fiat,
                            'rewards' : rewards,
                            'rewards_value' : rewards_fiat,
                            } )

        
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
    ### Routes
    #######################################################################################

    def addRoutes(self):
        ''' 
            Desc:
                Add all request from API with epcified path
            Example:
                http://<URL>:<PORT><path>?<arg0=value0>&<arg1=value1>...
            Returns:
                JSON object.
        '''
        @self.app.after_request
        def add_security_headers(response: Response):

            # Enable access in dev mode
            if self.is_dev:
                response.headers["Access-Control-Allow-Origin"] = "*";
                response.headers["Access-Control-Allow-Credentials"] = "true";
                response.headers["Access-Control-Allow-Methods"] = "GET,HEAD,OPTIONS,POST,PUT, PATCH";
                response.headers["Access-Control-Allow-Headers"] = "Origin, X-Requested-With, Content-Type, Accept, Authorization, name, pass, token";
            else:
                # Clear-Site-Data header
                # if we clear cookies - this will affect session cookies of the 3th party
                # response.headers['Clear-Site-Data'] = '"cookies", "storage", "cache"'
                response.headers['Clear-Site-Data'] = '"storage", "cache"'

                # Strict-Transport-Security header
                response.headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains'

                # Add X-Content-Type-Options header
                response.headers['X-Content-Type-Options'] = 'nosniff'

                # Permissions-Policy header
                response.headers['Permissions-Policy'] = (
                    "geolocation=(), camera=(), microphone=(), payment=(), usb=()"
                )

                # Add Cross-Origin-Resource-Policy header
                response.headers['Cross-Origin-Resource-Policy'] = 'same-origin'  # Adjust it

                # Cross-Origin-Embedder-Policy header
                response.headers['Cross-Origin-Embedder-Policy'] = 'require-corp'

                # Cross-Origin-Opener-Policy header
                response.headers['Cross-Origin-Opener-Policy'] = 'same-origin'

                # X-Permitted-Cross-Domain-Policies header
                response.headers['X-Permitted-Cross-Domain-Policies'] = 'none'

                # (Optional) Add other security headers for a more secure setup
                response.headers['Content-Security-Policy'] = (
                    "default-src 'self'; "
                    "script-src 'self'; "
                    "style-src 'self'; "
                    "img-src 'self';"
                )
                response.headers['X-Frame-Options'] = 'DENY'  # Prevent clickjacking
                response.headers['X-XSS-Protection'] = '1; mode=block'  # XSS protection (deprecated but still widely supported)
                response.headers['Referrer-Policy'] = 'no-referrer'  # Control referrer header

            return response

        @self.app.route('/docs')
        def swagger_ui():
            return render_template('swagger_ui.html')

        @self.app.route('/spec')
        def get_spec():
            return send_from_directory(self.app.root_path, 'openapi.yaml')

        #######################################################################################
        ### Debug API
        #######################################################################################
        ## Init data base
        @self.app.route('/api/dbg/init', methods=['PUT'])
        def dbgInit():
            '''
            Desc:
                Initialise data base.
            '''
            if not Tools.isDebug():
                return 'Not in debug mode!', HTTPStatus.UNAUTHORIZED

            if self.db.init(self.is_dev):
                return 'Data base initialised!', HTTPStatus.CREATED
            else:
                return 'Data base error initialising!', HTTPStatus.INTERNAL_SERVER_ERROR

        ## Init data base
        @self.app.route('/api/dbg/generate', methods=['PUT'])
        def dbgGenerate():
            '''
            Generate data base.
            '''
            if not Tools.isDebug():
                return 'Not in debug mode!', HTTPStatus.METHOD_NOT_ALLOWED

            stakes = 100
            if 'stakes' in request.args:
                stakes = int( request.args['stakes'] )

            transactions = 100
            if 'transactions' in request.args:
                transactions = int( request.args['transactions'] )

            return f'Not implemented!', HTTPStatus.NOT_IMPLEMENTED
            #return f'Data base generated with stakes={stakes}, transactions={transactions}!', HTTPStatus.CREATED

