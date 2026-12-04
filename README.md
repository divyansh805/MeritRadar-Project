# 🎯 MeritRadar — Your Potential. Your Opportunities.

<p align="center">
  <strong>AI-Powered Career Intelligence Platform</strong>
</p>

<p align="center">
  Helping students understand their skills, evaluate job readiness, and discover opportunities aligned with their potential.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Platform-Career%20Intelligence-0F766E?style=for-the-badge" />
  <img src="https://img.shields.io/badge/AI-Google%20Gemini-4285F4?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Frontend-React-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/Backend-Express-000000?style=for-the-badge&logo=express" />
</p>

---

## ✨ About MeritRadar

**MeritRadar** is an AI-powered career intelligence platform designed to bridge the gap between academic learning, technical skills, and industry expectations.

Traditional job platforms primarily focus on displaying vacancies. MeritRadar takes a more intelligence-driven approach: it helps students understand what companies expect, evaluate their existing capabilities, identify skill gaps, and discover opportunities that align with their profiles.

The platform brings student career development and company intelligence together in one unified ecosystem.

**Our vision:** Make career opportunities more understandable, measurable, and accessible to students.

---

## 🚀 Core Features

### 🎓 1. Student Career Workspace

A dedicated workspace that helps students understand and improve their career readiness.

- **Job Description Intelligence:** Analyse job descriptions to identify required skills, preferred skills, experience expectations, and eligibility criteria.
- **Profile Builder:** Create a structured professional profile covering education, skills, projects, internships, certifications, achievements, and career preferences.
- **Resume Intelligence:** Upload PDF, DOCX, or TXT resumes and evaluate resume readiness across multiple dimensions.
- **Skills Assessment:** Verify technical knowledge and evaluate proficiency through structured assessments.
- **Opportunity Unlock Radar:** Discover relevant opportunities through competency-based matching, including:
  - Direct Match
  - Hidden Opportunities
  - Almost Eligible

### 🏢 2. Company Intelligence Portal

A dedicated company research and recruitment intelligence experience.

- Explore structured company profiles.
- Access detailed company intelligence dossiers with 22 information sections.
- Understand technical competency expectations.
- Explore Bloom-based cognitive proficiency matrices.
- Navigate 10-level technical competency roadmaps.
- Examine company-specific skill and role expectations.

### 🤖 3. AI-Powered Intelligence

MeritRadar integrates Google Gemini to support intelligent job description analysis and resume evaluation through its backend API.

The goal is to turn unstructured career information into understandable, actionable insights.

### 🔍 4. Smarter Skill-to-Opportunity Matching

MeritRadar goes beyond simple keyword matching by considering profile skills, job requirements, competency benchmarks, and readiness signals to help surface relevant opportunities.

---

## 🧭 How MeritRadar Works

```text
           STUDENT JOURNEY

        Create Your Profile
                |
                v
       Analyse a Job Description
                |
                v
       Identify Required Skills
                |
                v
        Assess Your Readiness
                |
                v
       Discover Skill Gaps
                |
                v
        Unlock Opportunities


          COMPANY JOURNEY

        Explore Companies
                |
                v
       View Company Intelligence
                |
                v
      Understand Skill Expectations
                |
                v
       Explore Competency Levels
```

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript |
| Styling | Tailwind CSS |
| UI & Animations | Motion, Lucide React |
| Routing | React Router |
| Backend | Node.js, Express |
| AI Integration | Google Gemini API |
| Database | Supabase, PostgreSQL |
| Data Fetching | TanStack React Query |
| Charts | Recharts |
| Testing | Vitest |

---

## 🏗️ Project Architecture

```text
MeritRadar/
│
├── components/
│   ├── core/
│   └── motion-primitives/
│
├── public/
│   └── assets/
│
├── server/
│   ├── createApp.ts
│   └── geminiService.ts
│
├── src/
│   ├── components/
│   │   ├── candidate/
│   │   ├── landing/
│   │   └── ui/
│   │
│   ├── context/
│   ├── data/
│   ├── lib/
│   ├── pages/
│   │   ├── candidate/
│   │   └── ...
│   ├── test/
│   └── types/
│
├── supabase/
│   └── migrations/
│
├── server.ts
├── package.json
├── vite.config.ts
└── README.md
```

---

## ⚙️ Getting Started

Follow these steps to run MeritRadar locally.

### Prerequisites

- Node.js (LTS recommended)
- npm
- Git
- Supabase project (for database-backed functionality)
- Google Gemini API key (for AI-powered backend functionality)

### 1. Clone the Repository

```bash
git clone https://github.com/divyansh805/MeritRadar.git
```

### 2. Navigate to the Project

```bash
cd MeritRadar
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the root directory using `.env.example` as a reference.

```env
GEMINI_API_KEY=your_gemini_api_key

VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key

# Optional
VITE_CONTACT_EMAIL=your_contact_email
```

**Important:** Never expose private API keys, Supabase secret keys, or service-role credentials in frontend code or public repositories.

### 5. Start the Development Server

```bash
npm run dev
```

The application will start on:

```text
http://localhost:3000
```

---

## 🔐 Backend API

MeritRadar includes an Express backend for AI-powered operations.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Check backend and AI configuration |
| POST | `/api/jd/analyze` | Analyse job description text |
| POST | `/api/resume/test` | Evaluate resume content |

### Security & Reliability

The backend includes:

- AI endpoint rate limiting.
- Input validation and sanitisation.
- Maximum AI text input length of 50,000 characters.
- JSON request body size limit of 2 MB.
- Structured error responses.
- Health and AI configuration checks.

AI analysis endpoints are rate-limited to 10 requests per minute per IP address.

---

## 🧪 Testing & Quality

MeritRadar includes a Vitest-based testing suite covering important application workflows and functionality.

Run the available checks:

```bash
# Run tests
npm run test

# TypeScript validation
npm run lint

# Production frontend build
npm run build
```

---

## 🔒 Authentication & Data

- Student demo authentication currently uses local browser storage.
- Company authentication is integrated with the configured authentication provider.
- Supabase provides database connectivity for supported platform functionality.
- Database access is governed by Supabase Row Level Security policies.

**Note:** Browser-local student demo authentication is intended for demonstration purposes and should not be treated as production-grade authentication.

---

## 🎯 What Makes MeritRadar Different?

| Traditional Job Platforms | MeritRadar |
|---|---|
| Focus on job listings | Focus on career intelligence |
| Basic keyword matching | Competency-oriented matching |
| Limited skill-gap visibility | Structured skill assessment |
| Job discovery first | Readiness and opportunity discovery |
| Company information scattered | Organised company intelligence |

MeritRadar aims to help students answer three important questions:

1. What do companies actually expect from me?
2. How ready am I for the opportunities I want?
3. What can I improve to unlock more opportunities?

---

## 🔮 Future Scope

MeritRadar can evolve further with:

- Advanced personalised career recommendations.
- Deeper company and role intelligence.
- Improved student progress tracking.
- More detailed competency benchmarking.
- Expanded industry and opportunity datasets.

---

## 👨‍💻 Project

**MeritRadar — Your Potential. Your Opportunities.**

Built with a vision to make career intelligence more accessible and actionable for students.

<p align="center">
  <strong>Understand Your Skills. Discover Your Potential. Unlock Your Opportunities.</strong>
</p>

<p align="center">
  ⭐ If you find MeritRadar interesting, consider giving this repository a star!
</p>
