.PHONY: run test test-all down build logs clean seed

## NOTE: 'make run', 'make seed', 'make down' require Docker.
## Docker was not available during development on this machine.
## 'make test' works without Docker.

## Start entire application stack using Docker Compose
run:
	docker compose up --build -d
	@echo ""
	@echo "Starting Echo..."
	@echo "Backend:    http://localhost:8080"
	@echo "Frontend:   http://localhost:3000"
	@echo "API Docs:   http://localhost:8080/swagger-ui.html"
	@echo "RabbitMQ:   http://localhost:15672  (guest/guest)"
	@echo "Grafana:    http://localhost:3001   (admin/echo)"
	@echo ""
	@echo "Login:  admin@echo.dev  (use demo buttons on login page)"
	@docker compose logs -f backend

## Run core unit and invariant tests (no Docker required)
test:
	mvn clean test -Dtest="DeterministicEvaluatorTest,RiskScorerTest,InvariantTest" -DfailIfNoTests=false

## Run all tests
test-all:
	mvn clean test

## Stop all services
down:
	docker compose down

## Build backend jar and frontend dist (no Docker required)
build:
	mvn clean package -DskipTests
	cd src/frontend && npm ci && npm run build

## View Docker logs
logs:
	docker compose logs -f

## Seed simulation data (requires running Docker stack)
## Usage: make seed ECHO_PASS=<admin_password>
seed:
	@echo "Seeding 25 synthetic calls..."
	@TOKEN=$$(curl -sf -X POST http://localhost:8080/api/auth/login \
	  -H "Content-Type: application/json" \
	  -d "{\"email\":\"admin@echo.dev\",\"password\":\"$${ECHO_PASS}\"}" | \
	  python3 -c "import sys,json; d=json.load(sys.stdin); print(d['accessToken'])") && \
	curl -sf -X POST "http://localhost:8080/api/simulation/bulk?count=25" \
	  -H "Authorization: Bearer $$TOKEN" && \
	echo "Seeded 25 synthetic calls successfully"

## Clean build artifacts and Docker volumes
clean:
	mvn clean
	rm -rf src/frontend/dist
	docker compose down --volumes
