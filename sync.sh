#!/bin/bash

# Configuration
REPO_DIR="/home/dev/Earn/" # Path to your git repository
INTERVAL=5                  # Check interval in seconds
SCRIPT_TO_RUN=$REPO_DIR"refresh.sh" # Script to execute when changes are detected

# Ensure the repository directory exists
if [ ! -d "$REPO_DIR" ]; then
    echo "Error: Repository directory $REPO_DIR does not exist."
    exit 1
fi

cd "$REPO_DIR" || exit 1

# Main loop
while true; do
    echo "Checking for changes at $(date)..."
    
    # Fetch changes from remote
    git fetch origin

    # Check if the local repository is behind
    LOCAL=$(git rev-parse @)
    REMOTE=$(git rev-parse @{u})
    
    if [ "$LOCAL" != "$REMOTE" ]; then
        echo "Changes detected. Runing $SCRIPT_TO_RUN..."
        bash "$SCRIPT_TO_RUN"
    else
        echo "No changes detected."
    fi

    echo "Sleeping for $INTERVAL seconds..."
    sleep "$INTERVAL"
done
