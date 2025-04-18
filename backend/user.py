class User:
    __id:int
    __addr:str
    __currency:str
    __changex_token:str
    __email:str
    __is_admin:bool

    def __init__(self, id:int, addr:str, currency:str, changex_token:str, email:str, is_admin:bool):
        self.__id = id
        self.__addr = addr
        self.__currency = currency
        self.__changex_token = changex_token
        self.__email = email
        self.__is_admin = is_admin

    @property
    def id(self)->int:
        return self.__id

    @property
    def addr(self)->str:
        return self.__addr

    @property
    def currency(self)->str:
        return self.__currency
    
    @property
    def changex_token(self)->str:
        return self.__changex_token

    @property
    def email(self)->str:
        return self.__email

    @property
    def is_admin(self)->bool:
        return self.__is_admin

    def __str__(self):
        result = f'{self.id}@{self.addr}'
        if self.is_admin:
            result = '*' + result;
        return result
