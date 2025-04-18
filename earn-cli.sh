#!/bin/bash

# Define the Python script to execute
PYTHON_SCRIPT="backend/cli.py"

# Check if the Python script exists
if [ ! -f "$PYTHON_SCRIPT" ]; then
    echo "Error: Python script '$PYTHON_SCRIPT' not found."
    exit 1
fi

# Pass all command-line arguments to the Python script
python3 "$PYTHON_SCRIPT" "$@"