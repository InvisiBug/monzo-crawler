## Need a build stage to compile the typescript

## Build stage
FROM  node AS build

COPY . .

RUN npm install
RUN npm run build


## Deploy stage
FROM  node

WORKDIR /usr/src/app

COPY --from=build ./dist ./

COPY package*.json ./
COPY tsconfig.json ./

# ENV NODE_ENV production
RUN npm install

EXPOSE 1883
EXPOSE 9001

CMD ["node","index.js"]
