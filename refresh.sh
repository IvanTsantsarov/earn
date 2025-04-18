#!/bin/bash

./killall.sh

tmux new-session -d -s "UserPanel" ./user_panel.sh
tmux new-session -d -s "AdminPanel" ./admin_panel.sh
tmux new-session -d -s "Processor" ./processor.sh
tmux new-session -d -s "Frontend" ./frontend.sh

sleep 4s
tmux ls
pwd

