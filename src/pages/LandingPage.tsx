import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Play,
  Workflow,
  Building2,
  Layers,
  HelpCircle
} from "lucide-react";
import {
  motion,
  useScroll,
  useMotionValueEvent,
  useReducedMotion
} from "motion/react";
import { useCompanies } from "@/src/lib/companyApi";
import { MeritRadarLogo } from "@/src/components/MeritRadarLogo";
import {
  ScrollReveal,
  SectionDividerReveal
} from "@/src/components/ui/MotionPrimitives";
import { HeroTypewriter } from "@/src/components/landing/HeroTypewriter";
import { HeroProductMockup } from "@/src/components/landing/HeroProductMockup";
import { HowItWorksTimeline } from "@/src/components/landing/HowItWorksTimeline";
import { ComparisonSection } from "@/src/components/landing/ComparisonSection";
import {
  CareerIntelligenceShowcase,
  ShowcaseUnlockRadar
} from "@/src/components/landing/ProductShowcases";
import { DataSourcesTransparency } from "@/src/components/landing/DataSourcesTransparency";
import { FaqAccordion } from "@/src/components/landing/FaqAccordion";
import { MeritRadarFloatingDock } from "@/src/components/landing/SurakshaMotionPrimitives";
import { ThemeToggle } from "@/src/components/ui/ThemeToggle";
import { ScrollProgress } from "@/components/motion-primitives/scroll-progress";
import { useCandidate } from "@/src/context/CandidateContext";

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { isDemoMode, exitDemoMode } = useCandidate();
  const shouldReduceMotion = useReducedMotion();
  const {
    data: companies = [],
    isLoading: isCompaniesLoading,
    isError: isCompaniesError,
    error: companiesError,
    refetch: refetchCompanies
  } = useCompanies();
  const { scrollY } = useScroll();
  const [isScrolled, setIsScrolled] = useState(false);

  useMotionValueEvent(scrollY, "change", (latest) => {
    const next = latest > 18;
    if (next !== isScrolled) {
      setIsScrolled(next);
    }
  });

  const companiesCount = companies.length;

  const scrollToSection = (sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleAnchorClick = (
    e: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>,
    sectionId: string
  ) => {
    e.preventDefault();
    scrollToSection(sectionId);
  };

  const clearDemoIfActive = () => {
    if (isDemoMode) {
      exitDemoMode(true);
    }
  };

  const handleOpenStudentAuth = () => {
    clearDemoIfActive();
    navigate("/get-started");
  };

  return (
    <div
      id="home"
      className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1220] text-[#0F172A] dark:text-slate-100 flex flex-col font-body overflow-x-hidden transition-colors duration-200"
    >
      {/* Scroll Progress Indicator */}
      <ScrollProgress className="fixed top-0 left-0 right-0 z-50 h-[3px] bg-gradient-to-r from-[#0F172A] via-teal-600 to-blue-600 dark:from-teal-400 dark:via-blue-500 dark:to-violet-500" />

      {/* Sticky Compact Navbar */}
      <header
        className={`sticky top-0 z-40 transition-all duration-300 border-b ${
          isScrolled
            ? "bg-white/95 dark:bg-[#0B1220]/95 backdrop-blur-md border-slate-200/90 dark:border-slate-800/90 shadow-xs"
            : "bg-white/90 dark:bg-[#0B1220]/90 backdrop-blur-xs border-slate-200/70 dark:border-slate-800/70"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0">
            <MeritRadarLogo size="md" />
          </Link>

          <div className="flex items-center gap-2.5 sm:gap-4">
            <nav
              aria-label="Primary landing navigation"
              className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              <a
                href="#how-it-works"
                onClick={(e) => handleAnchorClick(e, "how-it-works")}
                className="group inline-flex items-center gap-1.5 py-1.5 text-[#0F172A] dark:text-slate-100 hover:text-[#0f766e] dark:hover:text-teal-400 transition-colors whitespace-nowrap relative"
              >
                <Workflow className="w-4 h-4 text-[#0f766e] dark:text-teal-400 shrink-0" />
                <span>How It Works</span>
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#0f766e] dark:bg-teal-400 scale-x-0 group-hover:scale-x-100 transition-transform duration-200 origin-left rounded-full"
                />
              </a>

              <a
                href="#career-intelligence"
                onClick={(e) => handleAnchorClick(e, "career-intelligence")}
                className="group inline-flex items-center gap-1.5 py-1.5 text-[#0F172A] dark:text-slate-100 hover:text-[#0f766e] dark:hover:text-teal-400 transition-colors whitespace-nowrap relative"
              >
                <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400 group-hover:text-[#0f766e] dark:group-hover:text-teal-400 transition-colors shrink-0" />
                <span>Platform</span>
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#0f766e] dark:bg-teal-400 scale-x-0 group-hover:scale-x-100 transition-transform duration-200 origin-left rounded-full"
                />
              </a>

              <a
                href="#faqs"
                onClick={(e) => handleAnchorClick(e, "faqs")}
                className="group inline-flex items-center gap-1.5 py-1.5 text-[#0F172A] dark:text-slate-100 hover:text-[#0f766e] dark:hover:text-teal-400 transition-colors whitespace-nowrap relative"
              >
                <HelpCircle className="w-4 h-4 text-violet-600 dark:text-violet-400 group-hover:text-[#0f766e] dark:group-hover:text-teal-400 transition-colors shrink-0" />
                <span>FAQs</span>
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#0f766e] dark:bg-teal-400 scale-x-0 group-hover:scale-x-100 transition-transform duration-200 origin-left rounded-full"
                />
              </a>

              <Link
                to="/company/login"
                className="group inline-flex items-center gap-1.5 py-1.5 text-slate-600 dark:text-slate-300 hover:text-[#0f766e] dark:hover:text-teal-400 transition-colors whitespace-nowrap relative"
              >
                <Building2 className="w-4 h-4 text-slate-500 dark:text-slate-400 group-hover:text-[#0f766e] dark:group-hover:text-teal-400 transition-colors shrink-0" />
                <span>Company Portal</span>
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#0f766e] dark:bg-teal-400 scale-x-0 group-hover:scale-x-100 transition-transform duration-200 origin-left rounded-full"
                />
              </Link>

              <Link
                to="/get-started"
                onClick={clearDemoIfActive}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0F172A] hover:bg-[#0f766e] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-xl transition-colors duration-200 whitespace-nowrap shrink-0 shadow-xs"
              >
                <span>Get Started</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </Link>
            </nav>

            <Link
              to="/company/login"
              className="md:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#0f766e] hover:text-[#0f766e] dark:hover:text-teal-400 whitespace-nowrap shrink-0 transition-colors"
            >
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              <span>Company Portal</span>
            </Link>

            <ThemeToggle compact />
          </div>
        </div>

        {/* Mobile Quick Navigation Strip */}
        <nav
          aria-label="Mobile landing navigation"
          className="md:hidden border-t border-slate-100 dark:border-slate-800 px-3 py-2 flex items-center justify-between gap-2 text-[12.5px] font-medium text-slate-700 dark:text-slate-200 bg-white/95 dark:bg-[#0B1220]/95 overflow-x-auto scrollbar-none"
        >
          <a
            href="#how-it-works"
            onClick={(e) => handleAnchorClick(e, "how-it-works")}
            className="inline-flex items-center gap-1 text-[#0F172A] dark:text-slate-100 hover:text-[#0f766e] dark:hover:text-teal-400 py-1 whitespace-nowrap shrink-0"
          >
            <span>How It Works</span>
          </a>
          <a
            href="#career-intelligence"
            onClick={(e) => handleAnchorClick(e, "career-intelligence")}
            className="inline-flex items-center gap-1 text-[#0F172A] dark:text-slate-100 hover:text-[#0f766e] dark:hover:text-teal-400 py-1 whitespace-nowrap shrink-0"
          >
            <span>Platform</span>
          </a>
          <a
            href="#faqs"
            onClick={(e) => handleAnchorClick(e, "faqs")}
            className="inline-flex items-center gap-1 text-[#0F172A] dark:text-slate-100 hover:text-[#0f766e] dark:hover:text-teal-400 py-1 whitespace-nowrap shrink-0"
          >
            <span>FAQs</span>
          </a>
          <Link
            to="/get-started"
            onClick={clearDemoIfActive}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F172A] hover:bg-[#0f766e] dark:bg-teal-600 dark:hover:bg-teal-500 text-white font-semibold whitespace-nowrap shrink-0 transition-colors"
          >
            <span>Get Started</span>
            <ArrowRight className="w-3 h-3 shrink-0" />
          </Link>
        </nav>
      </header>

      {/* Hero Section — Balanced 42% Text / 58% Compact Product Visual */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-[#F8FAFC] dark:from-[#0B1220] dark:via-[#0F172A] dark:to-[#0B1220] border-b border-slate-200/80 dark:border-slate-800">
        {/* Subtle Ambient Background Highlights */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-teal-500/7 dark:bg-teal-500/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-12 right-0 w-[28rem] h-[28rem] rounded-full bg-blue-500/6 dark:bg-blue-500/10 blur-3xl"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-7 sm:pt-9 lg:pt-11 pb-14 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Column (~42% width) */}
            <div className="lg:col-span-5 space-y-5">
              <motion.div
                initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="text-[13px] font-semibold text-teal-700 dark:text-teal-400"
              >
                MeritRadar · Your Potential. Your Opportunities.
              </motion.div>

              <HeroTypewriter />

              <motion.p
                initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.36, delay: 0.06 }}
                className="text-[16px] sm:text-[17px] lg:text-[18px] text-slate-600 dark:text-slate-300 leading-relaxed"
              >
                From understanding your{" "}
                <span className="text-blue-700 dark:text-blue-400 font-semibold">skills</span> to discovering the right{" "}
                <span className="text-[#0f766e] dark:text-teal-400 font-semibold">career opportunities</span>, MeritRadar helps you turn your potential into progress.
              </motion.p>

              <motion.div
                initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.36, delay: 0.12 }}
                className="flex flex-wrap items-center gap-3 pt-1"
              >
                <button
                  type="button"
                  onClick={handleOpenStudentAuth}
                  className="px-5 py-3 bg-[#0F172A] hover:bg-[#0f766e] dark:bg-teal-600 dark:hover:bg-teal-500 text-white rounded-xl text-sm sm:text-[15px] font-semibold inline-flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shadow-xs hover:-translate-y-0.5"
                >
                  <span>Getting Started</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={(e) => handleAnchorClick(e, "how-it-works")}
                  className="px-5 py-3 bg-white dark:bg-slate-900 hover:bg-teal-50/70 dark:hover:bg-slate-800 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 hover:border-[#0f766e] dark:hover:border-teal-500 rounded-xl text-sm sm:text-[15px] font-semibold inline-flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap"
                >
                  <span>Explore How It Works</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate("/candidate/dashboard?demo=aarav")}
                  className="px-3 py-2 text-sm font-semibold text-[#0f766e] dark:text-teal-400 hover:text-teal-800 dark:hover:text-teal-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Watch Live Demo</span>
                </button>
              </motion.div>

              <div className="pt-3.5 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] sm:text-sm text-slate-600 dark:text-slate-300">
                <span className="text-blue-700 dark:text-blue-400 font-semibold">Skill intelligence</span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                <span>
                  {companiesCount > 0 ? (
                    <>
                      <strong className="font-bold text-[#0F172A] dark:text-white tabular-nums">
                        {companiesCount}
                      </strong>{" "}
                      company profiles
                    </>
                  ) : (
                    "Company skill benchmarks"
                  )}
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                <span className="text-[#0f766e] dark:text-teal-400 font-semibold">Resume readiness</span>
              </div>
            </div>

            {/* Right Column (~58% width, compact 4-stage product preview) */}
            <motion.div
              initial={
                shouldReduceMotion
                  ? { opacity: 1 }
                  : { opacity: 0, scale: 0.98, y: 10 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-7"
            >
              <HeroProductMockup />
            </motion.div>
          </div>
        </div>
      </section>

      {/* How MeritRadar Works — Expanding Bubble Interactive Cards */}
      <section
        id="how-it-works"
        className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 w-full space-y-9"
      >
        <ScrollReveal className="max-w-2xl space-y-2.5">
          <div className="text-[13px] font-semibold text-[#0f766e] dark:text-teal-400">
            Interactive Workspace
          </div>
          <h2 className="text-[28px] sm:text-[32px] lg:text-[34px] font-bold text-[#0F172A] dark:text-white tracking-tight leading-tight font-heading">
            How <span className="text-[#0f766e] dark:text-teal-400">MeritRadar</span> Works
          </h2>
          <p className="text-[16px] sm:text-[17px] text-slate-600 dark:text-slate-300 leading-relaxed">
            See how MeritRadar turns your career information into actionable opportunities.
          </p>
        </ScrollReveal>

        <HowItWorksTimeline />
      </section>

      {/* The Difference MeritRadar Makes — Without vs. With MeritRadar */}
      <ComparisonSection />

      {/* Combined Feature Section: Career Intelligence — From Job Requirements to Resume Readiness */}
      <CareerIntelligenceShowcase />

      {/* Dedicated Showcase: Opportunity Unlock Radar */}
      <ShowcaseUnlockRadar companiesCount={companiesCount} />

      {/* Simplified Data Sources Section */}
      <section
        id="data-sources"
        className="scroll-mt-20 bg-white dark:bg-[#0F172A] py-16 w-full"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <SectionDividerReveal />

          <ScrollReveal className="max-w-2xl space-y-2.5">
            <div className="text-[13px] font-semibold text-blue-700 dark:text-blue-400">
              Dataset Transparency
            </div>
            <h2 className="text-[28px] sm:text-[32px] lg:text-[34px] font-bold text-[#0F172A] dark:text-white tracking-tight leading-tight font-heading">
              Built on Structured{" "}
              <span className="text-[#0f766e] dark:text-teal-400">Company Intelligence</span>
            </h2>
            <p className="text-[16px] sm:text-[17px] text-slate-600 dark:text-slate-300 leading-relaxed">
              MeritRadar compares your job targets and profile against real connected company skill benchmarks.
            </p>
          </ScrollReveal>

          <DataSourcesTransparency
            companies={companies}
            isLoading={isCompaniesLoading}
            isError={isCompaniesError}
            error={companiesError}
            onRetry={() => refetchCompanies()}
          />
        </div>
      </section>

      {/* Frequently Asked Questions */}
      <FaqAccordion />

      {/* Premium Structured Footer */}
      <footer className="bg-[#0F172A] text-slate-300 border-t border-slate-800 mt-auto">
        <ScrollReveal className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-24 space-y-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
            {/* Brand Column */}
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white/95 rounded-xl px-2.5 py-1.5 inline-flex">
                <MeritRadarLogo size="sm" forceLight />
              </div>
              <div className="text-sm font-semibold text-teal-400">
                Your Potential. Your Opportunities.
              </div>
              <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
                Helping students understand their potential, strengthen their skills and discover opportunities that move their careers forward.
              </p>
            </div>

            {/* Platform Column */}
            <div className="lg:col-span-3 space-y-3">
              <div className="text-xs font-semibold text-white uppercase tracking-wider">
                Platform
              </div>
              <ul className="space-y-2.5 text-sm text-slate-300">
                <li>
                  <a
                    href="#how-it-works"
                    onClick={(e) => handleAnchorClick(e, "how-it-works")}
                    className="hover:text-teal-300 transition-colors"
                  >
                    How It Works
                  </a>
                </li>
                <li>
                  <Link to="/candidate/jd" className="hover:text-teal-300 transition-colors">
                    Job Intelligence
                  </Link>
                </li>
                <li>
                  <Link
                    to="/candidate/jd?view=radar"
                    className="hover:text-teal-300 transition-colors"
                  >
                    Opportunity Radar
                  </Link>
                </li>
                <li>
                  <Link
                    to="/candidate/profile-builder"
                    className="hover:text-teal-300 transition-colors"
                  >
                    Profile Builder
                  </Link>
                </li>
                <li>
                  <Link
                    to="/candidate/skills-assessment"
                    className="hover:text-teal-300 transition-colors"
                  >
                    Skills Assessment
                  </Link>
                </li>
                <li>
                  <Link
                    to="/candidate/profile-builder?mode=testing"
                    className="hover:text-teal-300 transition-colors"
                  >
                    Resume Intelligence
                  </Link>
                </li>
              </ul>
            </div>

            {/* Explore Column */}
            <div className="lg:col-span-3 space-y-3">
              <div className="text-xs font-semibold text-white uppercase tracking-wider">
                Explore
              </div>
              <ul className="space-y-2.5 text-sm text-slate-300">
                <li>
                  <Link
                    to="/candidate/dashboard"
                    onClick={clearDemoIfActive}
                    className="hover:text-teal-300 transition-colors"
                  >
                    Student Workspace
                  </Link>
                </li>
                <li>
                  <Link to="/company/login" className="hover:text-teal-300 transition-colors">
                    Company Portal
                  </Link>
                </li>
                <li>
                  <Link
                    to="/candidate/dashboard?demo=aarav"
                    className="hover:text-teal-300 transition-colors"
                  >
                    Live Demo
                  </Link>
                </li>
                <li>
                  <a
                    href="#faqs"
                    onClick={(e) => handleAnchorClick(e, "faqs")}
                    className="hover:text-teal-300 transition-colors"
                  >
                    FAQs
                  </a>
                </li>
              </ul>
            </div>

            {/* Legal / Information Column */}
            <div className="lg:col-span-2 space-y-3">
              <div className="text-xs font-semibold text-white uppercase tracking-wider">
                Legal &amp; Info
              </div>
              <ul className="space-y-2.5 text-sm text-slate-300">
                <li>
                  <Link to="/privacy" className="hover:text-teal-300 transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="hover:text-teal-300 transition-colors">
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-teal-300 transition-colors">
                    Contact
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-800/90 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
            <div>© 2026 MeritRadar. All rights reserved.</div>
            <div className="text-slate-400">Built to help potential meet opportunity.</div>
          </div>
        </ScrollReveal>
      </footer>

      {/* Floating Dock Navigation */}
      <MeritRadarFloatingDock onScrollToSection={scrollToSection} />
    </div>
  );
};
