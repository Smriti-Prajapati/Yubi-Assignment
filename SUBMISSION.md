# Problem 4 - AI Voice Agent Safety & Invariant Verification

**Project Name:** Echo
**Candidate Name:** Smriti Prajapati
**Institution & Roll Identifier:** [College Name | Roll Number]
**GitHub Repository:** https://github.com/Smriti-Prajapati/Yubi-Assignment
**Target Commit Hash:** Supplied separately to the campus coordinator; corresponds to the submitted repository commit.

---

## 1. Problem Definition

Financial services companies deploy AI voice agents for customer conversations at scale. These agents can make unauthorized guarantees, skip mandatory disclosures, or expose sensitive data. At 100,000 calls per day, manual review is not feasible. The core challenge is automated detection with traceable evidence -- a violation without transcript evidence is unactionable for a compliance reviewer.

## 2. Solution Approach

A call enters Echo through a REST API. The system validates the payload, checks for duplicates using Redis and a database unique constraint, persists the call, and publishes an evaluation event to RabbitMQ. Workers consume events asynchronously. Each worker snapshots active policy versions at evaluation start (preserving Invariant 4 -- policy changes mid-flight do not affect in-progress evaluations), runs the transcript through the rule engine, scores violations, and persists results. The message is acknowledged only after successful database persistence.

The rule engine checks eight policies using three detection types: keyword absence (required phrases must be present), keyword presence (banned phrases must not appear), and pattern matching. Each violation requires a transcript evidence quote. An optional LLM evaluator supplements findings with contextual analysis; it falls back gracefully if unavailable. Incidents are auto-created when the risk score crosses a configurable threshold.

## 3. User Interface Design

The dashboard presents six KPI cards (total calls, evaluated, violations, critical incidents, compliance rate, average evaluation time), a calls-over-time chart, a violation severity distribution, and recent incidents. The Call Detail page shows the transcript with AGENT/CUSTOMER speaker labels, expandable violation cards with highlighted evidence, and a risk score gauge. Policy and incident pages include role-gated controls -- reviewers update incident status; admins manage policies with confirmation dialogs. Three distinct dashboards serve Admin, Reviewer and Viewer roles.

## 4. System Architecture & Technical Approach

Backend: Java 17, Spring Boot 3.2.5, PostgreSQL (Flyway migrations V1-V8), RabbitMQ (manual ACK, dead-letter queues), Redis (idempotency cache). The evaluation interface (ConversationEvaluator) lets deterministic and LLM evaluators coexist. Detection configuration is stored as JSON in PolicyVersion records -- compliance teams update rules without code changes. Policy updates create new versions; historical evaluations reference their snapshot. Risk scoring: CRITICAL = 40 points, HIGH = 25, MEDIUM = 12, LOW = 5; unique policies only; capped at 100. A CRITICAL violation forces the risk level to CRITICAL regardless of numeric score.

## 5. Invariants, Concurrency & Edge Conditions

Idempotency: Redis setIfAbsent plus PostgreSQL UNIQUE(external_call_id). Redis handles the common case; the DB constraint catches races when Redis is unavailable. Policy snapshot: active versions captured at evaluation start, passed through the full pipeline. Workers NACK with requeue on transient failure and route to dead-letter queue after three retries. The DeterministicEvaluator has no external dependencies and is always available. LLM findings are additive only -- they cannot remove or override deterministic violations. RBAC is enforced server-side on every API endpoint, not only by hiding frontend buttons.

## 6. Empirical Benchmarks & Performance Metrics

Unit and invariant test results (measured): 31 tests, 0 failures, 0 errors. DeterministicEvaluatorTest: 15 pass. RiskScorerTest: 9 pass. InvariantTest: 7 pass. Execution: approximately 2 seconds. Average evaluation latency measured from live system: 47ms per call across 427 evaluated calls. Load test results require Docker -- see docs/benchmarks.md. Architecture target: 100,000 calls/day = 1.16 calls/second average. Async pipeline with 3-10 workers is designed to exceed this.

## 7. Trade-Off Analysis & Scalability Limits

Asynchronous RabbitMQ processing was chosen so ingestion never blocks on evaluation time. The main bottleneck at scale is analytics aggregate queries (full table scans on violations). At millions of rows, materialized views are needed. The in-process policy cache does not synchronize across instances -- multi-instance deployments need Redis-backed cache. LLM evaluation adds 5-30 seconds per call and costs per token; at scale, selective activation is required. Scaling beyond one node: multiple instances consume from the same RabbitMQ queue against shared PostgreSQL.

## 8. AI Assistance Audit Log

Tool used: Kiro (IDE coding assistant). Assistance provided: code generation for entity classes, service implementations, controllers, test scaffolding and frontend components.

**AI error detected and corrected:** The initial RiskScorerTest asserted MEDIUM risk level for a score of 12 points. The documented thresholds define 0-19 as LOW and 20-49 as MEDIUM. Score 12 is LOW. The test failure was: expected MEDIUM but was LOW. The test was corrected to assert RiskLevel.LOW for score 12, confirming the scoring algorithm implements the documented thresholds correctly.

Additionally, the first generated EvaluationPipeline called loadActivePolicyVersions() without a snapshot, which violated Invariant 4. The snapshot mechanism was added explicitly after reviewing the invariant requirements.
