# Echo REST API

Full OpenAPI documentation available at: `http://localhost:8080/swagger-ui.html`

## Authentication

All endpoints (except `/api/auth/login` and `/actuator/health`) require a Bearer JWT token.

```
Authorization: Bearer <token>
```

## Endpoints

### Authentication
| Method | Path | Role | Description |
|--------|------|------|-------------|
| POST | `/api/auth/login` | Public | Login and get JWT tokens |
| GET | `/api/auth/me` | Any | Get current user profile |

### Calls
| Method | Path | Role | Description |
|--------|------|------|-------------|
| POST | `/api/calls` | Any | Ingest a new call transcript |
| GET | `/api/calls` | Any | List calls (paginated) |
| GET | `/api/calls/{id}` | Any | Get single call |
| GET | `/api/calls/{id}/evaluations` | Any | Get evaluation history for a call |
| POST | `/api/calls/{id}/reprocess` | Any | Re-queue a call for evaluation |

### Policies
| Method | Path | Role | Description |
|--------|------|------|-------------|
| GET | `/api/policies` | Any | List all policies |
| POST | `/api/policies` | ADMIN | Create a new policy |
| GET | `/api/policies/{id}` | Any | Get policy with version history |
| PUT | `/api/policies/{id}` | ADMIN | Update policy (creates new version) |
| PATCH | `/api/policies/{id}/status?enabled=` | ADMIN | Enable/disable policy |

### Violations
| Method | Path | Role | Description |
|--------|------|------|-------------|
| GET | `/api/violations` | Any | List violations (paginated) |
| GET | `/api/violations/{id}` | Any | Get single violation |

### Incidents
| Method | Path | Role | Description |
|--------|------|------|-------------|
| GET | `/api/incidents` | Any | List incidents (paginated) |
| GET | `/api/incidents/{id}` | Any | Get incident with history |
| PATCH | `/api/incidents/{id}/status` | REVIEWER+ | Update incident status |
| POST | `/api/incidents/{id}/assign` | REVIEWER+ | Assign reviewer |
| POST | `/api/incidents/{id}/notes` | REVIEWER+ | Add resolution note |

### Analytics
| Method | Path | Role | Description |
|--------|------|------|-------------|
| GET | `/api/analytics/overview` | Any | Dashboard KPI summary |
| GET | `/api/analytics/violations` | Any | Violations by policy code |
| GET | `/api/analytics/violations/severity` | Any | Violations by severity |

### Audit
| Method | Path | Role | Description |
|--------|------|------|-------------|
| GET | `/api/audit-logs` | Any | List audit log entries |

### Simulation
| Method | Path | Role | Description |
|--------|------|------|-------------|
| POST | `/api/simulation/calls` | REVIEWER+ | Simulate calls by scenario |
| POST | `/api/simulation/bulk?count=` | REVIEWER+ | Bulk simulate calls |
| GET | `/api/simulation/status` | Any | List available scenarios |

### System
| Method | Path | Description |
|--------|------|-------------|
| GET | `/actuator/health` | Health check |
| GET | `/actuator/prometheus` | Prometheus metrics |

## Call Ingest Request

```json
{
  "externalCallId": "CALL-20240601-001",
  "agentId": "AGENT-001",
  "customerId": "CUST-1001",
  "calledAt": "2024-06-01T10:00:00Z",
  "durationSeconds": 180,
  "channel": "PHONE",
  "transcript": "AGENT: Hello...\nCUSTOMER: Hi...",
  "synthetic": false
}
```

The `externalCallId` is the idempotency key. Resubmitting the same ID returns HTTP 409.

## Pagination

All list endpoints support:
```
?page=0&size=20&sort=createdAt,desc
```

## HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200 | OK |
| 201 | Created |
| 202 | Accepted (call queued for processing) |
| 400 | Validation error |
| 401 | Missing or invalid token |
| 403 | Insufficient role |
| 404 | Resource not found |
| 409 | Conflict (duplicate externalCallId) |
| 500 | Internal server error |
