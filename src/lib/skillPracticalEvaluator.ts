import {
  CandidateProfile,
  RadixSkillCategory,
  SkillAssessmentRecord,
  SkillAssessmentTarget,
  getRadixCategoryMeta
} from "@/src/types/talentMatch";
import { normalizeSkillName } from "./candidateApi";
import { SKILL_TOPICS_ROADMAP } from "@/src/data/skillTopics";

export type PracticalDeliverableFormat = "code" | "sql" | "architecture" | "analysis";

export interface PracticalRubricCheck {
  id: string;
  label: string;
  failureHint: string;
  validate: (submission: string) => boolean;
}

export interface PracticalSkillTask {
  id: string;
  title: string;
  category: RadixSkillCategory;
  skillKeys: string[];
  roleContext: string;
  deliverableFormat: PracticalDeliverableFormat;
  scenario: string;
  promptInstructions: string[];
  starterTemplate: string;
  checks: PracticalRubricCheck[];
  studyTopics: string[];
}

export interface PortfolioEvidenceItem {
  kind: "Project" | "Experience" | "Certification" | "Achievement";
  title: string;
  detail: string;
}

function stripCommentsAndWhitespace(text: string): string {
  return text
    .replace(/\/\/.*$/gm, "")
    .replace(/#.*$/gm, "")
    .replace(/--.*$/gm, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function hasSubstantiveSolution(submission: string, starterTemplate: string): boolean {
  const cleanSub = stripCommentsAndWhitespace(submission);
  const cleanStarter = stripCommentsAndWhitespace(starterTemplate);
  if (cleanSub.length < 28) return false;
  if (cleanSub === cleanStarter) return false;
  // Require meaningful net additions or replacements over starter code
  return cleanSub.length >= cleanStarter.length + 14 || submission.trim() !== starterTemplate.trim();
}

export const PRACTICAL_SKILL_TASKS: PracticalSkillTask[] = [
  {
    id: "prac-python",
    title: "Rate-Limited API Retry & Deduplication Handler",
    category: "COD",
    skillKeys: ["python", "flask", "fastapi", "django", "pandas"],
    roleContext: "Backend & Data Engineering",
    deliverableFormat: "code",
    scenario:
      "Your service ingests webhook events from an external payment provider that occasionally retries duplicates and throws HTTP 429 rate-limit errors.",
    promptInstructions: [
      "Implement `process_events(events, seen_ids)` returning newly processed unique event IDs without mutating input lists unexpectedly.",
      "Filter duplicate `event['id']` values in O(1) lookup time using a `set`.",
      "Add exponential backoff handling or explicit retry/error handling (`try`/`except` or status check for 429) and return a structured result."
    ],
    starterTemplate: `def process_events(events: list[dict], seen_ids: set[str]) -> list[str]:
    # TODO: Deduplicate event IDs using seen_ids (O(1) lookup)
    # TODO: Guard against missing 'id' keys or transient errors
    pass`,
    checks: [
      {
        id: "py-dedup",
        label: "Uses set lookup / membership check for O(1) deduplication",
        failureHint: "Check `if event_id not in seen_ids` and record processed IDs in `seen_ids.add(...)`.",
        validate: (s) => /\bnot\s+in\b|\bin\s+seen_ids\b|\.add\(/i.test(s)
      },
      {
        id: "py-iteration",
        label: "Iterates through incoming events safely with key extraction",
        failureHint: "Loop over `events` and extract `event.get('id')` safely.",
        validate: (s) => /\bfor\b[\s\S]*\bin\s+events\b/i.test(s) && /(\.get\(|\[['"]id['"]\])/i.test(s)
      },
      {
        id: "py-error",
        label: "Includes defensive validation or exception handling",
        failureHint: "Handle missing keys or retry/rate-limit errors (`if not ...` / `try` / `except`).",
        validate: (s) => /\b(try|except|if\s+not|raise|continue|backoff|429|sleep)\b/i.test(s)
      },
      {
        id: "py-return",
        label: "Returns newly processed output collection without stub `pass`",
        failureHint: "Replace `pass` and return the collected processed event IDs.",
        validate: (s) => /\breturn\b/i.test(s) && !/^\s*pass\s*$/m.test(stripCommentsAndWhitespace(s))
      }
    ],
    studyTopics: [
      "Time complexity of Python set/dict lookups vs list scans",
      "Idempotency keys and retry-safe webhook consumers",
      "Defensive key access (`dict.get`) and structured exception handling"
    ]
  },
  {
    id: "prac-java",
    title: "Thread-Safe In-Memory Cache Eviction Method",
    category: "COD",
    skillKeys: ["java", "spring boot", "spring", "kotlin"],
    roleContext: "Backend Microservices",
    deliverableFormat: "code",
    scenario:
      "A Spring Boot microservice caches partner rate cards in memory. Under concurrent load, stale entries must expire and capacity must stay bounded.",
    promptInstructions: [
      "Implement `putIfValid(String key, String value)` using `ConcurrentHashMap` or synchronized locking.",
      "Validate null/blank inputs with `IllegalArgumentException` or early guard.",
      "Enforce max capacity eviction when size exceeds `maxEntries`."
    ],
    starterTemplate: `public class RateCardCache {
    private final int maxEntries = 500;
    // TODO: Declare thread-safe map

    public void putIfValid(String key, String value) {
        // TODO: Guard null/blank key, enforce capacity, and store safely
    }
}`,
    checks: [
      {
        id: "java-thread",
        label: "Uses thread-safe structure (`ConcurrentHashMap`, `synchronized`, or `Lock`)",
        failureHint: "Use `ConcurrentHashMap<>` or `synchronized` / `ReentrantLock` for concurrent access.",
        validate: (s) => /\b(ConcurrentHashMap|synchronized|ReentrantLock|ReadWriteLock|Collections\.synchronized)\b/.test(s)
      },
      {
        id: "java-guard",
        label: "Validates null or empty keys before writing",
        failureHint: "Check `key == null || key.isBlank()` (or `isEmpty()`) before inserting.",
        validate: (s) => /(null|isBlank|isEmpty|IllegalArgumentException|Objects\.requireNonNull)/.test(s)
      },
      {
        id: "java-evict",
        label: "Enforces bounded capacity (`maxEntries` check & eviction)",
        failureHint: "Compare `.size() >= maxEntries` and evict/remove an entry before inserting.",
        validate: (s) => /maxEntries|size\(\)|remove\(/i.test(s) && /(\.remove\(|\.clear\(|evict)/i.test(s)
      },
      {
        id: "java-put",
        label: "Persists key-value pair cleanly into the cache",
        failureHint: "Invoke `.put(key, value)` or `.putIfAbsent(...)`.",
        validate: (s) => /\.(put|putIfAbsent|compute)\(/.test(s)
      }
    ],
    studyTopics: [
      "Java concurrency primitives: `ConcurrentHashMap` vs `Collections.synchronizedMap`",
      "LRU / bounded cache eviction strategies in Spring services",
      "Input contract enforcement and defensive null guards"
    ]
  },
  {
    id: "prac-ts-js",
    title: "Async Batch Fetcher with Cancellation & Error Isolation",
    category: "COD",
    skillKeys: ["typescript", "javascript", "node.js", "express", "next.js"],
    roleContext: "Full-Stack & Node.js Engineering",
    deliverableFormat: "code",
    scenario:
      "A dashboard loads user permissions from 3 endpoints concurrently. One failing optional endpoint must not crash the primary response.",
    promptInstructions: [
      "Write an `async` TypeScript/JavaScript function using `Promise.allSettled` (or per-promise `.catch`) so partial failures are isolated.",
      "Support request timeout or `AbortSignal` / `AbortController` propagation.",
      "Type or return separate `fulfilled` results and `failed` diagnostics."
    ],
    starterTemplate: `export async function fetchWithFallback(urls: string[], signal?: AbortSignal) {
  // TODO: Fetch all URLs concurrently without failing the whole batch on a single error
  // TODO: Return { data: unknown[], errors: string[] }
}`,
    checks: [
      {
        id: "ts-settled",
        label: "Uses concurrent error-isolated fetching (`Promise.allSettled` or `.catch` fallback)",
        failureHint: "Use `Promise.allSettled(...)` or wrap each `fetch` with `try/catch` inside `Promise.all`.",
        validate: (s) => /Promise\.allSettled|(\bPromise\.all[\s\S]*catch)/i.test(s)
      },
      {
        id: "ts-abort",
        label: "Passes `signal` / handles `response.ok` HTTP status errors",
        failureHint: "Forward `{ signal }` to `fetch(url, { signal })` and check `!res.ok`.",
        validate: (s) => /\bsignal\b|\bAbortController\b/i.test(s) && /(\.ok\b|\.status\b|throw\s+new\s+Error)/i.test(s)
      },
      {
        id: "ts-partition",
        label: "Separates fulfilled payloads from failed reasons cleanly",
        failureHint: "Inspect `status === 'fulfilled'` / `'rejected'` or collect `data` and `errors` arrays.",
        validate: (s) => /(fulfilled|rejected|errors\.push|catch\s*\()/i.test(s)
      },
      {
        id: "ts-return",
        label: "Returns structured `{ data, errors }` output",
        failureHint: "Return an object containing both succeeded `data` and `errors`.",
        validate: (s) => /\breturn\s*\{[\s\S]*data[\s\S]*errors/i.test(s)
      }
    ],
    studyTopics: [
      "`Promise.all` vs `Promise.allSettled` failure semantics",
      "Fetch `AbortController` lifecycle and HTTP non-2xx handling",
      "TypeScript discriminated unions for async state"
    ]
  },
  {
    id: "prac-react",
    title: "Debounced Search Hook & Race-Condition Cleanup",
    category: "SWE",
    skillKeys: ["react", "react.js", "frontend", "hooks"],
    roleContext: "Frontend Product Engineering",
    deliverableFormat: "code",
    scenario:
      "Rapid typing in a candidate filter input triggers out-of-order network responses, causing stale results to overwrite newer results.",
    promptInstructions: [
      "Write a `useEffect` (or custom hook) that debounces `query` by 300ms using `setTimeout`.",
      "Clean up both the timer (`clearTimeout`) and stale async request (`AbortController` or `cancelled` flag) inside the effect cleanup function.",
      "Handle loading and error state transitions safely."
    ],
    starterTemplate: `function useCandidateSearch(query: string) {
  const [results, setResults] = useState([]);
  // TODO: Add debounced effect + stale-request cleanup
  return results;
}`,
    checks: [
      {
        id: "react-effect",
        label: "Uses `useEffect` with `[query]` dependency array",
        failureHint: "Attach `useEffect(() => { ... }, [query])`.",
        validate: (s) => /\buseEffect\s*\(/.test(s) && /\[[^\]]*query[^\]]*\]/.test(s)
      },
      {
        id: "react-debounce",
        label: "Debounces calls with `setTimeout` and cleans up via `clearTimeout`",
        failureHint: "Schedule `setTimeout` and call `clearTimeout(timer)` in the cleanup return.",
        validate: (s) => /\bsetTimeout\b/.test(s) && /\bclearTimeout\b/.test(s)
      },
      {
        id: "react-race",
        label: "Prevents race conditions using `AbortController` or cancellation flag",
        failureHint: "Use `const controller = new AbortController()` and `controller.abort()` (or `let active = false`) in cleanup.",
        validate: (s) => /(AbortController|\.abort\(|cancelled\s*=\s*true|ignore\s*=\s*true|isActive\s*=\s*false)/i.test(s)
      },
      {
        id: "react-state",
        label: "Updates `setResults` only for valid active responses",
        failureHint: "Call `setResults(...)` when the request completes and has not been cancelled.",
        validate: (s) => /\bsetResults\s*\(/.test(s)
      }
    ],
    studyTopics: [
      "React `useEffect` cleanup ordering and race-condition prevention",
      "Debouncing user input vs cancelling in-flight fetches",
      "Derived state vs redundant `useEffect` state synchronization"
    ]
  },
  {
    id: "prac-sql",
    title: "Cohort Retention & Top-N Per Department Query",
    category: "SQL",
    skillKeys: ["sql", "postgresql", "mysql", "database", "databases", "sqlite", "bigquery"],
    roleContext: "Backend & Analytics Engineering",
    deliverableFormat: "sql",
    scenario:
      "Given `applications(id, candidate_id, company_id, score, created_at)` and `companies(id, name, tier)`, report the top 2 highest-scoring applications per company over the last 30 days.",
    promptInstructions: [
      "Join `applications` with `companies` on `company_id`.",
      "Filter records to the last 30 days (e.g., `created_at >= NOW() - INTERVAL '30 days'`).",
      "Use a window function (`ROW_NUMBER()` or `DENSE_RANK() OVER (PARTITION BY ... ORDER BY score DESC)`) inside a CTE (`WITH`) and filter `<= 2`."
    ],
    starterTemplate: `-- Tables: applications(id, candidate_id, company_id, score, created_at)
--         companies(id, name, tier)
-- TODO: Return top 2 applications per company in the last 30 days`,
    checks: [
      {
        id: "sql-join",
        label: "Joins `applications` and `companies` explicitly",
        failureHint: "Include `JOIN companies ... ON ...company_id = ...id`.",
        validate: (s) => /\bJOIN\s+companies\b/i.test(s) && /\bON\b/i.test(s)
      },
      {
        id: "sql-window",
        label: "Uses window ranking (`ROW_NUMBER` / `DENSE_RANK` with `PARTITION BY`)",
        failureHint: "Use `ROW_NUMBER() OVER (PARTITION BY ... ORDER BY ... DESC)`.",
        validate: (s) => /\b(ROW_NUMBER|DENSE_RANK|RANK)\s*\(\s*\)\s*OVER\s*\([\s\S]*PARTITION\s+BY[\s\S]*ORDER\s+BY/i.test(s)
      },
      {
        id: "sql-date",
        label: "Filters `created_at` to the 30-day lookback window",
        failureHint: "Add a `WHERE` filter on `created_at >= ... 30 day`.",
        validate: (s) => /\bWHERE\b[\s\S]*created_at[\s\S]*(30|INTERVAL|DATEADD|DATE_SUB)/i.test(s)
      },
      {
        id: "sql-topn",
        label: "Filters ranked CTE/subquery to top 2 per partition",
        failureHint: "Wrap in `WITH ranked AS (...)` and select `WHERE rn <= 2`.",
        validate: (s) => /\b(WITH\b|FROM\s*\()/i.test(s) && /<=\s*2|\b<\s*3/.test(s)
      }
    ],
    studyTopics: [
      "Window functions (`ROW_NUMBER`, `RANK`, `DENSE_RANK`) vs `GROUP BY`",
      "Index design for `(company_id, created_at, score DESC)` composite lookups",
      "CTEs and query plan inspection with `EXPLAIN ANALYZE`"
    ]
  },
  {
    id: "prac-nosql-cache",
    title: "Redis Cache-Aside & MongoDB Schema Access Pattern",
    category: "SQL",
    skillKeys: ["redis", "mongodb", "nosql", "dynamodb", "caching"],
    roleContext: "Distributed Data Systems",
    deliverableFormat: "architecture",
    scenario:
      "A high-traffic role directory reads company profiles 50x more often than writes, but occasionally serves stale data after recruiter updates.",
    promptInstructions: [
      "Specify the Cache-Aside read path (check Redis key with TTL, fallback to primary DB, populate Redis).",
      "Describe write invalidation (`DEL` cache key on DB update) and stampede/null-caching safeguards.",
      "Specify key naming, TTL choice, and an index on the underlying MongoDB/DB query field."
    ],
    starterTemplate: `Read Path:
1. Check Redis...
Write / Invalidation Path:
1. Update primary store...
Safeguards & Indexing:`,
    checks: [
      {
        id: "cache-read",
        label: "Defines explicit Cache-Aside lookup -> DB fallback -> cache backfill with TTL",
        failureHint: "Specify checking Redis first, reading DB on cache miss, and setting TTL (`EX` / `SETEX`).",
        validate: (s) => /\b(miss|hit|get|ttl|setex|expire)\b/i.test(s)
      },
      {
        id: "cache-invalidate",
        label: "Invalidates or deletes stale cache keys on write/update",
        failureHint: "Explicitly delete/invalidate the Redis key (`DEL`) after updating the primary database.",
        validate: (s) => /\b(del|delete|invalidat|evict|purge)\b/i.test(s)
      },
      {
        id: "cache-safeguard",
        label: "Addresses stampede, cold-start, or negative caching safeguards",
        failureHint: "Explain lock/singleflight, jittered TTL, or caching empty sentinel values.",
        validate: (s) => /\b(stampede|jitter|lock|mutex|singleflight|null|empty|sentinel|thundering)\b/i.test(s)
      },
      {
        id: "db-index",
        label: "Includes database indexing strategy for primary query fields",
        failureHint: "Specify which fields get an index (`createIndex` / unique index).",
        validate: (s) => /\b(index|createIndex|unique|compound)\b/i.test(s)
      }
    ],
    studyTopics: [
      "Cache-aside vs write-through consistency trade-offs",
      "Cache stampede mitigation (jittered TTLs and request coalescing)",
      "MongoDB compound index ordering (ESR rule: Equality, Sort, Range)"
    ]
  },
  {
    id: "prac-dsa",
    title: "Sliding Window / Graph Dependency Algorithm",
    category: "DSA",
    skillKeys: ["data structures", "algorithms", "dsa", "dynamic programming", "graphs", "trees"],
    roleContext: "Algorithmic Problem Solving",
    deliverableFormat: "code",
    scenario:
      "Given an array of task execution durations `nums` and a budget `k`, find the length of the longest contiguous window whose sum is `<= k` (all positive integers).",
    promptInstructions: [
      "Implement `maxWindowLength(nums, k)` in O(N) time and O(1) extra space using two pointers (`left`, `right`).",
      "Expand `right` adding to `windowSum`, and shrink `left` while `windowSum > k`.",
      "Return the maximum valid window length and handle empty/edge cases."
    ],
    starterTemplate: `function maxWindowLength(nums: number[], k: number): number {
  let left = 0;
  let windowSum = 0;
  let best = 0;
  // TODO: Implement O(N) sliding window
  return best;
}`,
    checks: [
      {
        id: "dsa-loop",
        label: "Uses two-pointer sliding window (`right` expansion + `while` shrink on `left`)",
        failureHint: "Loop `right` from `0` to `nums.length - 1` and shrink `while (windowSum > k)`.",
        validate: (s) => /\bfor\b[\s\S]*\bright\b/i.test(s) && /\bwhile\s*\([^)]*windowSum\s*>\s*k/i.test(s)
      },
      {
        id: "dsa-shrink",
        label: "Decrements `windowSum` by `nums[left]` and increments `left`",
        failureHint: "Inside the `while` loop, subtract `nums[left]` and increment `left++`.",
        validate: (s) => /windowSum\s*-=\s*nums\[left\]/.test(s) && /left\+\+|left\s*\+=\s*1/.test(s)
      },
      {
        id: "dsa-best",
        label: "Tracks maximum length (`Math.max(best, right - left + 1)`)",
        failureHint: "Update `best = Math.max(best, right - left + 1)` after shrinking.",
        validate: (s) => /Math\.max\s*\(\s*best\s*,\s*right\s*-\s*left\s*\+\s*1\s*\)/.test(s)
      },
      {
        id: "dsa-complexity",
        label: "Avoids nested O(N^2) inner scan and returns `best`",
        failureHint: "Ensure only a single outer loop over `right` and `return best`.",
        validate: (s) => /\breturn\s+best\b/.test(s) && (s.match(/\bfor\s*\(/g)?.length ?? 0) <= 1
      }
    ],
    studyTopics: [
      "Two-pointer & sliding window invariants for monotonic constraints",
      "Amortized O(N) pointer movement proofs",
      "Prefix-sum + hashmap extension when negative numbers are present"
    ]
  },
  {
    id: "prac-sysd",
    title: "Scalable Job Ingestion & Notification Architecture",
    category: "SYSD",
    skillKeys: ["system design", "microservices", "distributed systems", "kafka", "rest api", "websockets"],
    roleContext: "Distributed Systems & Architecture",
    deliverableFormat: "architecture",
    scenario:
      "Design a pipeline that receives 10,000 resume/JD analysis requests per minute, runs asynchronous scoring workers, and notifies clients reliably.",
    promptInstructions: [
      "Separate synchronous ingestion API (Load Balancer + API Gateway returning `202 Accepted` with `jobId`) from asynchronous worker processing.",
      "Introduce a durable message queue (Kafka/SQS/RabbitMQ) with dead-letter queue (DLQ) and idempotency keys.",
      "Specify client status delivery (WebSockets / SSE / polling) and horizontal scaling bottlenecks."
    ],
    starterTemplate: `1. Ingestion Tier:
2. Queue & Async Workers:
3. Storage & Idempotency:
4. Client Delivery & Reliability:`,
    checks: [
      {
        id: "sysd-async",
        label: "Decouples HTTP ingestion (`202` / job ID) from async worker pool via message queue",
        failureHint: "Use an API gateway + queue (Kafka/SQS/RabbitMQ) and return a job ID immediately.",
        validate: (s) => /\b(queue|kafka|sqs|rabbitmq|broker|pub\/sub)\b/i.test(s) && /\b(worker|consumer|async|202|jobId)\b/i.test(s)
      },
      {
        id: "sysd-reliability",
        label: "Includes retry policy, dead-letter queue (DLQ), or idempotency handling",
        failureHint: "Specify DLQ/retries and idempotency keys to avoid duplicate processing.",
        validate: (s) => /\b(dlq|dead[- ]letter|idempoten|retry|backoff)\b/i.test(s)
      },
      {
        id: "sysd-scale",
        label: "Addresses horizontal scaling, partitioning, or backpressure/rate limiting",
        failureHint: "Mention load balancer, partition keys, autoscaling, or rate limiting.",
        validate: (s) => /\b(load balancer|partition|shard|autoscale|horizontal|rate limit|backpressure)\b/i.test(s)
      },
      {
        id: "sysd-delivery",
        label: "Specifies real-time status delivery (WebSocket / SSE / polling) and persistent store",
        failureHint: "Explain how clients receive completion state (WebSocket, SSE, or polling + DB).",
        validate: (s) => /\b(websocket|sse|server-sent|polling|postgres|redis|database)\b/i.test(s)
      }
    ],
    studyTopics: [
      "Asynchronous job queues, backpressure, and dead-letter recovery",
      "Idempotent consumer design in at-least-once delivery systems",
      "WebSockets vs SSE vs short polling at scale"
    ]
  },
  {
    id: "prac-cloud",
    title: "Production Containerization, Health Checks & Zero-Downtime Rollout",
    category: "CLOUD",
    skillKeys: ["docker", "kubernetes", "aws", "ci/cd", "github actions", "terraform", "devops"],
    roleContext: "Cloud & Platform Engineering",
    deliverableFormat: "code",
    scenario:
      "A container image is 1.4GB and drops live traffic during deployments because pods terminate before draining active requests.",
    promptInstructions: [
      "Outline a multi-stage `Dockerfile` (builder stage + slim/alpine runtime stage running as non-root `USER`).",
      "Add Kubernetes/container `readinessProbe` vs `livenessProbe` and `preStop` / graceful shutdown (`SIGTERM`).",
      "Describe CI/CD rollout strategy (`RollingUpdate` with `maxUnavailable: 0` or Blue/Green)."
    ],
    starterTemplate: `# Multi-stage Dockerfile & Rollout Configuration
FROM node:20 AS builder
# TODO: Build stage -> slim non-root runtime stage

# Deployment readiness & graceful shutdown:`,
    checks: [
      {
        id: "cloud-multistage",
        label: "Uses multi-stage image build (`FROM ... AS` + slim/alpine runtime + non-root `USER`)",
        failureHint: "Include a second `FROM` runtime stage (`slim`/`alpine`/`distroless`) and non-root `USER`.",
        validate: (s) => (s.match(/\bFROM\b/gi)?.length ?? 0) >= 2 && /\bUSER\b/i.test(s)
      },
      {
        id: "cloud-probes",
        label: "Configures `readinessProbe` / `HEALTHCHECK` to gate traffic until healthy",
        failureHint: "Define `readinessProbe` (and `livenessProbe` or `HEALTHCHECK`) targeting `/health`.",
        validate: (s) => /\b(readinessProbe|livenessProbe|HEALTHCHECK)\b/i.test(s)
      },
      {
        id: "cloud-graceful",
        label: "Handles graceful connection draining (`SIGTERM` / `preStop` / `terminationGracePeriodSeconds`)",
        failureHint: "Specify `SIGTERM` handling, `preStop` hook, or `terminationGracePeriodSeconds`.",
        validate: (s) => /\b(SIGTERM|preStop|terminationGracePeriod|graceful|drain)\b/i.test(s)
      },
      {
        id: "cloud-rollout",
        label: "Defines zero-downtime rollout (`maxUnavailable: 0` / `RollingUpdate` / Blue-Green)",
        failureHint: "Add `RollingUpdate`, `maxUnavailable`, `maxSurge`, or Blue/Green deployment strategy.",
        validate: (s) => /\b(RollingUpdate|maxUnavailable|maxSurge|blue\/green|canary)\b/i.test(s)
      }
    ],
    studyTopics: [
      "Multi-stage Docker builds and least-privilege container hardening",
      "Kubernetes readiness vs liveness vs startup probes",
      "Graceful SIGTERM draining for zero-downtime deployments"
    ]
  },
  {
    id: "prac-ood",
    title: "Extensible Notification Strategy Pattern (SOLID Design)",
    category: "OOD",
    skillKeys: ["oop", "ood", "design patterns", "clean code", "solid"],
    roleContext: "Object-Oriented Software Design",
    deliverableFormat: "code",
    scenario:
      "Refactor a monolithic `if/else` notification sender into an extensible design supporting Email, Slack, and Webhook channels without modifying dispatcher logic.",
    promptInstructions: [
      "Define a `NotificationChannel` interface/abstract contract with a `send(message)` method.",
      "Implement at least two concrete channel classes (`EmailChannel`, `SlackChannel` / `WebhookChannel`).",
      "Inject a map or list of channels into `NotificationDispatcher` adhering to the Open/Closed & Dependency Inversion principles."
    ],
    starterTemplate: `interface NotificationChannel {
  // TODO: Define channel contract
}

class NotificationDispatcher {
  // TODO: Depend on abstraction rather than concrete if/else branches
}`,
    checks: [
      {
        id: "ood-interface",
        label: "Defines explicit channel abstraction (`interface` or `abstract class`)",
        failureHint: "Declare `interface NotificationChannel` or `abstract class` with `send(...)`.",
        validate: (s) => /\b(interface|abstract\s+class)\s+\w+/i.test(s) && /\bsend\s*\(/i.test(s)
      },
      {
        id: "ood-concrete",
        label: "Implements multiple concrete strategies (`implements` / `extends`)",
        failureHint: "Add at least two concrete channel implementations.",
        validate: (s) => (s.match(/\b(implements|extends)\b/gi)?.length ?? 0) >= 2
      },
      {
        id: "ood-di",
        label: "Injects abstractions into `NotificationDispatcher` (Dependency Inversion)",
        failureHint: "Pass channel registry/list via constructor into `NotificationDispatcher`.",
        validate: (s) => /class\s+NotificationDispatcher[\s\S]*constructor\s*\(/i.test(s)
      },
      {
        id: "ood-error",
        label: "Validates unknown channel lookup cleanly",
        failureHint: "Guard missing channel type with an explicit error or fallback.",
        validate: (s) => /\b(throw|Error|if\s*\(\s*!)/i.test(s)
      }
    ],
    studyTopics: [
      "Strategy & Factory patterns for Open/Closed extensibility",
      "Dependency Inversion via constructor injection",
      "Avoiding brittle conditional chains in domain services"
    ]
  },
  {
    id: "prac-ai-ml",
    title: "Leakage-Free ML Evaluation & Imbalanced Classification Pipeline",
    category: "AI",
    skillKeys: ["machine learning", "ai", "scikit-learn", "pytorch", "tensorflow", "nlp", "data science", "statistics"],
    roleContext: "Applied Machine Learning & Data Science",
    deliverableFormat: "code",
    scenario:
      "A fraud model reports 99.1% accuracy on a 1% positive dataset because standardization ran before train/test split and accuracy was the sole metric.",
    promptInstructions: [
      "Perform stratified `train_test_split` FIRST before fitting any scaler/imputer (`Pipeline` / `StandardScaler`).",
      "Address class imbalance (`class_weight='balanced'` or resampling only inside training folds).",
      "Evaluate with Precision-Recall AUC / F1 / Recall instead of raw accuracy."
    ],
    starterTemplate: `# Fix data leakage and evaluation metric issues
# TODO: Stratified split -> Pipeline(scaler + model with class_weight) -> F1 / PR-AUC`,
    checks: [
      {
        id: "ai-split",
        label: "Applies `train_test_split(..., stratify=y)` before fitting transforms",
        failureHint: "Split data with `stratify=y` before fitting scalers or encoders.",
        validate: (s) => /train_test_split[\s\S]*stratify/i.test(s)
      },
      {
        id: "ai-pipeline",
        label: "Uses `Pipeline` (or fits `fit_transform` strictly on `X_train` and `transform` on `X_test`)",
        failureHint: "Wrap `StandardScaler` + classifier inside `Pipeline` or fit strictly on `X_train`.",
        validate: (s) => /\bPipeline\b|fit_transform\s*\(\s*X_train/i.test(s)
      },
      {
        id: "ai-imbalance",
        label: "Handles class imbalance (`class_weight`, `scale_pos_weight`, or train-only SMOTE)",
        failureHint: "Set `class_weight='balanced'` or apply resampling strictly on training data.",
        validate: (s) => /\b(class_weight|scale_pos_weight|SMOTE|threshold)\b/i.test(s)
      },
      {
        id: "ai-metric",
        label: "Evaluates using F1, Precision-Recall AUC, or ROC-AUC instead of raw accuracy",
        failureHint: "Compute `f1_score`, `precision_recall_curve`, `average_precision_score`, or `classification_report`.",
        validate: (s) => /\b(f1_score|average_precision|precision_recall|roc_auc|classification_report|recall_score)\b/i.test(s)
      }
    ],
    studyTopics: [
      "Preventing preprocessing data leakage with `sklearn.pipeline.Pipeline`",
      "Precision-Recall AUC vs ROC-AUC on heavily imbalanced targets",
      "Calibration and decision threshold tuning for business cost"
    ]
  },
  {
    id: "prac-analytics-bi",
    title: "KPI Funnel Anomaly Diagnosis & Executive Data Hygiene",
    category: "APTI",
    skillKeys: ["excel", "power bi", "tableau", "data analysis", "data visualization", "bi", "analytics"],
    roleContext: "Business & Data Analytics",
    deliverableFormat: "analysis",
    scenario:
      "Weekly conversion dropped from 18.4% to 11.2% in your BI dashboard right after a CRM schema update added duplicate lead rows and null timestamps.",
    promptInstructions: [
      "Describe exact deduplication & null-handling steps before computing conversion (`COUNT(DISTINCT lead_id)`).",
      "Segment the funnel by stage and channel/cohort to isolate whether the drop is real product friction or instrumentation loss.",
      "Specify the clean metric definition and visual check (cohort chart / control bounds) you would publish."
    ],
    starterTemplate: `1. Data Hygiene & Deduplication:
2. Funnel Segmentation & Root Cause Isolation:
3. Corrected KPI Formula & Dashboard Safeguard:`,
    checks: [
      {
        id: "bi-dedup",
        label: "Deduplicates inflated denominator using unique entity grain (`DISTINCT` / latest timestamp)",
        failureHint: "Specify counting unique `lead_id` (`COUNT(DISTINCT ...)`) or deduplicating by latest record.",
        validate: (s) => /\b(distinct|dedup|unique|grain|duplicate)\b/i.test(s)
      },
      {
        id: "bi-null",
        label: "Audits and isolates null timestamps / broken tracking events",
        failureHint: "Filter or flag null timestamps and compare event counts across CRM schema cutover.",
        validate: (s) => /\b(null|missing|schema|timestamp|tracking|instrumentation)\b/i.test(s)
      },
      {
        id: "bi-segment",
        label: "Segments conversion funnel by stage, channel, or date cohort",
        failureHint: "Break down drop-off by funnel stage, acquisition channel, or pre/post cutover date.",
        validate: (s) => /\b(cohort|segment|stage|channel|funnel|before|after)\b/i.test(s)
      },
      {
        id: "bi-kpi",
        label: "Defines corrected KPI formula and automated data-quality alert",
        failureHint: "Write explicit numerator/denominator formula and freshness/row-count alert check.",
        validate: (s) => /(\/|divided by|ratio|formula|alert|threshold|monitor)/i.test(s)
      }
    ],
    studyTopics: [
      "Metric grain alignment and avoiding fan-out join inflation",
      "Root-cause segmentation: instrumentation drift vs user behavior change",
      "Automated BI freshness & schema-contract checks"
    ]
  }
];

function buildCategoryFallbackTask(target: SkillAssessmentTarget): PracticalSkillTask {
  const meta = getRadixCategoryMeta(target.category);
  const skill = target.label;

  if (target.category === "NETW" || target.category === "OS") {
    return {
      id: `prac-fallback-${target.key}`,
      title: `${skill} Production Incident Diagnosis & Fix`,
      category: target.category,
      skillKeys: [target.key],
      roleContext: meta.name,
      deliverableFormat: "analysis",
      scenario: `A production service using ${skill} experiences intermittent latency spikes and connection timeouts during peak traffic.`,
      promptInstructions: [
        `Identify the concrete diagnostic commands or telemetry signals you inspect first for ${skill}.`,
        "Pinpoint likely root causes (resource exhaustion, socket states, DNS/TLS, or lock contention).",
        "Provide a measurable remediation and verification step."
      ],
      starterTemplate: `1. Telemetry & Diagnostic Commands (${skill}):
2. Root-Cause Hypothesis:
3. Concrete Fix & Verification Metric:`,
      checks: [
        {
          id: "ops-diag",
          label: "Specifies concrete diagnostic commands, logs, or telemetry metrics",
          failureHint: "Name real diagnostics (e.g., `ss`/`netstat`/`tcpdump`/`top`/`strace`/`iostat`, p95 latency, error rate).",
          validate: (s) => /\b(log|metric|p95|p99|latency|ss|netstat|tcpdump|top|htop|strace|curl|dig|dns|tls|cpu|memory|fd)\b/i.test(s)
        },
        {
          id: "ops-cause",
          label: "Isolates a technical bottleneck or failure mode clearly",
          failureHint: "Explain the bottleneck (connection pool exhaustion, TIME_WAIT, swap thrashing, thread lock, timeout).",
          validate: (s) => /\b(pool|timeout|exhaust|saturation|contention|deadlock|queue|handshake|throttle|oom)\b/i.test(s)
        },
        {
          id: "ops-fix",
          label: "Proposes actionable configuration or architecture remediation",
          failureHint: "Describe a concrete fix (pooling, keepalive, limits, tuning, circuit breaker).",
          validate: (s) => /\b(limit|pool|keepalive|timeout|increase|tune|cache|circuit|backoff|restart)\b/i.test(s)
        },
        {
          id: "ops-verify",
          label: "Defines post-fix verification criteria",
          failureHint: "State how you verify recovery (e.g., load test, p95 drop, 0% 5xx errors).",
          validate: (s) => /\b(verify|confirm|alert|monitor|p95|error rate|load test|sla)\b/i.test(s)
        }
      ],
      studyTopics:
        SKILL_TOPICS_ROADMAP[meta.id]?.levels.slice(4, 7).map((l) => l.topic) || [
          `${skill} observability and bottleneck triage`,
          "Latency vs throughput saturation diagnostics",
          "Graceful timeout and resource limit tuning"
        ]
    };
  }

  if (target.category === "COMM") {
    return {
      id: `prac-fallback-${target.key}`,
      title: `${skill} Technical Trade-Off Brief`,
      category: target.category,
      skillKeys: [target.key],
      roleContext: "Cross-Functional Engineering Collaboration",
      deliverableFormat: "analysis",
      scenario: `You need to align product managers and engineers on delaying a feature by 5 days to resolve a critical reliability gap.`,
      promptInstructions: [
        "State the risk and user impact in clear, non-jargon business terms.",
        "Present two concrete options with trade-offs (timeline, scope, reliability).",
        "Recommend one path with explicit next milestones and owners."
      ],
      starterTemplate: `Executive Summary (Impact & Context):
Options & Trade-Offs:
Recommended Plan & Milestones:`,
      checks: [
        {
          id: "comm-impact",
          label: "Frames technical risk in concrete user or business impact",
          failureHint: "Explain what breaks for users or revenue if shipped unfixed.",
          validate: (s) => /\b(user|customer|impact|risk|downtime|reliability|sla|revenue|data)\b/i.test(s)
        },
        {
          id: "comm-options",
          label: "Compares at least two clear options with trade-offs",
          failureHint: "Contrast Option A vs Option B (timeline vs scope/risk).",
          validate: (s) => /\b(option|alternative|trade[- ]?off|versus|vs\.)\b/i.test(s)
        },
        {
          id: "comm-rec",
          label: "Commits to an explicit recommendation and rationale",
          failureHint: "State which option you recommend and why.",
          validate: (s) => /\b(recommend|propose|prefer|decision)\b/i.test(s)
        },
        {
          id: "comm-next",
          label: "Includes concrete timeline, owner, or measurable milestone",
          failureHint: "Include dates/days, owner roles, or verification milestones.",
          validate: (s) => /\b(day|week|milestone|owner|review|by\s+\w+|metric)\b/i.test(s)
        }
      ],
      studyTopics: [
        "Decision memos and engineering RFC framing",
        "Quantifying technical debt in user/SLO terms",
        "Negotiating scope vs reliability deadlines"
      ]
    };
  }

  return {
    id: `prac-fallback-${target.key}`,
    title: `${skill} Applied Implementation & Verification Task`,
    category: target.category,
    skillKeys: [target.key],
    roleContext: meta.name,
    deliverableFormat: target.category === "COD" || target.category === "SWE" ? "code" : "architecture",
    scenario: `Demonstrate production readiness in ${skill} by outlining an applied implementation, edge-case handling, and verification approach for a real service requirement.`,
    promptInstructions: [
      `Describe or implement a concrete workflow using ${skill} (API, query, module, or pipeline).`,
      "Explain key edge cases, failure modes, and input/state validation.",
      "Specify performance/scalability considerations and how you verify correctness with tests."
    ],
    starterTemplate: `// Applied ${skill} Solution
// 1. Core implementation or design steps:
// 2. Edge cases & error handling:
// 3. Testing & performance considerations:`,
    checks: [
      {
        id: "gen-core",
        label: `Demonstrates concrete ${skill} implementation mechanics or constructs`,
        failureHint: `Include specific ${skill} syntax, APIs, commands, or architectural components.`,
        validate: (s) => stripCommentsAndWhitespace(s).length >= 50
      },
      {
        id: "gen-edge",
        label: "Handles invalid inputs, failures, or boundary edge cases",
        failureHint: "Address null/empty inputs, retries, errors, or boundary conditions explicitly.",
        validate: (s) => /\b(error|exception|null|empty|invalid|edge|fallback|retry|timeout|guard|validate)\b/i.test(s)
      },
      {
        id: "gen-perf",
        label: "Considers complexity, latency, or resource efficiency",
        failureHint: "Discuss time/space complexity, caching, batching, indexing, or scaling.",
        validate: (s) => /\b(complexity|O\(|latency|index|cache|scale|memory|batch|concurrent|async|throughput)\b/i.test(s)
      },
      {
        id: "gen-test",
        label: "Defines automated test cases or observable verification",
        failureHint: "Specify unit/integration tests, assertions, or monitoring metrics.",
        validate: (s) => /\b(test|assert|unit|integration|verify|mock|benchmark|metric)\b/i.test(s)
      }
    ],
    studyTopics:
      SKILL_TOPICS_ROADMAP[meta.id]?.levels.slice(4, 7).map((l) => l.topic) || [
        `${skill} core implementation patterns`,
        `${skill} error handling and boundary testing`,
        `${skill} performance tuning in production`
      ]
  };
}

export function getPracticalTaskForSkill(target: SkillAssessmentTarget): PracticalSkillTask {
  const key = normalizeSkillName(target.key || target.label);

  const exactMatch = PRACTICAL_SKILL_TASKS.find((task) =>
    task.skillKeys.some((sk) => sk === key || key.includes(sk) || sk.includes(key))
  );
  if (exactMatch) return exactMatch;

  const categoryMatch = PRACTICAL_SKILL_TASKS.find(
    (task) => task.category === target.category
  );
  if (
    categoryMatch &&
    (target.category === "SQL" ||
      target.category === "DSA" ||
      target.category === "SYSD" ||
      target.category === "CLOUD" ||
      target.category === "OOD" ||
      target.category === "AI")
  ) {
    return {
      ...categoryMatch,
      id: `${categoryMatch.id}-${key}`,
      title: `${target.label} — ${categoryMatch.title}`
    };
  }

  return buildCategoryFallbackTask(target);
}

export function extractSupportingPortfolioEvidence(
  candidate: CandidateProfile,
  skillLabel: string,
  normalizedKey: string
): PortfolioEvidenceItem[] {
  const needle = normalizedKey || normalizeSkillName(skillLabel);
  if (!needle) return [];
  const labelLower = skillLabel.toLowerCase();
  const out: PortfolioEvidenceItem[] = [];

  const matchesText = (text?: string) => {
    if (!text) return false;
    const lower = text.toLowerCase();
    return lower.includes(needle) || lower.includes(labelLower);
  };

  for (const proj of candidate.projects || []) {
    const stackMatch = (proj.technologiesUsed || []).some(
      (t: string) => normalizeSkillName(t) === needle || matchesText(t)
    );
    if (stackMatch || matchesText(proj.projectName) || matchesText(proj.description)) {
      out.push({
        kind: "Project",
        title: proj.projectName,
        detail: proj.technologiesUsed?.length
          ? `Stack: ${proj.technologiesUsed.slice(0, 4).join(", ")}`
          : proj.description.slice(0, 80)
      });
    }
  }

  for (const intern of candidate.internships || []) {
    const skillMatch = (intern.skillsUsed || []).some(
      (s: string) => normalizeSkillName(s) === needle || matchesText(s)
    );
    if (
      skillMatch ||
      matchesText(intern.role) ||
      matchesText(intern.summary) ||
      matchesText(intern.achievements)
    ) {
      out.push({
        kind: "Experience",
        title: `${intern.role} @ ${intern.companyName}`,
        detail: intern.achievements || intern.summary?.slice(0, 80) || intern.role
      });
    }
  }

  for (const cert of candidate.certifications || []) {
    if (matchesText(cert.title) || matchesText(cert.issuingOrganization)) {
      out.push({
        kind: "Certification",
        title: cert.title,
        detail: cert.issuingOrganization
      });
    }
  }

  for (const hack of candidate.hackathons || []) {
    const stackMatch = (hack.techStack || []).some(
      (t: string) => normalizeSkillName(t) === needle || matchesText(t)
    );
    if (
      stackMatch ||
      matchesText(hack.title) ||
      matchesText(hack.projectName) ||
      matchesText(hack.achievementOrRank)
    ) {
      out.push({
        kind: "Achievement",
        title: hack.title,
        detail: hack.achievementOrRank || hack.projectName
      });
    }
  }

  return out;
}

export interface PracticalEvaluationOutcome {
  record: SkillAssessmentRecord;
  rubricResults: Array<{
    id: string;
    label: string;
    passed: boolean;
    feedback: string;
  }>;
  improvementFeedback: string;
  studyTopics: string[];
}

export function evaluatePracticalSubmission(params: {
  target: SkillAssessmentTarget;
  task: PracticalSkillTask;
  submissionText: string;
  portfolioEvidenceNote?: string;
}): PracticalEvaluationOutcome {
  const { target, task, submissionText, portfolioEvidenceNote } = params;
  const substantive = hasSubstantiveSolution(submissionText, task.starterTemplate);

  const rubricResults = task.checks.map((check) => {
    const passed = substantive && check.validate(submissionText);
    return {
      id: check.id,
      label: check.label,
      passed,
      feedback: passed
        ? "Criterion verified in your submitted solution."
        : !substantive
        ? "Replace the TODO scaffold with your own working logic before evaluating."
        : check.failureHint
    };
  });

  const passedCount = rubricResults.filter((r) => r.passed).length;
  const totalChecks = rubricResults.length || 1;
  const scorePercent = Math.round((passedCount / totalChecks) * 100);

  // Calibrated L1-L10 scale strictly from practical rubric verification (never inflated from self-reports)
  const assessedLevel =
    passedCount === totalChecks
      ? 8
      : scorePercent >= 75
      ? 7
      : scorePercent >= 50
      ? 5
      : scorePercent >= 25
      ? 4
      : 2;

  const status: "strong" | "needs_improvement" =
    scorePercent >= 75 && assessedLevel >= 7 ? "strong" : "needs_improvement";

  const failedItems = rubricResults.filter((r) => !r.passed);
  const improvementFeedback =
    failedItems.length === 0
      ? `All ${totalChecks} practical criteria verified for ${target.label}. Demonstrated production-grade reasoning.`
      : `Passed ${passedCount} of ${totalChecks} practical checks. Focus next on: ${failedItems
          .map((f) => f.label)
          .slice(0, 2)
          .join("; ")}.`;

  const record: SkillAssessmentRecord = {
    normalizedSkill: target.key,
    skillName: target.label,
    category: target.category,
    assessedLevel,
    scorePercent,
    correctCount: passedCount,
    totalQuestions: totalChecks,
    source: "practical_evaluation",
    status,
    evidenceNote: portfolioEvidenceNote?.trim() || undefined,
    rubricResults: rubricResults.map(({ label, passed, feedback }) => ({
      label,
      passed,
      feedback
    })),
    assessedAt: new Date().toISOString()
  };

  return {
    record,
    rubricResults,
    improvementFeedback,
    studyTopics: task.studyTopics
  };
}
