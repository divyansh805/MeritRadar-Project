import {
  CandidateProfile,
  JdResumeComparisonResult,
  ResumeDimensionEvaluation,
  ResumeTestingResult,
  ResumeTestingTargetJd
} from "@/src/types/talentMatch";
import {
  evaluateSkillMatching,
  extractJdSkillsFromText,
  extractResumeFromText,
  normalizeSkillName
} from "@/src/lib/candidateApi";
import { MAX_AI_TEXT_LENGTH } from "@/src/lib/aiClient";

export const RESUME_HONESTY_DISCLAIMER =
  "This evaluation assesses resume structure, clarity, evidence, and role alignment based strictly on the text you provided. High scores never guarantee ATS shortlisting or interview selection, and MeritRadar never fabricates skills or experience.";

/**
 * Serializes a structured CandidateProfile into clean readable resume text so students
 * who built their profile manually can run Resume Testing without re-typing everything.
 */
export function profileToResumeText(candidate: CandidateProfile): string {
  const lines: string[] = [];
  if (candidate.fullName) lines.push(candidate.fullName);
  const contactParts = [candidate.email, candidate.phone, candidate.location].filter(Boolean);
  if (contactParts.length > 0) lines.push(contactParts.join(" | "));
  const links = [candidate.githubUrl, candidate.linkedinUrl, candidate.portfolioUrl].filter(Boolean);
  if (links.length > 0) lines.push(links.join(" | "));

  if (candidate.summaryHeadline) {
    lines.push("", "SUMMARY:", candidate.summaryHeadline);
  }

  if (candidate.education.length > 0) {
    lines.push("", "EDUCATION:");
    candidate.education.forEach((e) => {
      lines.push(
        `${e.institution} — ${e.degree}${e.fieldOfStudy ? ` (${e.fieldOfStudy})` : ""} | ${e.startYear} - ${e.endYear}${e.gradeOrCgpa ? ` | ${e.gradeOrCgpa}` : ""}`
      );
    });
  }

  if (candidate.skills.length > 0) {
    lines.push("", "SKILLS:");
    candidate.skills.forEach((s) => {
      lines.push(`- ${s.skillName} (${s.category}, L${s.proficiencyLevel})${s.evidence ? `: ${s.evidence}` : ""}`);
    });
  }

  if (candidate.internships.length > 0) {
    lines.push("", "EXPERIENCE:");
    candidate.internships.forEach((i) => {
      lines.push(`${i.role} @ ${i.companyName}${i.startDate ? ` (${i.startDate})` : ""}`);
      if (i.summary) lines.push(`- ${i.summary}`);
      if (i.achievements) lines.push(`- ${i.achievements}`);
      if (i.skillsUsed.length > 0) lines.push(`  Technologies: ${i.skillsUsed.join(", ")}`);
    });
  }

  if ((candidate.projects || []).length > 0) {
    lines.push("", "PROJECTS:");
    candidate.projects.forEach((p) => {
      lines.push(`- ${p.projectName}: ${p.description}`);
      if (p.technologiesUsed.length > 0) lines.push(`  Stack: ${p.technologiesUsed.join(", ")}`);
      if (p.resultsOrImpact) lines.push(`  Impact: ${p.resultsOrImpact}`);
    });
  }

  if (candidate.certifications.length > 0) {
    lines.push("", "CERTIFICATIONS:");
    candidate.certifications.forEach((c) => {
      lines.push(`- ${c.title} (${c.issuingOrganization}${c.issueDate ? `, ${c.issueDate}` : ""})`);
    });
  }

  if (candidate.hackathons.length > 0) {
    lines.push("", "ACHIEVEMENTS & HACKATHONS:");
    candidate.hackathons.forEach((h) => {
      lines.push(`- ${h.title}: ${h.achievementOrRank}${h.projectName ? ` (${h.projectName})` : ""}`);
    });
  }

  if (candidate.additionalInfo?.trim()) {
    lines.push("", "ADDITIONAL INFORMATION:", candidate.additionalInfo.trim());
  }

  return lines.join("\n").trim();
}

function scoreToStatus(score: number): "Strong" | "Adequate" | "Needs Improvement" | "Missing" {
  if (score >= 78) return "Strong";
  if (score >= 55) return "Adequate";
  if (score >= 25) return "Needs Improvement";
  return "Missing";
}

/**
 * Deterministic, rule-based 7-dimension Resume Evaluation + optional JD-based Resume Testing.
 * Runs reliably without any AI key and never invents skills, projects, or metrics.
 */
export function evaluateResumeDeterministic(
  resumeText: string,
  targetJd?: ResumeTestingTargetJd | null,
  sourceFileName?: string
): ResumeTestingResult {
  const rawTrimmed = typeof resumeText === "string" ? resumeText.trim() : "";
  const wasTruncated = rawTrimmed.length > MAX_AI_TEXT_LENGTH;
  const trimmed = wasTruncated ? rawTrimmed.slice(0, MAX_AI_TEXT_LENGTH) : rawTrimmed;
  const alphaCount = (trimmed.match(/[A-Za-z]/g) || []).length;

  if (!trimmed || trimmed.length < 20 || alphaCount < 10) {
    const emptyDimensions: ResumeDimensionEvaluation[] = [
      {
        key: "technical_skills",
        label: "Technical Skills",
        score: 0,
        status: "Missing",
        findings: "No readable technical skills detected because resume content is empty or insufficient.",
        suggestions: ["Paste or upload your complete resume including your real languages, frameworks, and tools."]
      },
      {
        key: "soft_skills",
        label: "Soft Skills & Collaboration",
        score: 0,
        status: "Missing",
        findings: "No collaboration or communication evidence found in the provided text.",
        suggestions: ["Include real teamwork, presentation, or agile collaboration examples inside project/experience bullets."]
      },
      {
        key: "projects",
        label: "Projects",
        score: 0,
        status: "Missing",
        findings: "No project entries found in the provided text.",
        suggestions: ["Add 2-3 academic or personal projects with stack and outcomes."]
      },
      {
        key: "experience",
        label: "Internship & Work Experience",
        score: 0,
        status: "Missing",
        findings: "No internship or work experience detected.",
        suggestions: ["Include internships, research assistantships, or open-source work with dates."]
      },
      {
        key: "education",
        label: "Education",
        score: 0,
        status: "Missing",
        findings: "No academic background or degree information found.",
        suggestions: ["Include your college/university, degree, major, and graduation year."]
      },
      {
        key: "structure_readability",
        label: "Resume Structure & Readability",
        score: 0,
        status: "Missing",
        findings: "Resume text is too short or unreadable to evaluate document structure.",
        suggestions: ["Provide complete plain text or upload a text-based PDF/DOCX resume."]
      },
      {
        key: "achievements_impact",
        label: "Achievements & Measurable Impact",
        score: 0,
        status: "Missing",
        findings: "No measurable outcomes or achievements found.",
        suggestions: ["Add verifiable numbers or recognitions where genuinely applicable."]
      }
    ];
    return {
      id: `rtest-empty-${Date.now()}`,
      sourceFileName,
      evaluationMode: "deterministic",
      overallScore: 0,
      scoreExplanation:
        "Resume text is empty or contains insufficient readable content to evaluate.",
      dimensions: emptyDimensions,
      weakSections: emptyDimensions.map((d) => `${d.label} (0/100 — Missing)`),
      missingInformation: ["Complete readable resume content (minimum 30 characters)"],
      improvementSuggestions: [
        "Upload a readable PDF, DOCX, or TXT resume (or paste your full resume text) before testing."
      ],
      bulletRewriteSuggestions: [],
      honestyDisclaimer: RESUME_HONESTY_DISCLAIMER,
      testedAt: new Date().toISOString()
    };
  }

  const parsed = extractResumeFromText(trimmed);
  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  const lineCount = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0).length;

  // 1. Technical Skills
  const techCount = parsed.skills.filter((s) => s.category !== "COMM" && s.category !== "APTI").length;
  const techScore = Math.min(95, techCount === 0 ? 15 : 42 + techCount * 7);

  // 2. Soft Skills & Communication
  const softKeywords = [
    "communication", "presentation", "leadership", "collaboration", "teamwork",
    "agile", "scrum", "stakeholder", "mentoring", "documentation", "cross-functional",
    "problem-solving", "public speaking"
  ];
  const matchedSoft = softKeywords.filter((k) => new RegExp(`\\b${k}\\b`, "i").test(trimmed));
  const softScore = Math.min(92, matchedSoft.length === 0 ? 35 : 52 + matchedSoft.length * 10);

  // 3. Projects
  const projCount = parsed.projects.length;
  const projectsWithTech = parsed.projects.filter((p) => p.technologiesUsed.length > 0).length;
  const projScore =
    projCount === 0 ? 15 : Math.min(95, 45 + projCount * 14 + projectsWithTech * 8);

  // 4. Internship & Work Experience
  const expCount = parsed.internships.length;
  const expWithDetails = parsed.internships.filter((i) => (i.summary || "").length > 25).length;
  const expScore =
    expCount === 0 ? 20 : Math.min(95, 50 + expCount * 16 + expWithDetails * 10);

  // 5. Education
  const eduCount = parsed.education.length;
  const hasGrades = parsed.education.some((e) => Boolean(e.gradeOrCgpa));
  const eduScore = eduCount === 0 ? 20 : Math.min(95, 65 + (hasGrades ? 20 : 5));

  // 6. Structure & Readability
  const hasContact = Boolean(parsed.email || parsed.phone);
  const sectionHeadersCount = [
    /\b(education|academic)\b/i,
    /\b(skills|technologies|competencies)\b/i,
    /\b(projects)\b/i,
    /\b(experience|internship|employment)\b/i,
    /\b(summary|objective|profile)\b/i
  ].filter((re) => re.test(trimmed)).length;
  const idealLengthBonus = wordCount >= 180 && wordCount <= 950 ? 20 : wordCount >= 90 ? 10 : 0;
  const structureScore = Math.min(
    96,
    20 + (hasContact ? 15 : 0) + sectionHeadersCount * 10 + idealLengthBonus + (lineCount >= 12 ? 11 : 4)
  );

  // 7. Achievements & Measurable Impact
  const quantifiedMatches = trimmed.match(
    /\b\d+(?:\.\d+)?%|\b\d+\+\s*(?:users|requests|projects|problems|queries|ms|seconds|hrs|hours|students)|\b(?:reduced|improved|increased|accelerated|saved|optimized|automated|delivered)\b/gi
  ) || [];
  const achCount = parsed.hackathons.length + parsed.certifications.length;
  const impactScore = Math.min(
    95,
    (quantifiedMatches.length === 0 && achCount === 0
      ? 22
      : 35 + Math.min(5, quantifiedMatches.length) * 8 + Math.min(3, achCount) * 7)
  );

  const dimensions: ResumeDimensionEvaluation[] = [
    {
      key: "technical_skills",
      label: "Technical Skills",
      score: techScore,
      status: scoreToStatus(techScore),
      findings:
        techCount > 0
          ? `Identified ${techCount} technical competency cluster${techCount === 1 ? "" : "s"} (${parsed.skills.slice(0, 4).map((s) => s.skillName.split("(")[0].trim()).join(", ")}).`
          : "No clear technical skill section or tool stack keywords detected.",
      suggestions:
        techCount < 5
          ? ["Group your genuine languages, frameworks, databases, and cloud/DevOps tools under a clear Skills heading."]
          : ["Keep skill labels aligned with tools demonstrated in your real projects and internships."]
    },
    {
      key: "soft_skills",
      label: "Soft Skills & Collaboration",
      score: softScore,
      status: scoreToStatus(softScore),
      findings:
        matchedSoft.length > 0
          ? `Found explicit collaboration/communication evidence: ${matchedSoft.slice(0, 4).join(", ")}.`
          : "Soft skills and cross-team collaboration are not explicitly evidenced in project or role bullets.",
      suggestions:
        matchedSoft.length < 2
          ? ["Highlight real teamwork contexts (code reviews, agile sprints, stakeholder demos, or mentoring) inside experience bullets."]
          : ["Maintain concrete examples showing how you collaborated rather than listing generic buzzwords."]
    },
    {
      key: "projects",
      label: "Projects",
      score: projScore,
      status: scoreToStatus(projScore),
      findings:
        projCount > 0
          ? `Found ${projCount} project entr${projCount === 1 ? "y" : "ies"} (${projectsWithTech} listing explicit technologies).`
          : "No dedicated Projects section detected.",
      suggestions:
        projCount < 2
          ? ["Document 2–3 real engineering or academic projects with problem statement, tech stack used, and your personal role."]
          : ["Include architecture decisions and real outcomes for each project without exaggerating scope."]
    },
    {
      key: "experience",
      label: "Internship & Work Experience",
      score: expScore,
      status: scoreToStatus(expScore),
      findings:
        expCount > 0
          ? `Found ${expCount} experience/internship entr${expCount === 1 ? "y" : "ies"}.`
          : "No internships or work experience section detected.",
      suggestions:
        expCount === 0
          ? ["If you have internships, part-time roles, open-source contributions, or lab assistantships, add them with dates and responsibilities."]
          : ["Ensure each role bullet opens with a strong action verb and states what you built or maintained."]
    },
    {
      key: "education",
      label: "Education",
      score: eduScore,
      status: scoreToStatus(eduScore),
      findings:
        eduCount > 0
          ? `Education parsed (${parsed.education[0].degree}${parsed.education[0].gradeOrCgpa ? ` · ${parsed.education[0].gradeOrCgpa}` : ""}).`
          : "Education history or degree credentials were not clearly detected.",
      suggestions:
        eduCount === 0 || !hasGrades
          ? ["Include institution name, full degree title, graduation timeframe, and CGPA/percentage if applicable."]
          : ["Education formatting is clear and complete."]
    },
    {
      key: "structure_readability",
      label: "Resume Structure & Readability",
      score: structureScore,
      status: scoreToStatus(structureScore),
      findings: `Detected ${sectionHeadersCount}/5 standard section headings, ${wordCount} words, and ${hasContact ? "valid contact details" : "missing email/phone"}.`,
      suggestions:
        !hasContact || sectionHeadersCount < 4
          ? ["Use clean section headings (Summary, Education, Skills, Experience, Projects) and verify contact email and links at the top."]
          : ["Structure and length are clean and scannable."]
    },
    {
      key: "achievements_impact",
      label: "Achievements & Measurable Impact",
      score: impactScore,
      status: scoreToStatus(impactScore),
      findings:
        quantifiedMatches.length > 0 || achCount > 0
          ? `Detected ${quantifiedMatches.length} quantified/action-impact signal${quantifiedMatches.length === 1 ? "" : "s"} and ${achCount} award/certification record${achCount === 1 ? "" : "s"}.`
          : "Few quantified outcomes, performance metrics, or formal recognitions detected.",
      suggestions: [
        "Where genuinely measurable in your past work, add real numbers (latency improvement, users served, test coverage, or scale) — never estimate or invent metrics."
      ]
    }
  ];

  const overallScore = Math.round(
    dimensions.reduce((sum, d) => sum + d.score, 0) / dimensions.length
  );

  const weakSections = dimensions
    .filter((d) => d.score < 60)
    .map((d) => `${d.label} (${d.score}/100 — ${d.status})`);

  const missingInformation: string[] = [];
  if (!parsed.email) missingInformation.push("Contact email address");
  if (!parsed.links.github && !parsed.links.linkedin) {
    missingInformation.push("GitHub or LinkedIn profile link");
  }
  if (parsed.education.length === 0) missingInformation.push("Structured Education details");
  if (parsed.projects.length === 0) missingInformation.push("Project portfolio entries");
  if (parsed.internships.length === 0) missingInformation.push("Internship or work experience records");
  if (quantifiedMatches.length === 0) missingInformation.push("Measurable outcome statements in work/project bullets");

  const improvementSuggestions = Array.from(
    new Set(dimensions.flatMap((d) => (d.score < 85 ? d.suggestions : [])))
  );

  const bulletRewriteSuggestions = [
    {
      section: "Projects",
      guidance:
        "Use the pattern: [Action Verb] + [What you built & real tech stack] + [Verified outcome or scale you observed], keeping every claim grounded in your actual work."
    },
    {
      section: "Experience / Internships",
      guidance:
        "Highlight your individual engineering contribution (e.g., API endpoints designed, queries indexed, UI flows shipped) rather than broad team summaries."
    }
  ];

  // Optional JD-Based Resume Testing
  let jdComparison: JdResumeComparisonResult | undefined;
  if (targetJd && targetJd.rawDescription.trim().length >= 20) {
    const jdResult = extractJdSkillsFromText(
      targetJd.rawDescription,
      targetJd.jobTitle,
      targetJd.companyName
    );
    const candidateProfileSnapshot: CandidateProfile = {
      id: "resume-test-snap",
      fullName: parsed.candidateName,
      email: parsed.email,
      preferredRoles: [],
      education: parsed.education,
      skills: parsed.skills,
      projects: parsed.projects,
      hackathons: parsed.hackathons,
      internships: parsed.internships,
      certifications: parsed.certifications,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const match = evaluateSkillMatching(candidateProfileSnapshot, jdResult);
    const matchingSkills = Array.from(
      new Set(
        match.matchedSkills
          .filter((s) => s.matchStatus !== "Missing")
          .map((s) => `${s.skillName} (${s.matchStatus})`)
      )
    );
    const missingSkills = Array.from(new Set(match.missingSkills.map((s) => s.skillName)));

    // Find relevant projects & internships referencing JD keywords
    const jdTokens = new Set<string>(
      (jdResult.importantKeywords || []).map((k) => normalizeSkillName(k))
    );
    const relevantProjectsAndExperience: string[] = [];
    parsed.internships.forEach((exp) => {
      const text = `${exp.role} ${exp.companyName} ${exp.summary || ""} ${exp.skillsUsed.join(" ")}`.toLowerCase();
      if (Array.from(jdTokens).some((tok) => tok.length > 2 && text.includes(tok))) {
        relevantProjectsAndExperience.push(`Experience: ${exp.role} @ ${exp.companyName}`);
      }
    });
    parsed.projects.forEach((proj) => {
      const text = `${proj.projectName} ${proj.description} ${proj.technologiesUsed.join(" ")}`.toLowerCase();
      if (Array.from(jdTokens).some((tok) => tok.length > 2 && text.includes(tok))) {
        relevantProjectsAndExperience.push(`Project: ${proj.projectName}`);
      }
    });
    const dedupRelevant = Array.from(new Set(relevantProjectsAndExperience));

    // Eligibility compatibility check
    let eligibilityCompatibility = "No explicit academic/eligibility blockers detected in the resume text.";
    if (jdResult.educationRequirements?.length && parsed.education.length === 0) {
      eligibilityCompatibility = `JD specifies education (${jdResult.educationRequirements[0]}), which was not clearly found in your resume text.`;
    } else if (jdResult.requiredExperienceYears && jdResult.requiredExperienceYears >= 2 && parsed.internships.length === 0) {
      eligibilityCompatibility = `JD mentions ${jdResult.experienceLevel || `${jdResult.requiredExperienceYears}+ years experience`}; your resume currently shows 0 formal work/internship entries.`;
    } else if (jdResult.eligibilityCriteria?.length) {
      eligibilityCompatibility = `Verify you meet JD criteria manually: ${jdResult.eligibilityCriteria.slice(0, 2).join(" · ")}`;
    }

    const targetedRecommendationsRaw = [...match.recommendations];
    if (missingSkills.length > 0) {
      targetedRecommendationsRaw.unshift(
        `Highlight real projects or coursework covering ${missingSkills.slice(0, 3).join(", ")} if you have genuinely worked with them; otherwise plan targeted study before applying.`
      );
    }
    const targetedRecommendations = Array.from(new Set(targetedRecommendationsRaw));

    jdComparison = {
      jdTitle: targetJd.jobTitle || jdResult.jobTitle,
      companyName: targetJd.companyName || jdResult.companyName,
      overallJdMatchScore: match.overallMatchPercentage ?? 0,
      matchingSkills,
      missingSkills,
      relevantProjectsAndExperience:
        dedupRelevant.length > 0
          ? dedupRelevant
          : ["No resume projects or internships explicitly matched the JD keywords yet."],
      eligibilityCompatibility,
      targetedRecommendations,
      suitabilityNote:
        "Resume quality measures how clearly your document communicates your background; job-specific suitability reflects how closely your verified skills and experience match this specific role. Neither score guarantees ATS shortlisting or hiring."
    };
  }

  return {
    id: `rtest-${Date.now()}`,
    sourceFileName,
    evaluationMode: "deterministic",
    overallScore,
    scoreExplanation: `Scored ${overallScore}/100 across 7 structural & evidence dimensions (${wordCount} words, ${techCount} technical skill groups, ${projCount} projects, ${expCount} experience entries).${wasTruncated ? ` (Input truncated at ${MAX_AI_TEXT_LENGTH.toLocaleString()} characters.)` : ""}`,
    dimensions,
    weakSections,
    missingInformation,
    improvementSuggestions,
    bulletRewriteSuggestions,
    jdComparison,
    honestyDisclaimer: RESUME_HONESTY_DISCLAIMER,
    testedAt: new Date().toISOString()
  };
}
