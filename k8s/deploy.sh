#!/bin/bash

kubectl apply -f .

echo "Starting Port Forwarding..."
kubectl port-forward service/frontend 5173:5173 -n team7 &
PID_FRONTEND=$!

kubectl port-forward service/backend 8000:80 -n team7 &
PID_BACKEND=$!


# Cleanup function
trap "kill $PID_FRONTEND $PID_BACKEND" EXIT

# Keep script running
wait