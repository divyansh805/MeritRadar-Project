# MeritRadar — Your Potential. Your Opportunities.

MeritRadar is an AI-powered career intelligence platform connecting education, skills, assessments, student profiles, and employment opportunities.

---

## 1. Platform Modules

- **Student Career Workspace (`/candidate/*`)**:
  - **Job Intelligence**: Extracts required vs. preferred skills, experience expectations, and eligibility criteria from job descriptions.
  - **Opportunity Unlock Radar**: Scans structured company competency benchmarks to surface **Direct Match**, **Hidden Opportunities**, and **Almost Eligible** roles.
  - **Profile Builder & Resume Intelligence**: Upload PDF/DOCX/TXT resumes or build a 6-step structured profile, plus 7-dimension resume readiness evaluation.
  - **Skills Assessment**: Unified knowledge verification for both profile skills and target job readiness.
- **Company Recruitment Portal (`/companies`, `/company/*`)**:
  - Browse company profiles, 22-section intelligence dossiers, Bloom cognitive proficiency matrices, and 10-level technical competency roadmaps.

---

## 2. Supabase & Environment Setup

MeritRadar connects to Supabase via `@supabase/supabase-js` and React Query hooks (`useCompanies`, `useCompanyProfile`, `useCompanySkills`, `useCompanyRadarDataset` in `src/lib/companyApi.ts`).

Configure `.env` using `.env.example`:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Optional server-side AI parsing uses `GEMINI_API_KEY` via Express (`/api/*` in `server.ts`).

---

## 3. Running & Testing

```bash
npm install
npm run dev      # Start full-stack Vite + Express server on port 3000
npm run build    # Production Vite build
npm run lint     # TypeScript type check
npm run test     # Run Vitest unit tests
```
