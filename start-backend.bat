@echo off
set DB_URL=jdbc:postgresql://localhost:5432/echo
set DB_USERNAME=echo
set DB_PASSWORD=echo
set REDIS_HOST=localhost
set REDIS_PORT=6379
set RABBITMQ_HOST=localhost
set RABBITMQ_PORT=5672
set RABBITMQ_USERNAME=guest
set RABBITMQ_PASSWORD=guest
set JWT_SECRET=echo-dev-secret-key-minimum-32-characters-ok
set LLM_ENABLED=false
set PORT=8083
set SPRING_PROFILES_ACTIVE=local
mvn spring-boot:run -Dspring-boot.run.jvmArguments=-Dserver.port=8083
