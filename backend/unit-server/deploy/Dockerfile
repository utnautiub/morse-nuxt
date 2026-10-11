# CHƯA CHẠY THỬ. Dùng từ thư mục gốc repo:  docker build -f backend/unit-server/deploy/Dockerfile -t morse-unit .
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json ./
RUN npm install
COPY . .
RUN npm run generate

FROM node:20-alpine
WORKDIR /app
COPY --from=build /app/.output/public ./public
COPY backend/unit-server/server.mjs ./server.mjs
ENV PORT=8080 DATA_DIR=/data STATIC_DIR=/app/public TRUST_PROXY=1
VOLUME /data
EXPOSE 8080
USER node
CMD ["node", "server.mjs"]
