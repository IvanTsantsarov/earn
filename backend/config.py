import os
import sys
import configparser

CONFIG_FILE = 'earn.conf'

class Config:

    

    def open():
        path = CONFIG_FILE
        if not os.path.isfile(path):
            print(f'Config file "{path}" not existing!. Trying parent folder...')
            parentDir = os.path.dirname(os.path.dirname(os.path.realpath(__file__)))
            path = f'{parentDir}/{CONFIG_FILE}'
            if not os.path.isfile(path):
                print(f'Config file "{path}" not existing!')
                return None

        config = configparser.ConfigParser()
        config.read(path)
        return config

    def time( config, section:str, field:str):
        tm = config[section][field]
        words = tm.strip().split(':')
        return ( int(words[0]), int(words[1]) )

    


