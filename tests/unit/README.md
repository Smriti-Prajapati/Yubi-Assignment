# Unit Tests

Unit test source lives in `src/test/java/com/echo/` alongside the code it tests
(Maven convention). This directory holds supporting materials for unit testing.

Run:

```bash
mvn test -Dtest=DeterministicEvaluatorTest
```

Covered classes:
- `DeterministicEvaluator` — 15 tests
- `RiskScorer` — 9 tests
