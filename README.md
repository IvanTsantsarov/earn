# Earn

Staking for ChangeX and ISaveAway

Running Frontend:
$sudo apt install npm
$cd frontend/user/earn
$npm install
$npm run dev

## Upgrade npm to 20.18.3

$curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.1/install.sh | bash
$source ~/.bashrc
$nvm install 20.18.3
$nvm alias default 20.18.3
$node -v

## Install frontend libraries

$cd frontend/user/earn
$npm install alert
$npm install zustand
$npm install framer-motion

## Install backend

$ sudo apt-get install python3-dev build-essential pkg-config

## Install nginx

$sudo apt install nginx
Copy 

## Make it start on boot

Run
$crontab -e
and add this line:
@reboot runuser -l $(ls /home) -c 'tmux new-session -d -s startup "/home/$(ls /home)/Earn/refresh.sh"'

Problems:
    * certificate verify failed: unable to get local issuer certificate (_ssl.c:1007):

      pip install certifi

      import requests
      import certifi

      response = requests.get('https://your-server-url', verify=certifi.where())
      (https://github.com/langgenius/dify/issues/2637)

### Setup firewall

 #ufw allow 80/tcp
 #ufw default allow outgoing
 #ufw allow ssh
 #ufw allow 22
 #ufw allow OpenSSH
 #ufw allow ssh
 #ufw allow from \<ip\>

(Change password:)
 \#passwd root

(Create normal user from root account:)
 \#adduser \<user>
 \#usermod -a -G sudo \<user>
 \#cd /home/\<user>/
 \#mkdir -p .ssh
 \#chmod 700 .ssh
 \#chown \<user>:\<user> .ssh
 \#nano .ssh/authorized_keys

Copy ssh keys for those who will access this user remotely
and connect as this one)
copy ssh key from ~/.ssh/id_rsa.pub to github keys

Enable firewall
 #ufw enable

Connect from dev user and:
Generate ssh public/private key pair
$ssh-keygen
Print it out
$cat  ~/.ssh/id_rsa.pub
Copy ssh key and copy to github

Clone the project: [$git@github.com:Global-xChange-LTD/Earn.git]

$sudo apt install python3-pip
$pip install psycopg
$pip install python-dateutil
$pip install -U Flask
$pip install -U flask-cors
$pip install flask-restx
$pip install PyJWT
$pip install pyopenssl
$pip install ntplib
$sudo apt install postgresql postgresql-contrib
$sudo -i -u postgres
$psql
=>CREATE DATABASE earn;
=>CREATE USER backend WITH ENCRYPTED PASSWORD 'LZyxEtpmOyP0Bt3';
=>GRANT ALL PRIVILEGES ON DATABASE earn TO backend;
=>exit
=>exit

Enter postgre data base
$sudo -i -u postgres
$psql -U postgres -d earn
earn=#SELECT * from users;

Change postgres password
earn=# ALTER USER \<username\> WITH PASSWORD '\<new password\>';

=> Switch between python versions
sudo update-alternatives --config python3

if errors on running:
pip install --upgrade pip
pip install "psycopg[binary,pool]"

if error with http.client SSL (SSL: WRONG_VERSION_NUMBER)
 sudo apt-get install python3.11
then
 pip install --upgrade requests urllib3

Flash Compresss [https://pypi.org/project/Flask-Compress/]

HTTPS [https://blog.miguelgrinberg.com/post/running-your-flask-application-over-https]

**************************************************
!!! Create earn.conf in the project root dir like:
**************************************************

[Main]
dev=True

[Users]
earn=53
earn_mail=[earn@changex.io]
ivan=44
ivan_mail=[ivants@xchange.bg]
gosho=45
gosho_mail=[gergi.kdv@gmail.com]

[Frontend]
api_url=''

[UserPanel]
ip=127.0.0.1
port=8000
portDebug=8005

[AdminPanel]
ip=127.0.0.1
port=6000
portDebug=6005

[Processor]
accrual=12:00

[DB]
name=earn
ip=127.0.0.1
port=5432
user=backend
pass=

[Client]
ep=dev.changex.io
key=
port=443
canWithdraw=False

(Correct "ip" in Backend section with the real ip of the server)
(Run from the main dir:)
$python3 backend/main.py
(Make a test request on:)

## Installing Python Web Server Gateway Interface (WSGI)

Because of the warning:
"werkzeug - INFO - WARNING: This is a development server. Do not use it in a production deployment. Use a production WSGI server instead."

On the dev/prod server:
$pip install gunicorn

### Connect to host machine

ssh dev@46.101.137.139
cd Earn
./sync.sh
sync.sh will wait for git push and will pull the code on the server and refresh Earn

## Mantis DB (mysql command line)

$ssh root@164.92.204.229
\#mysql -u root -p 
(pass:7812)
mqsql>show databases;
Choose mantis DB:
mqsql>use mantisbt_db;
To ensure yur are in:
mqsql>show tables;
Show users:
mysql> select * from mantis_user_table;
Delete specified user:
mysql> delete from mantis_user_table where id=\<user id>;
Change access level (First user id is 6):
mysql> update mantis_user_table set access_level=90 where id=\<user id>;
Erase failed logins:
mysql> update mantis_user_table set failed_login_count=0 where id=\<user id>;
Change passord:
First generate MD5. You can use Tools.md5('\<new password>') and paste the result in:
mysql> update mantis_user_table set password=\<new password> where id=\<user id>;
