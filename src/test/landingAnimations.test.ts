import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@/src/context/ThemeContext";
import { TooltipProvider } from "@/src/components/ui/tooltip";
import { AuthProvider } from "@/src/context/AuthContext";
import { CompanyProvider } from "@/src/context/CompanyContext";
import { CandidateProvider } from "@/src/context/CandidateContext";
import { LandingPage } from "@/src/pages/LandingPage";
import { MERITRADAR_FAQS } from "@/src/components/landing/FaqAccordion";
import { HERO_TYPEWRITER_PHRASES } from "../components/landing/HeroTypewriter";

describe("MeritRadar Refined Landing Page, FAQ, Footer & Dock Navigation", () => {
  it("exports all 4 required rotating hero typewriter phrases leading with Your Potential Deserves the Right Opportunities", () => {
    expect(HERO_TYPEWRITER_PHRASES).toEqual([
      "Your Potential Deserves the Right Opportunities.",
      "Turn Your Skills Into Career Opportunities.",
      "Discover Opportunities Beyond One Job.",
      "Know Where Your Resume Stands."
    ]);
  });

  it("replaces Open Opportunities with Explore the Platform, adds FAQs to desktop & mobile navbar, places 8-item FAQ before 4-column Footer, and fixes Dock hover mechanics", () => {
    const landingSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/pages/LandingPage.tsx"),
      "utf-8"
    );
    const indexCssSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/index.css"),
      "utf-8"
    );
    const heroMockupSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/landing/HeroProductMockup.tsx"),
      "utf-8"
    );
    const howItWorksSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/landing/HowItWorksTimeline.tsx"),
      "utf-8"
    );
    const comparisonSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/landing/ComparisonSection.tsx"),
      "utf-8"
    );
    const showcasesSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/landing/ProductShowcases.tsx"),
      "utf-8"
    );
    const dataSourcesSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/landing/DataSourcesTransparency.tsx"),
      "utf-8"
    );
    const primitivesSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/landing/SurakshaMotionPrimitives.tsx"),
      "utf-8"
    );
    const dockSrc = fs.readFileSync(
      path.resolve(process.cwd(), "components/motion-primitives/dock.tsx"),
      "utf-8"
    );
    const faqSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/landing/FaqAccordion.tsx"),
      "utf-8"
    );

    // Hero CTA replaced & Live Demo preserved
    expect(landingSrc).toContain("Getting Started");
    expect(landingSrc).not.toContain("Explore the Platform");
    expect(landingSrc).not.toContain("Open Opportunities");
    expect(landingSrc).toContain("Watch Live Demo");
    expect(landingSrc).toContain("/candidate/dashboard?demo=aarav");

    // Navbar desktop + mobile items including FAQs smooth scroll
    expect(landingSrc).toContain("How It Works");
    expect(landingSrc).toContain("Platform");
    expect(landingSrc).toContain("FAQs");
    expect(landingSrc).toContain("Get Started");
    expect(landingSrc).toContain('handleAnchorClick(e, "faqs")');
    expect(landingSrc).toContain('aria-label="Primary landing navigation"');
    expect(landingSrc).toContain('aria-label="Mobile landing navigation"');

    // FAQ placed immediately before footer
    const faqPos = landingSrc.indexOf("<FaqAccordion />");
    const footerPos = landingSrc.indexOf("<footer");
    expect(faqPos).toBeGreaterThan(-1);
    expect(footerPos).toBeGreaterThan(faqPos);

    // All 8 exact FAQ questions & heading/subtitle
    expect(faqSrc).toContain('id="faqs"');
    expect(faqSrc).toContain("Frequently Asked Questions");
    expect(faqSrc).toContain(
      "Everything you need to know about MeritRadar and how it helps you discover your career opportunities."
    );
    expect(MERITRADAR_FAQS).toHaveLength(8);
    expect(MERITRADAR_FAQS.map((q) => q.question)).toEqual([
      "What is MeritRadar?",
      "How does MeritRadar match me with job opportunities?",
      "Do I need to upload my resume?",
      "What is Job Description Analysis?",
      "What is Opportunity Unlock Radar?",
      "What is Skills Assessment?",
      "Can companies use MeritRadar?",
      "Does MeritRadar guarantee placement?"
    ]);

    // Premium Footer columns, links, and bottom bar
    expect(landingSrc).toContain("Your Potential. Your Opportunities.");
    expect(landingSrc).toContain(
      "Helping students understand their potential, strengthen their skills and discover opportunities that move their careers forward."
    );
    expect(landingSrc).toContain('to="/candidate/jd"');
    expect(landingSrc).toContain('to="/candidate/jd?view=radar"');
    expect(landingSrc).toContain('to="/candidate/profile-builder"');
    expect(landingSrc).toContain('to="/candidate/skills-assessment"');
    expect(landingSrc).toContain('to="/candidate/profile-builder?mode=testing"');
    expect(landingSrc).toContain("Student Workspace");
    expect(landingSrc).toContain('to="/company/login"');
    expect(landingSrc).toContain('to="/privacy"');
    expect(landingSrc).toContain('to="/terms"');
    expect(landingSrc).toContain('to="/contact"');
    expect(landingSrc).toContain("Terms of Service");
    expect(landingSrc).toContain("© 2026 MeritRadar. All rights reserved.");
    expect(landingSrc).toContain("Built to help potential meet opportunity.");

    // Dock root-cause fixes: clientX instead of pageX, overflow-visible (no overflow-x-auto clipping),
    // stationary slotRef bounds, native <button>, pointerType touch safety, and accessible reduced-motion support
    expect(dockSrc).toContain("e.clientX");
    expect(dockSrc).not.toContain("pageX");
    expect(dockSrc).not.toContain("overflow-x-auto");
    expect(dockSrc).toContain("overflow-visible");
    expect(dockSrc).toContain("slotRef.current?.getBoundingClientRect()");
    expect(dockSrc).toContain("e.pointerType === 'touch'");
    expect(dockSrc).toContain("<motion.button");
    expect(dockSrc).toContain("pointer-events-none");
    expect(primitivesSrc).not.toContain("if (shouldReduceMotion) {\n    return null;");
    expect(primitivesSrc).not.toContain("transition-all");
    expect(primitivesSrc).not.toContain("hover:-translate-y-0.5");

    // Dock navigation labels cover refined landing nav + portals
    for (const label of [
      "How It Works",
      "Platform",
      "FAQs",
      "Student Workspace",
      "Company Portal"
    ]) {
      expect(primitivesSrc).toContain(label);
    }

    // Preserved sections & visuals
    expect(heroMockupSrc).toContain("max-w-[650px]");
    expect(indexCssSrc).toContain(".how-it-works-bubble-card");
    expect(indexCssSrc).toContain("scale(22)");
    expect(howItWorksSrc).toContain("useState<WorkspaceModule[\"id\"] | null>(null)");
    expect(comparisonSrc).toContain("The Difference");
    expect(showcasesSrc).toContain("See MeritRadar in action.");
    expect(dataSourcesSrc).not.toContain("company_json");
    expect(dataSourcesSrc).not.toContain("company_skill_levels");

    const contactSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/pages/ContactPage.tsx"),
      "utf-8"
    );
    expect(contactSrc).toContain("Contact Us");
    expect(contactSrc).toContain("contact.mailtoHref");
  });

  it("renders full LandingPage markup with FAQ accordion, Footer, and interactive Dock toolbar cleanly in light and dark themes", () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } }
    });

    const el = React.createElement;
    const renderLandingTree = () =>
      renderToStaticMarkup(
        el(
          QueryClientProvider,
          { client: queryClient },
          el(
            ThemeProvider,
            null,
            el(
              TooltipProvider,
              null,
              el(
                AuthProvider,
                null,
                el(
                  CompanyProvider,
                  null,
                  el(
                    CandidateProvider,
                    null,
                    el(MemoryRouter, { initialEntries: ["/"] }, el(LandingPage))
                  )
                )
              )
            )
          )
        )
      );

    const html = renderLandingTree();

    expect(html).toContain("Getting Started");
    expect(html).not.toContain("Explore the Platform");
    expect(html).not.toContain("Open Opportunities");
    expect(html).toContain("Frequently Asked Questions");
    for (const faq of MERITRADAR_FAQS) {
      expect(html).toContain(faq.question);
    }
    expect(html).toContain("© 2026 MeritRadar. All rights reserved.");
    expect(html).toContain("Built to help potential meet opportunity.");
    expect(html).toContain('role="toolbar"');
    expect(html).toContain('aria-label="How It Works"');
    expect(html).toContain('aria-label="Platform"');
    expect(html).toContain('aria-label="FAQs"');
    expect(html).toContain('aria-label="Student Workspace"');
    expect(html).toContain('aria-label="Company Portal"');
    expect(html).toContain('data-active="true"');
    expect(html).toContain("dark:bg-[#0B1220]");
    expect(html).toContain("dark:bg-slate-900");
  });

  it("provides a configurable contact email fallback without inventing a real address", async () => {
    const { getContactConfig, PLACEHOLDER_CONTACT_EMAIL } = await import("../config/contactConfig");
    const cfg = getContactConfig();
    expect(cfg.label).toBe("Email Us");
    expect(cfg.mailtoHref).toBe(`mailto:${cfg.email}`);
    expect(cfg.email).toBe(PLACEHOLDER_CONTACT_EMAIL);
    expect(cfg.isConfigured).toBe(false);
    expect(cfg.integrations.googleSheetsSyncEnabled).toBe(false);
  });
});
