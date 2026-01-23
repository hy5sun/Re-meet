# 1단계: 빌드용 이미지
FROM node:20-alpine AS build-stage
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build



# 2단계: 실행용 이미지 (Nginx)
FROM nginx:stable-alpine

# 리버스 프록시
COPY default.conf /etc/nginx/conf.d/default.conf

# 빌드 결과물(dist)만 Nginx로 복사
COPY --from=build-stage /app/dist /usr/share/nginx/html
EXPOSE 80 443
CMD ["nginx", "-g", "daemon off;"]