# Integration Tests

Integration tests use Testcontainers to spin up PostgreSQL, Redis, and
RabbitMQ containers. They require Docker to be available on the machine.

Test sources live in `src/test/java/com/echo/integration/` (to be added
when Docker is available in the development environment).

Planned coverage:
- Call ingestion → queue publication → worker processing (end-to-end)
- PostgreSQL persistence with Flyway migrations
- RabbitMQ retry and dead-letter behaviour
- Incident creation and audit log entries
