# Echo — Testing Documentation

## Running Tests

```bash
# Run all unit tests
mvn test -Dtest="DeterministicEvaluatorTest,RiskScorerTest,InvariantTest"

# Run all tests (requires running PostgreSQL, Redis, RabbitMQ or Docker)
mvn clean test

# Run specific test class
mvn test -Dtest=RiskScorerTest
```

## Test Classes

### Unit Tests (no external services required)

| Class | Tests | Description |
|-------|-------|-------------|
| `DeterministicEvaluatorTest` | 15 | Rule evaluation: keyword absence/presence, pattern matching, adversarial injection, evidence |
| `RiskScorerTest` | 9 | Score calculation, deduplication, capping, severity-to-level mapping |
| `InvariantTest` | 7 | Explicit invariant proof tests |

### Invariant Tests

| Test | Invariant | What it proves |
|------|-----------|----------------|
| `evaluationResult_includesPolicyVersionReference` | 2 | Evaluation has valid policy version ref |
| `everyViolation_hasEvidenceText` | 3 | No evidence-less violations |
| `evaluation_usesSnapshotNotLivePolicies` | 4 | Policy snapshot is used, not live data |
| `evaluation_isIdempotent` | 6 | Same transcript evaluated twice = same result |
| `riskScoring_concurrentCallsProduceSameResult` | 7 | 20 threads score simultaneously, all consistent |
| `violationEvidence_relatesToTranscript` | 9 | Evidence text is non-empty and traceable |
| `deterministicEvaluator_worksWithoutExternalServices` | 10 | No external call needed for deterministic eval |

## Load Testing

Requires [k6](https://k6.io) installed.

```bash
k6 run --env BASE_URL=http://localhost:8080 tests/load/load-test.js
```

Three scenarios:
- Average: 2 calls/second for 30s
- Peak 10x: 12 calls/second for 30s
- Peak 20x: 24 calls/second for 30s

Thresholds:
- p95 < 2000ms ingestion latency
- p99 < 5000ms ingestion latency
- Ingest success rate > 95%
- Error rate < 5%

## Test Coverage Areas

The test suite covers the most important business invariants and rule logic.
It does not chase 100% line coverage — the goal is proving the business guarantees.

Covered:
- All 3 detection config types (keyword_absence, keyword_presence, pattern_match)
- Trigger conditions for conditional policies
- Adversarial transcript injection resistance
- Empty and null transcript handling
- Risk score deduplication
- Risk level classification boundaries
- Concurrency safety of the scorer
- Policy snapshot immutability
- Evidence requirement enforcement

Not covered in automated tests (require live infrastructure):
- End-to-end RabbitMQ flow (manual testing documented in deployment.md)
- Redis failover behavior
- Database connection pool exhaustion
- Testcontainers integration tests (can be added with Docker available)
