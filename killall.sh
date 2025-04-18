#!/bin/bash

tmux kill-server
tmux kill-session -a
git reset --hard HEAD
git pull


