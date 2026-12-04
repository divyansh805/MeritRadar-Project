import React from "react";
import {
  Building2,
  Eye,
  Users2,
  DollarSign,
  Globe,
  Package,
  Cpu,
  Handshake,
  Swords,
  TrendingUp,
  Sparkles,
  HeartHandshake,
  Newspaper,
  BarChart3,
  ShieldAlert,
  MapPin,
  ShieldCheck,
  GraduationCap,
  Award,
  Gift,
  Share2,
  Mail,
  LucideIcon
} from "lucide-react";
import { CompanyProfile } from "@/src/lib/companyData";

export interface IntelligenceField {
  key: string;
  label: string;
  value?: string | number | null;
  type?: "text" | "list" | "url" | "video" | "rating" | "email" | "badge";
}

export interface IntelligenceSection {
  id: string;
  number: number;
  title: string;
  icon: LucideIcon;
  description: string;
  fields: IntelligenceField[];
}

export function buildIntelligenceSections(profile?: Partial<CompanyProfile>): IntelligenceSection[] {
  const p: Record<string, any> = profile || {};

  return [
    // 1. Company Identity
    {
      id: "company-identity",
      number: 1,
      title: "Company Identity",
      icon: Building2,
      description: "Official legal registration, incorporation timeline, and corporate structure",
      fields: [
        { key: "name", label: "Legal Entity Name", value: p.name, type: "text" },
        { key: "short_name", label: "Trade / Short Name", value: p.short_name, type: "text" },
        { key: "category", label: "Category", value: p.category, type: "badge" },
        { key: "company_type", label: "Placement Tier", value: p.company_type || "Dream", type: "badge" },
        { key: "nature_of_company", label: "Corporate Structure", value: p.nature_of_company, type: "text" },
        { key: "incorporation_year", label: "Incorporation Year", value: p.incorporation_year, type: "text" },
        { key: "company_maturity", label: "Maturity Stage", value: p.company_maturity, type: "text" }
      ]
    },

    // 2. Overview & Vision
    {
      id: "overview-vision",
      number: 2,
      title: "Overview & Vision",
      icon: Eye,
      description: "Organizational mandate, executive mission, and founding corporate ethos",
      fields: [
        { key: "overview_text", label: "Executive Overview", value: p.overview_text, type: "text" },
        { key: "vision_statement", label: "Vision Statement", value: p.vision_statement, type: "text" },
        { key: "mission_statement", label: "Mission Statement", value: p.mission_statement, type: "text" },
        { key: "core_values", label: "Core Operating Values", value: p.core_values, type: "list" },
        { key: "history_timeline", label: "Key Milestones & Heritage", value: p.history_timeline, type: "text" },
        { key: "mission_clarity", label: "Mission Clarity", value: p.mission_clarity, type: "badge" }
      ]
    },

    // 3. Leadership
    {
      id: "leadership",
      number: 3,
      title: "Leadership",
      icon: Users2,
      description: "Executive officers, board members, and governance networks",
      fields: [
        { key: "ceo_name", label: "Chief Executive Officer (CEO)", value: p.ceo_name, type: "text" },
        { key: "ceo_linkedin_url", label: "CEO LinkedIn", value: p.ceo_linkedin_url, type: "url" },
        { key: "key_leaders", label: "Key Executive Leadership", value: p.key_leaders, type: "list" },
        { key: "board_members", label: "Board of Directors", value: p.board_members, type: "list" },
        { key: "decision_maker_access", label: "Decision Maker Accessibility", value: p.decision_maker_access, type: "text" },
        { key: "warm_intro_pathways", label: "Networking & Alumni Pathways", value: p.warm_intro_pathways, type: "list" }
      ]
    },

    // 4. Funding & Financials
    {
      id: "funding-financials",
      number: 4,
      title: "Funding & Financials",
      icon: DollarSign,
      description: "Capital health, operating revenues, enterprise valuation, and financial viability",
      fields: [
        { key: "annual_revenue", label: "Annual Revenue", value: p.annual_revenue, type: "text" },
        { key: "annual_profit", label: "Net Profit / Income", value: p.annual_profit, type: "text" },
        { key: "valuation", label: "Market Valuation", value: p.valuation, type: "text" },
        { key: "yoy_growth_rate", label: "YoY Growth Rate", value: p.yoy_growth_rate, type: "badge" },
        { key: "profitability_status", label: "Profitability Status", value: p.profitability_status, type: "badge" },
        { key: "revenue_mix", label: "Revenue Stream Breakdown", value: p.revenue_mix, type: "text" },
        { key: "total_capital_raised", label: "Capitalization Structure", value: p.total_capital_raised, type: "text" },
        { key: "recent_funding_rounds", label: "Funding History & Markets", value: p.recent_funding_rounds, type: "text" },
        { key: "key_investors", label: "Institutional Investors", value: p.key_investors, type: "list" },
        { key: "burn_rate", label: "Burn Dynamics", value: p.burn_rate, type: "text" },
        { key: "runway_months", label: "Operating Runway", value: p.runway_months, type: "text" }
      ]
    },

    // 5. Global Presence
    {
      id: "global-presence",
      number: 5,
      title: "Global Presence",
      icon: Globe,
      description: "Headquarters location, geographic coverage, and delivery offices",
      fields: [
        { key: "headquarters_address", label: "Global Headquarters", value: p.headquarters_address, type: "text" },
        { key: "office_count", label: "Global Office Count", value: p.office_count, type: "text" },
        { key: "employee_size", label: "Workforce Strength", value: p.employee_size, type: "text" },
        { key: "operating_countries", label: "Operating Countries", value: p.operating_countries, type: "list" },
        { key: "office_locations", label: "Primary Campus & Office Locations", value: p.office_locations, type: "list" },
        { key: "global_exposure", label: "International Client Exposure", value: p.global_exposure, type: "text" }
      ]
    },

    // 6. Products & Services
    {
      id: "products-services",
      number: 6,
      title: "Products & Services",
      icon: Package,
      description: "Core service catalog, business portfolio, and primary enterprise offerings",
      fields: [
        { key: "offerings_description", label: "Primary Offerings & Solutions", value: p.offerings_description, type: "list" },
        { key: "focus_sectors", label: "Target Industry Verticals", value: p.focus_sectors, type: "list" },
        { key: "pain_points_addressed", label: "Enterprise Pain Points Addressed", value: p.pain_points_addressed, type: "list" },
        { key: "product_pipeline", label: "Active Solution Pipeline", value: p.product_pipeline, type: "list" },
        { key: "top_customers", label: "Notable Client Segments", value: p.top_customers, type: "list" }
      ]
    },

    // 7. Technology Stack
    {
      id: "technology-stack",
      number: 7,
      title: "Technology Stack",
      icon: Cpu,
      description: "Engineering platforms, cloud ecosystems, development tools, and patents",
      fields: [
        { key: "tech_stack", label: "Core Enterprise Technologies", value: p.tech_stack, type: "list" },
        { key: "ai_ml_adoption_level", label: "AI & ML Integration Level", value: p.ai_ml_adoption_level, type: "text" },
        { key: "tech_adoption_rating", label: "Tech Innovation Standing", value: p.tech_adoption_rating, type: "badge" },
        { key: "r_and_d_investment", label: "Annual R&D Commitment", value: p.r_and_d_investment, type: "text" },
        { key: "intellectual_property", label: "Proprietary IP & Accelerators", value: p.intellectual_property, type: "list" },
        { key: "automation_level", label: "Internal Automation Maturity", value: p.automation_level, type: "text" }
      ]
    },

    // 8. Partnerships & Ecosystem
    {
      id: "partnerships-ecosystem",
      number: 8,
      title: "Partnerships & Ecosystem",
      icon: Handshake,
      description: "Global alliances, hyperscaler alliances, and academic consortiums",
      fields: [
        { key: "partnership_ecosystem", label: "Strategic Alliance Ecosystem", value: p.partnership_ecosystem, type: "list" },
        { key: "technology_partners", label: "Hyperscaler & Software Alliances", value: p.technology_partners, type: "list" },
        { key: "industry_associations", label: "Industry Associations & Forums", value: p.industry_associations, type: "list" },
        { key: "case_studies", label: "Documented Ecosystem Case Studies", value: p.case_studies, type: "list" }
      ]
    },

    // 9. Competitive Landscape
    {
      id: "competitive-landscape",
      number: 9,
      title: "Competitive Landscape",
      icon: Swords,
      description: "Direct peers, market rivals, strategic moats, and comparative position",
      fields: [
        { key: "key_competitors", label: "Direct Competitors", value: p.key_competitors, type: "list" },
        { key: "competitive_advantages", label: "Core Competitive Advantages", value: p.competitive_advantages, type: "list" },
        { key: "unique_differentiators", label: "Unique Market Differentiators", value: p.unique_differentiators, type: "list" },
        { key: "benchmark_vs_peers", label: "Industry Peer Benchmark", value: p.benchmark_vs_peers, type: "text" },
        { key: "weaknesses_gaps", label: "Identified Gaps & Vulnerabilities", value: p.weaknesses_gaps, type: "list" }
      ]
    },

    // 10. Market Opportunity
    {
      id: "market-opportunity",
      number: 10,
      title: "Market Opportunity",
      icon: TrendingUp,
      description: "TAM/SAM/SOM market sizing, sectoral expansion, and long-term outlook",
      fields: [
        { key: "tam", label: "Total Addressable Market (TAM)", value: p.tam, type: "text" },
        { key: "sam", label: "Serviceable Addressable Market (SAM)", value: p.sam, type: "text" },
        { key: "som", label: "Serviceable Obtainable Market (SOM)", value: p.som, type: "text" },
        { key: "market_share_percentage", label: "Estimated Global Market Share", value: p.market_share_percentage, type: "badge" },
        { key: "future_projections", label: "Forward Growth Projections", value: p.future_projections, type: "text" },
        { key: "strategic_priorities", label: "Strategic Growth Priorities", value: p.strategic_priorities, type: "list" }
      ]
    },

    // 11. Core Value Proposition & ESG
    {
      id: "core-value-esg",
      number: 11,
      title: "Core Value Proposition & ESG",
      icon: Sparkles,
      description: "Value delivery thesis, sustainability standards, and governance benchmarks",
      fields: [
        { key: "core_value_proposition", label: "Value Proposition", value: p.core_value_proposition, type: "list" },
        { key: "esg_ratings", label: "ESG Commitments & Certifications", value: p.esg_ratings, type: "list" },
        { key: "sustainability_csr", label: "CSR Programs & Community Work", value: p.sustainability_csr, type: "text" },
        { key: "carbon_footprint", label: "Net Zero & Carbon Strategy", value: p.carbon_footprint, type: "text" },
        { key: "ethical_sourcing", label: "Ethical Procurement & Audits", value: p.ethical_sourcing, type: "text" }
      ]
    },

    // 12. Culture & Work Life
    {
      id: "culture-work-life",
      number: 12,
      title: "Culture & Work Life",
      icon: HeartHandshake,
      description: "Team dynamics, psychological safety, management support, and inclusivity",
      fields: [
        { key: "work_culture_summary", label: "Workplace Culture", value: p.work_culture_summary, type: "text" },
        { key: "psychological_safety", label: "Psychological Safety", value: p.psychological_safety, type: "badge" },
        { key: "manager_quality", label: "Mentorship & Coaching Quality", value: p.manager_quality, type: "text" },
        { key: "feedback_culture", label: "Feedback & Evaluation Rhythm", value: p.feedback_culture, type: "text" },
        { key: "diversity_metrics", label: "Workforce Diversity Metrics", value: p.diversity_metrics, type: "text" },
        { key: "diversity_inclusion_score", label: "DEI Programs", value: p.diversity_inclusion_score, type: "text" },
        { key: "ethical_standards", label: "Ethical Standards & Integrity", value: p.ethical_standards, type: "text" },
        { key: "burnout_risk", label: "Burnout Risk Level", value: p.burnout_risk, type: "badge" }
      ]
    },

    // 13. Recent News & Milestones
    {
      id: "recent-news",
      number: 13,
      title: "Recent News & Milestones",
      icon: Newspaper,
      description: "Major press releases, strategic acquisitions, and corporate announcements",
      fields: [
        { key: "recent_news", label: "Recent Corporate Highlights", value: p.recent_news, type: "list" },
        { key: "innovation_roadmap", label: "Active Innovation Initiatives", value: p.innovation_roadmap, type: "list" },
        { key: "layoff_history", label: "Restructuring & Workforce Notes", value: p.layoff_history, type: "text" },
        { key: "crisis_behavior", label: "Crisis Management & Transparency", value: p.crisis_behavior, type: "text" }
      ]
    },

    // 14. Sales & Customer Metrics
    {
      id: "sales-customer-metrics",
      number: 14,
      title: "Sales & Customer Metrics",
      icon: BarChart3,
      description: "Client retention, sales cycles, NPS scores, and concentration dynamics",
      fields: [
        { key: "sales_motion", label: "Sales & Client Engagement Motion", value: p.sales_motion, type: "badge" },
        { key: "net_promoter_score", label: "Net Promoter Score (NPS)", value: p.net_promoter_score, type: "badge" },
        { key: "churn_rate", label: "Annual Client Churn Rate", value: p.churn_rate, type: "text" },
        { key: "customer_concentration_risk", label: "Customer Concentration Risk", value: p.customer_concentration_risk, type: "text" },
        { key: "customer_lifetime_value", label: "Estimated Account LTV", value: p.customer_lifetime_value, type: "text" },
        { key: "customer_acquisition_cost", label: "Enterprise CAC Profile", value: p.customer_acquisition_cost, type: "text" },
        { key: "go_to_market_strategy", label: "Go-to-Market Blueprint", value: p.go_to_market_strategy, type: "list" }
      ]
    },

    // 15. Risk & Compliance
    {
      id: "risk-compliance",
      number: 15,
      title: "Risk & Compliance",
      icon: ShieldAlert,
      description: "Statutory audits, regulatory compliance, macro challenges, and legal posture",
      fields: [
        { key: "regulatory_status", label: "Certifications & Compliance Standards", value: p.regulatory_status, type: "list" },
        { key: "cybersecurity_posture", label: "Cybersecurity & Information Security", value: p.cybersecurity_posture, type: "list" },
        { key: "legal_issues", label: "Litigation & Compliance Records", value: p.legal_issues, type: "text" },
        { key: "macro_risks", label: "Macroeconomic Sensitivities", value: p.macro_risks, type: "list" },
        { key: "geopolitical_risks", label: "Geopolitical Considerations", value: p.geopolitical_risks, type: "list" },
        { key: "supply_chain_dependencies", label: "Key Supply Chain Dependencies", value: p.supply_chain_dependencies, type: "list" }
      ]
    },

    // 16. Work Location & Commute
    {
      id: "work-location-commute",
      number: 16,
      title: "Work Location & Commute",
      icon: MapPin,
      description: "Working model, office proximity, transportation support, and schedule flexibility",
      fields: [
        { key: "remote_policy_details", label: "Work Model & Remote Policy", value: p.remote_policy_details, type: "badge" },
        { key: "flexibility_level", label: "Schedule Flexibility Options", value: p.flexibility_level, type: "text" },
        { key: "typical_hours", label: "Standard Working Hours", value: p.typical_hours, type: "text" },
        { key: "overtime_expectations", label: "Overtime Expectations", value: p.overtime_expectations, type: "text" },
        { key: "weekend_work", label: "Weekend Engagement Frequency", value: p.weekend_work, type: "text" },
        { key: "public_transport_access", label: "Public Transit Connectivity", value: p.public_transport_access, type: "list" },
        { key: "cab_policy", label: "Commute & Corporate Transport", value: p.cab_policy, type: "text" },
        { key: "airport_commute_time", label: "Airport Transit Time", value: p.airport_commute_time, type: "text" },
        { key: "office_zone_type", label: "Campus Zone Classification", value: p.office_zone_type, type: "text" }
      ]
    },

    // 17. Safety & Wellbeing
    {
      id: "safety-wellbeing",
      number: 17,
      title: "Safety & Wellbeing",
      icon: ShieldCheck,
      description: "Workplace safety standards, health infrastructure, and emergency protocols",
      fields: [
        { key: "area_safety", label: "Campus & Surroundings Security", value: p.area_safety, type: "text" },
        { key: "safety_policies", label: "Workplace Safety & Night Transport", value: p.safety_policies, type: "text" },
        { key: "infrastructure_safety", label: "Facility Safety & Access Protocols", value: p.infrastructure_safety, type: "text" },
        { key: "emergency_preparedness", label: "Medical & Emergency Response", value: p.emergency_preparedness, type: "text" },
        { key: "health_support", label: "Employee Health & Wellness Programs", value: p.health_support, type: "list" }
      ]
    },

    // 18. Career Growth & Learning
    {
      id: "career-growth-learning",
      number: 18,
      title: "Career Growth & Learning",
      icon: GraduationCap,
      description: "Training programs, certification budgets, internal mobility, and promotion clarity",
      fields: [
        { key: "training_spend", label: "Annual L&D Spend Per Employee", value: p.training_spend, type: "text" },
        { key: "onboarding_quality", label: "Onboarding & Ramp-up Experience", value: p.onboarding_quality, type: "badge" },
        { key: "learning_culture", label: "Certifications & Learning Ecosystem", value: p.learning_culture, type: "list" },
        { key: "mentorship_availability", label: "Formal Mentorship Availability", value: p.mentorship_availability, type: "text" },
        { key: "internal_mobility", label: "Internal Project Mobility", value: p.internal_mobility, type: "badge" },
        { key: "promotion_clarity", label: "Promotion Criteria Transparency", value: p.promotion_clarity, type: "text" },
        { key: "role_clarity", label: "Role & Expectation Clarity", value: p.role_clarity, type: "badge" },
        { key: "tools_access", label: "Access to Enterprise Tooling", value: p.tools_access, type: "list" },
        { key: "exit_opportunities", label: "Exit Horizons & Career Pedigree", value: p.exit_opportunities, type: "list" },
        { key: "network_strength", label: "Global Alumni Network", value: p.network_strength, type: "text" }
      ]
    },

    // 19. Brand & Reputation
    {
      id: "brand-reputation",
      number: 19,
      title: "Brand & Reputation",
      icon: Award,
      description: "Industry awards, client satisfaction accolades, and global recognitions",
      fields: [
        { key: "brand_value", label: "Global Brand Stature", value: p.brand_value, type: "text" },
        { key: "brand_sentiment_score", label: "Brand Sentiment Index", value: p.brand_sentiment_score, type: "text" },
        { key: "awards_recognitions", label: "Awards & Recognitions", value: p.awards_recognitions, type: "list" },
        { key: "customer_testimonials", label: "Flagship Client Transformations", value: p.customer_testimonials, type: "list" },
        { key: "event_participation", label: "Flagship Industry Forums", value: p.event_participation, type: "list" },
        { key: "marketing_video_url", label: "Corporate Video Showcase", value: p.marketing_video_url, type: "video" }
      ]
    },

    // 20. Compensation & Benefits (CRITICAL: NEVER DISPLAY CTC OR STIPEND)
    {
      id: "compensation-benefits",
      number: 20,
      title: "Compensation & Benefits",
      icon: Gift,
      description: "Wellness perks, leave policies, health insurance coverage, and employee incentives",
      fields: [
        { key: "leave_policy", label: "Leave & Time-Off Architecture", value: p.leave_policy, type: "list" },
        { key: "health_support", label: "Medical & Mental Wellness Coverage", value: p.health_support, type: "list" },
        { key: "fixed_vs_variable_pay", label: "Pay Structure Model", value: p.fixed_vs_variable_pay, type: "badge" },
        { key: "bonus_predictability", label: "Performance Incentive Predictability", value: p.bonus_predictability, type: "text" },
        { key: "esops_incentives", label: "Equity & Stock Grants (ESOPs)", value: p.esops_incentives, type: "text" },
        { key: "family_health_insurance", label: "Family & Dependent Coverage", value: p.family_health_insurance, type: "text" },
        { key: "relocation_support", label: "Relocation & Transit Allowance", value: p.relocation_support, type: "text" },
        { key: "lifestyle_benefits", label: "Lifestyle, Gym & Meal Benefits", value: p.lifestyle_benefits, type: "list" }
      ]
    },

    // 21. Digital Presence & Ratings
    {
      id: "digital-presence-ratings",
      number: 21,
      title: "Digital Presence & Ratings",
      icon: Share2,
      description: "Employee reviews, portal traffic metrics, and digital footprint across platforms",
      fields: [
        { key: "glassdoor_rating", label: "Glassdoor Employee Rating", value: p.glassdoor_rating, type: "rating" },
        { key: "indeed_rating", label: "Indeed Workplace Rating", value: p.indeed_rating, type: "rating" },
        { key: "google_rating", label: "Google Workspace Reviews", value: p.google_rating, type: "rating" },
        { key: "website_quality", label: "Digital Platform Quality", value: p.website_quality, type: "text" },
        { key: "website_traffic_rank", label: "Global Traffic Ranking", value: p.website_traffic_rank, type: "text" },
        { key: "social_media_followers", label: "Total Social Audience Reach", value: p.social_media_followers ? `${Number(p.social_media_followers).toLocaleString()} followers` : null, type: "text" }
      ]
    },

    // 22. Contact Information
    {
      id: "contact-information",
      number: 22,
      title: "Contact Information",
      icon: Mail,
      description: "Campus engagement channels, corporate links, and official recruitment handles",
      fields: [
        { key: "website_url", label: "Corporate Portal", value: p.website_url, type: "url" },
        { key: "linkedin_url", label: "LinkedIn Company Profile", value: p.linkedin_url, type: "url" },
        { key: "twitter_handle", label: "X / Twitter Handle", value: p.twitter_handle, type: "text" },
        { key: "primary_contact_email", label: "Recruitment & Inquiries Email", value: p.primary_contact_email, type: "email" },
        { key: "primary_phone_number", label: "Campus Liaison Desk", value: p.primary_phone_number, type: "text" },
        { key: "contact_person_name", label: "Executive Contact Point", value: p.contact_person_name, type: "text" },
        { key: "contact_person_email", label: "Corporate Office Email", value: p.contact_person_email, type: "email" }
      ]
    }
  ];
}
