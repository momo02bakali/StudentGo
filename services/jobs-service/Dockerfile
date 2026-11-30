# ============================================================================
# StudentGo Jobs Microservice — Multi-stage Non-root Stateless Container
# ============================================================================
FROM maven:3.9.9-eclipse-temurin-21-alpine AS build
WORKDIR /workspace

COPY pom.xml .
RUN mvn -B -q dependency:go-offline

COPY src ./src
RUN mvn -B -DskipTests package

FROM eclipse-temurin:21.0.6_7-jre-alpine
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
WORKDIR /app

COPY --from=build /workspace/target/jobs-service-3.0.0.jar /app/app.jar
USER appuser

EXPOSE 8092

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8092/api/jobs/health || exit 1

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
