# 빌드
FROM bellsoft/liberica-openjdk-alpine:17 AS build
WORKDIR /app

# 젠킨스에서 복사해준 .env 파일을 가져와 테스트 시 활용
COPY .env .env
COPY . .
RUN chmod +x gradlew && ./gradlew clean build

# 실행
FROM bellsoft/liberica-openjdk-alpine:17
# WORKDIR을 생략하거나 경로 맞춤
WORKDIR /app
COPY --from=build /app/build/libs/*-SNAPSHOT.jar /app.jar 
# 경로를 /app.jar로 명시해서 복사

ENTRYPOINT ["java", "-jar", "/app.jar"]