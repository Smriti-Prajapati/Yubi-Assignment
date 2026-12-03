# Echo — Architecture Documentation

## System Architecture

Echo is a monolithic Spring Boot application with internal module separation. It follows an event-driven architecture for the evaluation pipeline.

```
┌─────────────────────────────────────────────────────────┐
│                       Echo Platform                       │
│                                                           │
│  ┌────────────┐    ┌──────────────┐    ┌──────────────┐  │
│  │  REST API  │    │ Call Ingest  │    │  Auth/RBAC   │  │
│  │  Layer     │───▶│  Module      │    │  (JWT)       │  │
│  └────────────┘    └──────┬───────┘    └──────────────┘  │
│                           │                               │
│                    ┌──────▼───────┐                       │
│                    │  RabbitMQ    │                       │
│                    │  Publisher   │                       │
│                    └──────┬───────┘                       │
│                           │                               │
│                    ┌──────▼───────┐                       │
│                    │ Evaluation   │                       │
│                    │  Worker      │                       │
│                    └──────┬───────┘                       │
│                           │                               │
│          ┌────────────────┼────────────────┐              │
│          ▼                ▼                ▼              │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐      │
│  │Deterministic │ │ LLM          │ │  Risk        │      │
│  │Evaluator     │ │ Evaluator    │ │  Scorer      │      │
│  └──────┬───────┘ └──────┬───────┘ └──────┬───────┘      │
│         │                │                │               │
│         └────────────────┼────────────────┘               │
│                          ▼                                │
│                  ┌──────────────┐                         │
│                  │  Incident    │                         │
│                  │  Manager     │                         │
│                  └──────┬───────┘                         │
│                         │                                 │
│                  ┌──────▼───────┐                         │
│                  │  Audit       │                         │
│                  │  Logger      │                         │
│                  └──────────────┘                         │
└─────────────────────────────────────────────────────────-─┘
         │                    │
    ┌────▼────┐          ┌────▼────┐
    │PostgreSQL│          │ Redis   │
    └──────────┘          └─────────┘
```

## Module Responsibilities

| Module | Package | Responsibility |
|--------|---------|----------------|
| API Layer | `controller/` | HTTP routing, request validation, response mapping |
| Security | `security/`, `config/SecurityConfig` | JWT validation, role enforcement |
| Call Ingestion | `service/CallService` | Accept calls, idempotency, queue publication |
| Policy Management | `service/PolicyService` | CRUD, versioning, caching |
| Evaluation Engine | `evaluation/` | Rule execution interface and implementations |
| Risk Scoring | `scoring/RiskScorer` | 0–100 score, severity classification |
| Messaging | `messaging/` | RabbitMQ publisher, worker, DLQ handler |
| Incident Management | `incident/IncidentService` | Auto-create, status transitions, history |
| Audit | `audit/AuditLogger` | Append-only event recording |
| Simulation | `simulation/` | Synthetic transcript and call generation |

## Processing Flow

1. `POST /api/calls` with transcript and metadata
2. `CallService` checks Redis idempotency cache
3. If new: persist `Call` + `Conversation` to PostgreSQL
4. Update call status to `QUEUED`, publish `EvaluationEvent` to RabbitMQ
5. `EvaluationWorker` consumes event (manual ACK mode)
6. `EvaluationPipeline.process(callId)`:
   a. Snapshot active policy versions (Invariant 4)
   b. Create `Evaluation` record in RUNNING state
   c. Run `DeterministicEvaluator`
   d. Run `LLMEvaluator` if available (supplementary, Invariant 10)
   e. `RiskScorer.score()` on combined violations
   f. Persist `Violation` records with evidence
   g. Update `Evaluation` to COMPLETED
   h. `IncidentService.createIfNeeded()` if score ≥ threshold
   i. Append audit log entries
7. ACK message after successful persistence
8. NACK (requeue) on transient failure, up to max retries
9. NACK (dead-letter) after retry exhaustion

## Invariant Enforcement

| Invariant | Mechanism |
|-----------|-----------|
| Idempotency | Redis `setIfAbsent` + PostgreSQL `UNIQUE(external_call_id)` |
| Evaluation consistency | `call_id` FK + `policy_bundle_version` recorded |
| Auditability | `evidence_text NOT NULL` constraint on violations |
| Policy version consistency | Snapshot taken at evaluation start, stored in `Evaluation` |
| Failure recovery | RabbitMQ manual ACK — message stays in queue until processed |
| Safe retries | Idempotency key prevents duplicate business records |
| Concurrency safety | Database transactions + unique constraints |
| Role enforcement | Spring Security `@PreAuthorize` + JWT role claims |
| Evidence integrity | Evidence text required for every violation record |
| Fail-safe AI | `DeterministicEvaluator.isAvailable()` always true |
