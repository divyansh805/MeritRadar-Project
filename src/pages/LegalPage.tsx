import React from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, FileText, ArrowRight } from "lucide-react";
import { MeritRadarLogo } from "@/src/components/MeritRadarLogo";
import { BackToHomeButton } from "@/src/components/ui/BackToHomeButton";
import { ThemeToggle } from "@/src/components/ui/ThemeToggle";

interface LegalPageProps {
  mode: "privacy" | "terms";
}

export const LegalPage: React.FC<LegalPageProps> = ({ mode }) => {
  const isPrivacy = mode === "privacy";

  return (
    <div className="min-h-screen bg-[#fafaf8] dark:bg-[#0B1220] text-slate-900 dark:text-slate-100 flex flex-col font-body transition-colors">
      <header className="bg-white dark:bg-[#0F172A] border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BackToHomeButton />
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">|</span>
            <MeritRadarLogo size="sm" />
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle compact />
            <Link
              to="/candidate/dashboard"
              className="text-xs sm:text-sm font-semibold text-blue-600 dark:text-teal-400 hover:text-blue-700 dark:hover:text-teal-300 inline-flex items-center gap-1"
            >
              <span>Open Workspace</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700 dark:text-teal-400">
            {isPrivacy ? <ShieldCheck className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
            <span>MeritRadar Documentation</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white font-heading tracking-tight">
            {isPrivacy ? "Privacy Policy" : "Terms of Use"}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Transparent summary of how MeritRadar handles student profiles, resumes, and company intelligence data.
          </p>
        </div>

        {isPrivacy ? (
          <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
            <section className="space-y-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white font-heading">
                1. Student Profile &amp; Resume Data
              </h2>
              <p>
                Student profiles, pasted job descriptions, parsed resume fields, and saved match reports created inside the Student Workspace are stored locally in your browser&apos;s storage so you can revisit and edit them without creating an account. Optional email addresses entered on the Student entry page are used strictly to label your local reports.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white font-heading">
                2. Company Benchmark Queries
              </h2>
              <p>
                Opportunity discovery and company benchmark exploration read structured corporate competency records from MeritRadar&apos;s connected Supabase database. Recruiter sign-in sessions are managed via Supabase Authentication.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white font-heading">
                3. No Hidden Data Fabrication
              </h2>
              <p>
                MeritRadar extracts resume and job description details strictly from the content you provide and flags missing fields transparently rather than inventing qualifications or work history.
              </p>
            </section>
          </div>
        ) : (
          <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
            <section className="space-y-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white font-heading">
                1. Informational Career Intelligence
              </h2>
              <p>
                MeritRadar provides structured job description analysis, skill-gap diagnostics, resume readiness scoring, and company competency matching for educational and career planning purposes.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white font-heading">
                2. Distinction Between Skill Matches and Active Vacancies
              </h2>
              <p>
                Results surfaced by the Opportunity Unlock Radar represent skill compatibility against structured company benchmark profiles. They do not constitute confirmed active job openings, job offers, or guaranteed placement outcomes unless an explicit application URL is provided by an organization.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white font-heading">
                3. External Company Websites
              </h2>
              <p>
                Official company links listed in the Data Sources section and directory navigate to external corporate websites governed by their respective organizations&apos; policies.
              </p>
            </section>
          </div>
        )}
      </main>
    </div>
  );
};
