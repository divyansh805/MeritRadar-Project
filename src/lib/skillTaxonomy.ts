import { RadixSkillCategory } from "@/src/types/talentMatch";

export interface NormalizedSkillInfo {
  canonicalName: string;
  category: RadixSkillCategory;
  aliases: string[];
  relatedSkills: string[];
}

export const CANONICAL_SKILL_TAXONOMY: Record<string, NormalizedSkillInfo> = {
  // === CODING / LANGUAGES ===
  python: {
    canonicalName: "Python",
    category: "COD",
    aliases: ["python3", "python 3", "py"],
    relatedSkills: [] // Languages are not interchangeable
  },
  java: {
    canonicalName: "Java",
    category: "COD",
    aliases: ["java 8", "java 11", "java 17", "java 21", "core java", "j2ee"],
    relatedSkills: []
  },
  cpp: {
    canonicalName: "C++",
    category: "COD",
    aliases: ["c plus plus", "cpp", "c/c++"],
    relatedSkills: ["c"]
  },
  c: {
    canonicalName: "C",
    category: "COD",
    aliases: ["c language", "ansi c"],
    relatedSkills: ["cpp"]
  },
  javascript: {
    canonicalName: "JavaScript",
    category: "COD",
    aliases: ["js", "es6", "ecmascript"],
    relatedSkills: ["typescript"]
  },
  typescript: {
    canonicalName: "TypeScript",
    category: "COD",
    aliases: ["ts"],
    relatedSkills: ["javascript"]
  },
  go: {
    canonicalName: "Go",
    category: "COD",
    aliases: ["golang"],
    relatedSkills: []
  },

  // === DATA STRUCTURES & ALGORITHMS ===
  dsa: {
    canonicalName: "Data Structures & Algorithms",
    category: "DSA",
    aliases: ["dsa", "algorithms", "data structures", "dynamic programming", "graph algorithms", "trees and graphs", "leetcode"],
    relatedSkills: []
  },

  // === OBJECT-ORIENTED DESIGN ===
  ood: {
    canonicalName: "Object-Oriented Design & Patterns",
    category: "OOD",
    aliases: ["ood", "oop", "object oriented design", "design patterns", "solid principles", "clean architecture"],
    relatedSkills: []
  },

  // === DATABASES & SQL ===
  postgresql: {
    canonicalName: "PostgreSQL",
    category: "SQL",
    aliases: ["postgres", "psql", "pg"],
    relatedSkills: ["mysql", "sqlite", "sql_general"]
  },
  mysql: {
    canonicalName: "MySQL",
    category: "SQL",
    aliases: ["mariadb"],
    relatedSkills: ["postgresql", "sqlite", "sql_general"]
  },
  sql_general: {
    canonicalName: "SQL & Relational Databases",
    category: "SQL",
    aliases: ["sql", "rdbms", "relational databases", "database design", "query optimization"],
    relatedSkills: ["postgresql", "mysql"]
  },
  redis: {
    canonicalName: "Redis",
    category: "SQL",
    aliases: ["in-memory cache", "redis cache"],
    relatedSkills: ["memcached"]
  },
  mongodb: {
    canonicalName: "MongoDB",
    category: "SQL",
    aliases: ["mongo", "nosql"],
    relatedSkills: []
  },

  // === CLOUD & DEVOPS ===
  aws: {
    canonicalName: "AWS Cloud Services",
    category: "CLOUD",
    aliases: ["aws", "amazon web services", "ec2", "s3", "lambda", "ecs", "eks"],
    relatedSkills: ["gcp", "azure"]
  },
  gcp: {
    canonicalName: "Google Cloud Platform (GCP)",
    category: "CLOUD",
    aliases: ["gcp", "google cloud"],
    relatedSkills: ["aws", "azure"]
  },
  azure: {
    canonicalName: "Microsoft Azure",
    category: "CLOUD",
    aliases: ["azure"],
    relatedSkills: ["aws", "gcp"]
  },
  docker: {
    canonicalName: "Docker Containerization",
    category: "CLOUD",
    aliases: ["docker", "containers", "containerization", "docker compose"],
    relatedSkills: ["kubernetes", "podman"]
  },
  kubernetes: {
    canonicalName: "Kubernetes Orchestration",
    category: "CLOUD",
    aliases: ["k8s", "kubernetes", "kube"],
    relatedSkills: ["docker"]
  },
  cicd: {
    canonicalName: "CI/CD & DevOps Automation",
    category: "CLOUD",
    aliases: ["ci/cd", "continuous integration", "github actions", "gitlab ci", "jenkins"],
    relatedSkills: []
  },
  terraform: {
    canonicalName: "Terraform & IaC",
    category: "CLOUD",
    aliases: ["terraform", "iac", "infrastructure as code"],
    relatedSkills: []
  },

  // === SYSTEM DESIGN & ARCHITECTURE ===
  system_design: {
    canonicalName: "Distributed System Design",
    category: "SYSD",
    aliases: ["system design", "distributed systems", "microservices", "high availability", "scalability", "load balancing"],
    relatedSkills: []
  },

  // === NETWORKING ===
  networking: {
    canonicalName: "Computer Networks & Protocols",
    category: "NETW",
    aliases: ["networking", "tcp/ip", "http", "https", "websockets", "dns", "socket programming", "rest api", "grpc"],
    relatedSkills: []
  },

  // === OPERATING SYSTEMS ===
  os: {
    canonicalName: "Operating Systems & Linux",
    category: "OS",
    aliases: ["operating systems", "linux", "unix", "bash", "shell scripting", "concurrency", "multithreading", "processes and threads"],
    relatedSkills: []
  },

  // === SOFTWARE ENGINEERING PRACTICES ===
  swe_practices: {
    canonicalName: "Software Engineering Practices & Git",
    category: "SWE",
    aliases: ["git", "github", "unit testing", "tdd", "code review", "agile", "scrum", "sdlc"],
    relatedSkills: []
  },

  // === AI & ML ===
  machine_learning: {
    canonicalName: "Machine Learning & AI",
    category: "AI",
    aliases: ["machine learning", "ml", "deep learning", "ai", "artificial intelligence", "nlp", "llm", "genai", "prompt engineering", "pytorch", "tensorflow", "scikit-learn"],
    relatedSkills: []
  },

  // === APTITUDE & COMM ===
  aptitude: {
    canonicalName: "Quantitative & Analytical Aptitude",
    category: "APTI",
    aliases: ["aptitude", "quantitative reasoning", "logical reasoning", "problem solving"],
    relatedSkills: []
  },
  communication: {
    canonicalName: "Communication & Technical Articulation",
    category: "COMM",
    aliases: ["communication", "technical writing", "presentation", "public speaking", "team leadership"],
    relatedSkills: []
  },

  // === FRONTEND (OTHER) ===
  react: {
    canonicalName: "React",
    category: "OTHER",
    aliases: ["react.js", "reactjs", "react"],
    relatedSkills: ["vue", "angular", "nextjs"]
  },
  vue: {
    canonicalName: "Vue.js",
    category: "OTHER",
    aliases: ["vue", "vue.js", "vuejs"],
    relatedSkills: ["react", "angular"]
  },
  angular: {
    canonicalName: "Angular",
    category: "OTHER",
    aliases: ["angular", "angularjs"],
    relatedSkills: ["react", "vue"]
  },
  node: {
    canonicalName: "Node.js & Backend",
    category: "OTHER",
    aliases: ["node", "node.js", "nodejs", "express", "express.js"],
    relatedSkills: []
  }
};

/**
 * Normalizes any free-form skill string to its canonical taxonomy representation.
 */
export function normalizeSkillString(raw: string): {
  canonicalKey: string;
  canonicalName: string;
  category: RadixSkillCategory;
} {
  const clean = raw.toLowerCase().trim().replace(/[^\w\s+#./-]/g, "");

  for (const [key, item] of Object.entries(CANONICAL_SKILL_TAXONOMY)) {
    if (key === clean || item.canonicalName.toLowerCase() === clean) {
      return { canonicalKey: key, canonicalName: item.canonicalName, category: item.category };
    }
    for (const alias of item.aliases) {
      if (clean === alias || clean.includes(alias) || alias.includes(clean)) {
        return { canonicalKey: key, canonicalName: item.canonicalName, category: item.category };
      }
    }
  }

  // Fallback for unlisted domain skills
  return {
    canonicalKey: clean.replace(/\s+/g, "_"),
    canonicalName: raw.trim(),
    category: "OTHER"
  };
}

/**
 * Checks if two normalized keys are related (eligible for 0.5 partial credit).
 */
export function areSkillsRelated(keyA: string, keyB: string): boolean {
  if (keyA === keyB) return true;
  const itemA = CANONICAL_SKILL_TAXONOMY[keyA];
  if (itemA && itemA.relatedSkills.includes(keyB)) {
    return true;
  }
  const itemB = CANONICAL_SKILL_TAXONOMY[keyB];
  if (itemB && itemB.relatedSkills.includes(keyA)) {
    return true;
  }
  return false;
}
