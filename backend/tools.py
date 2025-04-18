import sys
import os
import logging
from defs import *
from datetime import date, datetime, timedelta
import random

from calendar import monthrange
from dateutil.relativedelta import relativedelta

import cProfile, pstats, io
import traceback
import hashlib

import gzip
import shutil

BG_DATE_TIME_FORMAT = '%H:%M:%S %d.%m.%y'
UTC_DATE_TIME_FORMAT = '%d/%m/%y %H:%M:%S'

def LINE():
    return sys._getframe(1).f_lineno

class Tools:

    def currentDir()->str:
        return os.path.dirname(os.path.realpath(__file__))

    def getParentDir()->str:
        return os.path.dirname(Tools.currentDir())

    def addParentPath():
        sys.path.append(Tools.getParentDir())

    def addChildDir(dir:str):
        sys.path.append(f'{Tools.getParentDir()}/{dir}' )
    
    def workingDir()->str:
        return os.getcwd()


    # read all content of the specified text file
    def fileReadAll(path:str)->str:
        try:
            file = open( path, 'r')
            content = file.read()
            file.close()
        except Exception as e:
            print( f'Error reading file {path}.{e}')
            return ''
        else:
            return content

    # Is started from systemd
    def isSystemd():
        return 'INVOCATION_ID' in os.environ

    def isDebug()-> bool:
        """Return if the debugger is currently active"""
        return hasattr(sys, 'gettrace') and sys.gettrace() is not None

    def calculateTimePeriod(now:datetime, period:str, offset:int)->datetime:
        ''' 
        Calcualtes period back in time from now in specified offset
        Period can be one of: 'day', 'week', 'month' and 'year'
        returns two datetimes as tuple (start of the period, end of the period)
        For example: Tools.calculateTimePeriod( datetime(day=2, year=2024), 'year', 1) will return
        ( datetime(day=2, year=2023), datetime(day=2, year=2024))
        '''

        start = now
        end = now

        if 'day' == period :
            start = now - timedelta(days=offset)
            end = start + timedelta(days=1)
        elif 'week' == period:
            week_day = now.weekday()
            start = now - timedelta(days=week_day + offset*7)
            end = start + timedelta(days=7)
        elif 'month' == period:
            d = now - relativedelta(months=offset)
            start = datetime( day = 1, month = d.month, year=d.year,
                            hour= now.hour, minute=now.minute, second=now.second, microsecond=now.microsecond )
            (daystart, dayend) = monthrange(d.year, d.month)
            end = datetime( day = dayend, month = d.month, year=d.year, 
                            hour= now.hour, minute=now.minute, second=now.second, microsecond=now.microsecond )
        elif 'year' == period:
            start = datetime( day = 1, month = 1, year=now.year,
                hour= now.hour, minute=now.minute, second=now.second, microsecond=now.microsecond )
            start -= relativedelta(years=offset)
            end = start + relativedelta(years=1)
        else:
            return (None, None)

        return (start, end)

    def readFile(path:str)->str:
        if os.path.isfile(path):
            try:
                with open(path, 'r') as file:
                    return str(file.read())
            except Exception as e:
                logging.error(f'Opening file "{path}". Exception: {e}')

        return None

    def writeFile(path:str, data:str)->bool:
        try:
            with open(path, 'w') as file:
                file.write(data)
                return True
        except Exception as e:
            logging.error(f'Writing file "{path}". Exception: {e}')
            return False
        return False
    
    def createDir(name:str)->bool:
        if not os.path.isdir(name):
            os.mkdir(name)
            if not os.path.isdir(name):
                return False
            else:
                return True
        return True

    def compress(path:str, removeSrc:bool = False)->bool:
        with open(path, 'rb') as f_in:
            with open(f'{path}.gz', 'wb') as f_out:
                with gzip.GzipFile(path, 'wb', fileobj=f_out) as f_out:
                    shutil.copyfileobj(f_in, f_out)
                    if removeSrc:
                        os.remove(path)
                    return True
        return False

    def decompress(path:str, removeSrc:bool = False)->bool:
        with gzip.open('file.txt.gz', 'rb') as f_in:
            with open('file.txt', 'wb') as f_out:
                shutil.copyfileobj(f_in, f_out)
                if removeSrc:
                    os.remove(path)
                return True
        return False


    def sha256(string:str):
        sha256 = hashlib.sha256()
        sha256.update(string.encode())
        return sha256.hexdigest()
    
    def md5(string:str):
        result = hashlib.md5(string.encode())
        return result.hexdigest()
    
    
    def generatePassword(count:int = 16, isSmall:bool = True, isNumbers:bool = True, isSpecial:bool = True):
        tableCaps = 'QWERTYUIOPASDFGHJKLZXCVBNM'
        tableSmall = 'qwertyuiopasdfghjklzxcvbnm'
        tableNumbers = '1234567890'
        tableSpecial = '!@#$%&*'

        random.seed(datetime.now().microsecond)

        table = tableCaps

        if isSmall:
            table += tableSmall

        if isNumbers:
            table += tableNumbers

        if isSpecial:
            table += tableSpecial

        password = ''
        for i in range(0, count):
            symbol = random.choice(table)
            password += symbol
        return password

    def dtStrBg(dt:datetime)->str:
        return dt.strftime(BG_DATE_TIME_FORMAT)

    def dtStrUTC(dt:datetime)->str:
        return dt.strftime(UTC_DATE_TIME_FORMAT)


class CustomFormatter(logging.Formatter):
    grey = "\x1b[38;20m"
    yellow = "\x1b[33;20m"
    red = "\x1b[31;20m"
    bold_red = "\x1b[31;1m"
    reset = "\x1b[0m"
    format = "%(asctime)s - %(name)s - %(levelname)s - %(message)s (%(filename)s:%(lineno)d)"

    FORMATS = {
        logging.DEBUG: grey + format + reset,
        logging.INFO: grey + format + reset,
        logging.WARNING: yellow + format + reset,
        logging.ERROR: red + format + reset,
        logging.CRITICAL: bold_red + format + reset
    }

    def format(self, record):
        log_fmt = self.FORMATS.get(record.levelno)
        formatter = logging.Formatter(log_fmt)
        return formatter.format(record)


def configLogging(name:str, is_dev:bool):

        # Generate path to the log file
        logPath = f'{LOG_DIR}/{name}_{datetime.now().strftime(LOG_DATE_TIME_FORMAT)}.log'
        print(f'Log file:{logPath}')


        # Clear log if in dev mode
        if is_dev and os.path.exists(logPath):
            os.remove(logPath)

        # Init logging
        streamHandler = logging.StreamHandler()
        streamHandler.setFormatter(CustomFormatter())
        logging.basicConfig(level=logging.DEBUG,
                            format='[%(asctime)s]%(levelname)s:%(message)s',
                            handlers=[
                                logging.FileHandler(logPath),
                                streamHandler
                            ])

'''
def profile(func):
    #'' Decorator for profiling (cProfile)''
    def inner(*args, **kwargs):
        p = cProfile.Profile()
        p.enable()
        r = func(*args, **kwargs)
        p.disable()
        s = io.StringIO()
        sortby = 'cumulative'
        ps = pstats.Stats(p, stream=s).sort_stats(sortby)
        ps.print_stats()
        print(s.getvalue())
        return r
'''


def profile(fnc):
    '''A decorator that uses cProfile to profile a function'''
    def inner(*args, **kwargs):
        pr = cProfile.Profile()
        pr.enable()
        retval = fnc(*args, **kwargs)
        pr.disable()
        s = io.StringIO()
        sortby = 'cumulative'
        ps = pstats.Stats(pr, stream=s).sort_stats(sortby)
        ps.print_stats()
        print(s.getvalue())
        return retval

    return inner


def backtrace(fnc):
    '''A decorator that uses cProfile to profile a function'''
    def inner(*args, **kwargs):
        retval = None
        try:
            retval = fnc(*args, **kwargs)
        except Exception as e:
            call_stack = traceback.format_exc()
            logging.error(f'*** Fatal exception: {call_stack}')
        return retval

    return inner

