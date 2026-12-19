# Build context: repository root.
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /src
COPY backend/pom.xml .
RUN mvn -B -q dependency:go-offline
COPY backend/src src
# Tests run separately, before the image is built.
RUN mvn -B -q -DskipTests package && cp target/christmas-friend-*.jar /app.jar

FROM amazoncorretto:21-alpine
RUN addgroup -S app && adduser -S -G app app
COPY --from=build /app.jar /app/app.jar
USER app
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75"
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=5s --start-period=90s --retries=5 \
  CMD wget -qO /dev/null http://127.0.0.1:8080/actuator/health
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
