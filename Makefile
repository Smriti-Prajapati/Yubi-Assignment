.PHONY: run test down build logs clean

## Start entire application stack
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
	@echo "Login:  admin@echo.dev  (see V7__seed_data.sql for credentials)"
	@docker compose logs -f backend

## Run tests
test:
	mvn clean test -Dtest="DeterministicEvaluatorTest,RiskScorerTest,InvariantTest" -DfailIfNoTests=false

## Run all tests
test-all:
	mvn clean test

## Stop all services
down:
	docker compose down

## Build only (no start)
build:
	mvn clean package -DskipTests
	cd src/frontend && npm ci && npm run build

## View logs
logs:
	docker compose logs -f

## Seed simulation data (set ECHO_PASS env var to admin password, see V7__seed_data.sql)
seed:
	curl -s -X POST http://localhost:8080/api/auth/login \
	  -H "Content-Type: application/json" \
	  -d "{\"email\":\"admin@echo.dev\",\"password\":\"$${ECHO_PASS}\"}" | \
	  python3 -c "import sys,json; d=json.load(sys.stdin); print(d['accessToken'])" > /tmp/echo_token.txt
	curl -s -X POST http://localhost:8080/api/simulation/bulk?count=20 \
	  -H "Authorization: Bearer $$(cat /tmp/echo_token.txt)"
	@echo "Seeded 20 synthetic calls"

## Clean build artifacts
clean:
	mvn clean
	rm -rf src/frontend/dist
	docker compose down --volumes
