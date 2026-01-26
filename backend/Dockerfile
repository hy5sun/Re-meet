# 1단계: 빌드 (동일)
FROM bellsoft/liberica-openjdk-alpine:17 AS build
WORKDIR /app
COPY . .
RUN chmod +x gradlew && ./gradlew clean build -x test

# 2단계: 실행
FROM bellsoft/liberica-openjdk-alpine:17
# WORKDIR을 생략하거나 경로를 맞춥니다.
COPY --from=build /app/build/libs/*-SNAPSHOT.jar /app.jar 
# 경로를 /app.jar로 명시해서 복사합니다.

ENTRYPOINT ["java", "-jar", "/app.jar"]