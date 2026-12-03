# Echo — Deployment Documentation

## Local Development (without Docker)

### Prerequisites
- Java 17+
- Maven 3.9+
- Node.js 22+
- PostgreSQL 16
- Redis 7
- RabbitMQ 3.13

### Start dependencies
```bash
# PostgreSQL
createdb echo
createuser echo
psql -c "ALTER USER echo WITH PASSWORD 'echo';"

# Redis (default port 6379)
redis-server

# RabbitMQ (default port 5672)
rabbitmq-server
```

### Start backend
```bash
mvn spring-boot:run -Dspring-boot.run.profiles=local
```

### Start frontend
```bash
cd src/frontend
npm install
npm run dev
```

## Docker Compose (Full Stack)

```bash
# Start everything
make run
# or
docker compose up --build -d

# View logs
make logs

# Stop
make down
```

Services:
| Service | Port | URL |
|---------|------|-----|
| Backend | 8080 | http://localhost:8080 |
| Frontend | 3000 | http://localhost:3000 |
| API Docs | 8080 | http://localhost:8080/swagger-ui.html |
| RabbitMQ UI | 15672 | http://localhost:15672 (guest/guest) |
| Prometheus | 9090 | http://localhost:9090 |
| Grafana | 3001 | http://localhost:3001 (admin/echo) |

## Cloud Deployment

### Suggested providers
| Component | Provider | Notes |
|-----------|----------|-------|
| Backend | Render | Docker-based, free tier available |
| Frontend | Vercel | Static/SPA hosting |
| PostgreSQL | Neon | Serverless Postgres |
| Redis | Upstash | Serverless Redis |
| RabbitMQ | CloudAMQP | Managed RabbitMQ |

### Environment variables for production
Set these in your hosting provider's environment config:
```
DB_URL=jdbc:postgresql://<neon-host>/echo
DB_USERNAME=<username>
DB_PASSWORD=<password>
REDIS_HOST=<upstash-host>
REDIS_PORT=6380
REDIS_PASSWORD=<upstash-password>
RABBITMQ_HOST=<cloudamqp-host>
RABBITMQ_PORT=5672
RABBITMQ_USERNAME=<username>
RABBITMQ_PASSWORD=<password>
JWT_SECRET=<minimum-32-character-random-secret>
LLM_ENABLED=false
```

### CORS configuration
The backend allows all origins by default for development.
For production, restrict `CORS_ALLOWED_ORIGINS` to your frontend URL.

### Vercel frontend deployment
```bash
cd src/frontend
npm run build
# Deploy dist/ to Vercel
```

Set `VITE_API_URL=https://your-backend.render.com` in Vercel environment.

## Health Check

```bash
curl http://localhost:8080/actuator/health
```

Expected response:
```json
{"status":"UP","components":{"db":{"status":"UP"},"redis":{"status":"UP"},"rabbit":{"status":"UP"}}}
```

## Demo Data

After startup, seed simulation data:
```bash
# Login
TOKEN=$(curl -s -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@echo.dev","password":"Admin@Echo1"}' | \
  python3 -c "import sys,json; print(json.load(sys.stdin)['accessToken'])")

# Seed 20 synthetic calls covering all scenarios
curl -X POST "http://localhost:8080/api/simulation/bulk?count=20" \
  -H "Authorization: Bearer $TOKEN"
```

Demo credentials:
| Role | Email | Password |
|------|-------|----------|
| Admin | admin@echo.dev | Admin@Echo1 |
| Reviewer | reviewer@echo.dev | Review@Echo1 |
| Viewer | viewer@echo.dev | View@Echo1 |
