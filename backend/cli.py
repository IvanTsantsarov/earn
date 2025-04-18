#import hashlib
from chronos import *
from db import *
from tools import *
from client import *
import sys
from defs import Blockchains
from colorama import Fore, Back, Style


db:DataBase = None
client:Client = None
earn_token:str = None

def printError(msg):
    print( Fore.RED + msg + Fore.WHITE)

def printQuestion(msg):
    print( Fore.BLUE + msg + Fore.WHITE)

def printMajor(msg):
    print( Fore.GREEN + msg + Fore.WHITE)


def printHelp():
    print('Arguments:')
    print('admin add <name> <password>: Add admin with specified name and password. If password is missing it will be generated.')
    print('admin rwd <name> <password>: Change admin paswword')
    print('admin ls: List all admins')
    print('db init: Initialize DB with init.sql (init.sql in dev mode) and create profiles from "profiles.json".')
    print('db export: Exports all data base into file.')
    print('wallet balance [email]: Show Earn wallet ballance json. If email is present - return user`s balance')
    print('wallet send <amount> <coin abbr> <receiving user email> : Send money from Earn wallet to user`s wallet.')
    print('wallet coins : List supported coins.')

def loadDB():
    global db
    # Create data base
    if not db:
        db = DataBase( address = config['DB']['ip'],
                port = config['DB']['port'],
                user = config['DB']['user'],
                password = config['DB']['pass'],
                chron = chron )
        if not db.connect('earn'):
            printError("Error connecting DB!")
            exit()
    print("DB connected.")

def loadClient():
    global client
    global earn_token
    # Create client
    client = Client(config.getboolean('Client','available'),  
                    config['Client']['ep'], 
                    config['Client']['port'], 
                    config['Client']['key'], 
                    config.getboolean('Client','canWithdraw') )
    
    earn_id = int(config['Users']['earn'])
    earn_token = client.getToken(earn_id)
    if not earn_token:
        printError('Fatal:Earn token failed!')
        exit()

def getUsers():

    loadDB()

    usersList = db.getUsers()
    if not usersList:
        return None

    users = {}
    for user in usersList:
        users[user['email']] = user['id']

    return users

def confirm(msg):
    printQuestion(f'{msg}. Type "yes" to confirm and press Enter...')
    phrase = input()
    if phrase != 'yes':
        printError( f'You type wrong answer "{phrase}" and operation is aborted!')
        exit()


args = sys.argv[1:]
argslen = len(args)

if 'help' in args or not argslen:
    printHelp()
    exit()

# Creating log directory
if not Tools.createDir(LOG_DIR):
    printError('Cannot create log directory. Aborting...')
    exit()

# Creating export directory
if not Tools.createDir(EXPORT_DIR):
    printError('Cannot create export directory!')

print(f'**********************************************')
print(f'Earn CLI {VERSION}')
print(f'**********************************************')

# Load config
config = Config.open()
if config is None:
    print("Error config file! Bye!")
    exit()

# in dev or production mode
is_dev = config.getboolean('Main','dev')

chron = Chronos(config)

#db.export("baihui") # trash
#return  # trash

arg = args[0]

if argslen > 1: arg1 = args[1]
if argslen > 2: arg2 = args[2]
if argslen > 3: arg3 = args[3]

try:
    ####################################################################
    ## Admin
    if arg == 'admin':
        if arg1 == 'add': #################### add
            password = arg3 if argslen > 3 else ''
            loadDB()
            db.adminAdd(arg2, password )
        elif arg1 == 'pwd': #################### pwd
            password = arg3 if argslen > 3 else ''
            loadDB()
            db.adminPwd(arg2, password)
        elif arg1 == 'ls': #################### ls
            loadDB()
            ls = db.adminList()
            if ls is None:
                printError( "Error obtaining admis list!" )
            c = 1
            for a in ls:
                print(f'{c} {a}')
                c += 1
        else:
            printError(f'Unknown sub param {arg1}')
    ####################################################################
    ## DB
    elif arg == 'db':
        if arg1 == 'init': #################### init
            confirm(f'Do you want reset DB? This will erase all the data?')
            loadDB()
            if db.init(is_dev):
                print('DB initialised!')
            else:
                print('*** DB init error!')
        elif arg1 == 'export': #################### export
            name = datetime.now().strftime(LOG_DATE_TIME_FORMAT)
            loadDB()
            db.exportTables(name, True)
        else:
            printError(f'Unknown sub argument {arg1}')

    ####################################################################
    ## Wallet
    elif arg == 'wallet':
        if arg1 == 'balance': #################### balance
            loadClient()

            token = None
            if len(args) == 2:
                token = earn_token
            else:
                email = arg2
                users = getUsers()
                if email not in users:
                    print(f'Error: missing user with mail:{email}')
                    exit()

                token = client.getToken(users[email])
                if not token:
                    print(f'Error: obtaining user token with mail:{email}')

            json_data = client.getBalanceCrypto(token)
            if json_data is None:
                print('Error getting balance!')
                exit()
            json_formatted_str = json.dumps(json_data, indent=2)
            print( json_formatted_str )
        elif arg1 == 'send': #################### send
            email = None
            amount = None
            abbr = None
            bc = None

            if arg2.find('@') >= 0:
                email = arg2
                amount = float(arg3)
                abbr = args[4].upper()
            else:
                amount = float(arg2)
                abbr = arg3.upper()
                email = args[4]

            confirm(f'Do you want to SEND "{amount} {abbr}" to "{email}"?')

            if abbr not in Blockchains:
                printError( f'"{abbr}" not supported!')
                exit()

            bcList = Blockchains[abbr]
            if len(bcList) > 1:
                networks = ",".join(str(network) for network in bcList)
                printMajor(f'Choose the blockchain: {networks}?')
                network = input().upper()
                if network not in bcList:
                    printError(f'"{network}" not in list!')
                    exit()
            else:
                network = bcList[0]

            loadClient()

            printMajor( f'Ok, sending "{amount} {abbr}" on "{network}" blockchain to "{email}"!')

            isOk, result = client.sendCrypto(src_token=earn_token, dst_email=email, amount=amount, currency=abbr, blockchain=network )
            if not isOk:
                printError(f'Error sending money:{result}')
                exit()

            printMajor(f'Sent!:{result}')

        elif arg1 == 'coins': #################### coins
            for key in Blockchains.keys():
                ls = Blockchains[key]
                print(f'{key}->{",".join(str(bc) for bc in ls)}')

        else:
            printError(f'Unknown sub argument {arg1}')

    else:
        printError(f'Unknown argument {arg}')


except Exception as e:
    call_stack = traceback.format_exc()
    print(f'DB Main Exception error: {e}:\n{call_stack}')

