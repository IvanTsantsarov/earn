#!/bin/bash
tmux kill-session -t "UserPanel"
tmux kill-session -t "AdminPanel"
tmux kill-session -t "Processor"
git reset --hard HEAD
git pull

pwd
tmux new-session -d -s "UserPanel" ./user_panel.sh
tmux new-session -d -s "AdminPanel" ./admin_panel.sh
tmux new-session -d -s "Processor" ./processor.sh
sleep 4s
tmux ls
pwd

