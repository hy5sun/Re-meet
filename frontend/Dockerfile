# 1단계: 빌드용 이미지
FROM node:20-alpine AS build-stage
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .

# 환경 변수 설정 (빌드 시점)
ARG VITE_USE_MOCK_SIGNALING=false
ARG VITE_SIGNALING_URL=http://i14a706.p.ssafy.io:8092/ws-signaling
ARG VITE_API_BASE_URL=https://i14a706.p.ssafy.io

# 환경 변수를 런타임에 전달
ENV VITE_USE_MOCK_SIGNALING=$VITE_USE_MOCK_SIGNALING
ENV VITE_SIGNALING_URL=$VITE_SIGNALING_URL
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

RUN npm run build



# 2단계: 실행용 이미지 (Nginx)
FROM nginx:stable-alpine

# 리버스 프록시
COPY default.conf /etc/nginx/conf.d/default.conf

# 빌드 결과물(dist)만 Nginx로 복사
COPY --from=build-stage /app/dist /usr/share/nginx/html
EXPOSE 80 443
CMD ["nginx", "-g", "daemon off;"]