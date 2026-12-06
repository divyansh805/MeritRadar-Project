<div align="center">

# 🚀 MeritRadar
### Your Potential. Your Opportunities.

<p>
  <strong>AI-Powered Career Intelligence & Opportunity Matching Platform</strong><br/>
  Bridging the gap between student skills and industry expectations.
</p>

<p>
  <a href="https://meritradar-project.onrender.com">
    <img src="https://img.shields.io/badge/LIVE%20DEMO-Explore%20MeritRadar-0F9D8A?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Live Demo"/>
  </a>
  <img src="https://img.shields.io/badge/Frontend-React%20%7C%20TypeScript-3178C6?style=for-the-badge&logo=react&logoColor=white" alt="React and TypeScript"/>
  <img src="https://img.shields.io/badge/Backend-Node.js%20%7C%20Express-43853D?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js and Express"/>
  <img src="https://img.shields.io/badge/AI-Google%20Gemini-4285F4?style=for-the-badge" alt="Google Gemini"/>
  <img src="https://img.shields.io/badge/Database-Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase"/>
</p>

[Live Demo](https://meritradar-project.onrender.com) · [Repository](https://github.com/divyansh805/MeritRadar-Project) · [Report an Issue](https://github.com/divyansh805/MeritRadar-Project/issues)

</div>

---

## 🌟 About MeritRadar

MeritRadar is an AI-powered career intelligence platform designed to help students understand industry expectations, evaluate their skills, identify skill gaps and discover relevant career opportunities.

Traditional job platforms primarily focus on displaying vacancies. MeritRadar takes a different approach by connecting student profiles, resume intelligence, job requirements and skill-based opportunity discovery in one centralized platform.

It transforms career preparation into a more structured, personalized and data-driven experience.

---

## 🖥️ Platform Preview

### 1. MeritRadar Landing Page

<p align="center">
  <img src="assets/meritradar-landing.webp" alt="MeritRadar landing page and AI-powered career intelligence preview" width="100%"/>
</p>

### 2. MeritRadar Workflow & Core Modules

<p align="center">
  <img src="assets/meritradar-workflow.webp" alt="MeritRadar workflow featuring Job Intelligence, Opportunity Unlock Radar, Profile Builder and Resume Intelligence" width="100%"/>
</p>

---

## ✨ Key Features

### 🎯 1. AI-Powered Job Description Analysis
- Analyse job descriptions using AI.
- Extract essential technical skills and qualifications.
- Understand experience and eligibility requirements.
- Identify important competencies expected by employers.

### 🧑‍🎓 2. Intelligent Student Profile Builder
- Create structured professional profiles.
- Add education, skills, projects and experience.
- Build a career profile through manual inputs or resume-based information.

### 📄 3. Resume Intelligence
- Upload and parse PDF resumes.
- Extract relevant candidate information.
- Evaluate resume relevance and quality.
- Identify strengths and areas for improvement.

### 🧠 4. Intelligent Skill Matching
- Compare candidate skills with job requirements.
- Identify matching and missing competencies.
- Understand the alignment between student capabilities and industry expectations.

### 📊 5. Skills Assessment
- Evaluate technical knowledge.
- Identify strengths and improvement areas.
- Gain insights into career readiness.

### 🎯 6. Opportunity Unlock Radar
- Discover relevant career opportunities.
- Identify direct skill matches.
- Explore differently titled roles with similar requirements.
- Highlight opportunities where only a few skills or eligibility requirements may be missing.

### 📈 7. Student Career Workspace
- Access profile information.
- Review career analysis and reports.
- Explore skill-related insights.
- Manage career preparation activities from one place.

### 🏢 8. Company Intelligence Portal
- Dedicated company-facing experience.
- Explore structured company information.
- Access company and talent-related intelligence.

---

## 🔄 How MeritRadar Works

MeritRadar connects the complete student career preparation journey.

```mermaid
flowchart TD
    A([Get Started]) --> B[Create Student Profile]
    B --> C[Upload Resume / Enter Details]
    C --> D[Analyse Job Description]
    D --> E[Extract Required Skills]
    E --> F[Compare Skills with Profile]
    F --> G[Identify Skill Gaps]
    G --> H[Skills Assessment]
    H --> I[Opportunity Unlock Radar]
    I --> J([Discover Relevant Opportunities])

    style A fill:#0f766e,color:#fff
    style J fill:#0f766e,color:#fff
    style F fill:#dbeafe,color:#1e3a8a
    style G fill:#fef3c7,color:#92400e
```

## 🧩 Skill-to-Opportunity Intelligence

The platform connects student competencies with employer expectations to help uncover relevant career paths.

```mermaid
flowchart LR
    A[Student Skills] --> D{MeritRadar Matching Engine}
    B[Job Requirements] --> D
    C[Profile & Eligibility] --> D

    D --> E[Direct Match]
    D --> F[Hidden Opportunities]
    D --> G[Almost Eligible]

    style D fill:#0f766e,color:#fff
    style E fill:#dcfce7,color:#166534
    style F fill:#ede9fe,color:#5b21b6
    style G fill:#ffedd5,color:#9a3412
```

---

## 🏗️ System Architecture

```mermaid
flowchart TB
    U[Students and Companies] --> FE[React + TypeScript Frontend]

    FE <--> DB[(Supabase / PostgreSQL)]
    FE --> BE[Node.js + Express Backend]

    BE --> AI[Google Gemini API]
    BE --> RP[Resume and PDF Processing]

    AI --> BE
    RP --> BE
    BE --> FE

    style FE fill:#dbeafe,color:#1e3a8a
    style BE fill:#ccfbf1,color:#134e4a
    style DB fill:#dcfce7,color:#14532d
    style AI fill:#f3e8ff,color:#581c87
```

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, TypeScript |
| Styling | Tailwind CSS, CSS |
| Backend | Node.js, Express.js |
| Database | Supabase, PostgreSQL |
| AI Integration | Google Gemini API |
| API Development | RESTful APIs |
| Resume Processing | PDF Parsing, Text Extraction |
| Build Tool | Vite |
| Version Control | Git, GitHub |
| Deployment | Render |
| Testing | Vitest |

---

## 💡 What Makes MeritRadar Different?

| Traditional Career Platforms | MeritRadar |
|---|---|
| Focus on job listings | Focus on career intelligence |
| Basic job discovery | AI-powered job description analysis |
| Limited skill insights | Detailed skill gap identification |
| Separate career preparation tools | Centralized career workspace |
| Conventional role matching | Skill-based opportunity discovery |
| Limited student insights | Personalized career-readiness insights |

### Our Core Objective

To bridge the gap between academic skills and industry expectations by transforming resumes, job descriptions and student competencies into meaningful career insights.

---

## 🚀 Getting Started

### Prerequisites
- Node.js
- npm
- Git
- Supabase project credentials
- Google Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/divyansh805/MeritRadar-Project.git
```

### 2. Navigate to the Project

```bash
cd MeritRadar-Project
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the project root and configure the required credentials:

```env
GEMINI_API_KEY=your_gemini_api_key
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Never upload private API keys or secret credentials to a public repository.

### 5. Run the Development Server

```bash
npm run dev
```

### 6. Create a Production Build

```bash
npm run build
```

---

## 🔐 Security & Reliability

- Supabase Row Level Security policies for database access control.
- Backend API-based AI integration.
- Input validation and request handling.
- Environment-based configuration for sensitive credentials.
- Structured separation between frontend and backend functionality.

---

## 🔮 Future Scope

- More personalized career recommendations.
- Expanded company and job-role intelligence.
- Advanced competency benchmarking.
- Improved career progress tracking.
- More detailed industry-specific skill insights.
- Enhanced opportunity recommendation capabilities.

---

## 🎯 Project Impact

MeritRadar aims to make career preparation more accessible and practical by helping students:

- Understand what employers actually expect.
- Evaluate their existing technical competencies.
- Recognize missing skills before applying.
- Discover opportunities beyond conventional job titles.
- Make informed decisions about their career development.

---

## 👨‍💻 Project Information

| Detail | Information |
|---|---|
| **Project Name** | MeritRadar |
| **Project Category** | AI / Career Technology / EdTech |
| **Application Type** | Full-Stack Web Application |
| **Deployment** | Render |
| **Repository** | [MeritRadar-Project](https://github.com/divyansh805/MeritRadar-Project) |
| **Live Application** | [meritradar-project.onrender.com](https://meritradar-project.onrender.com) |

---

<div align="center">

**MERITRADAR**  
*Your Potential. Your Opportunities.*

**Understand Your Skills. Discover Your Potential. Unlock Your Opportunities.**

⭐ If you find this project interesting, consider giving the repository a star!

</div>
