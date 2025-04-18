import http.client
import json
import logging
import time
from tools import LINE, Tools
import random


CLIENT_RESPONSE_TIMEOUT = 10
CLIENT_RECONNECTIONS_MAX = 5

class Client:

    def __createHeaders(self, secret:str):
        self.headers = {"Authorization": f"Bearer {secret}",
            "Content-Type": "application/json",
            "Accept": "application/json" }

    def connect(self)->bool:
        try:
            self.conn = http.client.HTTPSConnection(f'{self.__address}:{self.__port}', timeout=CLIENT_RESPONSE_TIMEOUT )
            time.sleep(2)
        except http.client.HTTPException as e:
            logging.error(f'{__file__}:{__name__}:{LINE()}:{e}')
            return False
        except Exception as e:
            logging.error(f'{__file__}:{__name__}:{LINE()}:{e}')
            return False
        return True


    def __init__(self, available:bool, address: str, port: int, key:str, canWithdwaw:bool):

        self.__available = available
        self.__address = address
        self.__port = port

        if not available:
            logging.warning('Client disabled by the config file!')
        else:
            # changex uses very old ssl protocol
            #context = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
            #context.minimum_version = ssl.TLSVersion.TLSv1_2
            #context.maximum_version = ssl.TLSVersion.TLSv1_3
            #self.conn = http.client.HTTPSConnection(f'{address}:{port}', context=context)
            self.connect()

        # after obtaining user token - change Authorization to Bearer [token]
        # and make the other request
        self.key = key

        # Can make withdraw transactions from 3th party
        self.canWithdraw = canWithdwaw
        logging.warning(f'Withdraw is {"PERMITTED" if self.canWithdraw else "FORBIDDEN"} !')

        self.__reconnectCount = 0

        print( f'Http client on {address}:{port}.')


    @property
    def available(self):
        return self.__available

    def initBody(self):
        self.body = { "email": "ivants@xchange.io", "locale": "en" }


    def __errorAsJson(self, msg:str):
        result = { 'error': msg }
        return json.dumps(result)

    def __request(self, type: str, path: str, args:dict):
        
        if not self.available:
            return None
        
        logging.debug(f'Client request: [{type}]{path}|{args}') # trash

        def reconnect():
            self.__reconnectCount += 1
            if self.__reconnectCount > CLIENT_RECONNECTIONS_MAX:
                # If reconnecting too many times - return error
                self.__reconnectCount = 0
                return False
            logging.info(f'Reconnecting {self.__reconnectCount}...')
            result = self.connect()
            if result:
                logging.info(f'Reconnection OK.')
            else:
                logging.error(f'Reconnection failed!')

            return result


        self.initBody()

        if args:
            self.body.update(args)

        try:
            body = json.dumps(self.body)
            self.conn.request(method = type, 
                            url = path, 
                            body = body, 
                            headers = self.headers)
        except Exception as e:
            msg = f'In request:{e}'
            logging.error(msg)

            # Try to reconnect on exception
            if not reconnect():
                msg = f'Client reconnected too many times after:{e}'
                logging.error(msg)
                return self.__errorAsJson(msg)
            return self.__request(type, path, args)

        response = None
        try:
            response = self.conn.getresponse()
        except http.client.ResponseNotReady as e:
            msg = f'Responce not ready:{e}'
            logging.error(msg)
            return self.__errorAsJson(msg)
        except Exception as e:

            msg = f'Get response:{e}'
            logging.error(msg)

            # Try to reconnect on exception
            if not reconnect():
                msg = 'Client reconnected too many times.'
                logging.error(msg)
                return self.__errorAsJson(msg)
            return self.__request(type, path, args)

        if response.status == 200:
            self.__reconnectCount = 0
            return json.loads(response.read())

        msg = f'Response status:{response.status}:{response.reason}:{response.read()}'
        logging.error(msg)

        # Try to reconnect on Unauthorized (401) response status
        if 401 == response.status :
            if not reconnect():
                msg = 'Client reconnected too many times.'
                logging.error(msg)
                return self.__errorAsJson(msg)
            return self.__request(type, path, args)
        self.__reconnectCount = 0
        return self.__errorAsJson(msg)


    def __get(self, path:str, args: list = None):
        return self.__request(type ='GET', path = path, args = args)

    def __post(self, path:str, args: list = None):
        return self.__request(type = 'POST', path = path, args = args)

    def getToken(self, user_id)->str:

        if not self.available:
            return None

        self.__createHeaders(self.key)
        result = self.__post(f'/api/generate-user-access-token/{user_id}')
        if 'token' not in result:
            logging.error(f'{__file__}:{__name__}:{LINE()}:generate-user-access-token:{result}')
            return None
        return result['token']

    def getBalanceFiat(self, token):
        
        if not self.available:
            return None

        self.__createHeaders( token )
        result = self.__get(f'/api/user-accounts')
        if 'error' in result:
            logging.error(f'{__file__}:{__name__}:{LINE()}:{result}')
            return None
        return result

    def getBalanceCrypto(self, token):
        # Fake balances if withdrow is forbidden
        if not self.canWithdraw:
            curencies = ['CHANGE', 'HYDRA', 'ETH', 'USDC']
            balances = list()
            for c in curencies:
                b = {}
                b['currency'] = {} 
                b['currency']['symbol'] = c
                b['balance'] = 10000 #self.convertCurrency(10000, 'EUR', c )
                b['availableBalance'] = b['balance']
                balances.append(b)
            return balances

        self.__createHeaders( token )
        result = self.__get(f'/api/user-wallets')
        if 'error' in result:
            logging.error(f'{__file__}:{__name__}:{LINE()}:{result}')
            return None

        return result

    def exchangePairs(self)->float:
        self.__createHeaders( self.key )
        result = self.__get(f'/api/exchange-pairs' )
        return result

    def convertCurrency(self, amount:float, abbr_src:str, abbr_dst:str)->float:
        self.__createHeaders( self.key )
        args = { 'amount':str(amount), 'from_symbol':abbr_src, 'to_symbol':abbr_dst }
        result = self.__post(f'/api/processor/convert-currency', args )
        resultType = type(result)
        
        if (resultType == str) and ('error' in result):
            logging.error(f'{__file__}:{__name__}:{LINE()}:{result}')
            raise Exception(f'Raise exception in convertCurrency (error): {result}')
        if (resultType == int ) and result == 0:
            logging.error(f'{__file__}:{__name__}:{LINE()}:Missing ratio {abbr_src}->{abbr_dst}!')
            raise Exception(f'Raise exception in convertCurrency (0 ratio): {result}')

        return float(result)

    def updateCrypto( self, token:str, id:str )->tuple[bool, any]:

        if self.canWithdraw:
            ### Real update
            self.__createHeaders( token )
            result = self.__get(f'/api/user-wallet-transactions/{id}' )
            if 'error' in result:
                msg = f'{__file__}:{__name__}:{LINE()}:{result}'
                logging.error(f'{__file__}:{__name__}:{LINE()}:{msg}')
                return False, result
        else:
            ### Fake update
            match(random.randrange(0, 6)):
                case 0: status = 'unconfirmed'
                case 1: status = 'pending'
                case 2: status = 'approved'
                case 3: status = 'rejected'
                case 4: status = 'denied'
                case 5: status = 'processing'
                case 6: status = 'completed'

            strAmmount = str(123.456)

            result = {
                "transactionNumber": id,
                "address": "NoWidrowsAllowedFakeAddress123456789" ,
                "fees": "0",
                "amount": strAmmount,
                "netAmount": strAmmount,
                "primeFiatAmount": strAmmount,
                "primeCryptoAmount": strAmmount,
                "type": "withdrawal",
                "status": status,
            }

        return True, json.dumps(result)


    def sendCrypto( self, src_token:str, dst_email:str, amount:float, currency:str, blockchain:str )->tuple[bool, any]:
        result = None

        if self.canWithdraw:
            if not self.available:
                return False, {'error':'Client disabled by config file!'}

            ##### Real transfer
            self.__createHeaders( src_token )
            args = { 'currency': currency, 'blockchain': blockchain, 'type': 'withdrawal', 'amount': f'{amount:.12f}', 'email': dst_email }
            result = self.__post(f'/api/user-wallet-transactions', args )
            if 'error' in result:
                msg = f'{__file__}:{__name__}:{LINE()}:{result}'
                logging.error(f'{__file__}:{__name__}:{LINE()}:{msg}')
                return False, result
            logging.info(f'$$$ Real crypto sent: {amount} {currency} to {dst_email} {result["transactionNumber"]}.')
        else:
            ##### Fake transfer
            strAmmount = str(amount)
            result = {
                "transactionNumber": Tools.generatePassword(8, False, True, False),
                "address": Tools.generatePassword(34, True, True, False) ,
                "fees": "0",
                "amount": strAmmount,
                "netAmount": strAmmount,
                "primeFiatAmount": strAmmount,
                "primeCryptoAmount": strAmmount,
                "type": "withdrawal",
                "status": "processing",
            }
            logging.info(f'$$$ Fake crypto sent: {amount} {currency} to {dst_email}.')

        return True, json.dumps(result)
