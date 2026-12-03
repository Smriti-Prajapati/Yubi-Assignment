# Echo — Interview Preparation Guide

## A. Project Explanation

### 30-second introduction
"Echo is a backend-driven platform that automatically audits AI voice agent conversations in financial services. When an agent speaks with a customer, the transcript goes through Echo, which runs it against configured compliance policies, scores the risk, and flags violations with supporting evidence. This replaces manual call review for 100,000 daily calls."

### 60-second introduction
"Financial services companies use AI voice agents to handle customer calls at scale. These agents can accidentally make unauthorized promises, skip regulatory disclosures, or expose sensitive data. Echo solves this by building an automated compliance pipeline. Each call transcript enters through a REST API, gets queued in RabbitMQ, and is evaluated by a rule engine that checks the conversation against configured policies. Violations are detected with transcript evidence, a risk score from 0–100 is calculated, and high-risk calls automatically generate incidents for human review. Everything is recorded in an append-only audit log."

### 2-minute detailed explanation
"The challenge was: how do you audit 100,000 voice agent calls per day without a team of compliance reviewers reading every transcript?

My solution, Echo, works in three phases: ingestion, evaluation, and incident management.

Ingestion: a voice agent (or simulation endpoint) submits a call transcript via REST API. We validate the payload, check for duplicates using Redis and a database unique constraint, persist the call record, and immediately queue an evaluation event in RabbitMQ. The HTTP response is instant — the caller doesn't wait for evaluation.

Evaluation: a pool of RabbitMQ workers picks up events asynchronously. Each worker runs the transcript through a DeterministicEvaluator, which checks eight configured policies using keyword detection and regex patterns. If an optional LLM API key is provided, a second contextual evaluator supplements the results. A RiskScorer aggregates violations into a 0–100 score. Everything is persisted with evidence.

Incident management: if the risk score crosses a threshold or a critical violation is found, the system auto-creates an incident. Reviewers can then inspect the evidence, update status, and add resolution notes. All state changes are recorded in an audit history.

The key engineering challenge was building this so it's reliable at scale — which meant making sure duplicate calls never create duplicate evaluations, failed workers don't lose messages, and policy updates don't corrupt historical evaluation records."

---

## B. Architecture Explanation

### Why Java?
Java 17 gives us strong typing, proven enterprise libraries, and mature JVM performance. At 100,000 calls/day, JVM JIT compilation and thread-per-request Tomcat give predictable throughput. It's also the dominant language in financial services backend systems — relevant for interview credibility.

### Why Spring Boot?
Spring Boot reduces configuration boilerplate while giving us production-grade features: actuator metrics, Flyway integration, Spring Security, JPA, and RabbitMQ support. The autoconfiguration model means I can focus on business logic rather than infrastructure wiring.

### Why PostgreSQL?
Transactions, foreign keys, and unique constraints enforce the invariants that the application logic relies on. The `external_call_id` unique constraint is a safety net that prevents duplicates even if Redis is unavailable. PostgreSQL's JSON support handles policy detection configs without requiring a separate document store.

### Why RabbitMQ?
RabbitMQ decouples call ingestion from evaluation. The ingestion HTTP endpoint returns immediately (202 Accepted), while evaluation happens asynchronously. With manual message ACK and dead-letter queues, failed evaluations are never silently lost. Concurrency is controllable by adjusting the consumer count.

### Why Redis?
Redis provides sub-millisecond idempotency checks before the database constraint is needed. This prevents redundant DB writes and queue publications for duplicate events. Policy versions are cached to avoid repeated database reads for every evaluation.

### Why asynchronous processing?
Synchronous evaluation would block the HTTP thread until every policy check completes. For long transcripts or slow LLM responses (>5 seconds), this creates unacceptable latency. Async allows horizontal scaling of the worker pool independently of the web tier.

### Why a rule engine?
Hardcoded detection would be unmaintainable and invisible to non-engineers. By storing detection configuration in the database as JSON (keywords, patterns, scopes, trigger conditions), compliance teams can update rules without code changes. Policy versioning means historical evaluations remain stable when rules change.

### Why optional LLM evaluation?
Deterministic rules catch explicit violations (a phrase is present or absent). LLMs can identify contextual risks — a conversation where the agent never explicitly says "guaranteed" but strongly implies it. The LLM supplements the deterministic engine, never replaces it, and falls back gracefully when unavailable.

### Why Docker?
Reproducible builds across environments. The pom.xml and package-lock.json pin every dependency version. Docker Compose brings up the full stack from scratch with one command.

### Why modular architecture?
Each package has a clear responsibility. The evaluation interface (ConversationEvaluator) lets us add new evaluators without changing the pipeline. The audit logger uses a separate transaction so audit records survive even if the main operation fails.

---

## C. Code Walkthrough

### Key classes and their purpose

**EvaluationPipeline** (`service/EvaluationPipeline.java`)
The orchestrator. It loads the call, snapshots policy versions, creates an Evaluation record, runs all evaluators, scores, persists violations, creates incidents, and ACKs the message. This is where all the invariants come together.

**DeterministicEvaluator** (`evaluation/DeterministicEvaluator.java`)
The core rule engine. Reads detection configuration JSON from each PolicyVersion and applies the appropriate check. Three types: keyword_absence (required phrases must be present), keyword_presence (banned phrases must be absent), pattern_match (regex). Always available, no external dependencies.

**RiskScorer** (`scoring/RiskScorer.java`)
Converts a list of violations into a 0–100 score. Deduplicates by policy code (same policy counts once). A CRITICAL severity violation forces the level to CRITICAL regardless of numeric score. The algorithm is documented and configurable.

**EvaluationWorker** (`messaging/EvaluationWorker.java`)
The RabbitMQ consumer. Manual ACK mode: ACK only after successful processing and persistence. NACK with requeue on transient failures. NACK to DLQ after max retries.

**IdempotencyService** (`service/IdempotencyService.java`)
Redis-backed fast idempotency check. Returns true only on first registration. Falls back gracefully if Redis is unavailable — the database unique constraint is the safety net.

**AuditLogger** (`audit/AuditLogger.java`)
Writes audit records in a separate `REQUIRES_NEW` transaction, so audit entries persist even if the calling transaction rolls back.

---

## D. Engineering Interview Questions

### Java OOP

**Q: What is the purpose of the ConversationEvaluator interface?**
A: It defines a contract that both DeterministicEvaluator and LLMEvaluator implement. The EvaluationPipeline depends on the interface, not concrete implementations. Adding a new evaluator type requires implementing two methods — `evaluate()` and `isAvailable()` — without touching the pipeline.

**Q: Why use Lombok annotations?**
A: Lombok generates boilerplate (getters, setters, constructors, builders) at compile time. This keeps entity and DTO classes concise without sacrificing readability. The generated code is identical to what you'd write by hand.

**Q: Explain the Builder pattern used in ViolationCandidate.**
A: `@Builder` generates a fluent builder API. This avoids long constructor call chains and makes it clear which fields are being set. ViolationCandidate is immutable after construction — it's assembled by the evaluator and then passed to the scorer and persister.

**Q: What is the difference between @Transactional(readOnly=true) and @Transactional?**
A: `readOnly=true` hints to JPA and the database driver to optimize for reads — no dirty checking, potentially using read replicas. Regular `@Transactional` enables write operations. Using readOnly where appropriate reduces overhead.

**Q: Explain the @PrePersist lifecycle hook.**
A: `@PrePersist` runs before an entity is first saved to the database. We use it to set `createdAt` and `updatedAt` timestamps automatically, so callers never forget to set them.

### Collections and Streams

**Q: Where are Java Streams used in Echo?**
A: In EvaluationPipeline for filtering violations: `result.getViolations().stream().filter(...).forEach(...)`. In PolicyService for collecting active policy versions. In RiskScorer for summing violation weights.

**Q: How does the policy code deduplication in RiskScorer work?**
A: We use `putIfAbsent` on a LinkedHashMap keyed by policy code. The first occurrence wins. The map values are summed for the total score.

### Multithreading

**Q: How does the RabbitMQ worker handle concurrency?**
A: `SimpleRabbitListenerContainerFactory` is configured with `setConcurrentConsumers(3)` and `setMaxConcurrentConsumers(10)`. Spring AMQP manages a thread pool of consumer threads. Each thread processes messages independently. Database transactions prevent race conditions on the same call.

**Q: Why is AuditLogger marked @Async?**
A: Audit writes should not slow down or fail the main operation. By running in a separate thread (`REQUIRES_NEW` transaction), audit records are written independently. If audit writing fails, it logs the error but doesn't roll back the main transaction.

**Q: What's the concurrency risk in EvaluationPipeline?**
A: If two workers receive the same callId (which shouldn't happen, but could if messages are duplicated), they'd both try to evaluate the same call. The database transaction handles this — the second transaction would see the evaluation already exists. The idempotency check on external_call_id prevents the duplicate from entering the system in the first place.

### Spring Boot

**Q: How does JWT authentication work in Echo?**
A: The JwtAuthenticationFilter runs before every request. It extracts the Bearer token from the Authorization header, validates the HMAC-SHA256 signature using JwtTokenProvider, and loads the user from the database. It then sets the SecurityContext so Spring Security knows who is making the request.

**Q: How is role-based access control implemented?**
A: SecurityConfig maps URL patterns to roles. Admin-only operations (POST /api/policies) require `hasRole('ADMIN')`. Reviewer operations use `hasAnyRole('ADMIN','REVIEWER')`. The roles come from the JWT `role` claim, which is populated from the database user record at login.

**Q: How does @Cacheable work for policy versions?**
A: The `@Cacheable("activePolicies")` annotation on `loadActivePolicyVersions()` caches the result in memory. Subsequent calls return the cached value without hitting the database. The cache is invalidated by `@CacheEvict` when a policy is created, updated, or toggled.

**Q: What does spring.jpa.hibernate.ddl-auto=validate do?**
A: At startup, Hibernate checks that the database schema matches the entity definitions. If a table or column is missing or has the wrong type, the application fails to start. This catches schema drift early. Flyway manages the actual schema creation.

### JPA and Hibernate

**Q: Why is the Conversation entity separate from Call?**
A: Transcripts can be large (thousands of characters). Embedding the transcript in the Call entity means every call list query loads all transcript text. The separate Conversation entity lets the API return call metadata without fetching transcript content until needed.

**Q: Why use FetchType.LAZY?**
A: Lazy loading means associated entities are not loaded from the database until accessed. This avoids N+1 query problems and unnecessary data loading. We explicitly load what we need in service methods.

**Q: Explain optimistic vs. pessimistic locking. Does Echo use either?**
A: Pessimistic locking acquires a database lock before reading. Optimistic locking reads the data and checks a version number at write time, failing if someone else changed it. Echo uses database transactions for consistency. For the idempotency use case, the UNIQUE constraint on external_call_id acts as a form of optimistic concurrency — only one transaction can insert a given key.

### SQL and Indexing

**Q: Why is there an index on calls(called_at DESC)?**
A: Most queries fetch recent calls ordered by time. A descending B-tree index on called_at supports range scans and ORDER BY efficiently, avoiding a full table sort.

**Q: Why is external_call_id both indexed and UNIQUE?**
A: UNIQUE creates an implicit index and enforces the constraint at the database level. The index speeds up idempotency lookups. The constraint provides the hard guarantee against duplicates.

**Q: Explain a query that could cause performance problems at high volume.**
A: The `countByPolicyCode()` query does a full scan of the violations table with a GROUP BY. At millions of rows, this becomes slow. The fix is to maintain a materialized summary table updated by triggers or background jobs.

### Transactions and ACID

**Q: Which ACID properties does the evaluation pipeline rely on?**
A: Atomicity: the Evaluation record and all Violation records are saved in one transaction — either all succeed or all roll back. Consistency: foreign key constraints ensure a Violation always references a valid Evaluation and PolicyVersion. Isolation: concurrent evaluations don't see each other's uncommitted writes. Durability: PostgreSQL ensures committed evaluations survive crashes.

**Q: What happens if the database goes down during an evaluation?**
A: The EvaluationWorker catches the exception. It NACKs the message with requeue=true. The message stays in RabbitMQ. When the database recovers, the worker retries the message. After max retries, it goes to the dead-letter queue for manual review.

### RabbitMQ

**Q: Why use manual acknowledgement?**
A: Automatic ACK happens immediately when the message is delivered, before processing. If the worker crashes during processing, the message is lost. Manual ACK only happens after successful processing and persistence — if anything fails, the message is NACK'd and remains in the queue.

**Q: What is a dead-letter queue?**
A: When a message is NACK'd with requeue=false (or expires), RabbitMQ routes it to a configured dead-letter exchange and queue. This prevents message loss while preventing infinite retry loops. We read from the DLQ to log failures and manually investigate.

**Q: What's the x-dead-letter-exchange argument?**
A: It's a RabbitMQ queue argument that specifies where to route rejected messages. We configure the main evaluation queue to route dead-lettered messages to our DLX, which forwards them to the DLQ.

### Redis

**Q: How does Redis prevent duplicate processing?**
A: `setIfAbsent` (Redis SET NX) atomically sets a key only if it doesn't exist, returning true only on the first call for that key. Concurrent duplicate calls race to set the key — only one wins. The database constraint catches any duplicates that slip through if Redis is unavailable.

**Q: What happens if Redis goes down?**
A: IdempotencyService catches the exception and returns `true` (optimistic — allow the request). The database unique constraint on `external_call_id` is the hard guarantee. A short Redis outage means a brief window where duplicate calls might reach the database, but the DB constraint will reject them with a constraint violation.

### Distributed Systems

**Q: Is Echo a distributed system?**
A: Echo is designed as a monolith with external infrastructure dependencies (PostgreSQL, Redis, RabbitMQ). It can be horizontally scaled by running multiple instances against the same infrastructure. This is a distributed system in the sense that multiple nodes share state through external services.

**Q: What is the CAP theorem and how does it apply here?**
A: CAP says a distributed system can guarantee at most two of: Consistency, Availability, Partition tolerance. Echo prioritizes Consistency (using transactions and unique constraints) and Availability (asynchronous queue allows ingestion even if evaluation is slow). Under a network partition, we'd prefer to reject requests than accept potentially inconsistent data.

**Q: How would you scale Echo to 1 million calls per day?**
A: Run multiple backend instances. Each connects to the same RabbitMQ cluster and PostgreSQL. For the database, add read replicas for analytics queries. For the queue, increase worker concurrency. For policy caching, replace the in-process ConcurrentMapCacheManager with Redis to share cache across instances.

### Testing

**Q: Why don't you test the EvaluationPipeline with unit tests?**
A: EvaluationPipeline orchestrates many dependencies (database, RabbitMQ, multiple services). Unit testing it would require mocking everything, making the test fragile and not meaningful. The important logic lives in DeterministicEvaluator and RiskScorer — those are tested in isolation. The pipeline is better tested with integration tests (Testcontainers).

**Q: What is the purpose of the InvariantTest class?**
A: It explicitly proves business guarantees. Rather than just testing "does this method return X", invariant tests prove "this system property holds". For example, the idempotency test proves the scorer produces the same result when called twice on the same input.

---

## E. Project Defense

**Q: Can Echo actually handle 100,000 calls per day?**
A: The architecture is designed for it. 100,000/day = 1.16/s average. A single backend instance with 10 RabbitMQ workers can sustain significantly higher rates. The load test measures actual throughput. I would not claim a specific number without running the benchmark on documented hardware.

**Q: What happens if a worker crashes mid-evaluation?**
A: The message is not ACK'd. RabbitMQ keeps the message in the queue and re-delivers it to another worker. The Evaluation record may be in RUNNING state — the worker that picks it up will start fresh, potentially creating a second evaluation record for the same call. This is handled by the idempotency design: the call record already exists, so the pipeline finds it. A database transaction wraps the full evaluation, so partial results don't persist.

**Q: What if two workers process the same call simultaneously?**
A: RabbitMQ delivers each message to exactly one consumer at a time. If the same call somehow gets duplicated in the queue (which the idempotency check prevents), both workers would try to evaluate the same call_id. The second worker would find the call already in EVALUATING state and either skip it or the transaction would serialize.

**Q: How do you prevent an LLM from suppressing deterministic violations?**
A: LLM findings are purely additive. The pipeline runs deterministic evaluation first, collects all findings, then runs LLM and adds only findings for policy codes not already flagged. The LLM cannot remove, modify, or override a deterministic finding.

**Q: What if the LLM returns malformed JSON?**
A: `LLMEvaluator.parseResponse()` wraps the parsing in a try-catch. Any parse failure returns an empty list of violations and logs a warning. The deterministic results are unaffected. The evaluation completes with deterministic findings only.

**Q: What are the false positive risks?**
A: The keyword_presence check is phrase-level, not word-level. "not guaranteed" would not trigger the "guaranteed returns" phrase. However, partial phrase matches could occur. The contextWindow in the config extracts surrounding text so reviewers can judge. Incidents allow reviewers to mark findings as FALSE_POSITIVE.

**Q: What happens if the policy detection config JSON is malformed?**
A: `DeterministicEvaluator.applyPolicy()` wraps JSON parsing in a try-catch per policy. A malformed config logs an error and skips that policy, but other policies continue to run. The evaluation does not fail entirely.

**Q: How would you handle policy updates during an active evaluation run?**
A: The policy snapshot is taken at the start of the evaluation (EvaluationContext.policyVersionSnapshot). The snapshot is passed through the entire pipeline. A policy update after the snapshot was taken has no effect on the in-progress evaluation. This is Invariant 4.

---

## F. Trade-off Analysis

**Why not microservices?**
Microservices add operational complexity: service discovery, distributed tracing, network latency between services, independent deployment pipelines. For a project of this scope, a well-structured monolith with clear module boundaries achieves the same separation with less complexity. If the ingestion tier needed to scale independently of the evaluation tier, splitting them would make sense.

**Why not Kafka instead of RabbitMQ?**
Kafka is better for high-throughput event streaming with long retention and replay. RabbitMQ is simpler for task queues with acknowledgement semantics. At 100,000 calls/day, RabbitMQ is more than adequate. The dead-letter queue concept maps naturally to RabbitMQ's model.

**Why not Elasticsearch for search?**
Search requirements are basic — filtering by agent ID, date range, status. PostgreSQL indexes handle this well at this scale. Elasticsearch would add operational complexity and cost without meaningful benefit at this volume.

**Current limitations:**
1. In-process policy cache doesn't work correctly across multiple instances — needs Redis-backed cache
2. The LLM evaluator adds latency that affects throughput if many calls require it
3. Analytics queries become slow at millions of rows without materialized views
4. No rate limiting on the ingestion API
5. The policyBundleVersion is a sum of individual policy versions — not a true atomic snapshot identifier
