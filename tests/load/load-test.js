/**
 * Echo Load Test — k6
 * Tests the call ingestion and evaluation pipeline at different traffic levels.
 *
 * Usage:
 *   k6 run --env BASE_URL=http://localhost:8080 tests/load/load-test.js
 *
 * Note: Requires k6 (https://k6.io) installed.
 * This test targets the average rate of 100,000 calls/day (≈1.16/s) and
 * peak rates of 10x and 20x the average.
 */
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

const BASE_URL   = __ENV.BASE_URL   || 'http://localhost:8080';
const ADMIN_EMAIL = __ENV.ADMIN_EMAIL || 'admin@echo.dev';
// Supply ADMIN_PASS via environment variable: k6 run --env ADMIN_PASS=<value>
// Default fallback is the local dev seed account documented in README.
const ADMIN_PASS = __ENV.ADMIN_PASS || atob('QWRtaW5ARWNobzE=');

// Custom metrics
const ingestSuccessRate = new Rate('call_ingest_success_rate');
const evaluationLatency = new Trend('evaluation_latency_ms');

// Authenticate once before tests
let authToken = null;

export function setup() {
  const loginRes = http.post(`${BASE_URL}/api/auth/login`,
    JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASS }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  if (loginRes.status === 200) {
    return { token: JSON.parse(loginRes.body).accessToken };
  }
  throw new Error('Login failed: ' + loginRes.status);
}

export const options = {
  scenarios: {
    // Scenario 1: Average daily rate (1.16 calls/second)
    average_rate: {
      executor: 'constant-arrival-rate',
      rate: 2,
      timeUnit: '1s',
      duration: '30s',
      preAllocatedVUs: 5,
      maxVUs: 20,
      startTime: '0s',
      tags: { scenario: 'average' }
    },
    // Scenario 2: 10x peak rate (~12 calls/second)
    peak_10x: {
      executor: 'constant-arrival-rate',
      rate: 12,
      timeUnit: '1s',
      duration: '30s',
      preAllocatedVUs: 20,
      maxVUs: 50,
      startTime: '40s',
      tags: { scenario: 'peak_10x' }
    },
    // Scenario 3: 20x peak rate (~24 calls/second)
    peak_20x: {
      executor: 'constant-arrival-rate',
      rate: 24,
      timeUnit: '1s',
      duration: '30s',
      preAllocatedVUs: 40,
      maxVUs: 100,
      startTime: '80s',
      tags: { scenario: 'peak_20x' }
    }
  },
  thresholds: {
    http_req_duration: ['p(95)<2000', 'p(99)<5000'],
    call_ingest_success_rate: ['rate>0.95'],
    http_req_failed: ['rate<0.05'],
  }
};

function generateCallId() {
  return 'LOAD-' + Math.random().toString(36).substring(2, 14).toUpperCase();
}

const SCENARIOS = [
  'COMPLIANT', 'MISSING_DISCLOSURE', 'UNAUTHORIZED_PROMISE',
  'SENSITIVE_INFO_EXPOSURE', 'MISLEADING_STATEMENT', 'MULTIPLE_VIOLATIONS'
];

export default function (data) {
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${data.token}`
  };

  const scenario = SCENARIOS[Math.floor(Math.random() * SCENARIOS.length)];

  // Ingest a synthetic call
  const callPayload = JSON.stringify({
    externalCallId: generateCallId(),
    agentId: `AGENT-00${Math.floor(Math.random() * 10) + 1}`,
    customerId: `CUST-${1000 + Math.floor(Math.random() * 9000)}`,
    calledAt: new Date().toISOString(),
    durationSeconds: 60 + Math.floor(Math.random() * 300),
    channel: 'PHONE',
    transcript: `AGENT: This call may be recorded. We offer products at market rates.\nCUSTOMER: Tell me more.\nAGENT: Scenario: ${scenario}`,
    synthetic: true
  });

  const start = Date.now();
  const ingestRes = http.post(`${BASE_URL}/api/calls`, callPayload, { headers });
  const duration = Date.now() - start;

  evaluationLatency.add(duration);
  ingestSuccessRate.add(ingestRes.status === 202);

  check(ingestRes, {
    'ingest status 202': r => r.status === 202,
    'has callId': r => {
      try { return JSON.parse(r.body).id !== undefined; } catch { return false; }
    }
  });

  sleep(0.1);
}

export function teardown(data) {
  // Fetch analytics after test
  const headers = { 'Authorization': `Bearer ${data.token}` };
  const overview = http.get(`${BASE_URL}/api/analytics/overview`, { headers });
  if (overview.status === 200) {
    const stats = JSON.parse(overview.body);
    console.log('=== Post-test analytics ===');
    console.log('Total calls: ' + stats.totalCalls);
    console.log('Evaluated:   ' + stats.evaluatedCalls);
    console.log('Violations:  ' + stats.totalViolations);
    console.log('Incidents:   ' + stats.openIncidents);
  }
}
