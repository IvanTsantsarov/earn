from datetime import datetime, timedelta
from config import Config
from defs import LAST_FILE, DATE_FORMAT, LOG_DATE_TIME_FORMAT
import logging
from tools import Tools
import json
import logging
import time
import os

import ntplib

SPEEDUP_INCREMENT_SECONDS = 10

LOG_DATE_TIME_FORMAT = '%d.%m.%y-%H-%M-%S'
UTC_RESPONSE_TIMEOUT = 2000
UTC_ATTEMPTS_COUNT = 10
UTC_ATTEMPTS_SLEEP = 5

# Time ticking is controled by the processor
# this shows only current time
class Chronos:
    __speedup:bool
    __accrual_hour:int
    __accrual_minute:int

    @property
    def speedup(self)->bool:
        return self.__speedup

    @property
    def accrualHour(self)->int:
        return self.__accrual_hour

    @property
    def accrualMinute(self)->int:
        return self.__accrual_minute

    def lastTime()->datetime:
        date:str = Tools.readFile(LAST_FILE)
        if date is not None:
            return datetime.strptime( date.strip(), DATE_FORMAT )
        return None

    # Save due date in the 'last' file
    def setLastTime(dt:datetime)->bool:
        return Tools.writeFile(LAST_FILE, dt.strftime(DATE_FORMAT))


    def __init__ (self, config:Config):

        self.__speedup = config.getboolean('Processor','speedup')
        self.__speedupReset = config.getboolean('Processor','speedupReset')

        # Delete last record if speed up is enabled
        if self.__speedup and self.__speedupReset and os.path.exists(LAST_FILE):
            os.remove(LAST_FILE)

        (self.__accrual_hour,self.__accrual_minute)  = Config.time(config, 'Processor','accrual' )
        self.__speedupTime = Chronos.lastTime()
        if self.__speedupTime is None:
            self.__speedupTime = datetime.now()


        # daysec = itterations * increment => itterations = daysec / increment
        # sds = itterations * delay => itterations = sds / delay
        # daysec / increment = sds / delay => 
        # delay = increment * sds / daysec
        speedupDaySeconds = int( config['Processor']['speedupDaySeconds'] )
        self.__speedupDelay = SPEEDUP_INCREMENT_SECONDS * speedupDaySeconds / (24*60*60)

        if self.__speedup:
            logging.warning(f'Time is flying with {speedupDaySeconds} seconds per day!')


    def now(self):
        if self.speedup:
            return self.__speedupTime
        return datetime.now()


    def update(self, sleep):
        if self.__speedup:
            speedupTime = self.__speedupTime + timedelta(seconds=SPEEDUP_INCREMENT_SECONDS)
            if speedupTime.day != self.__speedupTime.day:
                print(f'--->Date changed to: {speedupTime.strftime(DATE_FORMAT)}')
            self.__speedupTime = speedupTime
            time.sleep(self.__speedupDelay)
        else:
            time.sleep(sleep)


    def dateStr(self):
        return self.now().strftime(DATE_FORMAT)

    def nowStr(self):
        return self.now().strftime(LOG_DATE_TIME_FORMAT)


    def fromNow(self, days:int, is_accrual:bool = False):
        tm = self.now() if days == 0 else self.now() + timedelta(days=days)
        if not is_accrual:
            return tm
        return datetime(year=tm.year, month=tm.month, day=tm.day, hour=self.__accrual_hour, minute=self.__accrual_minute)

    # Check UTC from remote server
    def checkUTC(self, ntp_server:str="pool.ntp.org", tolerance:int = 10 )->bool:
        unixtimeRemote = None
        attempt = 0
        while attempt < UTC_ATTEMPTS_COUNT:
            try:
                client = ntplib.NTPClient()
                response = client.request(ntp_server, version=3)
                unixtimeRemote = int( response.tx_time )
                attempt = UTC_ATTEMPTS_COUNT
            except Exception as e:
                attempt += 1
                logging.error(f'{__file__}:{__name__}:Clock UTC response:{e}, attempt {attempt}')
                time.sleep(UTC_ATTEMPTS_SLEEP)
                return False

        unixtimeLocal = int( time.time() )
        deviation = unixtimeLocal - unixtimeRemote
        logging.info(f'UTC remote:{datetime.fromtimestamp(unixtimeRemote)}' )
        logging.info(f'UTC local:{datetime.fromtimestamp(unixtimeLocal)}' )
        logging.info( f'Deviation of {deviation} seconds.' )
        return tolerance > abs(deviation)




