# ---- Build stage ----
FROM maven:3.9.9-eclipse-temurin-17 AS build
WORKDIR /app

# Copy Maven files first for dependency caching
COPY pom.xml .
RUN mvn dependency:go-offline -B -q

# Build backend
COPY src/main src/main
RUN mvn package -DskipTests -B -q

# ---- Frontend build stage ----
FROM node:22.15.0-alpine AS frontend
WORKDIR /frontend
COPY src/frontend/package*.json ./
RUN npm ci --silent
COPY src/frontend/ .
RUN npm run build

# ---- Runtime stage ----
FROM eclipse-temurin:17-jre-jammy
WORKDIR /app

# Create non-root user for security
RUN addgroup --system echo && adduser --system --ingroup echo echo
USER echo

# Copy built jar
COPY --from=build /app/target/*.jar app.jar

# Copy frontend build to serve as static files
# (Spring Boot will serve from classpath:/static/ if configured)
COPY --from=frontend /frontend/dist /app/static

EXPOSE 8080

ENTRYPOINT ["java", \
  "-XX:+UseContainerSupport", \
  "-XX:MaxRAMPercentage=75.0", \
  "-Djava.security.egd=file:/dev/./urandom", \
  "-jar", "app.jar"]
