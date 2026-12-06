# Echo — AI Voice Agent Safety & Invariant Verification Platform

**Yubi Engineering Campus Challenge | Problem 4**

> Every conversation matters. Every violation needs evidence. Every decision must be traceable.

Echo is an automated compliance auditing platform that evaluates AI voice agent conversations at scale, detects policy violations, calculates risk scores, and surfaces incidents for human review.

---

## Problem Statement

Financial services organizations operate thousands of AI voice agents that communicate with customers about loans, investments, and financial products. These agents can accidentally make unauthorized promises, skip regulatory disclosures, or reveal sensitive data. Manual review of 100,000 daily calls is not feasible. Echo automates this audit pipeline.

## Features

- **Automated evaluation** of voice conversation transcripts against configured compliance policies
- **8 built-in policies**: missing disclosure, unauthorized promise, sensitive info exposure, misleading statements, prohibited content, missing consent, incorrect escalation, rate misrepresentation
- **Deterministic rule engine** — keyword detection, pattern matching, trigger conditions
- **Optional LLM integration** for contextual risk analysis (falls back gracefully without API key)
- **Risk scoring** (0–100) with CRITICAL/HIGH/MEDIUM/LOW classification
- **Incident management** with status transitions, assignment, and resolution notes
- **Append-only audit log** for every system action
- **Call simulation** engine with 10 scenario types including adversarial injection tests
- **Professional fintech dashboard** with real-time analytics

## Technology Stack

| Layer | Technology |
|-------|-----------|
| Backend | Java 17, Spring Boot 3.2.5 |
| Database | PostgreSQL 16 (Flyway migrations) |
| Cache | Redis 7.2 |
| Messaging | RabbitMQ 3.13 |
| Frontend | React 18, Vite 5, Recharts, Lucide React |
| Auth | JWT (HMAC-SHA256) |
| Monitoring | Prometheus, Grafana |
| Testing | JUnit 5, Mockito |

## Architecture Overview

```
React Frontend ──► Spring Boot API
                        │
                   Call Ingestion
                   (Redis idempotency + DB unique constraint)
                        │
                   RabbitMQ Queue
                        │
                   Evaluation Workers (3–10 concurrent)
                        │
              ┌─────────┴──────────┐
     Deterministic           LLM Evaluator
     Evaluator               (optional)
              └─────────┬──────────┘
                   Risk Scorer
                        │
                   Incident Manager
                        │
                   Audit Logger ──► PostgreSQL
```


## Prerequisites

| Tool | Version |
|------|---------|
| Java | 17+ |
| Maven | 3.9+ |
| Node.js | 22+ |
| Docker + Docker Compose | For full stack |

## One-Command Execution

```bash
make run
```

This builds the backend, starts all infrastructure (PostgreSQL, Redis, RabbitMQ), runs Flyway migrations, initializes demo data, starts the backend and frontend, and prints access URLs.

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8080 (Docker) / http://localhost:8083 (local dev) |
| API Docs | http://localhost:8080/swagger-ui.html |
| RabbitMQ UI | http://localhost:15672 (guest/guest) |
| Grafana | http://localhost:3001 (admin/echo) |

## Demo Credentials (local dev only)

| Role | Email | Access level |
|------|-------|--------------|
| Admin | admin@echo.dev | Full admin |
| Reviewer | reviewer@echo.dev | Incident management |
| Viewer | viewer@echo.dev | Read-only |

Passwords are seeded by `src/main/resources/db/migration/V7__seed_data.sql`.
The login page's **Demo** quick-fill buttons populate the credentials automatically.

## Environment Configuration

```bash
cp .env.example .env
# Edit .env with your values
```

See `.env.example` for all available configuration options.

## Running Tests

```bash
# Unit and invariant tests (no external services needed)
make test

# All tests
mvn clean test
```

**31 tests covering:**
- Rule evaluation (15 tests)
- Risk scoring algorithm (9 tests)
- System invariants (7 tests)

## Simulating Calls

```bash
# Login and simulate 20 calls across all scenarios
make seed

# Or via API
curl -X POST http://localhost:8080/api/simulation/bulk?count=20 \
  -H "Authorization: Bearer <token>"
```

Available scenarios: `COMPLIANT`, `MISSING_DISCLOSURE`, `UNAUTHORIZED_PROMISE`, `SENSITIVE_INFO_EXPOSURE`, `MISLEADING_STATEMENT`, `MULTIPLE_VIOLATIONS`, `AMBIGUOUS`, `EMPTY_TRANSCRIPT`, `LONG_TRANSCRIPT`, `ADVERSARIAL_INJECTION`

## Load Testing

Requires [k6](https://k6.io):

```bash
k6 run --env BASE_URL=http://localhost:8080 tests/load/load-test.js
```

Tests 3 scenarios: average rate (2 RPS), 10x peak (12 RPS), 20x peak (24 RPS).

