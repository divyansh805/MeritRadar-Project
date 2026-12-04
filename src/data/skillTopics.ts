export interface SkillTopicLevel {
  level_number: number;
  topic: string;
}

export interface SkillRoadmapDefinition {
  skill_set_id: number;
  skill_set_name: string;
  levels: SkillTopicLevel[];
}

export const SKILL_TOPICS_ROADMAP: Record<number, SkillRoadmapDefinition> = {
  1: {
    skill_set_id: 1,
    skill_set_name: "Data Structures & Algorithms",
    levels: [
      { level_number: 1, topic: "Time & Space Complexity analysis and Big-O notation" },
      { level_number: 2, topic: "Arrays, Strings, Sliding Window, and Two-Pointer patterns" },
      { level_number: 3, topic: "Singly & Doubly Linked Lists and Fast/Slow Pointers" },
      { level_number: 4, topic: "Stacks, Queues, Monotonic Stack, and Deque operations" },
      { level_number: 5, topic: "Hash Maps, Sets, Collision handling, and Prefix Sums" },
      { level_number: 6, topic: "Binary Trees, BST, DFS/BFS Traversals, and Lowest Common Ancestor" },
      { level_number: 7, topic: "Heaps, Priority Queues, and Top-K elements algorithms" },
      { level_number: 8, topic: "Graph Algorithms: DFS, BFS, Topological Sort, Dijkstra, and Union-Find" },
      { level_number: 9, topic: "Dynamic Programming: 1D/2D memoization and tabulation patterns" },
      { level_number: 10, topic: "Advanced DP with bitmasks, Trie trees, and Segment Trees" }
    ]
  },
  2: {
    skill_set_id: 2,
    skill_set_name: "Object-Oriented Programming",
    levels: [
      { level_number: 1, topic: "Classes, Objects, Constructors, and Access Modifiers" },
      { level_number: 2, topic: "Encapsulation, Data Hiding, Getters and Setters" },
      { level_number: 3, topic: "Inheritance hierarchies, Method Overriding, and Super keyword" },
      { level_number: 4, topic: "Polymorphism: Compile-time overloading and runtime dispatch" },
      { level_number: 5, topic: "Abstract Classes, Pure Virtual functions, and Interface contracts" },
      { level_number: 6, topic: "SOLID Design Principles: SRP, OCP, LSP, ISP, and DIP" },
      { level_number: 7, topic: "Creational Patterns: Singleton, Factory Method, and Builder" },
      { level_number: 8, topic: "Structural Patterns: Adapter, Facade, Decorator, and Composite" },
      { level_number: 9, topic: "Behavioral Patterns: Observer, Strategy, and Command" },
      { level_number: 10, topic: "Enterprise Domain-Driven Design (DDD) & Clean Architecture" }
    ]
  },
  3: {
    skill_set_id: 3,
    skill_set_name: "SQL & Databases",
    levels: [
      { level_number: 1, topic: "Relational concepts, Primary Keys, Foreign Keys, and Schema DDL" },
      { level_number: 2, topic: "Basic DML: SELECT, WHERE, ORDER BY, GROUP BY, and HAVING" },
      { level_number: 3, topic: "Table Joins: INNER, LEFT, RIGHT, FULL OUTER, and CROSS joins" },
      { level_number: 4, topic: "Aggregate Functions and Subqueries (Scalar, Correlated, IN/EXISTS)" },
      { level_number: 5, topic: "Database Normalization: 1NF, 2NF, 3NF, and BCNF standards" },
      { level_number: 6, topic: "Window Functions: ROW_NUMBER(), RANK(), DENSE_RANK(), and LEAD/LAG" },
      { level_number: 7, topic: "Common Table Expressions (CTEs) and Recursive Queries" },
      { level_number: 8, topic: "ACID Transactions, Isolation Levels, and Lock Contention handling" },
      { level_number: 9, topic: "B-Tree vs Hash Indexing, Composite Indexes, and Query EXPLAIN plans" },
      { level_number: 10, topic: "Partitioning, Sharding, Replication topologies, and CDC streaming" }
    ]
  },
  4: {
    skill_set_id: 4,
    skill_set_name: "Cloud Fundamentals (AWS/Azure)",
    levels: [
      { level_number: 1, topic: "Cloud Computing models: IaaS, PaaS, SaaS, and Shared Responsibility" },
      { level_number: 2, topic: "Cloud Regions, Availability Zones, and Edge Locations" },
      { level_number: 3, topic: "Virtual Compute: EC2 instances, Virtual Machines, and scaling rules" },
      { level_number: 4, topic: "Object & Block Storage: S3 buckets, EBS volumes, and Azure Blob storage" },
      { level_number: 5, topic: "Identity & Access Management (IAM): Roles, Policies, and Least Privilege" },
      { level_number: 6, topic: "Virtual Private Cloud (VPC), Subnets, Route Tables, and Security Groups" },
      { level_number: 7, topic: "Serverless Execution: AWS Lambda / Azure Functions and Event Triggers" },
      { level_number: 8, topic: "Managed Databases: RDS, DynamoDB, CosmosDB, and Automated Backups" },
      { level_number: 9, topic: "Container Services: ECS, EKS, AKS, and Container Registries" },
      { level_number: 10, topic: "Infrastructure as Code (Terraform/CloudFormation) and Multi-Region HA" }
    ]
  },
  5: {
    skill_set_id: 5,
    skill_set_name: "Operating Systems",
    levels: [
      { level_number: 1, topic: "OS Architecture: Kernel vs User space, System Calls, and Hardware interrupts" },
      { level_number: 2, topic: "Processes vs Threads, PCB structure, and Context Switching overhead" },
      { level_number: 3, topic: "CPU Scheduling Algorithms: FCFS, SJF, Round Robin, and Priority queue" },
      { level_number: 4, topic: "Process Synchronization: Race conditions, Critical Sections, and Peterson's algorithm" },
      { level_number: 5, topic: "Semaphores, Mutexes, Monitors, and Classical Producer-Consumer problem" },
      { level_number: 6, topic: "Deadlocks: Necessary conditions, Banker's Algorithm, and Prevention strategies" },
      { level_number: 7, topic: "Memory Management: Paging, Segmentation, MMU, and Virtual Memory" },
      { level_number: 8, topic: "Page Replacement Algorithms: FIFO, LRU, Optimal, and Thrashing diagnosis" },
      { level_number: 9, topic: "File Systems: Inodes, Directory structures, VFS layer, and Disk scheduling" },
      { level_number: 10, topic: "Linux Kernel internals, Epoll asynchronous I/O, and eBPF observability" }
    ]
  },
  6: {
    skill_set_id: 6,
    skill_set_name: "Computer Networks",
    levels: [
      { level_number: 1, topic: "OSI 7-Layer model and TCP/IP protocol suite comparison" },
      { level_number: 2, topic: "IP Addressing: IPv4 subnetting, CIDR notation, and IPv6 headers" },
      { level_number: 3, topic: "Transport Layer: TCP vs UDP semantics and Port multiplexing" },
      { level_number: 4, topic: "TCP 3-Way Handshake, Connection teardown, and Flow control mechanisms" },
      { level_number: 5, topic: "TCP Congestion Control: Slow Start, Congestion Avoidance, AIMD" },
      { level_number: 6, topic: "Domain Name System (DNS) resolution, Caching, and Resource records" },
      { level_number: 7, topic: "HTTP/1.1 vs HTTP/2 multiplexing, HTTP/3 QUIC, and RESTful semantics" },
      { level_number: 8, topic: "Network Security: TLS/SSL handshake, Certificates, Symmetric/Asymmetric encryption" },
      { level_number: 9, topic: "Routing Protocols: Distance Vector (RIP), Link State (OSPF), and BGP peering" },
      { level_number: 10, topic: "CDN architectures, Anycast routing, Load Balancing (L4/L7), and WebSockets" }
    ]
  },
  7: {
    skill_set_id: 7,
    skill_set_name: "Aptitude & Logical Reasoning",
    levels: [
      { level_number: 1, topic: "Basic Arithmetic: Percentages, Profit & Loss, Ratios, and Proportions" },
      { level_number: 2, topic: "Time, Speed, Distance, Relative speed, and Train/Stream problems" },
      { level_number: 3, topic: "Time & Work, Pipes & Cisterns, and Alternate work intervals" },
      { level_number: 4, topic: "Number Systems: Divisibility rules, LCM/HCF, Units digit, and Remainders" },
      { level_number: 5, topic: "Permutations, Combinations, and Basic probability distributions" },
      { level_number: 6, topic: "Logical Deductions: Syllogisms, Venn Diagrams, and Conditional logic" },
      { level_number: 7, topic: "Linear and Circular Seating Arrangements with multi-variable constraints" },
      { level_number: 8, topic: "Blood Relations, Direction Sense tests, and Coding-Decoding puzzles" },
      { level_number: 9, topic: "Data Interpretation: Pie charts, Bar graphs, and Radar table synthesis" },
      { level_number: 10, topic: "Critical Reasoning: Statement-Assumption, Cause-Effect, and Argument evaluation" }
    ]
  },
  8: {
    skill_set_id: 8,
    skill_set_name: "Communication & Behavioral",
    levels: [
      { level_number: 1, topic: "Professional Self-Introduction and Executive Elevator Pitch formulation" },
      { level_number: 2, topic: "Active Listening, Paraphrasing, and Non-verbal body language cues" },
      { level_number: 3, topic: "Clear Written Communication: Concise emails, Status memos, and Ticket updates" },
      { level_number: 4, topic: "STAR Method mastery: Situation, Task, Action, and Quantified Result" },
      { level_number: 5, topic: "Conflict Resolution, Constructive peer feedback, and Empathy in teamwork" },
      { level_number: 6, topic: "Handling Ambiguity: Asking clarifying questions and Scope boundary setting" },
      { level_number: 7, topic: "Cross-Cultural Collaboration and Remote/Asynchronous communication protocols" },
      { level_number: 8, topic: "Stakeholder Management: Presenting technical tradeoffs to non-engineers" },
      { level_number: 9, topic: "Executive Presence: Driving meetings, Agenda management, and Action items" },
      { level_number: 10, topic: "Negotiation, Influence without authority, and Crisis de-escalation" }
    ]
  },
  9: {
    skill_set_id: 9,
    skill_set_name: "Web Development Basics",
    levels: [
      { level_number: 1, topic: "Semantic HTML5 elements, Document structure, and Accessibility (a11y) basics" },
      { level_number: 2, topic: "CSS3 Fundamentals: Box model, Selectors, Specificity, and Typography" },
      { level_number: 3, topic: "CSS Layouts: Flexbox axis alignment and CSS Grid template systems" },
      { level_number: 4, topic: "Responsive Web Design: Mobile-first viewport queries and Fluid typography" },
      { level_number: 5, topic: "JavaScript Core: ES6+ syntax, Arrow functions, Destructuring, and Scope" },
      { level_number: 6, topic: "DOM Manipulation, Event Bubbling/Capturing, and Forms Validation" },
      { level_number: 7, topic: "Asynchronous JS: Event Loop, Promises, Async/Await, and Fetch API" },
      { level_number: 8, topic: "Component-based UI: State, Props, Lifecycle hooks, and Virtual DOM" },
      { level_number: 9, topic: "Client-side Routing, Global State Management, and Build Bundlers" },
      { level_number: 10, topic: "Web Performance: Core Web Vitals, Code Splitting, and Browser Caching" }
    ]
  },
  10: {
    skill_set_id: 10,
    skill_set_name: "System Design (Intro)",
    levels: [
      { level_number: 1, topic: "Client-Server Architecture and Monolithic vs Microservices fundamentals" },
      { level_number: 2, topic: "Horizontal vs Vertical Scaling and Stateless Server patterns" },
      { level_number: 3, topic: "Load Balancing strategies: Round Robin, Least Connections, and IP Hashing" },
      { level_number: 4, topic: "Caching Strategies: Redis/Memcached, Cache-Aside, and Eviction policies" },
      { level_number: 5, topic: "Database Choices: SQL vs NoSQL tradeoffs and Data models" },
      { level_number: 6, topic: "CAP Theorem and PACELC trade-offs in distributed systems" },
      { level_number: 7, topic: "Asynchronous Processing: Message Queues (Kafka/RabbitMQ) and Workers" },
      { level_number: 8, topic: "Rate Limiting algorithms: Token Bucket, Leaky Bucket, and Sliding Window" },
      { level_number: 9, topic: "Designing a URL Shortener / Pastebin service with high availability" },
      { level_number: 10, topic: "Designing a Distributed Notification System with Delivery guarantees" }
    ]
  },
  11: {
    skill_set_id: 11,
    skill_set_name: "Git & Version Control",
    levels: [
      { level_number: 1, topic: "Version Control concepts: Working directory, Staging area, and Git Repository" },
      { level_number: 2, topic: "Essential Commands: git init, clone, status, add, commit, and log" },
      { level_number: 3, topic: "Branching: Creating, switching, and deleting feature branches" },
      { level_number: 4, topic: "Remote Repositories: git remote, push, fetch, and pull configurations" },
      { level_number: 5, topic: "Merging Strategies: Fast-Forward vs 3-Way Merge and resolving conflicts" },
      { level_number: 6, topic: "Git Rebase vs Merge tradeoffs and Interactive Rebasing (reword, squash)" },
      { level_number: 7, topic: "Stashing changes, Git Clean, and discarding uncommitted modifications" },
      { level_number: 8, topic: "Investigative Tools: git diff, git blame, and git bisect binary debugging" },
      { level_number: 9, topic: "Pull Request workflows, Code Reviews, and Branch Protection rules" },
      { level_number: 10, topic: "Git Hooks, Submodules, Monorepo tooling, and CI/CD automated triggers" }
    ]
  },
  12: {
    skill_set_id: 12,
    skill_set_name: "Generative AI Basics",
    levels: [
      { level_number: 1, topic: "Foundations: Machine Learning vs Deep Learning vs Generative AI models" },
      { level_number: 2, topic: "Transformer Architecture overview: Self-Attention and Tokenization" },
      { level_number: 3, topic: "Large Language Models (LLMs): Pre-training, Fine-tuning, and RLHF" },
      { level_number: 4, topic: "Prompt Engineering: Zero-shot, Few-shot, Chain-of-Thought, and Role prompting" },
      { level_number: 5, topic: "Model Parameters: Temperature, Top-P, Top-K, and Context Window limits" },
      { level_number: 6, topic: "Embeddings, Vector Representations, and Cosine Similarity math" },
      { level_number: 7, topic: "Retrieval-Augmented Generation (RAG) Architecture and Vector DB search" },
      { level_number: 8, topic: "Function Calling, Structured JSON output schemas, and Tool Use in LLMs" },
      { level_number: 9, topic: "AI Agents: Multi-step reasoning loops, Planning, and Memory systems" },
      { level_number: 10, topic: "LLM Safety: Guardrails, Hallucination mitigation, and Ethical AI evaluation" }
    ]
  }
};
