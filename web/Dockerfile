FROM node:25-alpine

WORKDIR /client

COPY package*.json ./

RUN npm install

COPY . .

EXPOSE 4173

CMD ["npm", "run", "preview", "--", "--host", "0.0.0.0"]