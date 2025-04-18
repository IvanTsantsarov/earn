#!/bin/bash

tmux kill-session -t "Frontend"
git reset --hard HEAD
git pull

tmux new-session -d -s "Frontend" ./frontend.sh

tmux ls
pwd

