
# Problem 4 – AI Voice Agent Safety & Invariant Verification

**Project Name:** Echo  
**Candidate Name:** Smriti Prajapati  
**Institution & Roll Identifier:** Vellore Institute of Technology, Bhopal | 23BCE11456  
**GitHub Repository Link:** https://github.com/Smriti-Prajapati/Yubi-Assignment  
**Target Commit Hash:** `c41508b1f7d5e362d004cf81b992dc12fd4ce410`

---

## 1. Problem Definition

Financial-services voice agents may make unauthorized promises, omit disclosures, mislead customers or expose sensitive information. Manually reviewing 100,000 daily calls is impractical. The challenge is to detect violations continuously, preserve evidence and support human review.

## 2. Solution Approach with Use Case

Echo audits submitted call transcripts against configurable compliance policies.

1. A voice-agent platform submits a transcript and call metadata through a REST API.
2. Echo validates the request and checks for duplicate submissions.
3. The call is persisted and an evaluation event is published to RabbitMQ.
4. A worker consumes the event and captures the active policy versions for that evaluation.
5. The transcript is checked by the deterministic rule engine; optional LLM analysis supplements contextual checks.
6. Findings are assigned risk scores and supporting transcript evidence.
7. High-risk evaluations generate incidents for human review.

The asynchronous queue keeps ingestion separate from evaluation. Deterministic checks provide predictable baseline behaviour; optional LLM analysis adds contextual assessment but cannot remove or override deterministic findings.

## 3. User Interface Design

The React dashboard shows call volume, evaluation status, violations, critical incidents, compliance rate and latency. Call details show speaker-labelled transcripts, evidence and risk scores. Policy and incident pages support administration and review. Admin, Reviewer and Viewer roles have distinct permissions.

## 4. System Architecture & Technical Approach

**Technology:** Java 17, Spring Boot 3.2.5, PostgreSQL, Flyway, Redis, RabbitMQ and React.

The Spring Boot API validates and persists calls. Redis `setIfAbsent` provides a fast idempotency check; a PostgreSQL unique constraint provides a durable safeguard. RabbitMQ decouples ingestion from evaluation. Workers pass a policy-version snapshot through the pipeline.

The `ConversationEvaluator` interface separates deterministic evaluation from optional LLM-based evaluation. The rule engine supports required-phrase checks, prohibited-phrase checks and pattern matching. Each finding retains transcript evidence.

The risk score is calculated as:

`R = min(100, sum of unique policy weights)`

Weights are CRITICAL = 40, HIGH = 25, MEDIUM = 12 and LOW = 5. A CRITICAL finding forces the overall risk level to CRITICAL.

## 5. Invariants, Concurrency & Edge Conditions

- **Idempotency:** Redis and the database unique constraint prevent duplicate call submissions from being processed as separate calls.
- **Policy consistency:** Each evaluation uses the policy versions captured at its start.
- **Safe message handling:** A message is acknowledged only after successful persistence. Transient failures are retried; messages exceeding the retry limit are routed to a dead-letter queue.
- **Risk bounds:** Risk scores remain between 0 and 100.
- **Evaluator isolation:** LLM findings are additive and cannot override deterministic findings.
- **Authorization:** Role-based access is enforced by backend API endpoints.

Targeted edge cases include duplicate and concurrent submissions, empty or long transcripts, ambiguous wording, multiple violations, policy changes during evaluation and worker failures.

## 6. Empirical Benchmarks & Performance Metrics

The reported automated test run contains 31 passing tests: 15 evaluator tests, 9 risk-scorer tests and 7 invariant tests, with zero failures or errors. Reported average evaluation latency is 47 ms across 427 evaluated calls.

**Benchmark Environment:** Windows 11 (ARM64, Qualcomm Snapdragon X Plus), Java 17. RAM and exact Docker/database runtime configurations were not recorded.

**Baseline and Workload:** 427 evaluated calls from the application's test dataset. Reported average evaluation latency: 47 ms per call. Concurrent workload and latency measurement methodology were not recorded.

The 100,000-calls-per-day figure is the challenge's target workload, not a demonstrated throughput result.

## 7. Trade-Off Analysis & Scalability Limits

RabbitMQ was chosen to prevent evaluation work from blocking ingestion. Deterministic checks offer predictable execution; optional LLM analysis adds contextual coverage but increases latency and operating cost.

At 10× workload, database writes and analytics aggregation queries are likely bottlenecks. Proposed improvements are indexed or materialized analytics views, shared Redis-backed policy caching, database connection tuning and additional queue consumers. LLM evaluation can be limited to ambiguous or high-risk conversations.


## 8. AI Assistance Audit Log

**AI Development Tools:** AI-powered coding assistants and LLM-based tools were used for code suggestions, debugging, test-case generation and reviewing implementation logic.

**Issue Identified and Corrected:**

During risk-scoring test development, an AI-generated test incorrectly expected a score of 12 to be classified as MEDIUM. On checking the configured thresholds, I identified that scores from 0–19 are classified as LOW. I corrected the test assertion to expect `RiskLevel.LOW` and reran the tests.

An initial evaluation pipeline also failed to preserve policy versions throughout evaluation. I identified this during invariant verification and corrected it by capturing active policy versions at evaluation start and passing the snapshot through the pipeline.
