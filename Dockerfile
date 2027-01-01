FROM node:22-alpine AS build
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/src src
COPY frontend/index.html frontend/vite.config.js ./
RUN npm run build -- --mode cloud
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci --omit=dev
FROM postgres:16-alpine
RUN apk add --no-cache nodejs
WORKDIR /app
COPY --from=build /app/frontend/dist public
COPY --from=build /app/backend/node_modules node_modules
COPY backend/db db
COPY backend/meals meals
COPY backend/workouts workouts
COPY backend/cloud.js backend/cloud.sh ./
USER postgres
ENTRYPOINT ["sh","cloud.sh"]
