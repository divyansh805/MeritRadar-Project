import {
  CandidateProfile,
  CandidateSkill,
  CandidateProject,
  CandidateEducation,
  CandidateInternship,
  CandidateHackathon,
  CandidateCertification,
  RadixSkillCategory,
  levelToBloomTaxonomy,
  JobDescriptionSkillResult,
  ResumeParseResult,
  TalentCheckResult,
  SkillGapItem,
  SkillMatchingResult,
  SkillMatchComparison,
  SkillMatchStatus,
  ExtractedJdSkill,
  RADIX_CATEGORIES,
  SavedSkillMatchReport,
  SavedTalentAssessmentReport,
  SkillAssessmentRecord,
  JobReadinessReport
} from "@/src/types/talentMatch";
import { DashboardSkill } from "@/src/lib/companyData";
import { SKILL_TOPICS_ROADMAP } from "@/src/data/skillTopics";

const CANDIDATE_STORAGE_PREFIX = "radix_candidate_profile_";
const DEMO_STORAGE_KEY = "radix_demo_candidate_profile_v1";
export const DEMO_USER_NAMESPACE = "demo_aarav";
const DEMO_JDS_STORAGE_KEY = "radix_demo_saved_jds_v1";
const DEMO_ACTIVE_JD_STORAGE_KEY = "radix_demo_active_jd_v1";
const JDS_STORAGE_KEY = "radix_saved_jds_v1";
const ACTIVE_JD_STORAGE_KEY = "radix_active_jd_v2";
const MATCH_REPORTS_PREFIX = "radix_match_reports_v1_";
const ASSESSMENT_REPORTS_PREFIX = "radix_assessment_reports_v1_";
const ASSESSED_SKILLS_PREFIX = "radix_assessed_skills_v1_";
const JOB_READINESS_REPORTS_PREFIX = "radix_job_readiness_reports_v1_";

// === BLANK CANDIDATE PROFILE (Default for new users) ===
export const BLANK_CANDIDATE_PROFILE: CandidateProfile = {
  id: "cand-new",
  fullName: "",
  email: "",
  phone: "",
  location: "",
  githubUrl: "",
  linkedinUrl: "",
  portfolioUrl: "",
  summaryHeadline: "",
  preferredRoles: [],
  careerPreferences: {
    preferredRoles: [],
    preferredDomains: [],
    targetCompanies: [],
    preferredLocation: ""
  },
  education: [],
  skills: [],
  projects: [],
  hackathons: [],
  internships: [],
  certifications: [],
  isCompleted: false,
  isDemoData: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};

// === SAMPLE CANDIDATE PROFILE (Explicitly labeled DEMO DATA) ===
export const SAMPLE_CANDIDATE_PROFILE: CandidateProfile = {
  id: "cand-jssaten-001",
  fullName: "Aarav Sharma",
  email: "aarav.sharma@jssaten.ac.in",
  phone: "+91 98765 43210",
  location: "Noida / Delhi NCR, India",
  githubUrl: "https://github.com/aaravsharma-dev",
  linkedinUrl: "https://linkedin.com/in/aarav-sharma-cs",
  portfolioUrl: "https://aaravsharma.dev",
  summaryHeadline: "Pre-Final Year CSE @ JSSATEN | Full Stack & Cloud Enthusiast | SIH '24 Finalist",
  preferredRoles: [
    "Full Stack Software Engineer",
    "Cloud & DevOps Engineer",
    "Backend Systems Engineer"
  ],
  careerPreferences: {
    preferredRoles: ["Full Stack Software Engineer", "Cloud & DevOps Engineer", "Backend Systems Engineer"],
    preferredDomains: ["Cloud Computing", "Distributed Systems", "Enterprise SaaS"],
    targetCompanies: ["Accenture plc", "Google", "Amazon", "Microsoft"],
    preferredLocation: "Noida / Delhi NCR"
  },
  education: [
    {
      id: "edu-1",
      institution: "JSS Academy of Technical Education, Noida (JSSATEN)",
      degree: "Bachelor of Technology (B.Tech)",
      fieldOfStudy: "Computer Science & Engineering",
      startYear: 2022,
      endYear: 2026,
      gradeOrCgpa: "8.85 / 10.0 CGPA",
      current: true
    },
    {
      id: "edu-2",
      institution: "Delhi Public School, Noida",
      degree: "Senior Secondary (CBSE Class XII)",
      fieldOfStudy: "PCM with Computer Science",
      startYear: 2020,
      endYear: 2022,
      gradeOrCgpa: "94.6%",
      current: false
    }
  ],
  skills: [
    {
      id: "sk-1",
      category: "COD",
      skillName: "Java & Modern Python",
      proficiencyLevel: 8,
      bloomLevel: "EV",
      yearsOfExp: 3,
      evidence: "Solved 450+ problems on LeetCode/CodeChef; built production microservices."
    },
    {
      id: "sk-2",
      category: "DSA",
      skillName: "Advanced Data Structures & DP",
      proficiencyLevel: 7,
      bloomLevel: "EV",
      yearsOfExp: 2,
      evidence: "Graph algorithms, segment trees, dynamic programming optimizations."
    },
    {
      id: "sk-3",
      category: "SQL",
      skillName: "PostgreSQL & Query Optimization",
      proficiencyLevel: 7,
      bloomLevel: "EV",
      yearsOfExp: 2,
      evidence: "Schema normalization, indexing strategy, transaction isolation levels."
    },
    {
      id: "sk-4",
      category: "CLOUD",
      skillName: "AWS & Docker Containerization",
      proficiencyLevel: 6,
      bloomLevel: "AS",
      yearsOfExp: 1,
      evidence: "ECS, S3, Lambda, Docker multi-stage builds, basic Terraform."
    },
    {
      id: "sk-5",
      category: "OOD",
      skillName: "Object-Oriented Design & Design Patterns",
      proficiencyLevel: 6,
      bloomLevel: "AS",
      yearsOfExp: 2,
      evidence: "Factory, Strategy, Observer patterns; clean code & SOLID compliance."
    },
    {
      id: "sk-6",
      category: "SWE",
      skillName: "Git, CI/CD & Testing",
      proficiencyLevel: 7,
      bloomLevel: "EV",
      yearsOfExp: 2,
      evidence: "GitHub Actions automated pipelines, Jest/Vitest unit testing."
    },
    {
      id: "sk-7",
      category: "COMM",
      skillName: "Technical Writing & Team Presentations",
      proficiencyLevel: 8,
      bloomLevel: "EV",
      yearsOfExp: 3,
      evidence: "Lead organizer for college tech fest, presented research papers."
    },
    {
      id: "sk-8",
      category: "APTI",
      skillName: "Quantitative Aptitude & Logical Reasoning",
      proficiencyLevel: 8,
      bloomLevel: "EV",
      yearsOfExp: 2,
      evidence: "Consistently scored 90th percentile in mock placement aptitude rounds."
    },
    {
      id: "sk-9",
      category: "NETW",
      skillName: "TCP/IP, HTTP/REST & WebSockets",
      proficiencyLevel: 6,
      bloomLevel: "AS",
      yearsOfExp: 2,
      evidence: "Built real-time collaborative socket apps and RESTful APIs."
    },
    {
      id: "sk-10",
      category: "OS",
      skillName: "Linux Shell & OS Fundamentals",
      proficiencyLevel: 6,
      bloomLevel: "AS",
      yearsOfExp: 2,
      evidence: "Bash scripting, process scheduling, multithreading synchronization."
    },
    {
      id: "sk-11",
      category: "SYSD",
      skillName: "System Architecture & Caching",
      proficiencyLevel: 5,
      bloomLevel: "AS",
      yearsOfExp: 1,
      evidence: "Redis caching layers, rate limiters, CDN cache invalidation."
    },
    {
      id: "sk-12",
      category: "AI",
      skillName: "GenAI & Prompt Engineering",
      proficiencyLevel: 5,
      bloomLevel: "AS",
      yearsOfExp: 1,
      evidence: "RAG pipeline with vector embeddings, Gemini API integration."
    }
  ],
  projects: [
    {
      id: "proj-1",
      projectName: "AgroAssist - Intelligent Agritech Platform",
      description: "Production agritech application serving farmers with crop recommendations and disease identification.",
      technologiesUsed: ["React", "TypeScript", "Node.js", "PostgreSQL", "AWS S3", "Docker"],
      personalContribution: "Architected PostgreSQL database schema, indexing, and Docker containerized REST API endpoints.",
      projectUrl: "https://github.com/aaravsharma-dev/agroassist",
      resultsOrImpact: "Grand Finale 1st Runner Up at Smart India Hackathon 2024; sub-120ms API response latency."
    },
    {
      id: "proj-2",
      projectName: "CampusSync - Realtime Peer Collaboration Suite",
      description: "Low-latency whiteboard and audio collaboration suite for university study groups.",
      technologiesUsed: ["Node.js", "WebSockets", "Redis", "Docker", "Java"],
      personalContribution: "Implemented binary WebSocket protocol and Redis Pub/Sub room multiplexing.",
      projectUrl: "https://github.com/aaravsharma-dev/campussync",
      resultsOrImpact: "Top 10 Finalist at HackCBS 6.0; sustained 200+ concurrent connections in load tests."
    }
  ],
  hackathons: [
    {
      id: "hack-1",
      title: "Smart India Hackathon (SIH 2024)",
      role: "Team Lead & Full Stack Architect",
      projectName: "AgroAssist - Intelligent Agritech Advisory",
      year: 2024,
      achievementOrRank: "Grand Finale 1st Runner Up",
      techStack: ["React", "TypeScript", "Node.js", "PostgreSQL", "AWS S3", "Docker"],
      description: "Spearheaded a 6-member team developing an AI-driven pest diagnosis system for rural farmers."
    },
    {
      id: "hack-2",
      title: "HackCBS 6.0 (Asia's Largest Student Hackathon)",
      role: "Backend Developer",
      projectName: "CampusSync - Realtime Peer Tutoring",
      year: 2023,
      achievementOrRank: "Top 10 Finalist (out of 450+ teams)",
      techStack: ["Node.js", "WebSockets", "Redis", "Docker"],
      description: "Built sub-100ms low latency audio & whiteboard collaborative room system."
    }
  ],
  internships: [
    {
      id: "intern-1",
      companyName: "Novacorp Labs (Summer Internship)",
      role: "Software Engineering Intern",
      durationMonths: 2,
      startDate: "June 2024",
      endDate: "August 2024",
      isCurrent: false,
      summary: "Refactored legacy REST APIs into modular microservices; reduced response latencies by 38%.",
      skillsUsed: ["Java", "Spring Boot", "PostgreSQL", "Docker", "Git"],
      achievements: "Built automated CI/CD pipeline reducing release cycle time by 45%."
    }
  ],
  certifications: [
    {
      id: "cert-1",
      title: "AWS Certified Cloud Practitioner (CLF-C02)",
      issuingOrganization: "Amazon Web Services",
      issueDate: "2024",
      credentialId: "AWS-CCP-982341",
      credentialUrl: "https://aws.amazon.com/verification"
    },
    {
      id: "cert-2",
      title: "Meta Front-End Developer Professional Certificate",
      issuingOrganization: "Coursera / Meta",
      issueDate: "2023",
      credentialUrl: "https://coursera.org/verify/professional-cert/meta-frontend"
    }
  ],
  isCompleted: true,
  isDemoData: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};

// === SAMPLE RESUME DRAFT FOR LIVE DEMO (Faithfully mirrors SAMPLE_CANDIDATE_PROFILE) ===
export const SAMPLE_RESUME_TEXT = `Aarav Sharma
aarav.sharma@jssaten.ac.in | +91 98765 43210 | Noida / Delhi NCR, India
GitHub: https://github.com/aaravsharma-dev | LinkedIn: https://linkedin.com/in/aarav-sharma-cs

Summary:
Pre-Final Year CSE @ JSSATEN | Full Stack & Cloud Enthusiast | SIH '24 Finalist

Education:
JSS Academy of Technical Education, Noida (JSSATEN) — B.Tech in Computer Science & Engineering (2022 - 2026), CGPA: 8.85 / 10.0

Skills:
Java, Python, Data Structures & Algorithms, PostgreSQL, SQL, AWS, Docker, Object-Oriented Design, Git, CI/CD, System Architecture, Redis, TCP/IP, REST API, Linux, GenAI

Experience:
Software Engineering Intern @ Novacorp Labs (June 2024 - August 2024)
- Refactored legacy REST APIs into modular microservices using Java, Spring Boot, PostgreSQL, Docker, and Git; reduced response latencies by 38%.

Projects:
- AgroAssist - Intelligent Agritech Platform: Architected PostgreSQL database schema, indexing, and Docker containerized REST API endpoints with React, TypeScript, Node.js, AWS S3.
- CampusSync - Realtime Peer Collaboration Suite: Implemented binary WebSocket protocol and Redis Pub/Sub room multiplexing with Node.js, Java, and Docker.

Certifications & Achievements:
- Smart India Hackathon (SIH 2024) — Grand Finale 1st Runner Up
- HackCBS 6.0 — Top 10 Finalist
- AWS Certified Cloud Practitioner (CLF-C02)`;

export const SAMPLE_RESUME_DRAFT: ResumeParseResult = {
  candidateName: SAMPLE_CANDIDATE_PROFILE.fullName,
  email: SAMPLE_CANDIDATE_PROFILE.email,
  phone: SAMPLE_CANDIDATE_PROFILE.phone || "",
  links: {
    github: SAMPLE_CANDIDATE_PROFILE.githubUrl,
    linkedin: SAMPLE_CANDIDATE_PROFILE.linkedinUrl,
    portfolio: SAMPLE_CANDIDATE_PROFILE.portfolioUrl
  },
  summary: SAMPLE_CANDIDATE_PROFILE.summaryHeadline || "",
  education: SAMPLE_CANDIDATE_PROFILE.education,
  projects: SAMPLE_CANDIDATE_PROFILE.projects,
  internships: SAMPLE_CANDIDATE_PROFILE.internships,
  hackathons: SAMPLE_CANDIDATE_PROFILE.hackathons,
  certifications: SAMPLE_CANDIDATE_PROFILE.certifications,
  skills: SAMPLE_CANDIDATE_PROFILE.skills,
  rawTextSnippet: SAMPLE_RESUME_TEXT.slice(0, 500),
  parsedAt: new Date().toISOString()
};

// === PRELOADED SAMPLE JOB DESCRIPTIONS ===
export const SAMPLE_JOB_DESCRIPTIONS: JobDescriptionSkillResult[] = [
  {
    id: "jd-accenture-cloud",
    jobTitle: "Cloud & Platform Software Engineer",
    companyName: "Accenture plc",
    rawDescription: `We are looking for a Cloud Software Engineer to design, develop, and deploy enterprise-scale cloud-native applications on AWS / Azure.

Key Responsibilities:
- Design high-performance RESTful APIs and microservices using Java and Node.js.
- Strong grounding in Data Structures and Algorithms with clean Object-Oriented Design principles.
- Automate CI/CD pipelines with GitHub Actions and containerize services with Docker and Kubernetes.
- Work closely with relational databases (PostgreSQL) ensuring high transactional integrity and optimized query execution plans.
- Understand distributed system design patterns, caching mechanisms (Redis), and cloud security baselines.
- Good communication and collaboration skills to interact with cross-functional global engineering teams.`,
    extractedRoleSummary: "Full-lifecycle cloud engineering role focusing on distributed systems, microservices in Java, Docker/Kubernetes container orchestration, and robust PostgreSQL data layers.",
    requiredExperienceYears: 0,
    skills: [
      { id: "sk-jd-1", category: "COD", skillName: "Java Core & Spring", normalizedSkill: "java", requiredLevel: 7, bloomLevel: "EV", importance: "required", criticality: "Critical", quoteContext: "microservices using Java and Node.js" },
      { id: "sk-jd-2", category: "DSA", skillName: "Data Structures & Algorithmic Problem Solving", normalizedSkill: "dsa", requiredLevel: 7, bloomLevel: "EV", importance: "required", criticality: "Critical", quoteContext: "Strong grounding in Data Structures and Algorithms" },
      { id: "sk-jd-3", category: "CLOUD", skillName: "AWS Cloud Infrastructure", normalizedSkill: "aws", requiredLevel: 6, bloomLevel: "AS", importance: "required", criticality: "Critical", quoteContext: "cloud-native applications on AWS / Azure" },
      { id: "sk-jd-4", category: "CLOUD", skillName: "Docker Containerization", normalizedSkill: "docker", requiredLevel: 6, bloomLevel: "AS", importance: "required", criticality: "High", quoteContext: "containerize services with Docker and Kubernetes" },
      { id: "sk-jd-5", category: "SQL", skillName: "PostgreSQL & Relational Data Design", normalizedSkill: "postgresql", requiredLevel: 6, bloomLevel: "AS", importance: "required", criticality: "High", quoteContext: "relational databases (PostgreSQL) ensuring high transactional integrity" },
      { id: "sk-jd-6", category: "OOD", skillName: "Object-Oriented Design & Clean Architecture", normalizedSkill: "ood", requiredLevel: 6, bloomLevel: "AS", importance: "required", criticality: "High", quoteContext: "clean Object-Oriented Design principles" },
      { id: "sk-jd-7", category: "SYSD", skillName: "Distributed Systems & Caching (Redis)", normalizedSkill: "redis", requiredLevel: 5, bloomLevel: "AS", importance: "preferred", criticality: "Medium", quoteContext: "distributed system design patterns, caching mechanisms (Redis)" },
      { id: "sk-jd-8", category: "SWE", skillName: "CI/CD & Git Version Control", normalizedSkill: "git", requiredLevel: 5, bloomLevel: "AS", importance: "preferred", criticality: "Medium", quoteContext: "Automate CI/CD pipelines with GitHub Actions" },
      { id: "sk-jd-9", category: "COMM", skillName: "Cross-functional Team Communication", normalizedSkill: "communication", requiredLevel: 6, bloomLevel: "AS", importance: "preferred", criticality: "Medium", quoteContext: "Good communication and collaboration skills" }
    ],
    analyzedAt: new Date().toISOString()
  },
  {
    id: "jd-google-swe",
    jobTitle: "Associate Software Engineer - Systems & Algorithms",
    companyName: "Google",
    rawDescription: `Role Overview:
Join our engineering teams building large-scale distributed infrastructure and user-facing applications.

Minimum Qualifications:
- Solid foundation in Computer Science with deep expertise in Data Structures, Algorithms, and Space/Time Complexity.
- Exceptional coding proficiency in C++ or Go.
- Understanding of Operating Systems internals (threading, processes, virtual memory, POSIX synchronization) and Networking fundamentals (TCP/IP, sockets).
- Experience with System Design principles: scalability, reliability, load balancing, and fault tolerance.
- Strong analytical and problem-solving aptitude.`,
    extractedRoleSummary: "Core engineering role prioritizing extreme mastery of algorithmic efficiency, concurrency, memory models, and distributed systems architecture.",
    requiredExperienceYears: 0,
    skills: [
      { id: "sk-g-1", category: "DSA", skillName: "Advanced Data Structures & Graph Algorithms", normalizedSkill: "dsa", requiredLevel: 9, bloomLevel: "CR", importance: "required", criticality: "Critical", quoteContext: "deep expertise in Data Structures, Algorithms, and Space/Time Complexity" },
      { id: "sk-g-2", category: "COD", skillName: "C++ Systems Programming", normalizedSkill: "cpp", requiredLevel: 8, bloomLevel: "EV", importance: "required", criticality: "Critical", quoteContext: "Exceptional coding proficiency in C++ or Go" },
      { id: "sk-g-3", category: "OS", skillName: "Operating Systems Internals & Concurrency", normalizedSkill: "os", requiredLevel: 7, bloomLevel: "EV", importance: "required", criticality: "Critical", quoteContext: "threading, processes, virtual memory, POSIX synchronization" },
      { id: "sk-g-4", category: "SYSD", skillName: "Distributed Scalability & Fault Tolerance", normalizedSkill: "sysd", requiredLevel: 7, bloomLevel: "EV", importance: "required", criticality: "High", quoteContext: "System Design principles: scalability, reliability, load balancing" },
      { id: "sk-g-5", category: "NETW", skillName: "Computer Networks & Socket Protocols", normalizedSkill: "networking", requiredLevel: 6, bloomLevel: "AS", importance: "preferred", criticality: "High", quoteContext: "Networking fundamentals (TCP/IP, sockets)" },
      { id: "sk-g-6", category: "APTI", skillName: "Mathematical Aptitude & Logical Deduction", normalizedSkill: "aptitude", requiredLevel: 8, bloomLevel: "EV", importance: "preferred", criticality: "High", quoteContext: "Strong analytical and problem-solving aptitude" }
    ],
    analyzedAt: new Date().toISOString()
  },
  {
    id: "jd-data-analyst",
    jobTitle: "Data Analyst - Business & Product Analytics",
    companyName: "Target Analytics Corp",
    rawDescription: `Role: Data Analyst
Company: Target Analytics Corp
Location: Noida / Remote
Experience: 0-2 years
Education: Bachelor's degree in Computer Science, Statistics, Mathematics or related quantitative field

Overview:
We are seeking a detail-oriented Data Analyst to turn raw business data into actionable product and operational insights.

Key Responsibilities:
- Write optimized SQL queries, perform data cleaning, normalization, and aggregation across relational databases.
- Analyze key business metrics using statistical analysis and quantitative reasoning.
- Build interactive dashboards and reports using Excel spreadsheets, Power BI, and data visualization tools.
- Collaborate with engineering and product stakeholders to communicate findings and data-driven recommendations.
- Basic scripting in Python for automated data transformation and ETL tasks.

Requirements:
- Advanced SQL and relational database query optimization.
- Proficiency in Excel (pivot tables, lookup functions, statistical modeling).
- Hands-on experience with Data Cleaning, ETL pipelines, and Data Visualization (Tableau/Power BI).
- Solid grounding in Statistics, probability, and quantitative aptitude.
- Excellent communication and technical presentation skills.`,
    extractedRoleSummary: "Analytics role requiring strong SQL query authoring, Excel modeling, data cleaning, statistical analysis, and dashboard visualization.",
    location: "Noida / Remote",
    experienceLevel: "0-2 years",
    educationRequirements: ["Bachelor's degree in Computer Science, Statistics, Mathematics or related quantitative field"],
    responsibilities: [
      "Write optimized SQL queries, perform data cleaning, and aggregation across relational databases",
      "Analyze key business metrics using statistical analysis and quantitative reasoning",
      "Build interactive dashboards and reports using Excel and data visualization tools",
      "Collaborate with stakeholders to communicate data-driven recommendations",
      "Script automated data transformations and ETL pipelines"
    ],
    requiredExperienceYears: 1,
    skills: [
      { id: "sk-da-1", category: "SQL", skillName: "SQL & Relational Database Queries", normalizedSkill: "sql", requiredLevel: 8, bloomLevel: "EV", importance: "required", criticality: "Critical", quoteContext: "Advanced SQL and relational database query optimization" },
      { id: "sk-da-2", category: "SQL", skillName: "Data Cleaning & ETL Pipelines", normalizedSkill: "datacleaning", requiredLevel: 7, bloomLevel: "EV", importance: "required", criticality: "Critical", quoteContext: "perform data cleaning, normalization, and aggregation" },
      { id: "sk-da-3", category: "OTHER", skillName: "Excel Spreadsheets & Statistical Modeling", normalizedSkill: "excel", requiredLevel: 7, bloomLevel: "EV", importance: "required", criticality: "Critical", quoteContext: "Proficiency in Excel (pivot tables, lookup functions, statistical modeling)" },
      { id: "sk-da-4", category: "OTHER", skillName: "Data Visualization & Dashboards (Power BI / Tableau)", normalizedSkill: "datavisualization", requiredLevel: 7, bloomLevel: "EV", importance: "required", criticality: "High", quoteContext: "Data Visualization (Tableau/Power BI)" },
      { id: "sk-da-5", category: "APTI", skillName: "Statistics & Quantitative Reasoning", normalizedSkill: "statistics", requiredLevel: 7, bloomLevel: "EV", importance: "required", criticality: "High", quoteContext: "Solid grounding in Statistics, probability, and quantitative aptitude" },
      { id: "sk-da-6", category: "COMM", skillName: "Data Storytelling & Stakeholder Reporting", normalizedSkill: "communication", requiredLevel: 7, bloomLevel: "EV", importance: "required", criticality: "High", quoteContext: "Excellent communication and technical presentation skills" },
      { id: "sk-da-7", category: "COD", skillName: "Python for Data Analysis", normalizedSkill: "python", requiredLevel: 5, bloomLevel: "AS", importance: "preferred", criticality: "Medium", quoteContext: "Basic scripting in Python for automated data transformation" }
    ],
    analyzedAt: new Date().toISOString()
  }
];

// === NORMALIZATION AND TECHNOLOGY KNOWLEDGE GRAPH ===

/**
 * Standardizes raw skill text into a canonical identifier.
 */
export function normalizeSkillName(rawName: string): string {
  if (!rawName) return "";
  const s = rawName.toLowerCase().trim();

  // Python family
  if (/python|py3|\bpython3\b/.test(s)) return "python";
  // Java family (excluding javascript)
  if (/\bjava\b|spring|springboot|spring boot/.test(s) && !/javascript|js/.test(s)) return "java";
  // C / C++ family
  if (/c\+\+|cpp/.test(s)) return "cpp";
  if (/\bc\b|ansi c/.test(s)) return "c";
  // Golang
  if (/golang|\bgo\b/.test(s)) return "golang";
  // JavaScript / TypeScript
  if (/typescript|\bts\b/.test(s)) return "typescript";
  if (/javascript|\bjs\b|es6/.test(s)) return "javascript";
  // Frontend frameworks
  if (/react|reactjs|react\.js/.test(s)) return "react";
  if (/angular|angularjs/.test(s)) return "angular";
  if (/vue|vuejs|vue\.js/.test(s)) return "vue";
  // Backend / Node
  if (/node|nodejs|node\.js|express/.test(s)) return "node";
  // DSA / Algorithms
  if (/data structure|dsa|algorithm|trees|graphs|dynamic programming|leetcode/.test(s)) return "dsa";
  // Object-Oriented Design
  if (/object.oriented|ood|oop|solid|design pattern/.test(s)) return "ood";
  // Relational databases
  if (/postgres|postgresql|pgsql/.test(s)) return "postgresql";
  if (/mysql|mariadb/.test(s)) return "mysql";
  if (/oracle|plsql/.test(s)) return "oracle";
  if (/sqlite/.test(s)) return "sqlite";
  if (/sql|database|relational/.test(s)) return "sql";
  // NoSQL / Caching
  if (/mongodb|mongo/.test(s)) return "mongodb";
  if (/redis|cache|caching/.test(s)) return "redis";
  // Cloud & DevOps
  if (/aws|amazon web services|ec2|s3|lambda/.test(s)) return "aws";
  if (/azure/.test(s)) return "azure";
  if (/gcp|google cloud/.test(s)) return "gcp";
  if (/docker|container/.test(s)) return "docker";
  if (/kubernetes|k8s/.test(s)) return "kubernetes";
  if (/ci\/cd|github actions|jenkins|gitlab ci/.test(s)) return "cicd";
  if (/git\b|version control/.test(s)) return "git";
  // Systems & Architecture
  if (/system design|distributed system|microservices architecture/.test(s)) return "sysd";
  if (/operating system|linux|unix|bash|shell|posix|kernel/.test(s)) return "os";
  if (/network|tcp\/ip|http|socket|dns|rest api|websockets/.test(s)) return "networking";
  if (/aptitude|quantitative|reasoning|logic/.test(s)) return "aptitude";
  if (/communication|presentation|teamwork|writing/.test(s)) return "communication";
  if (/machine learning|deep learning|ai\b|nlp|llm|genai|pytorch|tensorflow|scikit-learn/.test(s)) return "ai";
  if (/graphql/.test(s)) return "graphql";
  if (/terraform/.test(s)) return "terraform";
  if (/next\.?js/.test(s)) return "nextjs";
  if (/kafka/.test(s)) return "kafka";
  if (/html/.test(s)) return "html";
  if (/css|tailwind/.test(s)) return "css";

  // Data Analytics & Business Intelligence
  if (/excel|spreadsheet|spreadsheets|sheets/.test(s)) return "excel";
  if (/power\s*bi|powerbi/.test(s)) return "powerbi";
  if (/tableau/.test(s)) return "tableau";
  if (/data\s*clean|cleaning|cleansing|etl|data\s*wrangling/.test(s)) return "datacleaning";
  if (/data\s*vis|visualization|dashboards?|bi\s*tools?/.test(s)) return "datavisualization";
  if (/statistic|statistical|probability|stats/.test(s)) return "statistics";

  // Fallback: stripped clean alphanumeric
  return s.replace(/[^a-z0-9]/g, "");
}

/**
 * Technology Affinity Matrix:
 * Returns genuine conceptual relationship factor between 0.0 and 1.0.
 * Never treats distinct languages (e.g. Python vs Java) as interchangeable (affinity = 0.0).
 */
export function getSkillAffinity(skillA: string, skillB: string): { affinity: number; rationale: string } {
  const normA = normalizeSkillName(skillA);
  const normB = normalizeSkillName(skillB);

  if (!normA || !normB) return { affinity: 0.0, rationale: "Unrecognized skill identifier." };
  if (normA === normB) return { affinity: 1.0, rationale: "Exact technology match." };

  // Relational Databases Family
  const sqlDbs = ["postgresql", "mysql", "oracle", "sqlite", "sql", "datacleaning"];
  if (sqlDbs.includes(normA) && sqlDbs.includes(normB)) {
    return {
      affinity: 0.5,
      rationale: `Related relational SQL and data operations technology affinity (${skillA} vs ${skillB}).`
    };
  }

  // Data Visualization & BI Tools Family
  const vizTools = ["excel", "powerbi", "tableau", "datavisualization"];
  if (vizTools.includes(normA) && vizTools.includes(normB)) {
    return {
      affinity: 0.6,
      rationale: `Related business analytics & data visualization tool (${skillA} vs ${skillB}).`
    };
  }

  // Cloud Platforms Family
  const clouds = ["aws", "azure", "gcp"];
  if (clouds.includes(normA) && clouds.includes(normB)) {
    return {
      affinity: 0.5,
      rationale: `Related public cloud infrastructure platform (${skillA} vs ${skillB}).`
    };
  }

  // Frontend Reactive Component Frameworks
  const frontends = ["react", "vue", "angular"];
  if (frontends.includes(normA) && frontends.includes(normB)) {
    return {
      affinity: 0.5,
      rationale: `Related frontend reactive framework concept (${skillA} vs ${skillB}).`
    };
  }

  // Container Orchestration
  if ((normA === "docker" && normB === "kubernetes") || (normA === "kubernetes" && normB === "docker")) {
    return {
      affinity: 0.5,
      rationale: "Related containerization ecosystem technology."
    };
  }

  // C and C++
  if ((normA === "cpp" && normB === "c") || (normA === "c" && normB === "cpp")) {
    return {
      affinity: 0.6,
      rationale: "Shared systems C-family memory model and syntax."
    };
  }

  // TypeScript and JavaScript
  if ((normA === "typescript" && normB === "javascript") || (normA === "javascript" && normB === "typescript")) {
    return {
      affinity: 0.7,
      rationale: "TypeScript is a typed superset of JavaScript."
    };
  }

  // Completely different languages or categories have ZERO affinity
  return {
    affinity: 0.0,
    rationale: "Distinct technology disciplines with zero direct interchangeability."
  };
}

function candidateSkillMatchesNorm(candSkill: CandidateSkill, targetNorm: string): boolean {
  if (!targetNorm || !candSkill || typeof candSkill.skillName !== "string") return false;
  if (normalizeSkillName(candSkill.skillName) === targetNorm) return true;

  const evMatch = candSkill.evidence?.match(/^Extracted from resume:\s*(.+)$/i);
  const parenMatch = candSkill.skillName.match(/\(([^)]+)\)\s*$/);
  const tokens: string[] = [];
  if (evMatch?.[1]) {
    tokens.push(...evMatch[1].split(/[,;|]/));
  }
  if (parenMatch?.[1]) {
    tokens.push(...parenMatch[1].split(/[,;|/]/));
  }
  if (candSkill.skillName.includes(",")) {
    tokens.push(...candSkill.skillName.split(/[,;|]/));
  }

  return tokens.some((tok) => normalizeSkillName(tok.trim()) === targetNorm);
}

/**
 * Checks candidate's projects, internships, hackathons, and certifications for verified evidence.
 */
export function findSkillEvidenceInProfile(
  candidate: CandidateProfile,
  normSkill: string
): { hasEvidence: boolean; description: string; type: "project" | "internship" | "certification" | "hackathon" | "self_assessed" | "none" } {
  // 1. Check Projects
  if (candidate.projects && candidate.projects.length > 0) {
    for (const proj of candidate.projects) {
      const techList = proj.technologiesUsed || [];
      const hasTech = techList.some((t) => normalizeSkillName(t) === normSkill);
      const inDesc = proj.description?.toLowerCase().includes(normSkill) || proj.personalContribution?.toLowerCase().includes(normSkill);
      if (hasTech || inDesc) {
        return {
          hasEvidence: true,
          description: `Applied in project "${proj.projectName}": ${proj.personalContribution || proj.description}`,
          type: "project"
        };
      }
    }
  }

  // 2. Check Internships
  if (candidate.internships && candidate.internships.length > 0) {
    for (const intern of candidate.internships) {
      const skillsUsed = intern.skillsUsed || [];
      const hasSkill = skillsUsed.some((s) => normalizeSkillName(s) === normSkill);
      const inSummary = intern.summary?.toLowerCase().includes(normSkill);
      if (hasSkill || inSummary) {
        return {
          hasEvidence: true,
          description: `Utilized in internship at ${intern.companyName}: ${intern.summary || intern.role}`,
          type: "internship"
        };
      }
    }
  }

  // 3. Check Hackathons
  if (candidate.hackathons && candidate.hackathons.length > 0) {
    for (const hack of candidate.hackathons) {
      const techStack = hack.techStack || [];
      const hasTech = techStack.some((t) => normalizeSkillName(t) === normSkill);
      if (hasTech || hack.description?.toLowerCase().includes(normSkill)) {
        return {
          hasEvidence: true,
          description: `Used during ${hack.title} (${hack.projectName})`,
          type: "hackathon"
        };
      }
    }
  }

  // 4. Check Certifications
  if (candidate.certifications && candidate.certifications.length > 0) {
    for (const cert of candidate.certifications) {
      if (normalizeSkillName(cert.title) === normSkill || cert.title.toLowerCase().includes(normSkill)) {
        return {
          hasEvidence: true,
          description: `Certified via "${cert.title}" by ${cert.issuingOrganization}`,
          type: "certification"
        };
      }
    }
  }

  // 5. Check direct skill evidence string (supports compound/extracted skills too)
  const directSkill = candidate.skills.find((s) => candidateSkillMatchesNorm(s, normSkill));
  if (directSkill && directSkill.evidence && directSkill.evidence.trim().length > 15) {
    return {
      hasEvidence: true,
      description: directSkill.evidence,
      type: "self_assessed"
    };
  }

  return {
    hasEvidence: false,
    description: "No linked project, internship, or certification evidence found.",
    type: "none"
  };
}

// === STORAGE HELPERS ===

export function calculateProfileCompleteness(profile: CandidateProfile | null | undefined): number {
  if (!profile) return 0;
  return Math.min(
    100,
    (profile.fullName?.trim() && profile.email?.trim() ? 20 : 0) +
      ((profile.education?.length || 0) > 0 ? 20 : 0) +
      ((profile.skills?.length || 0) >= 3 ? 30 : (profile.skills?.length || 0) * 10) +
      ((profile.projects?.length || 0) > 0 ? 15 : 0) +
      ((profile.internships?.length || 0) > 0 || (profile.hackathons?.length || 0) > 0 ? 10 : 0) +
      ((profile.careerPreferences?.preferredRoles?.length || profile.preferredRoles?.length || 0) > 0 ? 5 : 0)
  );
}

export function isDemoProfilePayload(profile: Partial<CandidateProfile> | null | undefined): boolean {
  if (!profile) return false;
  return Boolean(
    profile.isDemoData === true ||
      profile.id === SAMPLE_CANDIDATE_PROFILE.id ||
      (profile.email &&
        profile.email.trim().toLowerCase() === SAMPLE_CANDIDATE_PROFILE.email.toLowerCase())
  );
}

export function getStoredCandidateProfile(userId?: string): CandidateProfile {
  try {
    const key = userId ? `${CANDIDATE_STORAGE_PREFIX}${userId}` : `${CANDIDATE_STORAGE_PREFIX}default`;
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.fullName === "string") {
        if (isDemoProfilePayload(parsed)) {
          return { ...BLANK_CANDIDATE_PROFILE };
        }
        return parsed;
      }
    }
  } catch (err) {
    console.warn("[CandidateApi] Failed to read from localStorage:", err);
  }
  return { ...BLANK_CANDIDATE_PROFILE };
}

export function saveCandidateProfile(profile: CandidateProfile, userId?: string): void {
  try {
    if (isDemoProfilePayload(profile)) {
      return;
    }
    const key = userId ? `${CANDIDATE_STORAGE_PREFIX}${userId}` : `${CANDIDATE_STORAGE_PREFIX}default`;
    const updated: CandidateProfile = {
      ...profile,
      isDemoData: false,
      userId: userId || profile.userId,
      updatedAt: new Date().toISOString()
    };
    localStorage.setItem(key, JSON.stringify(updated));
  } catch (err) {
    console.error("[CandidateApi] Failed to save candidate profile:", err);
  }
}

export function getDemoCandidateProfile(): CandidateProfile {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.fullName) return parsed;
    }
  } catch (err) {
    console.warn(err);
  }
  return { ...SAMPLE_CANDIDATE_PROFILE, isDemoData: true };
}

export function saveDemoCandidateProfile(profile: CandidateProfile): void {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify({ ...profile, isDemoData: true }));
  } catch (err) {
    console.warn(err);
  }
}

export function clearDemoCandidateProfile(): void {
  try {
    localStorage.removeItem(DEMO_STORAGE_KEY);
  } catch (err) {
    console.warn(err);
  }
}

export function getDemoJds(): JobDescriptionSkillResult[] {
  try {
    const raw = localStorage.getItem(DEMO_JDS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn(err);
  }
  return [...SAMPLE_JOB_DESCRIPTIONS];
}

export function saveDemoJd(jd: JobDescriptionSkillResult): void {
  try {
    const list = getDemoJds();
    const existingIndex = list.findIndex((j) => j.id === jd.id);
    if (existingIndex >= 0) {
      list[existingIndex] = jd;
    } else {
      list.unshift(jd);
    }
    localStorage.setItem(DEMO_JDS_STORAGE_KEY, JSON.stringify(list));
  } catch (err) {
    console.error(err);
  }
}

export function deleteDemoJd(jdId: string): JobDescriptionSkillResult[] {
  try {
    const list = getDemoJds().filter((j) => j.id !== jdId);
    localStorage.setItem(DEMO_JDS_STORAGE_KEY, JSON.stringify(list));
    return list;
  } catch (err) {
    console.error(err);
    return getDemoJds();
  }
}

export function getDemoActiveJd(): JobDescriptionSkillResult | null {
  try {
    const raw = localStorage.getItem(DEMO_ACTIVE_JD_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.id && parsed.jobTitle) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn(err);
  }
  const jds = getDemoJds();
  return jds.length > 0 ? jds[0] : null;
}

export function saveDemoActiveJd(jd: JobDescriptionSkillResult | null): void {
  try {
    if (!jd) {
      localStorage.removeItem(DEMO_ACTIVE_JD_STORAGE_KEY);
      return;
    }
    localStorage.setItem(DEMO_ACTIVE_JD_STORAGE_KEY, JSON.stringify(jd));
  } catch (err) {
    console.error(err);
  }
}

export function clearDemoAllStorage(): void {
  try {
    localStorage.removeItem(DEMO_STORAGE_KEY);
    localStorage.removeItem(DEMO_JDS_STORAGE_KEY);
    localStorage.removeItem(DEMO_ACTIVE_JD_STORAGE_KEY);
    localStorage.removeItem(`${MATCH_REPORTS_PREFIX}${DEMO_USER_NAMESPACE}`);
    localStorage.removeItem(`${ASSESSMENT_REPORTS_PREFIX}${DEMO_USER_NAMESPACE}`);
    localStorage.removeItem(`${ASSESSED_SKILLS_PREFIX}${DEMO_USER_NAMESPACE}`);
    localStorage.removeItem(`${JOB_READINESS_REPORTS_PREFIX}${DEMO_USER_NAMESPACE}`);
  } catch (err) {
    console.warn(err);
  }
}

export function isDemoJdPayload(
  jd: Partial<JobDescriptionSkillResult> | null | undefined
): boolean {
  if (!jd) return false;
  if (jd.id && (jd.id.startsWith("jd-demo-") || SAMPLE_JOB_DESCRIPTIONS.some((s) => s.id === jd.id))) {
    return true;
  }
  const raw = jd.rawDescription?.trim();
  if (raw && SAMPLE_JOB_DESCRIPTIONS.some((s) => s.rawDescription.trim() === raw)) {
    return true;
  }
  return false;
}

export function getStoredJds(userId?: string): JobDescriptionSkillResult[] {
  try {
    const key = userId ? `${JDS_STORAGE_KEY}_${userId}` : JDS_STORAGE_KEY;
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (item): item is JobDescriptionSkillResult =>
            Boolean(item && item.id && item.jobTitle && !isDemoJdPayload(item))
        );
      }
    }
  } catch (err) {
    console.warn(err);
  }
  return [];
}

export function saveStoredJd(jd: JobDescriptionSkillResult, userId?: string): void {
  try {
    if (isDemoJdPayload(jd)) {
      return;
    }
    const key = userId ? `${JDS_STORAGE_KEY}_${userId}` : JDS_STORAGE_KEY;
    const list = getStoredJds(userId);
    const existingIndex = list.findIndex((j) => j.id === jd.id);
    if (existingIndex >= 0) {
      list[existingIndex] = jd;
    } else {
      list.unshift(jd);
    }
    localStorage.setItem(key, JSON.stringify(list));
  } catch (err) {
    console.error(err);
  }
}

export function getStoredActiveJd(userId?: string): JobDescriptionSkillResult | null {
  try {
    const key = userId ? `${ACTIVE_JD_STORAGE_KEY}_${userId}` : ACTIVE_JD_STORAGE_KEY;
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.id && parsed.jobTitle && !isDemoJdPayload(parsed)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn(err);
  }
  const jds = getStoredJds(userId);
  return jds.length > 0 ? jds[0] : null;
}

export function saveStoredActiveJd(jd: JobDescriptionSkillResult | null, userId?: string): void {
  try {
    const key = userId ? `${ACTIVE_JD_STORAGE_KEY}_${userId}` : ACTIVE_JD_STORAGE_KEY;
    if (!jd || isDemoJdPayload(jd)) {
      localStorage.removeItem(key);
      return;
    }
    localStorage.setItem(key, JSON.stringify(jd));
  } catch (err) {
    console.error(err);
  }
}

export function deleteStoredJd(jdId: string, userId?: string): JobDescriptionSkillResult[] {
  try {
    const key = userId ? `${JDS_STORAGE_KEY}_${userId}` : JDS_STORAGE_KEY;
    const list = getStoredJds(userId).filter((j) => j.id !== jdId);
    localStorage.setItem(key, JSON.stringify(list));
    return list;
  } catch (err) {
    console.error(err);
    return getStoredJds(userId);
  }
}

export function getStoredMatchReports(userId?: string): SavedSkillMatchReport[] {
  try {
    const key = `${MATCH_REPORTS_PREFIX}${userId || "guest"}`;
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        if (userId === DEMO_USER_NAMESPACE) return parsed;
        return parsed.filter(
          (r) =>
            r &&
            r.userId !== DEMO_USER_NAMESPACE &&
            !String(r.jdId || "").startsWith("jd-demo-") &&
            r.profileSnapshot?.fullName !== SAMPLE_CANDIDATE_PROFILE.fullName
        );
      }
    }
  } catch (err) {
    console.warn("[CandidateApi] Failed to read match reports:", err);
  }
  return [];
}

export function saveMatchReportSnapshot(
  report: SavedSkillMatchReport,
  userId?: string
): SavedSkillMatchReport[] {
  try {
    const key = `${MATCH_REPORTS_PREFIX}${userId || "guest"}`;
    const list = getStoredMatchReports(userId);
    const updated = [report, ...list.filter((r) => r.id !== report.id)].slice(0, 50);
    localStorage.setItem(key, JSON.stringify(updated));
    return updated;
  } catch (err) {
    console.error("[CandidateApi] Failed to save match report snapshot:", err);
    return [report];
  }
}

export function deleteMatchReportSnapshot(reportId: string, userId?: string): SavedSkillMatchReport[] {
  try {
    const key = `${MATCH_REPORTS_PREFIX}${userId || "guest"}`;
    const updated = getStoredMatchReports(userId).filter((r) => r.id !== reportId);
    localStorage.setItem(key, JSON.stringify(updated));
    return updated;
  } catch (err) {
    console.error(err);
    return getStoredMatchReports(userId);
  }
}

export function getStoredAssessmentReports(userId?: string): SavedTalentAssessmentReport[] {
  try {
    const key = `${ASSESSMENT_REPORTS_PREFIX}${userId || "guest"}`;
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        if (userId === DEMO_USER_NAMESPACE) return parsed;
        return parsed.filter((r) => r && r.userId !== DEMO_USER_NAMESPACE);
      }
    }
  } catch (err) {
    console.warn("[CandidateApi] Failed to read assessment reports:", err);
  }
  return [];
}

export function saveAssessmentReportSnapshot(
  report: SavedTalentAssessmentReport,
  userId?: string
): SavedTalentAssessmentReport[] {
  try {
    const key = `${ASSESSMENT_REPORTS_PREFIX}${userId || "guest"}`;
    const list = getStoredAssessmentReports(userId);
    const updated = [report, ...list.filter((r) => r.id !== report.id)].slice(0, 50);
    localStorage.setItem(key, JSON.stringify(updated));
    return updated;
  } catch (err) {
    console.error("[CandidateApi] Failed to save assessment report:", err);
    return [report];
  }
}

export function deleteAssessmentReportSnapshot(
  reportId: string,
  userId?: string
): SavedTalentAssessmentReport[] {
  try {
    const key = `${ASSESSMENT_REPORTS_PREFIX}${userId || "guest"}`;
    const updated = getStoredAssessmentReports(userId).filter((r) => r.id !== reportId);
    localStorage.setItem(key, JSON.stringify(updated));
    return updated;
  } catch (err) {
    console.error(err);
    return getStoredAssessmentReports(userId);
  }
}

export function getStoredAssessedSkills(userId?: string): SkillAssessmentRecord[] {
  try {
    const key = `${ASSESSED_SKILLS_PREFIX}${userId || "guest"}`;
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.warn("[CandidateApi] Failed to read assessed skills:", err);
  }
  return [];
}

export function saveStoredAssessedSkills(
  newRecords: SkillAssessmentRecord[],
  userId?: string
): SkillAssessmentRecord[] {
  try {
    const key = `${ASSESSED_SKILLS_PREFIX}${userId || "guest"}`;
    const existing = getStoredAssessedSkills(userId);
    const byNorm = new Map<string, SkillAssessmentRecord>();
    existing.forEach((r) => byNorm.set(r.normalizedSkill, r));
    newRecords.forEach((r) => byNorm.set(r.normalizedSkill, r));
    const merged = Array.from(byNorm.values());
    localStorage.setItem(key, JSON.stringify(merged));
    return merged;
  } catch (err) {
    console.error("[CandidateApi] Failed to save assessed skills:", err);
    return newRecords;
  }
}

export function clearStoredAssessedSkills(userId?: string): void {
  try {
    const key = `${ASSESSED_SKILLS_PREFIX}${userId || "guest"}`;
    localStorage.removeItem(key);
  } catch (err) {
    console.warn(err);
  }
}

export function getStoredJobReadinessReports(userId?: string): JobReadinessReport[] {
  try {
    const key = `${JOB_READINESS_REPORTS_PREFIX}${userId || "guest"}`;
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        if (userId === DEMO_USER_NAMESPACE) return parsed;
        return parsed.filter((r) => r && !String(r.jdId || "").startsWith("jd-demo-"));
      }
    }
  } catch (err) {
    console.warn("[CandidateApi] Failed to read job readiness reports:", err);
  }
  return [];
}

export function saveStoredJobReadinessReport(
  report: JobReadinessReport,
  userId?: string
): JobReadinessReport[] {
  try {
    const key = `${JOB_READINESS_REPORTS_PREFIX}${userId || "guest"}`;
    const existing = getStoredJobReadinessReports(userId);
    const updated = [report, ...existing.filter((r) => r.id !== report.id)].slice(0, 30);
    localStorage.setItem(key, JSON.stringify(updated));
    return updated;
  } catch (err) {
    console.error("[CandidateApi] Failed to save job readiness report:", err);
    return [report];
  }
}

// === NLP / HEURISTIC EXTRACTION ENGINE ===

const RADIX_KEYWORD_MAP: Record<RadixSkillCategory, { keywords: string[]; defaultLevel: number }> = {
  COD: {
    keywords: ["python", "java", "c++", "javascript", "typescript", "golang", "ruby", "coding", "programming", "clean code", "scripts", "scripting", "r programming", "r language"],
    defaultLevel: 7
  },
  DSA: {
    keywords: ["data structures", "algorithms", "dsa", "leetcode", "trees", "graphs", "dynamic programming", "time complexity", "binary search", "hashmap"],
    defaultLevel: 7
  },
  OOD: {
    keywords: ["object-oriented", "oop", "ood", "solid", "design patterns", "polymorphism", "inheritance", "factory pattern", "singleton"],
    defaultLevel: 6
  },
  APTI: {
    keywords: ["aptitude", "quantitative", "logical reasoning", "verbal", "critical thinking", "analytical skills", "problem solving", "statistics", "statistical", "probability", "statistical analysis", "mathematics"],
    defaultLevel: 7
  },
  COMM: {
    keywords: ["communication", "presentation", "public speaking", "technical writing", "team collaboration", "interpersonal", "documentation", "stakeholder", "reporting", "data storytelling"],
    defaultLevel: 7
  },
  AI: {
    keywords: ["machine learning", "deep learning", "ai", "artificial intelligence", "nlp", "llm", "genai", "prompt engineering", "pytorch", "tensorflow", "scikit-learn"],
    defaultLevel: 6
  },
  CLOUD: {
    keywords: ["cloud", "aws", "azure", "gcp", "docker", "kubernetes", "k8s", "ci/cd", "devops", "terraform", "serverless", "microservices"],
    defaultLevel: 6
  },
  SQL: {
    keywords: ["sql", "database", "postgresql", "mysql", "mongodb", "nosql", "redis", "schema design", "queries", "transactions", "indexing", "data cleaning", "etl", "data normalization", "data warehousing", "bigquery", "snowflake"],
    defaultLevel: 6
  },
  SWE: {
    keywords: ["git", "github", "testing", "unit test", "integration test", "agile", "scrum", "code review", "software engineering", "sdlc"],
    defaultLevel: 6
  },
  SYSD: {
    keywords: ["system design", "distributed systems", "scalability", "load balancing", "caching", "microservices architecture", "high availability", "message queue", "kafka"],
    defaultLevel: 6
  },
  NETW: {
    keywords: ["networking", "tcp/ip", "http", "https", "dns", "rest api", "websockets", "ssl/tls", "socket programming", "grpc"],
    defaultLevel: 6
  },
  OS: {
    keywords: ["operating systems", "linux", "unix", "bash", "shell scripting", "processes", "threads", "concurrency", "multithreading", "memory management"],
    defaultLevel: 6
  },
  OTHER: {
    keywords: ["excel", "spreadsheets", "data visualization", "visualization", "power bi", "tableau", "dashboards", "figma", "ui/ux", "frontend", "react", "vue", "angular", "tailwind", "mobile", "flutter", "react native", "cybersecurity"],
    defaultLevel: 6
  }
};

const WORKFLOW_STATE_KEY = "radix_workflow_state_v1";

export interface WorkflowProgressState {
  jdConfirmed?: boolean;
  resumeParsed?: boolean;
  profileConfirmed?: boolean;
  talentCheckVisited?: boolean;
  skillMatchingVisited?: boolean;
  lastStep?: number;
}

export function getWorkflowProgressState(): WorkflowProgressState {
  try {
    const raw = localStorage.getItem(WORKFLOW_STATE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

export function saveWorkflowProgressState(partial: Partial<WorkflowProgressState>): WorkflowProgressState {
  const current = getWorkflowProgressState();
  const next = { ...current, ...partial };
  try {
    localStorage.setItem(WORKFLOW_STATE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

const GENERIC_UMBRELLA_KEYWORDS = new Set([
  "coding",
  "programming",
  "scripts",
  "scripting",
  "cloud",
  "database",
  "relational",
  "queries",
  "software engineering",
  "sdlc",
  "artificial intelligence"
]);

const SKILL_LABEL_OVERRIDES: Record<string, string> = {
  python: "Python",
  java: "Java",
  cpp: "C++",
  c: "C",
  golang: "Go (Golang)",
  typescript: "TypeScript",
  javascript: "JavaScript",
  react: "React",
  angular: "Angular",
  vue: "Vue.js",
  nextjs: "Next.js",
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
  aws: "AWS Cloud",
  azure: "Microsoft Azure",
  gcp: "Google Cloud (GCP)",
  docker: "Docker",
  kubernetes: "Kubernetes",
  terraform: "Terraform",
  cicd: "CI/CD Pipelines",
  git: "Git Version Control",
  sysd: "System Design & Architecture",
  os: "Operating Systems & Linux",
  networking: "Computer Networks & APIs",
  aptitude: "Quantitative & Analytical Aptitude",
  statistics: "Statistics & Probability",
  communication: "Communication & Collaboration",
  ai: "AI & Machine Learning",
  excel: "Microsoft Excel",
  powerbi: "Power BI",
  tableau: "Tableau",
  datacleaning: "Data Cleaning & ETL",
  datavisualization: "Data Visualization",
  graphql: "GraphQL",
  kafka: "Apache Kafka",
  html: "HTML",
  css: "CSS / Tailwind"
};

function formatExtractedSkillLabel(normKey: string, rawKw: string): string {
  if (SKILL_LABEL_OVERRIDES[normKey]) return SKILL_LABEL_OVERRIDES[normKey];
  return rawKw
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function matchKeywordInText(text: string, kw: string): boolean {
  // Handle single-word/sensitive tokens strictly to avoid false positives
  if (kw.toLowerCase() === "go" || kw.toLowerCase() === "golang") {
    return /\bGolang\b/i.test(text) || /(?:^|[\s,/(|])Go(?:$|[\s,/)|.])/.test(text);
  }
  if (kw.toLowerCase() === "c") {
    return /(?:^|[\s,/(|])C(?![+#.\w])(?:$|[\s,/)|])/.test(text);
  }
  const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = /^\w+$/.test(kw)
    ? `\\b${escaped}\\b`
    : `(?:^|[^a-zA-Z0-9])${escaped}(?:[^a-zA-Z0-9]|$)`;
  return new RegExp(pattern, "i").test(text);
}

function filterRedundantKeywords(matched: string[]): string[] {
  const deduped: string[] = [];
  const seenNorm = new Set<string>();
  const specific = matched.filter((kw) => !GENERIC_UMBRELLA_KEYWORDS.has(kw.toLowerCase()));
  const pool = specific.length > 0 ? specific : matched;
  for (const kw of pool) {
    const norm = normalizeSkillName(kw);
    if (!norm || seenNorm.has(norm)) continue;
    seenNorm.add(norm);
    deduped.push(kw);
  }
  return deduped;
}

function hasMeaningfulExtractedText(text: string): boolean {
  const letters = (text.match(/[a-zA-Z]/g) || []).length;
  const words = text
    .split(/\s+/)
    .map((w) => w.replace(/[^a-zA-Z0-9]/g, ""))
    .filter((w) => w.length >= 2);
  const uniqueWords = new Set(words.map((w) => w.toLowerCase()));
  return letters >= 5 && uniqueWords.size >= 3;
}

/**
 * Parses raw text from a candidate's resume and extracts structured details
 * strictly grounded in the text provided (never fabricating unstated institutions or projects).
 */
export function extractResumeFromText(rawText: string): ResumeParseResult {
  const trimmed = typeof rawText === "string" ? rawText.trim() : "";
  if (trimmed.length < 15 || !hasMeaningfulExtractedText(trimmed)) {
    return {
      candidateName: "",
      email: "",
      phone: "",
      links: {},
      summary: "",
      education: [],
      projects: [],
      internships: [],
      hackathons: [],
      certifications: [],
      skills: [],
      rawTextSnippet: trimmed.slice(0, 500),
      parsedAt: new Date().toISOString()
    };
  }

  const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  const emailMatch = trimmed.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const email = emailMatch ? emailMatch[0] : "";

  const phoneMatch = trimmed.match(/(?:\+?\d{1,3}[-.\s]?)?\(?\d{3,5}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,4}/);
  const phone = phoneMatch ? phoneMatch[0].trim() : "";

  const githubMatch = trimmed.match(/https?:\/\/(?:www\.)?github\.com\/[a-zA-Z0-9_.-]+/i);
  const linkedinMatch = trimmed.match(/https?:\/\/(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_.-]+/i);
  const portfolioMatch = trimmed.match(/https?:\/\/(?!github|linkedin)[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(?:\/[^\s]*)?/i);

  let candidateName = "Candidate";
  for (const line of lines.slice(0, 5)) {
    if (
      !line.includes("@") &&
      !line.includes("http") &&
      !/^(education|skills|experience|projects|summary|objective|certifications?|achievements?)\b/i.test(line) &&
      line.length > 2 &&
      line.length < 48
    ) {
      candidateName = line.replace(/^(resume|curriculum vitae|cv)[:\s-]*/i, "").trim();
      break;
    }
  }

  // Split text into named sections
  const sections: Record<string, string[]> = { header: [] };
  let activeSection = "header";
  const sectionMatchers: Array<{ key: string; regex: RegExp }> = [
    { key: "summary", regex: /^(?:professional\s*)?(?:summary|objective|profile|about\s*me)\b[:\s-]*$/i },
    { key: "education", regex: /^(?:education|academic(?:\s*background|\s*qualifications)?)\b[:\s-]*$/i },
    { key: "skills", regex: /^(?:technical\s*)?(?:skills(?:\s*&\s*competencies)?|competencies|technologies|tech\s*stack)\b[:\s-]*$/i },
    { key: "experience", regex: /^(?:work\s*experience|professional\s*experience|experience|internships?(?:\s*&\s*experience)?|employment)\b[:\s-]*$/i },
    { key: "projects", regex: /^(?:key\s*|academic\s*|personal\s*)?projects(?:\s*&\s*hackathons)?\b[:\s-]*$/i },
    { key: "hackathons", regex: /^(?:hackathons?|achievements?|awards?|honors?|accomplishments?)\b[:\s-]*$/i },
    { key: "certifications", regex: /^(?:certifications?|certificates?|licenses?(?:\s*&\s*certifications?)?|courses?)\b[:\s-]*$/i }
  ];

  for (const line of lines) {
    const cleanHeading = line.replace(/[:\-–—_]+$/, "").trim();
    const matched = sectionMatchers.find((m) => m.regex.test(cleanHeading) || m.regex.test(line));
    if (matched) {
      activeSection = matched.key;
      if (!sections[activeSection]) sections[activeSection] = [];
      continue;
    }
    const inlineMatch = line.match(/^(summary|objective|education|skills|experience|internship|projects|certifications|achievements)\s*[:\-]\s*(.+)$/i);
    if (inlineMatch) {
      const k = inlineMatch[1].toLowerCase().startsWith("intern")
        ? "experience"
        : inlineMatch[1].toLowerCase().startsWith("achiev")
        ? "hackathons"
        : inlineMatch[1].toLowerCase().startsWith("cert")
        ? "certifications"
        : inlineMatch[1].toLowerCase().startsWith("proj")
        ? "projects"
        : inlineMatch[1].toLowerCase().startsWith("edu")
        ? "education"
        : inlineMatch[1].toLowerCase().startsWith("skill")
        ? "skills"
        : "summary";
      if (!sections[k]) sections[k] = [];
      sections[k].push(inlineMatch[2].trim());
      continue;
    }
    if (!sections[activeSection]) sections[activeSection] = [];
    sections[activeSection].push(line);
  }

  // Extract Skills across all RADIX categories (deduplicating redundant umbrella keywords)
  const detectedSkills: CandidateSkill[] = [];
  for (const cat of RADIX_CATEGORIES) {
    const config = RADIX_KEYWORD_MAP[cat.code];
    if (!config) continue;

    const rawMatches = config.keywords.filter((kw) => matchKeywordInText(trimmed, kw));
    const matchedKeywords = filterRedundantKeywords(rawMatches);
    if (matchedKeywords.length > 0) {
      const level = Math.min(9, Math.max(4, config.defaultLevel + (matchedKeywords.length > 3 ? 1 : 0)));
      const bloom = levelToBloomTaxonomy(level);

      detectedSkills.push({
        id: `parsed-sk-${cat.code.toLowerCase()}`,
        category: cat.code,
        skillName: `${cat.name} (${matchedKeywords.slice(0, 4).join(", ")})`,
        proficiencyLevel: level,
        bloomLevel: bloom.code,
        yearsOfExp: 1,
        evidence: `Extracted from resume: ${matchedKeywords.join(", ")}`
      });
    }
  }

  // Extract Education strictly from actual resume lines (supports multiple education entries)
  const education: CandidateEducation[] = [];
  const eduLines = sections.education || [];
  if (eduLines.length > 0) {
    const joinedEdu = eduLines.join(" | ");
    const cgpaMatch = joinedEdu.match(/(?:cgpa|gpa|percentage|score)\s*[:\-]?\s*([\d.]+%?(?:\s*\/\s*[\d.]+)?)/i);
    const yearsMatch = joinedEdu.match(/(20\d{2})\s*[-–to]+\s*(20\d{2}|present|current)/i);
    const degreeLine = eduLines.find((l) => /\b(b\.?tech|b\.?e|bachelor|m\.?tech|master|b\.?sc|m\.?sc|bca|mca|ph\.?d|diploma|degree|computer science|engineering|data science)\b/i.test(l));
    const instLine = eduLines.find((l) => /\b(university|institute|college|academy|school|iit|nit|jss|iiit|bits)\b/i.test(l));

    education.push({
      id: "parsed-edu-1",
      institution: instLine ? instLine.replace(/^[-*•]\s*/, "") : (eduLines[0] !== degreeLine ? eduLines[0].replace(/^[-*•]\s*/, "") : "Institution from Resume"),
      degree: degreeLine ? degreeLine.replace(/^[-*•]\s*/, "") : eduLines[0].replace(/^[-*•]\s*/, ""),
      fieldOfStudy: /computer|cs|software|it\b/i.test(joinedEdu)
        ? "Computer Science & Engineering"
        : /data|stat|math/i.test(joinedEdu)
        ? "Data & Quantitative Sciences"
        : "Engineering & Technology",
      startYear: yearsMatch ? parseInt(yearsMatch[1], 10) : 2022,
      endYear: yearsMatch ? (/\d{4}/.test(yearsMatch[2]) ? parseInt(yearsMatch[2], 10) : yearsMatch[2]) : "Present",
      gradeOrCgpa: cgpaMatch ? cgpaMatch[1] : undefined,
      current: /present|current|pursuing|2026|2027|2028/i.test(joinedEdu)
    });
  } else {
    const fallbackEduLine = lines.find((l) => /\b(b\.?tech|b\.?e|bachelor of|master of|m\.?tech|b\.?sc|m\.?sc|bca|mca)\b/i.test(l));
    if (fallbackEduLine) {
      education.push({
        id: "parsed-edu-1",
        institution: "Institution specified in resume",
        degree: fallbackEduLine.replace(/^(education|degree)[:\s-]*/i, "").trim(),
        fieldOfStudy: /computer|cs/i.test(fallbackEduLine) ? "Computer Science" : "Relevant Field",
        startYear: 2022,
        endYear: 2026,
        current: true
      });
    }
  }

  // Helper to find tech keywords inside a line/snippet (deduplicated)
  const detectTechTags = (text: string): string[] => {
    const allTechs = [
      "React", "TypeScript", "JavaScript", "Node.js", "Python", "Java", "C++", "Go",
      "PostgreSQL", "MySQL", "MongoDB", "Redis", "SQL", "AWS", "Azure", "GCP",
      "Docker", "Kubernetes", "Terraform", "CI/CD", "GitHub Actions", "Git",
      "Spring Boot", "Django", "Flask", "FastAPI", "GraphQL", "Kafka", "WebSockets",
      "Tailwind", "Next.js", "TensorFlow", "PyTorch", "Scikit-learn", "Pandas", "NumPy",
      "Excel", "Power BI", "Tableau", "REST API", "Linux"
    ];
    const matched = allTechs.filter((t) => matchKeywordInText(text, t.toLowerCase()));
    return Array.from(new Set(matched));
  };

  // Extract Projects (deduplicated by project name)
  const projects: CandidateProject[] = [];
  const seenProjects = new Set<string>();
  const projectLines = (sections.projects || []).map((l) => l.replace(/^[-*•\d.]+\s*/, "").trim()).filter((l) => l.length > 6);
  projectLines.slice(0, 8).forEach((line) => {
    if (/\b(hackathon|sih|finalist|winner|runner[\s-]up|hack)\b/i.test(line) && !sections.hackathons?.length) {
      return;
    }
    const colonSplit = line.split(/[:–—-]\s+/);
    const projectName = colonSplit[0]?.trim().slice(0, 65) || `Project ${projects.length + 1}`;
    const projKey = projectName.toLowerCase();
    if (seenProjects.has(projKey)) return;
    seenProjects.add(projKey);

    const description = colonSplit.length > 1 ? colonSplit.slice(1).join(" - ").trim() : line;
    const techs = detectTechTags(line);
    projects.push({
      id: `parsed-proj-${projects.length + 1}`,
      projectName,
      description,
      technologiesUsed: techs,
      personalContribution: description
    });
  });

  // Extract Internships / Work Experience (deduplicated)
  const internships: CandidateInternship[] = [];
  const seenInternKeys = new Set<string>();
  const expLines = (sections.experience || []).map((l) => l.replace(/^[-*•\d.]+\s*/, "").trim()).filter((l) => l.length > 4);
  if (expLines.length > 0) {
    let currentIntern: CandidateInternship | null = null;
    for (const line of expLines) {
      const roleAtCompany = line.match(/^(.+?)\s*(?:@|\bat\b|\||—|-)\s*(.+?)(?:\s*\(([^)]+)\))?$/i);
      if (roleAtCompany && roleAtCompany[1].length < 55 && !/^(architected|built|developed|designed|implemented|optimized|led|managed|created)/i.test(line)) {
        if (currentIntern) {
          const k = `${currentIntern.role.toLowerCase()}@${currentIntern.companyName.toLowerCase()}`;
          if (!seenInternKeys.has(k)) {
            seenInternKeys.add(k);
            internships.push(currentIntern);
          }
        }
        currentIntern = {
          id: `parsed-exp-${internships.length + 1}`,
          role: roleAtCompany[1].trim(),
          companyName: roleAtCompany[2].replace(/\(.*?\)/, "").trim(),
          summary: "",
          skillsUsed: detectTechTags(line)
        };
      } else if (currentIntern) {
        currentIntern.summary = currentIntern.summary ? `${currentIntern.summary} ${line}` : line;
        const extraTech = detectTechTags(line);
        currentIntern.skillsUsed = Array.from(new Set([...currentIntern.skillsUsed, ...extraTech]));
      } else {
        currentIntern = {
          id: `parsed-exp-${internships.length + 1}`,
          role: "Experience Entry",
          companyName: line.slice(0, 50),
          summary: line,
          skillsUsed: detectTechTags(line)
        };
      }
    }
    if (currentIntern) {
      const k = `${currentIntern.role.toLowerCase()}@${currentIntern.companyName.toLowerCase()}`;
      if (!seenInternKeys.has(k)) {
        seenInternKeys.add(k);
        internships.push(currentIntern);
      }
    }
  }

  // Extract Hackathons & Achievements (deduplicated)
  const hackathons: CandidateHackathon[] = [];
  const seenHackKeys = new Set<string>();
  const achLines = [
    ...(sections.hackathons || []),
    ...(sections.projects || []).filter((l) => /\b(hackathon|sih|finalist|winner|runner[\s-]up|award|olympiad)\b/i.test(l))
  ]
    .map((l) => l.replace(/^[-*•\d.]+\s*/, "").trim())
    .filter((l) => l.length > 5);

  achLines.slice(0, 6).forEach((line) => {
    const colonSplit = line.split(/[:–—-]\s+/);
    const title = colonSplit[0]?.trim() || `Achievement ${hackathons.length + 1}`;
    const key = title.toLowerCase();
    if (seenHackKeys.has(key)) return;
    seenHackKeys.add(key);
    const yearMatch = line.match(/\b(20\d{2})\b/);
    hackathons.push({
      id: `parsed-ach-${hackathons.length + 1}`,
      title,
      role: "Participant / Contributor",
      projectName: colonSplit[1]?.trim() || title,
      year: yearMatch ? parseInt(yearMatch[1], 10) : new Date().getFullYear(),
      achievementOrRank: /\b(winner|1st|first|finalist|runner|top\s*\d+)\b/i.test(line)
        ? line.match(/\b(grand finale[^,;:]*|1st runner up|winner|finalist|top\s*\d+[^,;:]*)\b/i)?.[0] || "Recognized"
        : "Recognized Achievement",
      techStack: detectTechTags(line),
      description: line
    });
  });

  // Extract Certifications (deduplicated)
  const certifications: CandidateCertification[] = [];
  const seenCertKeys = new Set<string>();
  const certLines = (sections.certifications || []).map((l) => l.replace(/^[-*•\d.]+\s*/, "").trim()).filter((l) => l.length > 4);
  certLines.slice(0, 6).forEach((line) => {
    const parts = line.split(/\s*(?:by|from|-|—|\||@)\s+/i);
    const title = parts[0]?.trim() || line;
    const key = title.toLowerCase();
    if (seenCertKeys.has(key)) return;
    seenCertKeys.add(key);
    certifications.push({
      id: `parsed-cert-${certifications.length + 1}`,
      title,
      issuingOrganization: parts[1]?.trim() || "Issuing Organization",
      issueDate: line.match(/\b(20\d{2})\b/)?.[1]
    });
  });

  const extractedSummary =
    sections.summary && sections.summary.length > 0
      ? sections.summary.join(" ").slice(0, 320)
      : detectedSkills.length > 0
      ? `Candidate profile extracted with ${detectedSkills.length} competencies across MeritRadar categories${education.length > 0 ? ` and ${education[0].degree}` : ""}.`
      : "Resume text parsed. Review extracted fields below and complete any missing sections.";

  return {
    candidateName,
    email,
    phone,
    links: {
      github: githubMatch ? githubMatch[0] : undefined,
      linkedin: linkedinMatch ? linkedinMatch[0] : undefined,
      portfolio: portfolioMatch ? portfolioMatch[0] : undefined
    },
    summary: extractedSummary,
    education,
    projects,
    internships,
    hackathons,
    certifications,
    skills: detectedSkills,
    rawTextSnippet: trimmed.slice(0, 500) + (trimmed.length > 500 ? "..." : ""),
    parsedAt: new Date().toISOString()
  };
}

/**
 * Parses raw text from a Job Description into structured JobDescriptionSkillResult.
 * Automatically and dynamically extracts company name, role/title, location,
 * experience, education, responsibilities, and deduplicated RADIX-mapped skill requirements.
 * Works cleanly across bullet points, paragraphs, and incomplete descriptions without fabrication.
 */
export function extractJdSkillsFromText(
  rawText: string,
  suggestedTitle?: string,
  suggestedCompany?: string
): JobDescriptionSkillResult {
  const trimmed = typeof rawText === "string" ? rawText.trim() : "";
  if (trimmed.length < 15 || !hasMeaningfulExtractedText(trimmed)) {
    return {
      id: `jd-invalid-${Date.now()}`,
      jobTitle: suggestedTitle || "(Unspecified Role)",
      companyName: suggestedCompany || "(Unspecified Company)",
      rawDescription: rawText,
      extractedRoleSummary: "Insufficient readable text provided to extract job requirements.",
      skills: [],
      analysisSource: "deterministic",
      analyzedAt: new Date().toISOString()
    };
  }

  const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const lower = trimmed.toLowerCase();

  // === 1. DYNAMIC COMPANY NAME EXTRACTION ===
  let extractedCompany = "";

  const compLabelMatch = trimmed.match(/(?:company(?:\s*name)?|employer|organization|hiring\s*company)\s*[:\-]\s*([^\n\r]+)/i);
  if (compLabelMatch && compLabelMatch[1].trim().length > 1) {
    extractedCompany = compLabelMatch[1].trim().replace(/[.;,]+$/, "").replace(/\s{2,}/g, " ");
  }

  if (!extractedCompany) {
    const knownCompanies = [
      "Accenture plc", "Accenture", "Google", "Amazon", "Microsoft", "Meta",
      "Apple", "Netflix", "Deloitte", "IBM", "Cisco", "Oracle", "Infosys",
      "TCS", "Tata Consultancy Services", "Wipro", "Cognizant", "Capgemini",
      "Uber", "Spotify", "Target Analytics Corp", "Global Analytics Corp",
      "Goldman Sachs", "JPMorgan", "Morgan Stanley", "Adobe", "Salesforce",
      "Nvidia", "Intel", "AMD", "Stripe", "Airbnb", "PayPal", "Twitter", "X Corp"
    ];

    for (const comp of knownCompanies) {
      const escaped = comp.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(`\\b${escaped}\\b`, "i");
      if (regex.test(trimmed)) {
        extractedCompany = comp;
        break;
      }
    }
  }

  if (!extractedCompany) {
    const contextCompMatch = trimmed.match(/(?:about|at|join)\s+([A-Z][A-Za-z0-9&.,\- ]+?)(?:'s|\s+(?:team|is|engineering|we|to|building|looking|seeks)|\n|\.)/);
    if (contextCompMatch && contextCompMatch[1].trim().length > 2 && contextCompMatch[1].length < 40) {
      const candidateComp = contextCompMatch[1].trim();
      if (!/^(the|our|this|a|an|role|job|position|least|most)$/i.test(candidateComp)) {
        extractedCompany = candidateComp;
      }
    }
  }

  if (!extractedCompany) {
    for (const line of lines.slice(0, 4)) {
      const delimMatch = line.match(/^([A-Z][A-Za-z0-9&.,\- ]{2,30})\s*(?:-|–|—|\|)\s*(.+)$/);
      if (delimMatch) {
        extractedCompany = delimMatch[1].trim();
        break;
      }
      const atMatch = line.match(/(?:role|position|engineer|developer|analyst)?.*?\bat\s+([A-Z][A-Za-z0-9&.,\- ]{2,30})/i);
      if (atMatch) {
        extractedCompany = atMatch[1].trim();
        break;
      }
    }
  }

  const finalCompany =
    (suggestedCompany && suggestedCompany.trim()) ||
    extractedCompany ||
    "Not specified in JD";

  // === 2. DYNAMIC JOB TITLE / ROLE EXTRACTION ===
  let extractedRole = "";

  const roleLabelMatch = trimmed.match(/(?:job\s*title|role(?:\s*title)?|position(?:\s*title)?|designation)\s*[:\-]\s*([^\n\r,]+)/i);
  if (roleLabelMatch && roleLabelMatch[1].trim().length > 2) {
    extractedRole = roleLabelMatch[1].trim().replace(/[.;]+$/, "").replace(/\s{2,}/g, " ");
  }

  if (!extractedRole) {
    const knownRoles = [
      "Cloud & Platform Software Engineer",
      "Cloud Software Engineer",
      "Associate Software Engineer - Systems & Algorithms",
      "Associate Software Engineer",
      "Software Engineer",
      "Data Analyst - Business & Product Analytics",
      "Data Analyst",
      "Business Analyst",
      "Data Scientist",
      "Full Stack Developer",
      "Full Stack Software Engineer",
      "Backend Software Engineer",
      "Frontend Software Engineer",
      "DevOps & Cloud Engineer",
      "Site Reliability Engineer",
      "Systems Engineer",
      "Machine Learning Engineer",
      "AI Engineer",
      "Quality Assurance Engineer"
    ];

    for (const r of knownRoles) {
      const escaped = r.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(`\\b${escaped}\\b`, "i");
      if (regex.test(trimmed)) {
        extractedRole = r;
        break;
      }
    }
  }

  if (!extractedRole && lines.length > 0) {
    const line0 = lines[0].replace(/^(job description|opening|vacancy|hiring)[:\s-]*/i, "").trim();
    if (line0.length > 3 && line0.length < 60 && !line0.toLowerCase().includes("overview") && !line0.toLowerCase().includes("about us")) {
      if (line0.includes(" - ")) {
        const parts = line0.split(" - ");
        extractedRole = parts[1].trim() || parts[0].trim();
      } else if (line0 !== finalCompany) {
        extractedRole = line0;
      }
    }
  }

  const finalJobTitle =
    (suggestedTitle && suggestedTitle.trim()) ||
    extractedRole ||
    "Software Engineer";

  // === 3. LOCATION EXTRACTION ===
  let extractedLocation: string | undefined;
  const locMatch = trimmed.match(/(?:location|workplace|office|based\s*in|job\s*location)\s*[:\-]\s*([^\n\r]+)/i);
  if (locMatch) {
    extractedLocation = locMatch[1].trim().replace(/[.;]+$/, "");
  } else {
    const cities = ["Noida", "Bengaluru", "Bangalore", "Delhi NCR", "Delhi", "Hyderabad", "Pune", "Mumbai", "Gurugram", "Gurgaon", "Remote", "Hybrid", "Sunnyvale", "Mountain View", "Seattle", "San Francisco", "New York"];
    for (const city of cities) {
      if (new RegExp(`\\b${city}\\b`, "i").test(trimmed)) {
        extractedLocation = city;
        break;
      }
    }
  }

  // === 4. EXPERIENCE LEVEL EXTRACTION ===
  let extractedExp: string | undefined;
  const expMatch = trimmed.match(/(?:experience(?:\s*level)?|exp|years\s*of\s*experience)\s*[:\-]\s*([^\n\r]+)/i);
  if (expMatch) {
    extractedExp = expMatch[1].trim().replace(/[.;]+$/, "");
  } else {
    const yrMatch = trimmed.match(/\b(\d+\s*(?:[-–to]+\s*\d+)?\+?\s*years?(?:\s*of\s*experience)?)\b/i);
    if (yrMatch) {
      extractedExp = yrMatch[1].trim();
    } else if (/\b(fresher|freshers|entry[\s-]level|intern(?:ship)?)\b/i.test(trimmed)) {
      extractedExp = "Freshers / Entry Level (0-1 years)";
    }
  }

  let requiredExperienceYears = 0;
  if (extractedExp) {
    const numMatch = extractedExp.match(/\d+/);
    if (numMatch) {
      requiredExperienceYears = parseInt(numMatch[0], 10);
    }
  }

  // === 5. EDUCATION REQUIREMENTS EXTRACTION ===
  const educationReqs: string[] = [];
  const seenEduNorm = new Set<string>();
  const eduMatch = trimmed.match(/(?:education|degree(?:\s*required)?|educational\s*qualifications?)\s*[:\-]\s*([^\n\r]+)/i);
  if (eduMatch && eduMatch[1].trim().length > 3) {
    const cleanEdu = eduMatch[1].trim().replace(/[.;]+$/, "");
    seenEduNorm.add(cleanEdu.toLowerCase());
    educationReqs.push(cleanEdu);
  }
  const sentenceAndLineCandidates = trimmed
    .split(/\r?\n|(?<=[.!?])\s+/)
    .map((s) => s.replace(/^[-*•\d.]+\s*/, "").trim())
    .filter(Boolean);

  for (const cand of sentenceAndLineCandidates) {
    if (/\b(b\.?tech|b\.?e|bachelor|master|m\.?tech|m\.?sc|bca|mca|ph\.?d|computer\s*science|statistics|mathematics)\b/i.test(cand)) {
      if (cand.length > 8 && cand.length < 160 && !seenEduNorm.has(cand.toLowerCase())) {
        seenEduNorm.add(cand.toLowerCase());
        educationReqs.push(cand);
        if (educationReqs.length >= 3) break;
      }
    }
  }

  // === 5B. ELIGIBILITY CRITERIA EXTRACTION ===
  const eligibilityCriteria: string[] = [];
  const seenEligNorm = new Set<string>();
  const eligExplicitMatch = trimmed.match(/(?:eligibility(?:\s*criteria)?|who\s*can\s*apply)\s*[:\-]\s*([^\n\r]+)/i);
  if (eligExplicitMatch && eligExplicitMatch[1].trim().length > 3) {
    const cleanElig = eligExplicitMatch[1].trim().replace(/[.;]+$/, "");
    seenEligNorm.add(cleanElig.toLowerCase());
    eligibilityCriteria.push(cleanElig);
  }
  for (const cand of sentenceAndLineCandidates) {
    if (
      /\b(cgpa|gpa|percentage|backlog|active\s*arrear|graduating\s*batch|batch\s*of\s*20\d{2}|20\d{2}\s*passout|work\s*authorization|eligible\s*branches|minimum\s*\d+%)\b/i.test(cand)
    ) {
      if (cand.length > 4 && cand.length < 160 && !seenEligNorm.has(cand.toLowerCase())) {
        seenEligNorm.add(cand.toLowerCase());
        eligibilityCriteria.push(cand);
        if (eligibilityCriteria.length >= 4) break;
      }
    }
  }

  // === 6. RESPONSIBILITIES EXTRACTION (Supports both Bullets and Paragraph Sentences) ===
  const extractedResponsibilities: string[] = [];
  const seenResp = new Set<string>();
  const pushResp = (item: string) => {
    const clean = item.replace(/^[-*•\d.]+\s*/, "").trim().replace(/\s+/g, " ");
    const norm = clean.toLowerCase();
    if (clean.length > 8 && !seenResp.has(norm) && extractedResponsibilities.length < 8) {
      seenResp.add(norm);
      extractedResponsibilities.push(clean);
    }
  };

  let inRespSection = false;
  for (const line of lines) {
    if (/^(?:key\s*)?(?:responsibilities|what\s*you(?:'ll|\s*will)\s*do|role\s*overview|key\s*duties|your\s*impact)\b[:\s-]*$/i.test(line) ||
        /(?:key\s*)?responsibilities|what\s*you'll\s*do|key\s*duties/i.test(line)) {
      inRespSection = true;
      continue;
    }
    if (inRespSection && /^(?:required|minimum|preferred|qualifications|requirements|skills|what\s*we're\s*looking\s*for|experience|eligibility)\b/i.test(line)) {
      inRespSection = false;
      continue;
    }
    if (inRespSection) {
      if (line.startsWith("-") || line.startsWith("*") || line.startsWith("•") || /^\d+\./.test(line)) {
        pushResp(line);
      } else {
        // Paragraph line inside responsibilities section
        const sentences = line.split(/(?<=[.!?])\s+/);
        for (const sent of sentences) {
          if (sent.trim().length > 15) pushResp(sent);
        }
      }
    }
  }

  // Fallback for pure paragraph JDs without explicit "Responsibilities" heading
  if (extractedResponsibilities.length === 0) {
    const actionSentenceRegex = /^(?:you\s+will|design|build|develop|architect|implement|write|analyze|analyse|collaborate|maintain|optimize|automate|deploy|manage)\b/i;
    for (const cand of sentenceAndLineCandidates) {
      if (actionSentenceRegex.test(cand) && cand.length >= 20 && cand.length <= 200) {
        pushResp(cand);
      }
    }
  }

  // === 7. GRANULAR COMPETENCY & SKILL EXTRACTION (Deduplicated by canonical normalizedSkill) ===
  const extractedSkills: ExtractedJdSkill[] = [];
  const keywordSet = new Set<string>();
  const seenNormalizedSkills = new Set<string>();

  const preferredSectionIndex = lower.search(/\b(preferred|nice\s*to\s*have|bonus|plus|good\s*to\s*have|desired)\b/);
  const requiredSectionIndex = lower.search(/\b(required|minimum\s*qualifications|must\s*have|core\s*requirements|mandatory|requirements)\b/);

  for (const cat of RADIX_CATEGORIES) {
    const config = RADIX_KEYWORD_MAP[cat.code];
    if (!config) continue;

    const rawMatches = config.keywords.filter((kw) => matchKeywordInText(trimmed, kw));
    const matchedKeywords = filterRedundantKeywords(rawMatches);

    for (const kw of matchedKeywords) {
      const normalized = normalizeSkillName(kw);
      if (!normalized || seenNormalizedSkills.has(normalized)) continue;
      seenNormalizedSkills.add(normalized);
      keywordSet.add(kw);

      const kwIndex = lower.indexOf(kw.toLowerCase());
      const safeIndex = kwIndex >= 0 ? kwIndex : 0;
      const start = Math.max(0, safeIndex - 45);
      const end = Math.min(trimmed.length, safeIndex + kw.length + 55);
      const quoteContext = trimmed.substring(start, end).replace(/\n+/g, " ").trim();

      // Context-aware required vs preferred detection
      const localClause = trimmed.slice(Math.max(0, safeIndex - 90), Math.min(trimmed.length, safeIndex + kw.length + 40)).toLowerCase();
      let importance: "required" | "preferred" = "required";
      if (/\b(preferred|nice\s*to\s*have|bonus|good\s*to\s*have|basic\s*scripting|familiarity)\b/.test(localClause)) {
        importance = "preferred";
      } else if (preferredSectionIndex !== -1 && safeIndex > preferredSectionIndex) {
        if (requiredSectionIndex === -1 || preferredSectionIndex > requiredSectionIndex) {
          importance = "preferred";
        }
      }

      const isCoreCategory = cat.code === "COD" || cat.code === "DSA" || cat.code === "SQL";
      const requiredLevel = Math.min(
        9,
        Math.max(5, config.defaultLevel + (importance === "required" && isCoreCategory ? 1 : 0))
      );
      const bloom = levelToBloomTaxonomy(requiredLevel);
      const criticality: "Critical" | "High" | "Medium" | "Low" =
        importance === "required" && (isCoreCategory || cat.code === "CLOUD")
          ? "Critical"
          : importance === "required"
          ? "High"
          : "Medium";

      extractedSkills.push({
        id: `jd-sk-${normalized}-${Date.now()}-${extractedSkills.length}`,
        category: cat.code,
        skillName: formatExtractedSkillLabel(normalized, kw),
        normalizedSkill: normalized,
        requiredLevel,
        bloomLevel: bloom.code,
        importance,
        criticality,
        quoteContext: quoteContext ? `"...${quoteContext}..."` : undefined
      });
    }
  }

  // Sort required first, then higher level first
  extractedSkills.sort((a, b) => {
    if (a.importance !== b.importance) return a.importance === "required" ? -1 : 1;
    return b.requiredLevel - a.requiredLevel;
  });

  const importantKeywords = Array.from(keywordSet).slice(0, 20);
  const roleSummary = `${finalJobTitle}${finalCompany !== "Not specified in JD" ? ` at ${finalCompany}` : ""} — ${extractedSkills.length} unique competency requirement${extractedSkills.length === 1 ? "" : "s"} extracted from the description.`;

  return {
    id: `jd-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    jobTitle: finalJobTitle,
    companyName: finalCompany,
    rawDescription: rawText,
    extractedRoleSummary: roleSummary,
    location: extractedLocation,
    experienceLevel: extractedExp,
    educationRequirements: educationReqs.length > 0 ? educationReqs : undefined,
    eligibilityCriteria: eligibilityCriteria.length > 0 ? eligibilityCriteria : undefined,
    importantKeywords: importantKeywords.length > 0 ? importantKeywords : undefined,
    responsibilities: extractedResponsibilities.length > 0 ? extractedResponsibilities : undefined,
    requiredExperienceYears,
    skills: extractedSkills,
    analysisSource: "deterministic",
    analyzedAt: new Date().toISOString()
  };
}

/**
 * ROLE 4B: DYNAMIC ACTIVE-JD SKILL ASSESSMENT ENGINE
 * Evaluates candidate profile directly against the requirements extracted from the latest applied JD.
 * Strictly uses the active JD's required levels, company name, and role title.
 */
export function evaluateActiveJdAssessment(
  candidate: CandidateProfile,
  jd: JobDescriptionSkillResult
): TalentCheckResult {
  // Edge case: Empty or invalid JD
  if (!jd || !jd.skills || jd.skills.length === 0) {
    return {
      candidateId: candidate?.id || "cand",
      companyId: 0,
      companyName: jd?.companyName || "Target Company",
      jobTitle: jd?.jobTitle || "Active Job Description",
      overallReadinessScore: 0,
      readinessTier: "Upskilling Needed",
      gaps: [],
      strengths: [],
      evaluatedAt: new Date().toISOString()
    };
  }

  // Aggregate JD skills by RADIX Category to establish target benchmarks
  const categoryRequirements: Record<
    string,
    {
      category: RadixSkillCategory;
      requiredLevel: number;
      importance: "required" | "preferred";
      criticality: "Critical" | "Important" | "Baseline";
      skillNames: string[];
    }
  > = {};

  jd.skills.forEach((skill) => {
    const existing = categoryRequirements[skill.category];
    const isCritical = skill.criticality === "Critical" || (skill.importance === "required" && skill.criticality === "High");
    const mappedCriticality: "Critical" | "Important" | "Baseline" =
      skill.criticality === "Critical"
        ? "Critical"
        : skill.criticality === "High" || skill.importance === "required"
        ? "Important"
        : "Baseline";

    if (!existing) {
      categoryRequirements[skill.category] = {
        category: skill.category,
        requiredLevel: skill.requiredLevel,
        importance: skill.importance,
        criticality: mappedCriticality,
        skillNames: [skill.skillName]
      };
    } else {
      existing.requiredLevel = Math.max(existing.requiredLevel, skill.requiredLevel);
      if (skill.importance === "required") existing.importance = "required";
      if (mappedCriticality === "Critical" || (mappedCriticality === "Important" && existing.criticality === "Baseline")) {
        existing.criticality = mappedCriticality;
      }
      if (!existing.skillNames.includes(skill.skillName)) {
        existing.skillNames.push(skill.skillName);
      }
    }
  });

  const gaps: SkillGapItem[] = [];
  const strengths: SkillGapItem[] = [];

  let totalWeightedScore = 0;
  let totalMaxWeight = 0;

  const categoriesPresent = Object.keys(categoryRequirements) as RadixSkillCategory[];

  categoriesPresent.forEach((catCode) => {
    const req = categoryRequirements[catCode];
    const catMeta = RADIX_CATEGORIES.find((c) => c.code === catCode) || RADIX_CATEGORIES[0];
    const candSkillsInCat = (candidate?.skills || []).filter((s) => s.category === catCode);

    const candidateLevel = candSkillsInCat.length > 0
      ? Math.max(...candSkillsInCat.map((s) => s.proficiencyLevel))
      : 1;

    const companyRequiredLevel = req.requiredLevel;
    const gap = Math.max(0, companyRequiredLevel - candidateLevel);

    let weight = 1.0;
    if (req.criticality === "Critical") weight = 1.6;
    else if (req.criticality === "Important" || req.importance === "required") weight = 1.3;
    else weight = 0.9;

    const ratio = Math.min(1.0, candidateLevel / companyRequiredLevel);
    totalWeightedScore += ratio * weight * 100;
    totalMaxWeight += weight;

    let status: "EXCEEDS" | "MET" | "MINOR_GAP" | "CRITICAL_GAP" = "MET";
    if (candidateLevel > companyRequiredLevel) {
      status = "EXCEEDS";
    } else if (candidateLevel === companyRequiredLevel) {
      status = "MET";
    } else if (gap <= 2) {
      status = "MINOR_GAP";
    } else {
      status = "CRITICAL_GAP";
    }

    const roadmapDef = SKILL_TOPICS_ROADMAP[catMeta.id];
    const recommendedTopics: Array<{ level: number; topic: string }> = [];

    if (gap > 0 && roadmapDef) {
      roadmapDef.levels
        .filter((l) => l.level_number > candidateLevel && l.level_number <= companyRequiredLevel)
        .forEach((l) => {
          recommendedTopics.push({ level: l.level_number, topic: l.topic });
        });
    }

    const item: SkillGapItem = {
      category: catCode,
      categoryName: `${catMeta.name} (${req.skillNames[0]?.replace(/\s*\(.*\)/, "") || catMeta.shortLabel})`,
      skillSetId: catMeta.id,
      candidateLevel,
      companyRequiredLevel,
      gap,
      status,
      criticality: req.criticality,
      recommendedTopics
    };

    if (gap > 0) {
      gaps.push(item);
    } else {
      strengths.push(item);
    }
  });

  const overallReadinessScore = totalMaxWeight > 0
    ? Math.round(totalWeightedScore / totalMaxWeight)
    : 0;

  let readinessTier: "Ready for Interview" | "Moderate Match" | "Upskilling Needed" = "Moderate Match";
  if (overallReadinessScore >= 80) {
    readinessTier = "Ready for Interview";
  } else if (overallReadinessScore < 60) {
    readinessTier = "Upskilling Needed";
  }

  gaps.sort((a, b) => {
    if (a.criticality === "Critical" && b.criticality !== "Critical") return -1;
    if (b.criticality === "Critical" && a.criticality !== "Critical") return 1;
    return b.gap - a.gap;
  });

  return {
    candidateId: candidate?.id || "cand",
    companyId: 0,
    companyName: jd.companyName,
    jobTitle: jd.jobTitle,
    overallReadinessScore,
    readinessTier,
    gaps,
    strengths,
    evaluatedAt: new Date().toISOString()
  };
}

// === ROLE 4: TALENT CHECK EVALUATION ENGINE ===
// Strictly separate: Compares candidate skills against company's expected benchmarks in Supabase!

export function evaluateTalentCheck(
  candidate: CandidateProfile,
  companyId: number,
  companyName: string,
  companySkills: DashboardSkill[]
): TalentCheckResult {
  const gaps: SkillGapItem[] = [];
  const strengths: SkillGapItem[] = [];

  let totalWeightedScore = 0;
  let totalMaxWeight = 0;

  companySkills.forEach((compSkill) => {
    const catMeta = RADIX_CATEGORIES.find((c) => c.id === compSkill.skill_set_id) || RADIX_CATEGORIES[0];
    const candSkillsInCat = candidate.skills.filter((s) => s.category === catMeta.code);

    const candidateLevel = candSkillsInCat.length > 0
      ? Math.max(...candSkillsInCat.map((s) => s.proficiencyLevel))
      : 1;

    const companyRequiredLevel = compSkill.required_level || 5;
    const gap = Math.max(0, companyRequiredLevel - candidateLevel);

    let weight = 1.0;
    if (compSkill.criticality === "Critical") weight = 1.6;
    else if (compSkill.criticality === "Important") weight = 1.2;

    const ratio = Math.min(1.0, candidateLevel / companyRequiredLevel);
    totalWeightedScore += ratio * weight * 100;
    totalMaxWeight += weight;

    let status: "EXCEEDS" | "MET" | "MINOR_GAP" | "CRITICAL_GAP" = "MET";
    if (candidateLevel > companyRequiredLevel) {
      status = "EXCEEDS";
    } else if (candidateLevel === companyRequiredLevel) {
      status = "MET";
    } else if (gap <= 2) {
      status = "MINOR_GAP";
    } else {
      status = "CRITICAL_GAP";
    }

    const roadmapDef = SKILL_TOPICS_ROADMAP[compSkill.skill_set_id];
    const recommendedTopics: Array<{ level: number; topic: string }> = [];

    if (gap > 0 && roadmapDef) {
      roadmapDef.levels
        .filter((l) => l.level_number > candidateLevel && l.level_number <= companyRequiredLevel)
        .forEach((l) => {
          recommendedTopics.push({ level: l.level_number, topic: l.topic });
        });
    }

    const item: SkillGapItem = {
      category: catMeta.code,
      categoryName: compSkill.skill_set_name,
      skillSetId: compSkill.skill_set_id,
      candidateLevel,
      companyRequiredLevel,
      gap,
      status,
      criticality: compSkill.criticality,
      recommendedTopics
    };

    if (gap > 0) {
      gaps.push(item);
    } else {
      strengths.push(item);
    }
  });

  const overallReadinessScore = totalMaxWeight > 0
    ? Math.round(totalWeightedScore / totalMaxWeight)
    : 75;

  let readinessTier: "Ready for Interview" | "Moderate Match" | "Upskilling Needed" = "Moderate Match";
  if (overallReadinessScore >= 80) {
    readinessTier = "Ready for Interview";
  } else if (overallReadinessScore < 60) {
    readinessTier = "Upskilling Needed";
  }

  gaps.sort((a, b) => {
    if (a.criticality === "Critical" && b.criticality !== "Critical") return -1;
    if (b.criticality === "Critical" && a.criticality !== "Critical") return 1;
    return b.gap - a.gap;
  });

  return {
    candidateId: candidate.id,
    companyId,
    companyName,
    overallReadinessScore,
    readinessTier,
    gaps,
    strengths,
    evaluatedAt: new Date().toISOString()
  };
}

// === ROLE 5: EXPLAINABLE, DETERMINISTIC SKILL MATCHING ALGORITHM ===
// Evaluates candidate's profile against ONE specific Job Description.

export function evaluateSkillMatching(
  candidate: CandidateProfile,
  jd: JobDescriptionSkillResult
): SkillMatchingResult {
  // Edge Case 1: Incomplete candidate profile (0 skills)
  if (!candidate || !candidate.skills || candidate.skills.length === 0) {
    return {
      jdId: jd?.id || "empty",
      jobTitle: jd?.jobTitle || "Job Description",
      companyName: jd?.companyName || "Company",
      overallMatchPercentage: null,
      status: "INCOMPLETE_PROFILE",
      statusMessage: "Candidate profile has no registered technical skills. Please complete your Profile Builder first.",
      matchTier: "Insufficient Data",
      matchedSkills: [],
      missingSkills: [],
      surplusSkills: [],
      totalRequiredCount: jd?.skills?.filter((s) => s.importance === "required").length || 0,
      totalPreferredCount: jd?.skills?.filter((s) => s.importance === "preferred").length || 0,
      requiredMatchedCount: 0,
      preferredMatchedCount: 0,
      formulaExplanation: "Cannot calculate match: candidate profile contains zero registered skills.",
      recommendations: ["Register your core programming languages, tools, and project experience in Profile Builder."],
      matchedAt: new Date().toISOString()
    };
  }

  // Edge Case 2: Incomplete or empty Job Description (0 skills)
  if (!jd || !jd.skills || jd.skills.length === 0) {
    return {
      jdId: jd?.id || "empty-jd",
      jobTitle: jd?.jobTitle || "Unspecified Role",
      companyName: jd?.companyName || "Target Company",
      overallMatchPercentage: null,
      status: "INSUFFICIENT_JOB_DATA",
      statusMessage: "Job description contains no extractable skill requirements. Please provide a detailed job description.",
      matchTier: "Insufficient Data",
      matchedSkills: [],
      missingSkills: [],
      surplusSkills: candidate.skills,
      totalRequiredCount: 0,
      totalPreferredCount: 0,
      requiredMatchedCount: 0,
      preferredMatchedCount: 0,
      formulaExplanation: "Cannot calculate match: job description contains zero extractable skill requirements.",
      recommendations: ["Provide a complete Job Description text with explicit technical requirements."],
      matchedAt: new Date().toISOString()
    };
  }

  // Deduplicate JD requirements by normalized skill to prevent duplicate inflation
  const seenNormJd = new Set<string>();
  const uniqueJdSkills: ExtractedJdSkill[] = [];
  for (const s of jd.skills) {
    const norm = normalizeSkillName(s.normalizedSkill || s.skillName);
    if (!seenNormJd.has(norm)) {
      seenNormJd.add(norm);
      uniqueJdSkills.push({ ...s, normalizedSkill: norm });
    }
  }

  const matchedSkills: SkillMatchComparison[] = [];
  const missingSkills: SkillMatchComparison[] = [];

  let weightedScoreSum = 0;
  let totalWeightSum = 0;

  let totalRequiredCount = 0;
  let totalPreferredCount = 0;
  let requiredMatchedCount = 0;
  let preferredMatchedCount = 0;

  uniqueJdSkills.forEach((jdSkill) => {
    const isRequired = jdSkill.importance === "required" || jdSkill.criticality === "Critical" || jdSkill.criticality === "High";
    const weight = isRequired ? 3 : 1;
    totalWeightSum += weight;

    if (isRequired) totalRequiredCount += 1;
    else totalPreferredCount += 1;

    const jdNorm = jdSkill.normalizedSkill;

    // 1. Check for Exact Skill Match in Candidate Skills (including compound/extracted resume skills)
    let exactCandidateSkill: CandidateSkill | undefined;
    for (const candSkill of candidate.skills) {
      if (candidateSkillMatchesNorm(candSkill, jdNorm)) {
        if (!exactCandidateSkill || candSkill.proficiencyLevel > exactCandidateSkill.proficiencyLevel) {
          exactCandidateSkill = candSkill;
        }
      }
    }

    if (exactCandidateSkill) {
      // Check for supporting evidence across projects, internships, hackathons, and certifications
      const evidence = findSkillEvidenceInProfile(candidate, jdNorm);

      let matchFactor = 1.0;
      let matchStatus: SkillMatchStatus = "Strong Match";
      let rationale = "Exact skill match supported by verified evidence in profile.";

      if (!evidence.hasEvidence && (!exactCandidateSkill.evidence || exactCandidateSkill.evidence.trim().length < 10)) {
        // Unverified claim: candidate self-assessed without project/work evidence
        matchFactor = 0.4;
        matchStatus = "Needs Verification";
        rationale = "Self-reported skill with unverified project/work experience.";
      } else if (exactCandidateSkill.proficiencyLevel < jdSkill.requiredLevel) {
        // Proficiency level gap
        const levelRatio = exactCandidateSkill.proficiencyLevel / jdSkill.requiredLevel;
        matchFactor = Math.max(0.6, levelRatio);
        matchStatus = "Partial Match";
        rationale = `Skill verified, but proficiency level (${exactCandidateSkill.proficiencyLevel}/10) is below job expectation (${jdSkill.requiredLevel}/10).`;
      }

      const scoreContribution = matchFactor * weight;
      weightedScoreSum += scoreContribution;

      if (isRequired) requiredMatchedCount += 1;
      else preferredMatchedCount += 1;

      matchedSkills.push({
        skillName: jdSkill.skillName,
        normalizedSkill: jdNorm,
        category: jdSkill.category,
        importance: isRequired ? "required" : "preferred",
        weight,
        matchFactor,
        matchStatus,
        candidateLevel: exactCandidateSkill.proficiencyLevel,
        jdRequiredLevel: jdSkill.requiredLevel,
        criticality: jdSkill.criticality,
        evidenceDescription: evidence.description,
        evidenceType: evidence.type,
        rationale
      });
      return;
    }

    // 2. Check for Related Technology Affinity (Partial match only for genuinely related tech)
    let bestAffinity = 0.0;
    let affinityRationale = "";
    let relatedCandSkill: CandidateSkill | undefined;

    for (const candSkill of candidate.skills) {
      const { affinity, rationale } = getSkillAffinity(candSkill.skillName, jdSkill.skillName);
      if (affinity > bestAffinity) {
        bestAffinity = affinity;
        affinityRationale = rationale;
        relatedCandSkill = candSkill;
      }
    }

    if (bestAffinity >= 0.5 && relatedCandSkill) {
      const matchFactor = 0.5;
      const scoreContribution = matchFactor * weight;
      weightedScoreSum += scoreContribution;

      if (isRequired) requiredMatchedCount += 1;
      else preferredMatchedCount += 1;

      matchedSkills.push({
        skillName: jdSkill.skillName,
        normalizedSkill: jdNorm,
        category: jdSkill.category,
        importance: isRequired ? "required" : "preferred",
        weight,
        matchFactor,
        matchStatus: "Partial Match",
        candidateLevel: relatedCandSkill.proficiencyLevel,
        jdRequiredLevel: jdSkill.requiredLevel,
        criticality: jdSkill.criticality,
        evidenceDescription: `Candidate has related competency in "${relatedCandSkill.skillName}".`,
        evidenceType: "self_assessed",
        rationale: affinityRationale
      });
      return;
    }

    // 3. Missing Requirement
    const missingItem: SkillMatchComparison = {
      skillName: jdSkill.skillName,
      normalizedSkill: jdNorm,
      category: jdSkill.category,
      importance: isRequired ? "required" : "preferred",
      weight,
      matchFactor: 0.0,
      matchStatus: "Missing",
      candidateLevel: 0,
      jdRequiredLevel: jdSkill.requiredLevel,
      criticality: jdSkill.criticality,
      evidenceDescription: "No matching or related skill found in candidate profile.",
      evidenceType: "none",
      rationale: isRequired
        ? "Required competency is absent from candidate profile (0% contribution)."
        : "Preferred skill not documented in candidate profile."
    };

    missingSkills.push(missingItem);
    matchedSkills.push(missingItem);
  });

  // Calculate surplus skills (Candidate skills not requested by the JD)
  const surplusSkills = candidate.skills.filter((candSkill) => {
    const candNorm = normalizeSkillName(candSkill.skillName);
    return !uniqueJdSkills.some((js) => js.normalizedSkill === candNorm);
  });

  // Mathematically Rigorous Match Score:
  // Match Score = 100 * sum(weight * matchFactor) / sum(weight)
  const overallMatchPercentage = totalWeightSum > 0
    ? Math.round((weightedScoreSum / totalWeightSum) * 100)
    : 0;

  let matchTier: "Strong Fit" | "Good Potential" | "Skill Gaps Present" = "Good Potential";
  if (overallMatchPercentage >= 80) matchTier = "Strong Fit";
  else if (overallMatchPercentage < 60) matchTier = "Skill Gaps Present";

  const formulaExplanation = `Calculated as 100 × (Σ Weight × Match Factor: ${weightedScoreSum.toFixed(1)}) ÷ (Total Weight: ${totalWeightSum}) across ${uniqueJdSkills.length} unique requirements (Required weight 3, Preferred weight 1).`;

  const recommendations: string[] = [];
  const criticalMissing = missingSkills.filter((s) => s.importance === "required");
  if (criticalMissing.length > 0) {
    recommendations.push(
      `Bridge ${criticalMissing.length} core required ${criticalMissing.length === 1 ? "gap" : "gaps"}: ${criticalMissing.slice(0, 3).map((s) => s.skillName).join(", ")}.`
    );
  }
  const unverified = matchedSkills.filter((s) => s.matchStatus === "Needs Verification");
  if (unverified.length > 0) {
    recommendations.push(
      `Add project or internship evidence for ${unverified.map((s) => s.skillName).join(", ")} to turn self-reported claims into verified full credit.`
    );
  }
  if (surplusSkills.length > 0) {
    recommendations.push(
      `Highlight surplus competencies in ${surplusSkills.slice(0, 2).map((s) => s.skillName).join(" & ")} during technical interviews.`
    );
  }

  return {
    jdId: jd.id,
    jobTitle: jd.jobTitle,
    companyName: jd.companyName,
    overallMatchPercentage,
    status: "COMPUTED",
    matchTier,
    matchedSkills,
    missingSkills,
    surplusSkills,
    totalRequiredCount,
    totalPreferredCount,
    requiredMatchedCount,
    preferredMatchedCount,
    formulaExplanation,
    recommendations,
    matchedAt: new Date().toISOString()
  };
}

// === ISOLATED LIVE DEMO ARTIFACT GENERATORS (Aarav Sharma) ===

export function getDefaultDemoMatchReports(): SavedSkillMatchReport[] {
  const demoTargets = [SAMPLE_JOB_DESCRIPTIONS[0], SAMPLE_JOB_DESCRIPTIONS[2]].filter(Boolean);
  return demoTargets.map((jd, idx) => {
    const evaluated = evaluateSkillMatching(SAMPLE_CANDIDATE_PROFILE, jd);
    return {
      id: `demo-mr-${jd.id}`,
      userId: DEMO_USER_NAMESPACE,
      jdId: jd.id,
      jobTitle: jd.jobTitle,
      companyName: jd.companyName,
      profileSnapshot: {
        fullName: SAMPLE_CANDIDATE_PROFILE.fullName,
        skillCount: SAMPLE_CANDIDATE_PROFILE.skills.length,
        educationLabel: SAMPLE_CANDIDATE_PROFILE.education[0]?.degree,
        experienceCount: SAMPLE_CANDIDATE_PROFILE.internships.length,
        updatedAt: SAMPLE_CANDIDATE_PROFILE.updatedAt || new Date().toISOString()
      },
      jdSnapshot: {
        location: jd.location,
        experienceLevel: jd.experienceLevel,
        educationRequirements: jd.educationRequirements,
        eligibilityCriteria: jd.eligibilityCriteria
      },
      result: evaluated,
      createdAt: new Date(Date.now() - idx * 3600_000).toISOString()
    };
  });
}

export function getDemoMatchReports(): SavedSkillMatchReport[] {
  const stored = getStoredMatchReports(DEMO_USER_NAMESPACE);
  return stored.length > 0 ? stored : getDefaultDemoMatchReports();
}

export function getDefaultDemoAssessedSkills(): SkillAssessmentRecord[] {
  const now = new Date().toISOString();
  return [
    {
      normalizedSkill: "java",
      skillName: "Java Core & Spring",
      category: "COD",
      assessedLevel: 8,
      scorePercent: 92,
      correctCount: 3,
      totalQuestions: 3,
      source: "practical_evaluation",
      status: "strong",
      evidenceNote: "Implemented modular microservice APIs in Novacorp Labs internship.",
      assessedAt: now
    },
    {
      normalizedSkill: "dsa",
      skillName: "Data Structures & Algorithms",
      category: "DSA",
      assessedLevel: 7,
      scorePercent: 85,
      correctCount: 3,
      totalQuestions: 3,
      source: "practical_evaluation",
      status: "strong",
      evidenceNote: "Validated graph traversal & dynamic programming complexity bounds.",
      assessedAt: now
    },
    {
      normalizedSkill: "postgresql",
      skillName: "PostgreSQL & Query Optimization",
      category: "SQL",
      assessedLevel: 7,
      scorePercent: 88,
      correctCount: 3,
      totalQuestions: 3,
      source: "practical_evaluation",
      status: "strong",
      evidenceNote: "Designed indexed relational schema for AgroAssist (<120ms latency).",
      assessedAt: now
    },
    {
      normalizedSkill: "aws",
      skillName: "AWS Cloud Infrastructure",
      category: "CLOUD",
      assessedLevel: 6,
      scorePercent: 78,
      correctCount: 2,
      totalQuestions: 3,
      source: "practical_evaluation",
      status: "strong",
      evidenceNote: "AWS Certified Cloud Practitioner; deployed ECS + S3 workloads.",
      assessedAt: now
    },
    {
      normalizedSkill: "docker",
      skillName: "Docker Containerization",
      category: "CLOUD",
      assessedLevel: 6,
      scorePercent: 75,
      correctCount: 2,
      totalQuestions: 3,
      source: "practical_evaluation",
      status: "strong",
      evidenceNote: "Built multi-stage container builds for CampusSync & AgroAssist.",
      assessedAt: now
    }
  ];
}

export function getDemoAssessedSkills(): SkillAssessmentRecord[] {
  const stored = getStoredAssessedSkills(DEMO_USER_NAMESPACE);
  return stored.length > 0 ? stored : getDefaultDemoAssessedSkills();
}

export function getDefaultDemoAssessmentReports(): SavedTalentAssessmentReport[] {
  const primaryJd = SAMPLE_JOB_DESCRIPTIONS[0];
  if (!primaryJd) return [];
  const checkResult = evaluateActiveJdAssessment(SAMPLE_CANDIDATE_PROFILE, primaryJd);
  return [
    {
      id: `demo-ar-${primaryJd.id}`,
      userId: DEMO_USER_NAMESPACE,
      mode: "active-jd",
      targetLabel: `${primaryJd.jobTitle} (${primaryJd.companyName})`,
      result: checkResult,
      createdAt: new Date().toISOString()
    }
  ];
}

export function getDemoAssessmentReports(): SavedTalentAssessmentReport[] {
  const stored = getStoredAssessmentReports(DEMO_USER_NAMESPACE);
  return stored.length > 0 ? stored : getDefaultDemoAssessmentReports();
}

export function getDefaultDemoJobReadinessReports(): JobReadinessReport[] {
  const primaryJd = SAMPLE_JOB_DESCRIPTIONS[0];
  if (!primaryJd) return [];
  const assessed = getDefaultDemoAssessedSkills();
  const assessedMap = new Map(assessed.map((r) => [r.normalizedSkill, r]));

  const skillResults: JobReadinessReport["skillResults"] = [];
  const strengths: string[] = [];
  const gaps: string[] = [];
  const learningPriorities: JobReadinessReport["learningPriorities"] = [];

  let weightedScoreSum = 0;
  let totalWeight = 0;

  for (const jdSkill of primaryJd.skills) {
    const norm = normalizeSkillName(jdSkill.normalizedSkill || jdSkill.skillName);
    const rec = assessedMap.get(norm);
    const weight = jdSkill.importance === "required" ? 3 : 1;
    totalWeight += weight;

    if (rec) {
      const levelRatio = Math.min(1, rec.assessedLevel / Math.max(1, jdSkill.requiredLevel));
      const scoreFactor = (rec.scorePercent / 100) * 0.65 + levelRatio * 0.35;
      weightedScoreSum += scoreFactor * weight * 100;
      skillResults.push({
        skillName: jdSkill.skillName,
        normalizedSkill: norm,
        category: jdSkill.category,
        assessedLevel: rec.assessedLevel,
        requiredLevel: jdSkill.requiredLevel,
        scorePercent: rec.scorePercent,
        status: "strong",
        reusedPrevious: true
      });
      strengths.push(`${jdSkill.skillName} (L${rec.assessedLevel}/10 · ${rec.scorePercent}%)`);
    } else {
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
      gaps.push(`${jdSkill.skillName} (Practical check pending)`);
      learningPriorities.push({
        skillName: jdSkill.skillName,
        category: jdSkill.category,
        currentLevel: 0,
        targetLevel: jdSkill.requiredLevel,
        topics: [`Complete practical evaluation for ${jdSkill.skillName}`]
      });
    }
  }

  const overallReadinessScore = totalWeight > 0 ? Math.round(weightedScoreSum / totalWeight) : 0;
  return [
    {
      id: `demo-jrr-${primaryJd.id}`,
      jdId: primaryJd.id,
      jobTitle: primaryJd.jobTitle,
      companyName: primaryJd.companyName,
      overallReadinessScore,
      readinessTier:
        overallReadinessScore >= 78
          ? "Job Ready"
          : overallReadinessScore >= 55
          ? "Moderate Readiness"
          : "Needs Upskilling",
      skillResults,
      strengths,
      gaps,
      learningPriorities,
      reusedAssessedCount: strengths.length,
      newlyAssessedCount: 0,
      generatedAt: new Date().toISOString()
    }
  ];
}

export function getDemoJobReadinessReports(): JobReadinessReport[] {
  const stored = getStoredJobReadinessReports(DEMO_USER_NAMESPACE);
  return stored.length > 0 ? stored : getDefaultDemoJobReadinessReports();
}

