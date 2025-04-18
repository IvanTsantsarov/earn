#!/bin/bash
#!/bin/sh
echo 'Must be sudoer!'
echo 'Whitelisting from whitelist.txt....'
for x in `cat ./whitelist.txt`;
    do
        ufw allow from $x
done
ufw reload > /dev/null
ufw status
