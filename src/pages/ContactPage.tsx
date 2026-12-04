import React from "react";
import { Mail, ArrowUpRight } from "lucide-react";
import { MeritRadarLogo } from "@/src/components/MeritRadarLogo";
import { BackToHomeButton } from "@/src/components/ui/BackToHomeButton";
import { ThemeToggle } from "@/src/components/ui/ThemeToggle";
import { getContactConfig } from "@/src/config/contactConfig";

export const ContactPage: React.FC = () => {
  const contact = getContactConfig();

  return (
    <div className="min-h-screen bg-[#fafaf8] dark:bg-[#0B1220] text-[#0F172A] dark:text-slate-100 flex flex-col font-body transition-colors">
      <header className="bg-white dark:bg-[#0F172A] border-b border-slate-200/90 dark:border-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BackToHomeButton />
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
              |
            </span>
            <MeritRadarLogo size="sm" />
          </div>
          <ThemeToggle compact />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-16 sm:py-24">
        <div className="w-full max-w-2xl space-y-8">
          <div className="space-y-3">
            <div className="text-[13px] font-semibold text-[#0f766e] dark:text-teal-400">
              MeritRadar Support
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-white font-heading tracking-tight">
              Contact Us
            </h1>
            <p className="text-[15px] sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Have a question about MeritRadar, student tools, or company competency profiles? Reach out directly by email.
            </p>
          </div>

          <section
            aria-labelledby="contact-email-heading"
            className="bg-white dark:bg-[#0F172A] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-8 sm:p-10 shadow-2xs space-y-5"
          >
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200/80 dark:border-teal-800/70 text-[#0f766e] dark:text-teal-300 flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </div>

              <div className="space-y-2 min-w-0">
                <h2
                  id="contact-email-heading"
                  className="text-lg font-bold text-[#0F172A] dark:text-white font-heading"
                >
                  {contact.label}
                </h2>
                <div>
                  <a
                    href={contact.mailtoHref}
                    className="inline-flex items-center gap-2 text-base sm:text-lg font-semibold text-[#0f766e] dark:text-teal-400 hover:text-teal-800 dark:hover:text-teal-300 underline underline-offset-4 decoration-teal-600/40 hover:decoration-teal-700 transition-colors break-all"
                  >
                    <span>{contact.email}</span>
                    <ArrowUpRight className="w-4 h-4 shrink-0" />
                  </a>
                </div>
                {!contact.isConfigured && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed pt-1">
                    Configurable placeholder address — set{" "}
                    <code className="font-mono text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                      VITE_CONTACT_EMAIL
                    </code>{" "}
                    in your environment to display your active contact email.
                  </p>
                )}
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
