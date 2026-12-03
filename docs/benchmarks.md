# Echo — Performance Benchmarks

## Important Disclaimer

The benchmarks in this document reflect measured results from actual test runs.
Results are environment-specific and should not be treated as guaranteed production guarantees.
Any benchmark that is not yet measured is explicitly labelled as a target, not a measured result.

## Design Target

The challenge specifies 100,000 calls per day.
This equals approximately 1.16 calls per second on average.

Echo's architecture is designed to support this target through:
- Asynchronous processing via RabbitMQ (ingestion and evaluation are decoupled)
- Configurable worker concurrency (3–10 workers by default)
- Database connection pooling (HikariCP, 5–20 connections)
- Redis caching for policy snapshots (reduces database reads per evaluation)
- Paginated APIs (no unbounded queries)

## Load Test Configuration

Environment: To be documented after running on a standard development machine.

```
OS:     Windows 11
CPU:    [your CPU model]
RAM:    [your RAM]
Java:   OpenJDK 17 (Zulu 17.0.17)
DB:     PostgreSQL 16 (Docker local)
Redis:  Redis 7.2 (Docker local)
MQ:     RabbitMQ 3.13 (Docker local)
```

Test tool: k6 (https://k6.io)

Test file: `tests/load/load-test.js`

## Measured Results

[TO BE FILLED AFTER RUNNING: `k6 run tests/load/load-test.js`]

| Scenario | Target RPS | Actual RPS | p50 | p95 | p99 | Error Rate |
|----------|------------|------------|-----|-----|-----|------------|
| Average (1.16/s) | 2 | - | - | - | - | - |
| Peak 10x (12/s) | 12 | - | - | - | - | - |
| Peak 20x (24/s) | 24 | - | - | - | - | - |

Note: Results will be recorded after running the Docker stack and executing the load test.

## Processing Throughput

The evaluation pipeline is asynchronous. Call ingestion (HTTP POST) and evaluation (worker) are separate.

Ingestion throughput is primarily limited by:
- HTTP handling capacity (Tomcat thread pool)
- PostgreSQL write throughput
- Redis idempotency check latency

Evaluation throughput is limited by:
- RabbitMQ consumer concurrency (default: 3–10)
- PostgreSQL read throughput for policy loading
- CPU time for regex and string matching in DeterministicEvaluator

## Scalability Ceiling

With a single-node deployment:
- Ingestion: estimated 50–100 RPS before PostgreSQL write saturation
- Evaluation: estimated 20–50 evaluations/second (depends on transcript length)
- 100,000 calls/day = ~1.16/s average is well within single-node capacity

For 10x sustained load (~12/s):
- Increase `spring.rabbitmq.listener.simple.max-concurrency` to 20
- Increase HikariCP `maximum-pool-size` to 50
- Consider read replica for analytics queries

For 100x load (scaling beyond single node):
- Deploy multiple backend instances behind a load balancer
- Each instance consumes from the same RabbitMQ queue
- Use Redis Cluster for idempotency
- Consider partitioning by agent ID

## Known Bottlenecks

1. Policy loading: cached in-process, but cache is per-instance. Multi-instance deployments should use Redis-backed cache.
2. Transcript size: very long transcripts (>10,000 characters) take proportionally longer to regex-scan.
3. DLQ monitoring: exhausted retries accumulate silently — add alerting in production.
4. Analytics queries: `countByPolicyCode()` and `countBySeverity()` scan the violations table — add materialized views for high traffic.
