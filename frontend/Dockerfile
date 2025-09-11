# --- builder: Vite 빌드 ---
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
# package-lock.json이 없다면 npm ci 대신 npm install 사용
RUN npm ci || npm install
COPY . .

# Jenkins가 넘겨줄 공개 환경변수(서비스별)
ARG BUILD_MODE=production                   # dev | qa | production
ARG VITE_API_BANK_BASE_URL
ARG VITE_API_GAME_BASE_URL

# 임시 .env.<mode> 생성 → 빌드에서 사용 → 즉시 삭제
RUN printf "VITE_API_BANK_BASE_URL=%s\nVITE_API_GAME_BASE_URL=%s\n" \
            "$VITE_API_BANK_BASE_URL" "$VITE_API_GAME_BASE_URL" > .env.$BUILD_MODE \
    && npm run build -- --mode $BUILD_MODE \
    && rm -f .env.$BUILD_MODE

# --- runtime: Nginx ---
FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80