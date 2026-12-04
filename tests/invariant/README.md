# Invariant Tests

Explicit tests that prove the ten system invariants from the problem
specification. Source: `src/test/java/com/echo/invariant/InvariantTest.java`.

| # | Invariant | Test |
|---|-----------|------|
| 2 | Evaluation consistency | `evaluationResult_includesPolicyVersionReference` |
| 3 | Auditability | `everyViolation_hasEvidenceText` |
| 4 | Policy version consistency | `evaluation_usesSnapshotNotLivePolicies` |
| 6 | Safe retries | `evaluation_isIdempotent` |
| 7 | Concurrency safety | `riskScoring_concurrentCallsProduceSameResult` |
| 9 | Evidence integrity | `violationEvidence_relatesToTranscript` |
| 10 | Fail-safe AI behaviour | `deterministicEvaluator_worksWithoutExternalServices` |

Invariants 1, 5, and 8 (idempotency at the API layer, worker crash recovery,
role enforcement) require live infrastructure and are exercised through the
integration tests and manual verification documented in docs/testing.md.

Run:

```bash
mvn test -Dtest=InvariantTest
```
