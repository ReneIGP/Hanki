# Team 7 ASL Prediction app

To access deployed app visit http://34.88.161.175/
# ml

# full-stack
To build and run the full application( server + client)
! From root directory:
```zsh
docker compose up --build
```

To stop application and free ports:
```zsh
docker compose down
```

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