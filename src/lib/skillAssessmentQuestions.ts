import {
  CandidateProfile,
  CandidateSkill,
  JobDescriptionSkillResult,
  JdReadinessBreakdown,
  JdSkillReadinessItem,
  JobReadinessReport,
  RADIX_CATEGORIES,
  RadixSkillCategory,
  SkillAssessmentQuestion,
  SkillAssessmentRecord,
  SkillAssessmentTarget
} from "@/src/types/talentMatch";
import { getSkillAffinity, normalizeSkillName } from "@/src/lib/candidateApi";
import { SKILL_TOPICS_ROADMAP } from "@/src/data/skillTopics";

export const SKILL_ASSESSMENT_QUESTION_BANK: SkillAssessmentQuestion[] = [
  // === COD: Python ===
  {
    id: "q-py-1",
    category: "COD",
    skillKeys: ["python"],
    skillLabel: "Python",
    difficulty: "Core",
    prompt: "In Python, why should mutable objects like `[]` or `{}` generally NOT be used as default function parameter values?",
    options: [
      "Default arguments are evaluated once at function definition time and shared across calls",
      "Python converts mutable defaults into immutable tuples automatically",
      "Mutable defaults trigger a SyntaxError when imported as a module",
      "They force Python to allocate memory on the stack instead of the heap"
    ],
    correctIndex: 0,
    explanation: "Python evaluates default parameter expressions once when `def` executes, so mutating a default list persists across subsequent calls."
  },
  {
    id: "q-py-2",
    category: "COD",
    skillKeys: ["python"],
    skillLabel: "Python",
    difficulty: "Applied",
    prompt: "When processing a 4 GB log file line-by-line in Python, which approach minimizes peak memory consumption?",
    options: [
      "Using `file.readlines()` and slicing the resulting list",
      "Iterating directly over the file object or using a generator expression",
      "Loading all lines into a `set()` before filtering",
      "Joining lines with `'\\n'.join(...)` and splitting in chunks"
    ],
    correctIndex: 1,
    explanation: "Iterating over a file handle yields one line at a time lazily without loading the entire file into RAM."
  },

  // === COD: Java ===
  {
    id: "q-java-1",
    category: "COD",
    skillKeys: ["java"],
    skillLabel: "Java",
    difficulty: "Core",
    prompt: "In Java, if two objects are equal according to `equals(Object)`, what must be true about `hashCode()` for hash-based collections like `HashMap` to work reliably?",
    options: [
      "`hashCode()` must return distinct values for each object instance",
      "`hashCode()` must return the exact same integer value for both objects",
      "`hashCode()` is only evaluated for `TreeMap`, not `HashMap`",
      "`hashCode()` must be declared `static` on the class"
    ],
    correctIndex: 1,
    explanation: "Equal objects must produce identical `hashCode()` results so `HashMap`/`HashSet` locate them in the same bucket."
  },
  {
    id: "q-java-2",
    category: "COD",
    skillKeys: ["java"],
    skillLabel: "Java",
    difficulty: "Applied",
    prompt: "Which Java concurrency construct allows multiple reader threads concurrently while ensuring exclusive access for a writer thread?",
    options: [
      "ReentrantReadWriteLock",
      "CountDownLatch",
      "ThreadLocal",
      "AtomicBoolean"
    ],
    correctIndex: 0,
    explanation: "`ReentrantReadWriteLock` permits parallel reads when no writer holds the write lock, improving read-heavy throughput."
  },

  // === COD: C / C++ / Go ===
  {
    id: "q-cpp-1",
    category: "COD",
    skillKeys: ["cpp", "c"],
    skillLabel: "C / C++",
    difficulty: "Applied",
    prompt: "In modern C++, why is `std::unique_ptr` preferred over raw `new`/`delete` pointers for single-owner heap resources?",
    options: [
      "It enables garbage collection pauses during idle CPU cycles",
      "It enforces RAII so memory is deterministically freed when the owner leaves scope, even if exceptions occur",
      "It allocates the object inside CPU registers rather than memory",
      "It allows multiple owners to mutate the pointer without synchronization"
    ],
    correctIndex: 1,
    explanation: "RAII via `std::unique_ptr` prevents memory leaks across early returns and exception unwinding."
  },
  {
    id: "q-cpp-2",
    category: "COD",
    skillKeys: ["cpp", "c", "golang"],
    skillLabel: "Systems Coding",
    difficulty: "Applied",
    prompt: "What is the primary purpose of declaring a base class destructor `virtual` in C++ when using polymorphism?",
    options: [
      "To allow the base class to be instantiated without constructors",
      "To ensure derived-class destructors run properly when deleting through a base-class pointer",
      "To skip memory deallocation for stack-allocated variables",
      "To prevent derived classes from overriding member methods"
    ],
    correctIndex: 1,
    explanation: "Deleting a derived object via a base pointer invokes undefined behavior and leaks derived resources unless the base destructor is `virtual`."
  },

  // === COD / Web: TypeScript / JavaScript ===
  {
    id: "q-ts-1",
    category: "COD",
    skillKeys: ["typescript", "javascript"],
    skillLabel: "TypeScript / JavaScript",
    difficulty: "Core",
    prompt: "In the JavaScript event loop, which queue runs immediately after the current call stack empties and before the next macrotask (`setTimeout`) callback?",
    options: [
      "The microtask queue (e.g., Promise `.then()` callbacks)",
      "The Web Worker message queue",
      "The `requestIdleCallback` queue",
      "The DNS lookup queue"
    ],
    correctIndex: 0,
    explanation: "Microtasks (such as resolved Promise callbacks) drain completely after each task before the event loop picks the next macrotask."
  },
  {
    id: "q-ts-2",
    category: "COD",
    skillKeys: ["typescript", "javascript"],
    skillLabel: "TypeScript",
    difficulty: "Applied",
    prompt: "In TypeScript, why is `unknown` safer than `any` when receiving unvalidated external API payloads?",
    options: [
      "`unknown` automatically converts JSON strings into class instances",
      "`unknown` forces type narrowing or runtime validation before accessing properties or calling methods",
      "`unknown` bypasses strictNullChecks at compile time",
      "`unknown` removes runtime type overhead in JavaScript"
    ],
    correctIndex: 1,
    explanation: "Unlike `any`, `unknown` disables arbitrary property access until you narrow its type safely."
  },

  // === OTHER / Web: React / Node ===
  {
    id: "q-react-1",
    category: "OTHER",
    skillKeys: ["react", "frontend"],
    skillLabel: "React",
    difficulty: "Core",
    prompt: "Why should stable, unique IDs (not array indices) be used as the `key` prop when rendering dynamic lists in React?",
    options: [
      "React uses keys to reconcile which items changed, moved, or were removed without corrupting component state",
      "Array indices cause TypeScript compilation errors in JSX",
      "React forbids numeric keys in StrictMode",
      "Unique keys automatically memoize every child component without `React.memo`"
    ],
    correctIndex: 0,
    explanation: "Using array indices on reorderable or filterable lists causes React to mismatch component state and DOM nodes."
  },
  {
    id: "q-react-2",
    category: "OTHER",
    skillKeys: ["react", "node", "frontend"],
    skillLabel: "React & Web Architecture",
    difficulty: "Applied",
    prompt: "When fetching async data inside a `useEffect` hook triggered by a rapidly changing search query, how do you prevent stale responses from overwriting newer results?",
    options: [
      "Store the fetch promise in `localStorage` before calling `setState`",
      "Use an `AbortController` or cleanup flag in `useEffect` to ignore/cancel superseded requests",
      "Replace `useState` with `useMemo` for the API response",
      "Wrap the `fetch` call inside `setTimeout(..., 0)`"
    ],
    correctIndex: 1,
    explanation: "An `AbortController` or cleanup boolean ensures out-of-order responses from earlier queries do not overwrite newer UI state."
  },
  {
    id: "q-node-1",
    category: "COD",
    skillKeys: ["node"],
    skillLabel: "Node.js",
    difficulty: "Applied",
    prompt: "Why does heavy synchronous CPU-bound computation (e.g., large cryptographic hashing loops) degrade throughput in a single-threaded Node.js HTTP server?",
    options: [
      "It fills up the TCP listen backlog immediately on port 80",
      "It blocks the single event loop thread from handling incoming I/O callbacks and requests",
      "Node.js garbage collects every millisecond during loops",
      "It forces Express to switch from HTTP/1.1 to HTTP/2"
    ],
    correctIndex: 1,
    explanation: "CPU-bound synchronous work monopolizes the event loop; offloading to Worker Threads keeps I/O responsive."
  },

  // === DSA ===
  {
    id: "q-dsa-1",
    category: "DSA",
    skillKeys: ["dsa"],
    skillLabel: "Data Structures & Algorithms",
    difficulty: "Core",
    prompt: "Which data structure guarantees O(log N) insertion and O(1) peek access to the smallest element for streaming Top-K or Dijkstra shortest-path algorithms?",
    options: [
      "Doubly Linked List",
      "Binary Min-Heap (Priority Queue)",
      "Unbalanced Binary Search Tree",
      "Hash Set"
    ],
    correctIndex: 1,
    explanation: "A binary min-heap supports O(1) minimum lookup and O(log N) insertion/extraction."
  },
  {
    id: "q-dsa-2",
    category: "DSA",
    skillKeys: ["dsa"],
    skillLabel: "Data Structures & Algorithms",
    difficulty: "Applied",
    prompt: "For finding the shortest path in an unweighted graph from a source vertex to all reachable nodes, which traversal and time complexity applies (adjacency list)?",
    options: [
      "Depth-First Search (DFS) in O(V × E)",
      "Breadth-First Search (BFS) in O(V + E)",
      "Bellman-Ford in O(V + E)",
      "Topological Sort in O(E log V)"
    ],
    correctIndex: 1,
    explanation: "BFS explores vertices level-by-level by hop distance, guaranteeing shortest unweighted paths in O(V + E)."
  },

  // === OOD ===
  {
    id: "q-ood-1",
    category: "OOD",
    skillKeys: ["ood"],
    skillLabel: "Object-Oriented Design",
    difficulty: "Core",
    prompt: "What does the Dependency Inversion Principle (the 'D' in SOLID) recommend?",
    options: [
      "High-level business modules should depend directly on concrete database driver classes",
      "High-level and low-level modules should both depend on abstractions (interfaces)",
      "Subclasses must inherit at least three parent interfaces",
      "All constructors should be marked `private`"
    ],
    correctIndex: 1,
    explanation: "Depending on interfaces decouples domain logic from concrete infrastructure implementations."
  },
  {
    id: "q-ood-2",
    category: "OOD",
    skillKeys: ["ood"],
    skillLabel: "Object-Oriented Design",
    difficulty: "Applied",
    prompt: "Which design pattern lets you swap pricing or sorting algorithms dynamically at runtime without modifying the client class?",
    options: [
      "Singleton Pattern",
      "Strategy Pattern",
      "Prototype Pattern",
      "Flyweight Pattern"
    ],
    correctIndex: 1,
    explanation: "The Strategy pattern encapsulates interchangeable algorithms behind a shared interface."
  },

  // === SQL & Databases ===
  {
    id: "q-sql-1",
    category: "SQL",
    skillKeys: ["sql", "postgresql", "mysql", "oracle", "sqlite"],
    skillLabel: "SQL & Relational Databases",
    difficulty: "Core",
    prompt: "In SQL, what is the key difference between the `WHERE` clause and the `HAVING` clause?",
    options: [
      "`WHERE` filters individual rows before grouping; `HAVING` filters aggregated groups after `GROUP BY`",
      "`HAVING` runs before `JOIN`, whereas `WHERE` runs after `ORDER BY`",
      "`WHERE` supports aggregate functions like `SUM()`, while `HAVING` does not",
      "They behave identically in PostgreSQL and MySQL"
    ],
    correctIndex: 0,
    explanation: "`WHERE` restricts input rows prior to aggregation; `HAVING` filters grouped results produced by `GROUP BY`."
  },
  {
    id: "q-sql-2",
    category: "SQL",
    skillKeys: ["sql", "postgresql", "mysql", "oracle", "sqlite"],
    skillLabel: "SQL Query Optimization",
    difficulty: "Applied",
    prompt: "Given a composite B-Tree index `(tenant_id, created_at)`, which query predicate can utilize the index most effectively via leftmost prefix matching?",
    options: [
      "Filtering only on `created_at > '2025-01-01'`",
      "Filtering on `tenant_id = 42 AND created_at > '2025-01-01'`",
      "Applying `LOWER(tenant_id::text) = '42'`",
      "Sorting by `updated_at DESC` without filtering"
    ],
    correctIndex: 1,
    explanation: "B-Tree composite indexes require the leading column (`tenant_id`) to traverse the tree efficiently."
  },
  {
    id: "q-mongo-1",
    category: "SQL",
    skillKeys: ["mongodb", "redis"],
    skillLabel: "NoSQL & Caching",
    difficulty: "Applied",
    prompt: "In the Cache-Aside pattern with Redis, what happens on a cache miss when reading a user profile?",
    options: [
      "Redis automatically executes an HTTP webhook to PostgreSQL",
      "The application queries the primary database, returns the record, and populates Redis with a TTL",
      "The client retries until a background cron warms the cache",
      "Redis deletes all keys in the namespace to rebalance shards"
    ],
    correctIndex: 1,
    explanation: "In Cache-Aside, the application reads the DB on a miss and caches the result with an expiration TTL."
  },

  // === CLOUD / DevOps ===
  {
    id: "q-cloud-1",
    category: "CLOUD",
    skillKeys: ["aws", "azure", "gcp"],
    skillLabel: "Cloud Architecture",
    difficulty: "Core",
    prompt: "When deploying a production microservice on AWS or GCP, why is the Principle of Least Privilege applied to IAM roles?",
    options: [
      "To speed up TLS termination at the load balancer",
      "To grant services only the exact permissions required, limiting blast radius if credentials leak",
      "To bypass VPC subnet routing tables",
      "To avoid paying data egress charges between availability zones"
    ],
    correctIndex: 1,
    explanation: "Scoping IAM permissions tightly prevents lateral movement and unintended destructive actions."
  },
  {
    id: "q-docker-1",
    category: "CLOUD",
    skillKeys: ["docker", "kubernetes"],
    skillLabel: "Docker & Containers",
    difficulty: "Applied",
    prompt: "Why are multi-stage Docker builds recommended for compiled or bundled production applications?",
    options: [
      "They allow one container to run two different Linux kernels simultaneously",
      "They discard build compilers and dev dependencies from the final runtime image, shrinking size and attack surface",
      "They eliminate the need for container registries",
      "They automatically convert Dockerfiles into Kubernetes Helm charts"
    ],
    correctIndex: 1,
    explanation: "Multi-stage builds copy only compiled artifacts into a minimal base image, improving security and pull times."
  },
  {
    id: "q-k8s-1",
    category: "CLOUD",
    skillKeys: ["kubernetes", "docker"],
    skillLabel: "Kubernetes",
    difficulty: "Applied",
    prompt: "In Kubernetes, what is the practical difference between a `readinessProbe` and a `livenessProbe`?",
    options: [
      "`readinessProbe` controls whether a Pod receives Service traffic; `livenessProbe` restarts a stuck container",
      "`livenessProbe` scales Pod replicas horizontally while `readinessProbe` pulls images",
      "Both probes immediately terminate the underlying worker node on failure",
      "`readinessProbe` runs only once at cluster creation"
    ],
    correctIndex: 0,
    explanation: "Failing readiness temporarily removes the Pod from Service endpoints; failing liveness triggers a container restart."
  },

  // === SWE: Git / CI-CD / Testing ===
  {
    id: "q-swe-1",
    category: "SWE",
    skillKeys: ["git", "cicd"],
    skillLabel: "Git & Version Control",
    difficulty: "Core",
    prompt: "When collaborating on a shared `main` branch, why should `git rebase` NOT be run on commits already pushed and pulled by teammates?",
    options: [
      "Rebase deletes `.gitignore` rules permanently",
      "Rebase rewrites commit hashes and history, causing diverged histories and duplicate conflicts for teammates",
      "Rebase cannot handle merge conflicts in TypeScript files",
      "Rebase pushes directly to production without pull requests"
    ],
    correctIndex: 1,
    explanation: "Rewriting public commit history forces teammates to reconcile diverged branches manually."
  },
  {
    id: "q-swe-2",
    category: "SWE",
    skillKeys: ["cicd", "git"],
    skillLabel: "CI/CD & Testing",
    difficulty: "Applied",
    prompt: "In an automated CI pipeline, why should unit and lint checks run before container image builds and deployment steps?",
    options: [
      "Fast feedback fails broken commits early in seconds before expensive build/deploy resources run",
      "Linting cannot run inside Docker containers",
      "Deployment scripts require test coverage files to compile CSS",
      "GitHub Actions charges double for running tests after builds"
    ],
    correctIndex: 0,
    explanation: "Fail-fast ordering saves CI minutes and keeps broken builds from reaching artifact registries."
  },

  // === SYSD ===
  {
    id: "q-sysd-1",
    category: "SYSD",
    skillKeys: ["sysd", "redis"],
    skillLabel: "System Design",
    difficulty: "Applied",
    prompt: "Why do distributed systems put a message queue (such as Kafka or RabbitMQ) between user-facing APIs and heavy downstream tasks like email/report generation?",
    options: [
      "To convert SQL joins into GraphQL queries",
      "To decouple services, absorb traffic spikes, and keep API responses fast via asynchronous processing",
      "To eliminate the need for database backups",
      "To force synchronous blocking across microservices"
    ],
    correctIndex: 1,
    explanation: "Message queues smooth burst load and decouple slow downstream processing from user-facing latency."
  },
  {
    id: "q-sysd-2",
    category: "SYSD",
    skillKeys: ["sysd"],
    skillLabel: "System Design",
    difficulty: "Applied",
    prompt: "Which rate-limiting algorithm enforces a strict smooth burst limit across rolling timestamps without boundary spike doubling?",
    options: [
      "Fixed Window Counter",
      "Sliding Window Log / Sliding Window Counter",
      "Round Robin DNS",
      "Two-Phase Commit"
    ],
    correctIndex: 1,
    explanation: "Sliding window algorithms prevent double-bursts that occur right at fixed-minute boundaries."
  },

  // === OS ===
  {
    id: "q-os-1",
    category: "OS",
    skillKeys: ["os"],
    skillLabel: "Operating Systems & Linux",
    difficulty: "Core",
    prompt: "Why is context switching between two threads of the same process faster than switching between two separate processes?",
    options: [
      "Threads share the same virtual address space (page tables/TLB context) while processes require switching memory mappings",
      "Threads do not use CPU registers",
      "Processes cannot run on multi-core CPUs",
      "Threads bypass kernel scheduling altogether"
    ],
    correctIndex: 0,
    explanation: "Sharing address space avoids invalidating virtual memory mappings and reduces TLB flush overhead."
  },
  {
    id: "q-os-2",
    category: "OS",
    skillKeys: ["os"],
    skillLabel: "Operating Systems & Concurrency",
    difficulty: "Applied",
    prompt: "Which of the following breaks the 'Circular Wait' Coffman condition to prevent deadlocks across multiple locks?",
    options: [
      "Increasing CPU thread priority dynamically",
      "Enforcing a consistent global ordering when acquiring multiple locks",
      "Replacing mutexes with infinite busy-wait loops",
      "Disabling virtual memory paging"
    ],
    correctIndex: 1,
    explanation: "Acquiring locks in a strict global order makes circular lock dependency chains impossible."
  },

  // === NETW ===
  {
    id: "q-netw-1",
    category: "NETW",
    skillKeys: ["networking"],
    skillLabel: "Computer Networks & APIs",
    difficulty: "Core",
    prompt: "Which HTTP status code best represents a failed client request due to missing/invalid authentication credentials vs. valid credentials lacking role permission?",
    options: [
      "404 Not Found for auth, 500 Internal Server Error for permission",
      "401 Unauthorized for missing/invalid auth, 403 Forbidden for insufficient permissions",
      "403 Forbidden for invalid auth, 302 Found for insufficient permissions",
      "429 Too Many Requests for both cases"
    ],
    correctIndex: 1,
    explanation: "401 signals unauthenticated identity; 403 signals authenticated identity without authorization."
  },
  {
    id: "q-netw-2",
    category: "NETW",
    skillKeys: ["networking"],
    skillLabel: "Networking & Protocols",
    difficulty: "Applied",
    prompt: "How does HTTP/2 mitigate Head-of-Line (HOL) blocking at the application layer compared to HTTP/1.1?",
    options: [
      "By switching from TCP to ICMP",
      "By multiplexing multiple concurrent request/response streams over a single TCP connection",
      "By disabling TLS encryption on static assets",
      "By opening 64 separate DNS queries per page load"
    ],
    correctIndex: 1,
    explanation: "HTTP/2 multiplexes interleaved frames across streams over one connection so one slow API call does not stall others."
  },

  // === AI / ML ===
  {
    id: "q-ai-1",
    category: "AI",
    skillKeys: ["ai"],
    skillLabel: "AI & Machine Learning",
    difficulty: "Core",
    prompt: "In Retrieval-Augmented Generation (RAG), why are retrieved domain chunks embedded and passed into the LLM context?",
    options: [
      "To ground responses in up-to-date, verifiable source facts and reduce hallucinations without retraining weights",
      "To permanently overwrite the base model weights during inference",
      "To convert supervised classification models into K-means clusters",
      "To eliminate tokenization limits altogether"
    ],
    correctIndex: 0,
    explanation: "RAG grounds generation on verified retrieved evidence at query time."
  },
  {
    id: "q-ai-2",
    category: "AI",
    skillKeys: ["ai"],
    skillLabel: "Machine Learning Evaluation",
    difficulty: "Applied",
    prompt: "When classifying rare fraud events (1% positive class), why is Precision/Recall or PR-AUC preferred over plain Accuracy?",
    options: [
      "Accuracy requires GPU acceleration to compute",
      "Predicting 'not fraud' on every row achieves 99% accuracy while missing 100% of actual fraud cases",
      "Precision is always equal to Recall on imbalanced datasets",
      "Accuracy cannot be calculated for binary targets"
    ],
    correctIndex: 1,
    explanation: "Imbalanced datasets make accuracy misleading; Precision, Recall, F1, and PR-AUC reflect minority-class detection."
  },

  // === Data Analytics / Excel / Visualization / Data Cleaning / Statistics ===
  {
    id: "q-da-excel-1",
    category: "OTHER",
    skillKeys: ["excel"],
    skillLabel: "Excel & Spreadsheets",
    difficulty: "Core",
    prompt: "In Excel, why is `XLOOKUP` or `INDEX/MATCH` generally preferred over `VLOOKUP` for production reporting?",
    options: [
      "`VLOOKUP` breaks if columns are inserted or if the lookup column isn't the leftmost column",
      "`VLOOKUP` cannot compare numeric IDs",
      "`INDEX/MATCH` automatically exports charts to PowerPoint",
      "`XLOOKUP` disables formula recalculation on large workbooks"
    ],
    correctIndex: 0,
    explanation: "`INDEX/MATCH` and `XLOOKUP` look up in any direction and resist column-insertion breakage."
  },
  {
    id: "q-da-viz-1",
    category: "OTHER",
    skillKeys: ["datavisualization", "powerbi", "tableau"],
    skillLabel: "Data Visualization & BI",
    difficulty: "Applied",
    prompt: "When visualizing a monthly revenue trend across 24 months for 3 product lines, which chart provides clearest comparison?",
    options: [
      "A 3D exploded pie chart with 24 slices",
      "A multi-series line chart with clear direct labels and consistent Y-axis baseline",
      "A radar polygon with 24 spokes",
      "A stacked bar chart sorted alphabetically by revenue value"
    ],
    correctIndex: 1,
    explanation: "Line charts naturally convey continuous time-series trends and slope comparisons across series."
  },
  {
    id: "q-da-clean-1",
    category: "SQL",
    skillKeys: ["datacleaning"],
    skillLabel: "Data Cleaning & ETL",
    difficulty: "Applied",
    prompt: "During an ETL data-cleaning step, why should duplicate primary keys and inconsistent date formats be normalized BEFORE joining tables?",
    options: [
      "Joining on duplicate keys causes row multiplication (fan-out) that silently inflates metrics like total revenue",
      "SQL `JOIN` clauses reject ISO-8601 date strings",
      "Normalization compresses CSV files into Parquet automatically",
      "ETL tools cannot sort strings before joins"
    ],
    correctIndex: 0,
    explanation: "Many-to-many join fan-out from uncleaned duplicate keys silently corrupts downstream sums and counts."
  },
  {
    id: "q-apti-1",
    category: "APTI",
    skillKeys: ["aptitude", "statistics"],
    skillLabel: "Statistics & Quantitative Reasoning",
    difficulty: "Core",
    prompt: "If a dataset of engineering salaries contains two extreme executive outliers, which central tendency metric best represents the typical engineer?",
    options: [
      "Arithmetic Mean",
      "Median",
      "Range",
      "Variance"
    ],
    correctIndex: 1,
    explanation: "The median is robust against extreme skew and outliers compared to the arithmetic mean."
  },
  {
    id: "q-apti-2",
    category: "APTI",
    skillKeys: ["aptitude", "statistics"],
    skillLabel: "Quantitative & Probability Reasoning",
    difficulty: "Applied",
    prompt: "A service runs two independent redundant API instances, each with 90% uptime. What is the combined uptime probability that at least one instance is up?",
    options: [
      "81%",
      "90%",
      "99%",
      "95%"
    ],
    correctIndex: 2,
    explanation: "Probability both fail simultaneously = 0.1 × 0.1 = 0.01 (1%), so at least one is up 1 - 0.01 = 99% of the time."
  },

  // === COMM ===
  {
    id: "q-comm-1",
    category: "COMM",
    skillKeys: ["communication"],
    skillLabel: "Technical Communication",
    difficulty: "Core",
    prompt: "When explaining a delayed release or architecture trade-off to non-technical stakeholders, what structure is most effective?",
    options: [
      "Lead with stack traces and low-level database lock diagrams",
      "State business impact, trade-off options, clear recommendation, and concrete next steps concisely",
      "Defer details until the sprint retrospective without flagging timeline impact",
      "Share raw Git commit logs without context"
    ],
    correctIndex: 1,
    explanation: "Executive/stakeholder clarity starts with impact, options/trade-offs, and concrete next steps."
  },
  {
    id: "q-comm-2",
    category: "COMM",
    skillKeys: ["communication"],
    skillLabel: "Behavioral & STAR Articulation",
    difficulty: "Applied",
    prompt: "In a structured STAR behavioral answer, which element demonstrates personal ownership and measurable engineering value most convincingly?",
    options: [
      "Describing what the whole team generally wanted to achieve",
      "Detailing your specific technical actions and quantifying the before/after result (latency, errors, adoption)",
      "Listing every framework used on the project without stating why",
      "Summarizing the company mission statement"
    ],
    correctIndex: 1,
    explanation: "Specific personal actions paired with measurable results differentiate real ownership from vague summaries."
  }
];

const DISPLAY_TOKEN_MAP: Record<string, string> = {
  python: "Python",
  java: "Java",
  cpp: "C++",
  c: "C",
  golang: "Go",
  typescript: "TypeScript",
  javascript: "JavaScript",
  react: "React",
  angular: "Angular",
  vue: "Vue.js",
  node: "Node.js",
  dsa: "Data Structures & Algorithms",
  ood: "Object-Oriented Design",
  postgresql: "PostgreSQL",
  mysql: "MySQL",
  oracle: "Oracle SQL",
  sqlite: "SQLite",
  sql: "SQL",
  mongodb: "MongoDB",
  redis: "Redis",
  aws: "AWS",
  azure: "Azure",
  gcp: "Google Cloud (GCP)",
  docker: "Docker",
  kubernetes: "Kubernetes",
  cicd: "CI/CD",
  git: "Git",
  sysd: "System Design",
  os: "Operating Systems & Linux",
  networking: "Computer Networks & APIs",
  aptitude: "Quantitative Aptitude",
  communication: "Communication & Presentation",
  ai: "AI & Machine Learning",
  excel: "Excel & Spreadsheets",
  powerbi: "Power BI",
  tableau: "Tableau",
  datacleaning: "Data Cleaning & ETL",
  datavisualization: "Data Visualization",
  statistics: "Statistics & Probability"
};

function prettifyToken(raw: string, normKey: string): string {
  if (DISPLAY_TOKEN_MAP[normKey]) return DISPLAY_TOKEN_MAP[normKey];
  return raw
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function cleanAssessableToken(raw: string): string {
  return raw
    .replace(/\s*\((?:L\d+|[\d.]+\+?\s*(?:yrs?|years?))\)\s*/gi, "")
    .replace(/\s+(?:v?\d+(?:\.\d+)*)\s*$/i, "")
    .trim();
}

/**
 * Extracts individual selectable skill targets directly from the candidate's
 * actual resume/profile skills (without fabricating unmentioned skills).
 */
export function extractAssessableSkills(skills: CandidateSkill[]): SkillAssessmentTarget[] {
  if (!Array.isArray(skills)) return [];
  const targets: SkillAssessmentTarget[] = [];
  const seenKeys = new Set<string>();

  for (const skill of skills) {
    if (!skill || typeof skill.skillName !== "string" || !skill.skillName.trim()) continue;
    // Check if skill came from resume parser ("Category Name (kw1, kw2)" + "Extracted from resume: ...")
    const extractedEvidenceMatch = skill.evidence?.match(/^Extracted from resume:\s*(.+)$/i);
    const parenMatch = skill.skillName.match(/\(([^)]+)\)\s*$/);

    const isCompoundGroup = Boolean(
      extractedEvidenceMatch ||
        (parenMatch &&
          (parenMatch[1].includes(",") ||
            /^(?:programming|coding|cloud|database|databases|frontend|backend|devops|systems|soft|data|ai|web|core|skills)/i.test(
              skill.skillName.trim()
            )))
    );

    if (isCompoundGroup) {
      const tokenSource = extractedEvidenceMatch?.[1] || parenMatch?.[1] || "";
      const rawTokens = tokenSource
        .split(/[,;|]/)
        .map((t) => cleanAssessableToken(t))
        .filter((t) => t.length >= 1);

      let addedFromTokens = false;
      for (const tok of rawTokens) {
        const key = normalizeSkillName(tok);
        if (!key) continue;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          targets.push({
            key,
            label: prettifyToken(tok, key),
            category: skill.category,
            sourceSkillName: skill.skillName
          });
        }
        addedFromTokens = true;
      }

      if (addedFromTokens) continue;
    }

    // Handle comma-separated skill entries entered directly (e.g. "Python, SQL, Docker")
    if (skill.skillName.includes(",")) {
      const parts = skill.skillName
        .split(",")
        .map((t) => cleanAssessableToken(t))
        .filter(Boolean);
      let addedComma = false;
      for (const part of parts) {
        const key = normalizeSkillName(part);
        if (!key) continue;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          targets.push({
            key,
            label: prettifyToken(part, key),
            category: skill.category,
            sourceSkillName: skill.skillName
          });
        }
        addedComma = true;
      }
      if (addedComma) continue;
    }

    // Standard single/manual skill entry
    const cleanLabel = cleanAssessableToken(skill.skillName);
    const key = normalizeSkillName(cleanLabel);
    if (!key || seenKeys.has(key)) continue;
    seenKeys.add(key);
    targets.push({
      key,
      label: DISPLAY_TOKEN_MAP[key] || cleanLabel,
      category: skill.category,
      sourceSkillName: skill.skillName
    });
  }

  return targets;
}

/**
 * Checks if a candidate profile skill matches a normalized JD skill key,
 * inspecting both primary skill name, parenthetical extracted tokens, and resume evidence.
 */
export function findMatchingProfileSkill(
  candidateSkills: CandidateSkill[],
  targetNormKey: string,
  rawTargetName: string
): { matchType: "exact" | "affinity" | "none"; profileSkill?: CandidateSkill; rationale?: string } {
  // 1. Direct normalized match or extracted token match
  for (const candSkill of candidateSkills) {
    if (normalizeSkillName(candSkill.skillName) === targetNormKey) {
      return { matchType: "exact", profileSkill: candSkill };
    }

    const parenMatch = candSkill.skillName.match(/\(([^)]+)\)\s*$/);
    const evMatch = candSkill.evidence?.match(/^Extracted from resume:\s*(.+)$/i);
    const tokens = [
      ...(evMatch ? evMatch[1].split(",") : []),
      ...(parenMatch ? parenMatch[1].split(",") : [])
    ]
      .map((t) => normalizeSkillName(t.trim()))
      .filter(Boolean);

    if (tokens.includes(targetNormKey)) {
      return { matchType: "exact", profileSkill: candSkill };
    }
  }

  // 2. Affinity match
  let bestAffinity = 0;
  let bestSkill: CandidateSkill | undefined;
  let bestRationale = "";
  for (const candSkill of candidateSkills) {
    const { affinity, rationale } = getSkillAffinity(candSkill.skillName, rawTargetName);
    if (affinity > bestAffinity) {
      bestAffinity = affinity;
      bestSkill = candSkill;
      bestRationale = rationale;
    }
  }
  if (bestAffinity >= 0.5 && bestSkill) {
    return {
      matchType: "affinity",
      profileSkill: bestSkill,
      rationale: bestRationale
    };
  }

  return { matchType: "none" };
}

/**
 * Finds the best persisted SkillAssessmentRecord for a target skill key.
 */
export function findAssessedRecord(
  assessedSkills: SkillAssessmentRecord[],
  targetKey: string
): SkillAssessmentRecord | undefined {
  const exact = assessedSkills.find((r) => r.normalizedSkill === targetKey);
  if (exact) return exact;

  // Check strong affinity only for closely related assessed records (e.g. sql <-> postgresql)
  return assessedSkills.find((r) => {
    const { affinity } = getSkillAffinity(r.normalizedSkill, targetKey);
    return affinity >= 0.7;
  });
}

/**
 * Selects practical assessment questions for a list of target skills,
 * reusing already-assessed skills by default unless includeAlreadyAssessed = true.
 */
export function selectQuestionsForAssessment(
  targets: SkillAssessmentTarget[],
  existingAssessed: SkillAssessmentRecord[] = [],
  includeAlreadyAssessed = false,
  maxQuestionsPerSkill = 2
): {
  questionsByTarget: Array<{ target: SkillAssessmentTarget; questions: SkillAssessmentQuestion[] }>;
  allQuestions: Array<{ target: SkillAssessmentTarget; question: SkillAssessmentQuestion }>;
  reusedRecords: SkillAssessmentRecord[];
} {
  const reusedRecords: SkillAssessmentRecord[] = [];
  const usedQuestionIds = new Set<string>();
  const questionsByTarget: Array<{ target: SkillAssessmentTarget; questions: SkillAssessmentQuestion[] }> = [];
  const allQuestions: Array<{ target: SkillAssessmentTarget; question: SkillAssessmentQuestion }> = [];

  for (const target of targets) {
    const existing = findAssessedRecord(existingAssessed, target.key);
    if (existing && !includeAlreadyAssessed) {
      reusedRecords.push(existing);
      continue;
    }

    // 1. Exact skillKey match
    let candidates = SKILL_ASSESSMENT_QUESTION_BANK.filter(
      (q) => !usedQuestionIds.has(q.id) && q.skillKeys.includes(target.key)
    );

    // 2. Affinity match if fewer than maxQuestionsPerSkill
    if (candidates.length < maxQuestionsPerSkill) {
      const affinityMatches = SKILL_ASSESSMENT_QUESTION_BANK.filter(
        (q) =>
          !usedQuestionIds.has(q.id) &&
          !candidates.some((c) => c.id === q.id) &&
          q.skillKeys.some((k) => getSkillAffinity(k, target.key).affinity >= 0.5)
      );
      candidates = [...candidates, ...affinityMatches];
    }

    // 3. Same MeritRadar category fallback
    if (candidates.length < maxQuestionsPerSkill) {
      const catFallback = SKILL_ASSESSMENT_QUESTION_BANK.filter(
        (q) =>
          !usedQuestionIds.has(q.id) &&
          !candidates.some((c) => c.id === q.id) &&
          q.category === target.category
      );
      candidates = [...candidates, ...catFallback];
    }

    // 4. General coding/problem-solving fallback if category is OTHER with no direct match
    if (candidates.length === 0) {
      candidates = SKILL_ASSESSMENT_QUESTION_BANK.filter(
        (q) => !usedQuestionIds.has(q.id) && (q.category === "SWE" || q.category === "COD")
      );
    }

    const picked = candidates.slice(0, maxQuestionsPerSkill);
    picked.forEach((q) => usedQuestionIds.add(q.id));

    if (picked.length > 0) {
      questionsByTarget.push({ target, questions: picked });
      picked.forEach((q) => allQuestions.push({ target, question: q }));
    }
  }

  return { questionsByTarget, allQuestions, reusedRecords };
}

/**
 * Scores user answers per skill target into calibrated SkillAssessmentRecord entries.
 */
export function computeSkillAssessmentRecords(
  questionsByTarget: Array<{ target: SkillAssessmentTarget; questions: SkillAssessmentQuestion[] }>,
  answersByQuestionId: Record<string, number>
): SkillAssessmentRecord[] {
  const now = new Date().toISOString();

  return questionsByTarget.map(({ target, questions }) => {
    const total = questions.length;
    const correctCount = questions.reduce(
      (sum, q) => sum + (answersByQuestionId[q.id] === q.correctIndex ? 1 : 0),
      0
    );
    const scorePercent = total > 0 ? Math.round((correctCount / total) * 100) : 0;

    // Map accuracy percentage cleanly onto MeritRadar 1-10 proficiency bar
    const assessedLevel =
      scorePercent >= 95
        ? 8
        : scorePercent >= 70
        ? 7
        : scorePercent >= 50
        ? 5
        : scorePercent > 0
        ? 4
        : 2;

    return {
      normalizedSkill: target.key,
      skillName: target.label,
      category: target.category,
      assessedLevel,
      scorePercent,
      correctCount,
      totalQuestions: total,
      source: "knowledge_check",
      status: scorePercent >= 70 ? "strong" : "needs_improvement",
      assessedAt: now
    };
  });
}

/**
 * Compares candidate profile skills and prior assessed skills against a specific JD
 * and classifies every JD skill cleanly into readiness buckets.
 */
export function analyzeJdSkillReadiness(
  candidate: CandidateProfile,
  jd: JobDescriptionSkillResult,
  assessedSkills: SkillAssessmentRecord[]
): JdReadinessBreakdown {
  const candidateSkills = candidate?.skills || [];
  const hasProfileSkills = candidateSkills.length > 0;

  const presentInProfile: JdSkillReadinessItem[] = [];
  const needsImprovement: JdSkillReadinessItem[] = [];
  const missingSkills: JdSkillReadinessItem[] = [];
  const needsAssessment: JdSkillReadinessItem[] = [];
  let reusedAssessedCount = 0;

  const seenNorm = new Set<string>();

  for (const jdSkill of jd.skills || []) {
    const norm = normalizeSkillName(jdSkill.normalizedSkill || jdSkill.skillName);
    if (!norm || seenNorm.has(norm)) continue;
    seenNorm.add(norm);

    const profileMatch = hasProfileSkills
      ? findMatchingProfileSkill(candidateSkills, norm, jdSkill.skillName)
      : { matchType: "none" as const };
    const assessed = findAssessedRecord(assessedSkills, norm);

    if (assessed) {
      reusedAssessedCount += 1;
    }

    if (profileMatch.matchType === "exact" && profileMatch.profileSkill) {
      if (assessed) {
        if (assessed.assessedLevel >= jdSkill.requiredLevel || assessed.status === "strong") {
          presentInProfile.push({
            skillName: jdSkill.skillName,
            normalizedSkill: norm,
            category: jdSkill.category,
            importance: jdSkill.importance,
            requiredLevel: jdSkill.requiredLevel,
            inProfile: true,
            profileSkillName: profileMatch.profileSkill.skillName,
            assessedRecord: assessed,
            bucket: "present_verified",
            reason: `Present in profile and verified via Skills Assessment (L${assessed.assessedLevel}/10, ${assessed.scorePercent}%).`
          });
        } else {
          needsImprovement.push({
            skillName: jdSkill.skillName,
            normalizedSkill: norm,
            category: jdSkill.category,
            importance: jdSkill.importance,
            requiredLevel: jdSkill.requiredLevel,
            inProfile: true,
            profileSkillName: profileMatch.profileSkill.skillName,
            assessedRecord: assessed,
            bucket: "needs_improvement",
            reason: `Assessed at L${assessed.assessedLevel}/10 (${assessed.scorePercent}%), below role target L${jdSkill.requiredLevel}/10.`
          });
        }
      } else {
        const item: JdSkillReadinessItem = {
          skillName: jdSkill.skillName,
          normalizedSkill: norm,
          category: jdSkill.category,
          importance: jdSkill.importance,
          requiredLevel: jdSkill.requiredLevel,
          inProfile: true,
          profileSkillName: profileMatch.profileSkill.skillName,
          bucket: "needs_assessment",
          reason: `Listed in profile/resume (${profileMatch.profileSkill.skillName}), not yet verified via practical assessment.`
        };
        presentInProfile.push(item);
        needsAssessment.push(item);
      }
    } else if (profileMatch.matchType === "affinity" && profileMatch.profileSkill) {
      const item: JdSkillReadinessItem = {
        skillName: jdSkill.skillName,
        normalizedSkill: norm,
        category: jdSkill.category,
        importance: jdSkill.importance,
        requiredLevel: jdSkill.requiredLevel,
        inProfile: true,
        profileSkillName: profileMatch.profileSkill.skillName,
        assessedRecord: assessed,
        bucket: "needs_improvement",
        reason: assessed
          ? `Related skill in profile (${profileMatch.profileSkill.skillName}); assessed at L${assessed.assessedLevel}/10.`
          : `Related skill in profile (${profileMatch.profileSkill.skillName}) — needs targeted verification for ${jdSkill.skillName}.`
      };
      needsImprovement.push(item);
      if (!assessed) {
        needsAssessment.push(item);
      }
    } else {
      // Not in profile
      if (assessed) {
        if (assessed.status === "strong" && assessed.assessedLevel >= jdSkill.requiredLevel) {
          presentInProfile.push({
            skillName: jdSkill.skillName,
            normalizedSkill: norm,
            category: jdSkill.category,
            importance: jdSkill.importance,
            requiredLevel: jdSkill.requiredLevel,
            inProfile: false,
            assessedRecord: assessed,
            bucket: "present_verified",
            reason: `Verified via prior Skills Assessment (L${assessed.assessedLevel}/10). Consider adding to your profile.`
          });
        } else {
          needsImprovement.push({
            skillName: jdSkill.skillName,
            normalizedSkill: norm,
            category: jdSkill.category,
            importance: jdSkill.importance,
            requiredLevel: jdSkill.requiredLevel,
            inProfile: false,
            assessedRecord: assessed,
            bucket: "needs_improvement",
            reason: `Assessed at L${assessed.assessedLevel}/10; role requires L${jdSkill.requiredLevel}/10.`
          });
        }
      } else {
        const missingItem: JdSkillReadinessItem = {
          skillName: jdSkill.skillName,
          normalizedSkill: norm,
          category: jdSkill.category,
          importance: jdSkill.importance,
          requiredLevel: jdSkill.requiredLevel,
          inProfile: false,
          bucket: "missing",
          reason: `Not found in your current profile or resume.`
        };
        missingSkills.push(missingItem);
        needsAssessment.push(missingItem);
      }
    }
  }

  return {
    jdId: jd.id,
    jobTitle: jd.jobTitle,
    companyName: jd.companyName,
    hasProfileSkills,
    presentInProfile,
    needsImprovement,
    missingSkills,
    needsAssessment,
    reusedAssessedCount
  };
}

/**
 * Generates a Job Readiness Report after completing a JD-focused Skills Assessment,
 * combining reused valid assessment results and newly assessed skills with study topics.
 */
export function buildJobReadinessReport(
  jd: JobDescriptionSkillResult,
  allAssessedSkills: SkillAssessmentRecord[],
  reusedKeys: Set<string>,
  newlyAssessedCount: number
): JobReadinessReport {
  const skillResults: JobReadinessReport["skillResults"] = [];
  const strengths: string[] = [];
  const gaps: string[] = [];
  const learningPriorities: JobReadinessReport["learningPriorities"] = [];

  let weightedScoreSum = 0;
  let totalWeight = 0;

  const seen = new Set<string>();
  for (const jdSkill of jd.skills || []) {
    const norm = normalizeSkillName(jdSkill.normalizedSkill || jdSkill.skillName);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);

    const rec = findAssessedRecord(allAssessedSkills, norm);
    const weight = jdSkill.importance === "required" ? 3 : 1;
    totalWeight += weight;

    if (!rec) {
      skillResults.push({
        skillName: jdSkill.skillName,
        normalizedSkill: norm,
        category: jdSkill.category,
        assessedLevel: 0,
        requiredLevel: jdSkill.requiredLevel,
        scorePercent: 0,
        status: "missing",
        reusedPrevious: false
      });
      gaps.push(`${jdSkill.skillName} (Not yet assessed)`);
      continue;
    }

    const levelRatio = Math.min(1, rec.assessedLevel / Math.max(1, jdSkill.requiredLevel));
    const scoreFactor = (rec.scorePercent / 100) * 0.65 + levelRatio * 0.35;
    weightedScoreSum += scoreFactor * weight * 100;

    const metBar = rec.status === "strong" && rec.assessedLevel >= Math.min(6, jdSkill.requiredLevel);
    skillResults.push({
      skillName: jdSkill.skillName,
      normalizedSkill: norm,
      category: jdSkill.category,
      assessedLevel: rec.assessedLevel,
      requiredLevel: jdSkill.requiredLevel,
      scorePercent: rec.scorePercent,
      status: metBar ? "strong" : "needs_improvement",
      reusedPrevious: reusedKeys.has(rec.normalizedSkill)
    });

    if (metBar) {
      strengths.push(`${jdSkill.skillName} (L${rec.assessedLevel}/10 · ${rec.scorePercent}%)`);
    } else {
      gaps.push(`${jdSkill.skillName} (Assessed L${rec.assessedLevel} vs target L${jdSkill.requiredLevel})`);

      const catMeta = RADIX_CATEGORIES.find((c) => c.code === jdSkill.category);
      const roadmap = catMeta ? SKILL_TOPICS_ROADMAP[catMeta.id] : undefined;
      const topics = roadmap
        ? roadmap.levels
            .filter((l) => l.level_number > rec.assessedLevel && l.level_number <= jdSkill.requiredLevel + 1)
            .slice(0, 3)
            .map((l) => `L${l.level_number}: ${l.topic}`)
        : [`Review core practical fundamentals and applied exercises in ${jdSkill.skillName}`];

      learningPriorities.push({
        skillName: jdSkill.skillName,
        category: jdSkill.category,
        currentLevel: rec.assessedLevel,
        targetLevel: jdSkill.requiredLevel,
        topics: topics.length > 0 ? topics : [`Deepen applied practice in ${jdSkill.skillName}`]
      });
    }
  }

  const overallReadinessScore =
    totalWeight > 0 ? Math.round(weightedScoreSum / totalWeight) : 0;

  const readinessTier: JobReadinessReport["readinessTier"] =
    overallReadinessScore >= 78
      ? "Job Ready"
      : overallReadinessScore >= 55
      ? "Moderate Readiness"
      : "Needs Upskilling";

  return {
    id: `jrr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    jdId: jd.id,
    jobTitle: jd.jobTitle,
    companyName: jd.companyName,
    overallReadinessScore,
    readinessTier,
    skillResults,
    strengths,
    gaps,
    learningPriorities,
    reusedAssessedCount: reusedKeys.size,
    newlyAssessedCount,
    generatedAt: new Date().toISOString()
  };
}
