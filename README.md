# Team 7 ASL Prediction app

# ml

# server

Set-up:
```zsh
pip install -r requirements.txt
```
To run the server with docker:
```zsh
chmod +x ./run.sh
./run.sh
```

To run the server locally:
```zsh
daphne dit826.asgi:application
```

For the socket testing see `/ml/app_websocket.py`

For the end-point testing see `/insomnia/` directory.

# web

To install all dependencies:
```zsh
cd web && npm install
```

To run the in debug mode:
```zsh
npm run dev
```

To run the in production mode:
```zsh
npm run prod
```