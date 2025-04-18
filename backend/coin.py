import logging
from tools import LINE

from db import DataBase


class Coin:
    def __init__(self, id:int, abbr:str, name:str, bchain:str, min_amount:float ):
        self.id= id
        self.abbr = abbr
        self.name = name
        self.bchain = bchain
        self.min_amount = min_amount


    def makeDict(db:DataBase, byId:bool):
        rows = db.queryRead('SELECT id, abbr, name, bchain, min_amount FROM coins;')

        if not rows:
            logging.error(f'{__file__}:{__name__}:{LINE()}:Coin read from DB!')
            return {}

        coins = {}
        for row in rows:
            abbr = row[1]
            coin = Coin( int(row[0]), abbr, row[2], row[3], row[4] )
            if byId:
                id = int(row[0])
                coins[id] = coin
            else:
                abbr = str(row[1])
                coins[abbr] = coin

        return coins
