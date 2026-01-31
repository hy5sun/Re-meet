# 빌드
FROM bellsoft/liberica-openjdk-alpine:17 AS build
WORKDIR /app

# 젠킨스 금고에서 꺼낸 .env를 복사
COPY .env .env

# 현재 폴더의 모든 소스 코드를 도커 안으로 복사
COPY . .

#  Gradle 참고, 빌드시작 (테스트는 jenkins에서 해서 test x)
RUN chmod +x gradlew && ./gradlew clean build -x test

# 실행
FROM bellsoft/liberica-openjdk-alpine:17
# WORKDIR을 생략하거나 경로 맞춤
WORKDIR /app

# 경로를 /app.jar로 명시해서 복사
COPY --from=build /app/build/libs/*-SNAPSHOT.jar /app.jar 

ENTRYPOINT ["java", "-jar", "/app.jar"]