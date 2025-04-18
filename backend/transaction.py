from enum import IntEnum
from datetime import datetime
import json

class TransactionKind(IntEnum):
    Stake = 0
    Unstake = 1
    Reward = 2
    Penalty = 3
    Payment = 4

class TransactionStatus(IntEnum):
    Aborted = 0
    Pending = 1
    Completed = 2
    WaitingPayment = 3
    Paid = 4
    Accrued = 5


class TransferResult(IntEnum):
    Unconfirmed = 0,
    Pending = 1
    Approved = 2
    Rejected = 3
    Denied = 4
    Processing = 5
    Completed = 6


class Transfer:
    def resultFromJson(jsonObj)->TransferResult:

        status = jsonObj['status']

        match status:
            case 'unconfirmed': return TransferResult.Unconfirmed
            case 'pending': return TransferResult.Pending
            case 'approved': return TransferResult.Approved
            case 'rejected': return TransferResult.Rejected
            case 'denied': return TransferResult.Denied
            case 'processing': return TransferResult.Processing
            case 'completed': return TransferResult.Completed

    


    def __init__(self, status3thParty:str, coin_id:int = 0, user_src:int = 0, user_dst:int = 0 ):
        self.coin_id = coin_id
        self.user_src = user_src
        self.user_dst = user_dst

        jsonObj = json.loads(status3thParty)
        self.result = Transfer.resultFromJson(jsonObj)
        self.id = jsonObj['transactionNumber']


    def isFinished(self)->bool:
        return self.result == TransferResult.Rejected or self.result == TransferResult.Denied or self.result == TransferResult.Completed

    def isFailed(self):
        return self.result == TransferResult.Rejected or self.result == TransferResult.Denied

    def isCompleted(self):
        return self.result == TransferResult.Completed