tmux kill-session -t "UserPanel"
tmux kill-session -t "AdminPanel"
tmux kill-session -t "Processor"

python3 backend/db.py dbinit
