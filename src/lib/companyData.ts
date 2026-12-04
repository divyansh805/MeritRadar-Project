import { SeedCompanyShort, SeedSkillLevel } from "@/src/data/seedCompanies";

export interface CompanySummary {
  id: number;
  name: string;
  short_name: string;
  logo_url: string;
  category: string;
  company_type: "Super Dream" | "Dream" | "Standard" | "Regular" | string;
  incorporation_year: number | null;
  employee_size: string;
  headquarters_address: string;
  operating_countries: string;
  office_locations: string;
  yoy_growth_rate: string;
  website_url: string;
}

export type BloomLevel = "CU" | "AP" | "AS" | "EV" | "CR";
export type SkillCriticality = "Critical" | "Important" | "Baseline";
export type SkillDifficulty = "EXPERT" | "ADVANCED" | "PRO" | "BEGINNER";

export interface DashboardSkill {
  skill_set_id: number;
  skill_set_name: string;
  required_level: number;
  required_proficiency: string;
  bloom_level: BloomLevel;
  bloom_name: string;
  bloom_color: string;
  bloom_bg: string;
  criticality: SkillCriticality;
  difficulty: SkillDifficulty;
}

export interface CompanyProfile {
  name: string;
  short_name: string;
  category: string;
  company_type?: string;
  incorporation_year: number | string;
  nature_of_company: string;
  overview_text: string;
  headquarters_address: string;
  operating_countries: string;
  office_count: string;
  office_locations: string;
  employee_size: string;
  vision_statement: string;
  mission_statement: string;
  core_values: string;
  history_timeline: string;
  recent_news: string;

  // Digital Presence
  website_url: string;
  linkedin_url: string;
  twitter_handle: string;
  facebook_url: string;
  instagram_url: string;
  primary_contact_email: string;
  primary_phone_number: string;

  // Risk & Compliance
  regulatory_status: string;
  legal_issues: string;
  esg_ratings: string;
  supply_chain_dependencies: string;
  geopolitical_risks: string;
  macro_risks: string;
  carbon_footprint: string;
  ethical_sourcing: string;

  // Brand & Ratings
  marketing_video_url: string;
  customer_testimonials: string;
  website_quality: string;
  website_rating: string;
  website_traffic_rank: string;
  social_media_followers: string;
  glassdoor_rating: string;
  indeed_rating: string;
  google_rating: string;
  awards_recognitions: string;
  brand_sentiment_score: string;
  event_participation: string;

  // Products & Services & Business
  pain_points_addressed: string;
  focus_sectors: string;
  offerings_description: string;
  top_customers: string;
  core_value_proposition: string;
  unique_differentiators: string;
  competitive_advantages: string;
  weaknesses_gaps: string;
  key_challenges_needs: string;
  key_competitors: string;
  market_share_percentage: string;
  sales_motion: string;
  customer_concentration_risk: string;
  exit_strategy_history: string;
  benchmark_vs_peers: string;
  future_projections: string;
  strategic_priorities: string;
  industry_associations: string;
  case_studies: string;
  go_to_market_strategy: string;
  innovation_roadmap: string;
  product_pipeline: string;
  tam: string;
  sam: string;
  som: string;

  // Culture & Benefits (Notice: NO CTC, NO STIPEND)
  leave_policy: string;
  health_support: string;
  fixed_vs_variable_pay: string;
  bonus_predictability: string;
  esops_incentives: string;
  family_health_insurance: string;
  relocation_support: string;
  lifestyle_benefits: string;
  hiring_velocity: string;
  employee_turnover: string;
  avg_retention_tenure: string;
  diversity_metrics: string;
  work_culture_summary: string;
  manager_quality: string;
  psychological_safety: string;
  feedback_culture: string;
  diversity_inclusion_score: string;
  ethical_standards: string;
  burnout_risk: string;
  layoff_history: string;
  mission_clarity: string;
  sustainability_csr: string;
  crisis_behavior: string;

  // Funding & Financials
  annual_revenue: string;
  annual_profit: string;
  revenue_mix: string;
  valuation: string;
  yoy_growth_rate: string;
  profitability_status: string;
  key_investors: string;
  recent_funding_rounds: string;
  total_capital_raised: string;
  customer_acquisition_cost: string;
  customer_lifetime_value: string;
  cac_ltv_ratio: string;
  churn_rate: string;
  net_promoter_score: string;
  burn_rate: string;
  runway_months: string;
  burn_multiplier: string;

  // Work Location & Commute
  remote_policy_details: string;
  typical_hours: string;
  overtime_expectations: string;
  weekend_work: string;
  flexibility_level: string;
  location_centrality: string;
  public_transport_access: string;
  cab_policy: string;
  airport_commute_time: string;
  office_zone_type: string;
  area_safety: string;
  safety_policies: string;
  infrastructure_safety: string;
  emergency_preparedness: string;

  // Leadership
  ceo_name: string;
  ceo_linkedin_url: string;
  key_leaders: string;
  warm_intro_pathways: string;
  decision_maker_access: string;
  contact_person_name: string;
  contact_person_title: string;
  contact_person_email: string;
  contact_person_phone: string;
  board_members: string;

  // Career Growth & Learning
  training_spend: string;
  onboarding_quality: string;
  learning_culture: string;
  exposure_quality: string;
  mentorship_availability: string;
  internal_mobility: string;
  promotion_clarity: string;
  tools_access: string;
  role_clarity: string;
  early_ownership: string;
  work_impact: string;
  execution_thinking_balance: string;
  automation_level: string;
  cross_functional_exposure: string;
  company_maturity: string;
  brand_value: string;
  client_quality: string;
  exit_opportunities: string;
  skill_relevance: string;
  external_recognition: string;
  network_strength: string;
  global_exposure: string;

  // Tech & Innovation
  technology_partners: string;
  intellectual_property: string;
  r_and_d_investment: string;
  ai_ml_adoption_level: string;
  tech_stack: string;
  cybersecurity_posture: string;
  partnership_ecosystem: string;
  tech_adoption_rating: string;

  // Dynamic bag of any additional keys
  [key: string]: any;
}

// === PURE HELPERS ===

export function asString(val: unknown, fallback = "Not Available"): string {
  if (val === null || val === undefined) return fallback;
  const str = String(val).trim();
  if (str === "" || str.toLowerCase() === "null" || str.toLowerCase() === "undefined") {
    return fallback;
  }
  return str;
}

export function asRecord(val: unknown): Record<string, any> {
  if (val && typeof val === "object" && !Array.isArray(val)) {
    return val as Record<string, any>;
  }
  return {};
}

export function isNullishOrNA(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  const str = String(val).trim().toLowerCase();
  return (
    str === "" ||
    str === "na" ||
    str === "n/a" ||
    str === "none" ||
    str === "-" ||
    str === "null" ||
    str === "undefined" ||
    str === "not applicable" ||
    str === "not publicly available"
  );
}

export function splitItems(val: string): string[] {
  if (!val || isNullishOrNA(val)) return [];
  // Split on newlines, semicolons, bullets (•), or commas where appropriate
  return val
    .split(/[\n;•]+/)
    .map(s => s.trim())
    .filter(s => s.length > 0 && !isNullishOrNA(s));
}

export function titleCaseFromCode(code: string): string {
  return code
    .replace(/_/g, " ")
    .replace(/\b\w/g, char => char.toUpperCase());
}

export function scoreToDifficulty(score: number): SkillDifficulty {
  if (score >= 8) return "EXPERT";
  if (score >= 6) return "ADVANCED";
  if (score >= 4) return "PRO";
  return "BEGINNER";
}

export function proficiencyToBloom(level: number): {
  code: BloomLevel;
  name: string;
  color: string;
  bg: string;
  border: string;
} {
  if (level <= 2) {
    return {
      code: "CU",
      name: "Conceptual Understanding",
      color: "#3b82f6",
      bg: "#eff6ff",
      border: "#bfdbfe"
    };
  }
  if (level <= 4) {
    return {
      code: "AP",
      name: "Application",
      color: "#22c55e",
      bg: "#f0fdf4",
      border: "#bbf7d0"
    };
  }
  if (level <= 6) {
    return {
      code: "AS",
      name: "Analysis",
      color: "#eab308",
      bg: "#fefce8",
      border: "#fef08a"
    };
  }
  if (level <= 8) {
    return {
      code: "EV",
      name: "Evaluation",
      color: "#ef4444",
      bg: "#fef2f2",
      border: "#fecaca"
    };
  }
  return {
    code: "CR",
    name: "Creation",
    color: "#a855f7",
    bg: "#faf5ff",
    border: "#e9d5ff"
  };
}

export function scoreToCriticality(score: number): SkillCriticality {
  if (score >= 7) return "Critical";
  if (score >= 5) return "Important";
  return "Baseline";
}

export function parseIncorporationYear(val: unknown): number | null {
  if (typeof val === "number" && Number.isFinite(val)) {
    return Math.trunc(val);
  }
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (/^\d{4}$/.test(trimmed)) {
      const parsed = Number(trimmed);
      return Number.isFinite(parsed) ? parsed : null;
    }
  }
  return null;
}

export function buildCompanyJsonFromRow(row: Record<string, any>): {
  company_id: number;
  short_json: Record<string, any>;
  full_json: Record<string, any>;
} {
  const safe = asRecord(row);
  const companyId = Number(safe.company_id) || 0;
  const name = asString(safe.name, `Company #${companyId}`);
  const shortName = asString(safe.short_name, name);
  const category = asString(safe.category, "Technology");
  const incYear = parseIncorporationYear(safe.incorporation_year);
  const hq = asString(safe.headquarters_address, "");
  const employeeSize = asString(safe.employee_size, "");
  const websiteUrl = asString(safe.website_url, "");

  const short_json: Record<string, any> = {
    company_id: companyId,
    name,
    short_name: shortName,
    logo_url: asString(safe.logo_url, ""),
    category,
    company_type: asString(safe.company_type, "Dream"),
    incorporation_year: incYear,
    employee_size: employeeSize,
    headquarters_address: hq,
    operating_countries: asString(safe.operating_countries, ""),
    office_locations: asString(safe.office_locations, hq),
    yoy_growth_rate: asString(safe.yoy_growth_rate, ""),
    website_url: websiteUrl
  };

  const full_json: Record<string, any> = {
    ...short_json,
    nature_of_company: safe.nature_of_company ?? null,
    office_count: safe.office_count ?? null,
    linkedin_url: safe.linkedin_url ?? null,
    twitter_handle: safe.twitter_handle ?? null,
    facebook_url: safe.facebook_url ?? null,
    instagram_url: safe.instagram_url ?? null,
    primary_contact_email: safe.primary_contact_email ?? null,
    primary_phone_number: safe.primary_phone_number ?? null,
    overview_text: safe.overview_text ?? null,
    vision_statement: safe.vision_statement ?? null,
    mission_statement: safe.mission_statement ?? null,
    legal_issues: safe.legal_issues ?? null,
    carbon_footprint: safe.carbon_footprint ?? null
  };

  return {
    company_id: companyId,
    short_json,
    full_json
  };
}

export function mergeShortJsonWithCompanyRow(
  shortJson: any,
  companyRow: Record<string, any> | undefined,
  companyId: number
): Record<string, any> {
  const existing = asRecord(shortJson);
  if (!companyRow) {
    return {
      company_id: companyId,
      ...existing
    };
  }
  const built = buildCompanyJsonFromRow(companyRow).short_json;
  const merged: Record<string, any> = { ...built, ...existing, company_id: companyId };
  // Preserve non-empty values from companies table when existing short_json lacks or has nullish value
  for (const key of [
    "name",
    "short_name",
    "category",
    "incorporation_year",
    "employee_size",
    "headquarters_address",
    "office_locations",
    "website_url"
  ]) {
    if (isNullishOrNA(existing[key]) && !isNullishOrNA(built[key])) {
      merged[key] = built[key];
    }
  }
  return merged;
}

// === PURE NORMALIZERS ===

export function normalizeCompanySummary(shortJson: Partial<SeedCompanyShort>, id = 1): CompanySummary {
  const safe = asRecord(shortJson);
  const name = asString(safe.name, `Company #${id}`);
  return {
    id,
    name,
    short_name: asString(safe.short_name, name),
    logo_url: asString(safe.logo_url, ""),
    category: asString(safe.category, "Technology"),
    company_type: asString(safe.company_type, "Dream"),
    incorporation_year: parseIncorporationYear(safe.incorporation_year),
    employee_size: asString(safe.employee_size, ""),
    headquarters_address: asString(safe.headquarters_address, ""),
    operating_countries: asString(safe.operating_countries, ""),
    office_locations: asString(safe.office_locations, ""),
    yoy_growth_rate: asString(safe.yoy_growth_rate, ""),
    website_url: asString(safe.website_url, "")
  };
}

export function normalizeCompanyProfile(
  fullJson: Record<string, any>,
  shortJson?: Partial<SeedCompanyShort>
): CompanyProfile {
  const full = asRecord(fullJson);
  const short = asRecord(shortJson);

  const merged = { ...short, ...full };

  // Strict check: DO NOT expose any CTC or Stipend keys even if present in raw data
  delete merged.ctc;
  delete merged.stipend;
  delete merged.selection_ratio;
  delete merged.selection_rate;

  return merged as CompanyProfile;
}

export function normalizeDashboardSkills(skillLevels: SeedSkillLevel[]): DashboardSkill[] {
  if (!Array.isArray(skillLevels)) return [];

  return skillLevels.map(skill => {
    const level = Number(skill.required_level) || 1;
    const bloom = proficiencyToBloom(level);
    const criticality = scoreToCriticality(level);
    const difficulty = scoreToDifficulty(level);

    return {
      skill_set_id: skill.skill_set_id,
      skill_set_name: skill.skill_set_name,
      required_level: level,
      required_proficiency: skill.required_proficiency || difficulty,
      bloom_level: bloom.code,
      bloom_name: bloom.name,
      bloom_color: bloom.color,
      bloom_bg: bloom.bg,
      criticality,
      difficulty
    };
  });
}
