import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import {
  requireSupabaseClient,
  isSupabaseConfigured,
  isSupabaseInCooldown,
  isRateLimitError,
  markSupabaseSuccess,
  markSupabaseFailure,
  withTimeout,
  SUPABASE_REQUEST_TIMEOUT_MS
} from "@/src/lib/supabaseClient";
import {
  CompanySummary,
  CompanyProfile,
  DashboardSkill,
  buildCompanyJsonFromRow,
  mergeShortJsonWithCompanyRow,
  normalizeCompanySummary,
  normalizeCompanyProfile,
  normalizeDashboardSkills
} from "@/src/lib/companyData";
import { SkillRoadmapDefinition, SKILL_TOPICS_ROADMAP } from "@/src/data/skillTopics";
import {
  readPublicCatalogCache,
  writePublicCatalogCache
} from "@/src/lib/indexedDbCache";

export interface CompanyListingItem {
  company_id: number;
  short_json: any;
  summary: CompanySummary;
}

export interface CompanyDetailResult {
  company_id: number;
  short_json: any;
  full_json: any;
  summary: CompanySummary;
  profile: CompanyProfile;
}

export interface CompanySkillsResult {
  skills: DashboardSkill[];
  roadmaps: Record<number, SkillRoadmapDefinition>;
}

export interface CompanyRadarRecord {
  company_id: number;
  short_json: any;
  full_json: any;
  skill_levels: Array<{
    skill_set_id: number;
    skill_set_name: string;
    short_name: string;
    required_level: number;
  }>;
}

interface SkillMasterCatalogCache {
  masterRows: Array<{ skill_set_id: number; skill_set_name?: string; short_name?: string }>;
  profRows: Array<{
    proficiency_level_id: number;
    proficiency_name?: string;
    proficiency_code?: string;
  }>;
  topicsRows: Array<{ skill_set_id: number; level_number: number; topics?: string; topic?: string }>;
}

export interface FetchCacheOptions {
  forceRefresh?: boolean;
}

const POSTGREST_PAGE_SIZE = 1000;
const MAX_POSTGREST_PAGES = 50;

const LIST_CACHE_TTL_MS = 10 * 60 * 1000;
const DETAIL_CACHE_TTL_MS = 15 * 60 * 1000;
const MASTER_CATALOG_TTL_MS = 60 * 60 * 1000;
const BACKGROUND_REFRESH_THROTTLE_MS = 30 * 1000;

const inFlightRequests = new Map<string, Promise<unknown>>();
const lastBackgroundRefreshAt = new Map<string, number>();

function runDeduplicated<T>(key: string, task: () => Promise<T>): Promise<T> {
  const existing = inFlightRequests.get(key) as Promise<T> | undefined;
  if (existing) {
    return existing;
  }
  const promise = task().finally(() => {
    if (inFlightRequests.get(key) === promise) {
      inFlightRequests.delete(key);
    }
  });
  inFlightRequests.set(key, promise);
  return promise;
}

function shouldThrottleBackgroundRefresh(key: string): boolean {
  const lastAt = lastBackgroundRefreshAt.get(key) || 0;
  return Date.now() - lastAt < BACKGROUND_REFRESH_THROTTLE_MS;
}

function scheduleBackgroundRefresh<T>(
  cacheKey: string,
  fetcher: () => Promise<T>,
  onSuccess?: (data: T) => void
): void {
  if (isSupabaseInCooldown() || shouldThrottleBackgroundRefresh(cacheKey)) {
    return;
  }
  lastBackgroundRefreshAt.set(cacheKey, Date.now());
  void fetcher()
    .then((fresh) => {
      if (onSuccess && fresh !== null && fresh !== undefined) {
        onSuccess(fresh);
      }
    })
    .catch(() => {
      // Cached data remains active; background refresh failure stays non-fatal.
    });
}

function isCacheFresh(updatedAt: number, ttlMs: number): boolean {
  return Date.now() - updatedAt < ttlMs;
}

function dedupeCompaniesList(items: CompanyListingItem[]): CompanyListingItem[] {
  const byId = new Map<number, CompanyListingItem>();
  for (const item of items) {
    const id = Number(item?.company_id);
    if (!Number.isFinite(id) || id <= 0 || byId.has(id)) continue;
    byId.set(id, { ...item, company_id: id });
  }
  return Array.from(byId.values()).sort((a, b) => a.company_id - b.company_id);
}

function dedupeRadarDataset(items: CompanyRadarRecord[]): CompanyRadarRecord[] {
  const byId = new Map<number, CompanyRadarRecord>();
  for (const item of items) {
    const id = Number(item?.company_id);
    if (!Number.isFinite(id) || id <= 0 || byId.has(id)) continue;
    byId.set(id, { ...item, company_id: id });
  }
  return Array.from(byId.values()).sort((a, b) => a.company_id - b.company_id);
}

function deriveListingFromRadar(records: CompanyRadarRecord[]): CompanyListingItem[] {
  return dedupeCompaniesList(
    records.map((rec) => ({
      company_id: rec.company_id,
      short_json: rec.short_json,
      summary: normalizeCompanySummary(rec.short_json, rec.company_id)
    }))
  );
}

/**
 * Paginates a Supabase query in chunks of 1,000 rows so PostgREST's default
 * max_rows limit never silently truncates large datasets (e.g. company_skill_levels).
 * Bounded by MAX_POSTGREST_PAGES and SUPABASE_REQUEST_TIMEOUT_MS per page.
 */
async function fetchAllRows<T = any>(
  buildPageQuery: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: any }>
): Promise<T[]> {
  const allRows: T[] = [];
  let offset = 0;

  for (let page = 0; page < MAX_POSTGREST_PAGES; page++) {
    const { data, error } = await withTimeout(
      Promise.resolve(buildPageQuery(offset, offset + POSTGREST_PAGE_SIZE - 1)),
      SUPABASE_REQUEST_TIMEOUT_MS
    );
    if (error) {
      throw error;
    }
    const batch = data || [];
    allRows.push(...batch);
    if (batch.length < POSTGREST_PAGE_SIZE) {
      break;
    }
    offset += POSTGREST_PAGE_SIZE;
  }

  return allRows;
}

const COMPANIES_SUMMARY_COLUMNS =
  "company_id, name, short_name, category, incorporation_year, headquarters_address, employee_size, website_url";

const COMPANIES_FULL_COLUMNS =
  "company_id, name, short_name, category, incorporation_year, nature_of_company, headquarters_address, office_count, employee_size, website_url, linkedin_url, twitter_handle, facebook_url, instagram_url, primary_contact_email, primary_phone_number, overview_text, vision_statement, mission_statement, legal_issues, carbon_footprint";

async function fetchCompaniesFromNetwork(): Promise<CompanyListingItem[]> {
  return runDeduplicated("network:companies_list", async () => {
    const client = requireSupabaseClient();

    try {
      const [jsonRows, baseRows] = await Promise.all([
        fetchAllRows((from, to) =>
          client
            .from("company_json")
            .select("company_id, short_json")
            .order("company_id", { ascending: true })
            .range(from, to)
        ),
        fetchAllRows((from, to) =>
          client
            .from("companies")
            .select(COMPANIES_SUMMARY_COLUMNS)
            .order("company_id", { ascending: true })
            .range(from, to)
        )
      ]);

      const baseById = new Map<number, Record<string, any>>();
      baseRows.forEach((row: any) => {
        const id = Number(row.company_id);
        if (Number.isFinite(id) && id > 0) {
          baseById.set(id, row);
        }
      });

      const mergedById = new Map<number, CompanyListingItem>();

      // 1. Preserve all existing company_json records (deduplicated by company_id)
      jsonRows.forEach((row: any) => {
        const id = Number(row.company_id);
        if (!Number.isFinite(id) || id <= 0 || mergedById.has(id)) return;
        const enrichedShort = mergeShortJsonWithCompanyRow(row.short_json, baseById.get(id), id);
        mergedById.set(id, {
          company_id: id,
          short_json: enrichedShort,
          summary: normalizeCompanySummary(enrichedShort, id)
        });
      });

      // 2. Include any public.companies records missing from public.company_json
      baseById.forEach((baseRow, id) => {
        if (mergedById.has(id)) return;
        const built = buildCompanyJsonFromRow(baseRow);
        mergedById.set(id, {
          company_id: id,
          short_json: built.short_json,
          summary: normalizeCompanySummary(built.short_json, id)
        });
      });

      const result = Array.from(mergedById.values()).sort((a, b) => a.company_id - b.company_id);
      if (result.length > 0) {
        await writePublicCatalogCache("companies_list", result);
      }
      markSupabaseSuccess();
      return result;
    } catch (err) {
      markSupabaseFailure(err);
      throw err;
    }
  });
}

async function readCompaniesCacheFallback(): Promise<CompanyListingItem[] | null> {
  const listEntry = await readPublicCatalogCache<CompanyListingItem[]>("companies_list");
  if (listEntry?.data && listEntry.data.length > 0) {
    return dedupeCompaniesList(listEntry.data);
  }

  // Reuse full radar dataset cache if companies_list is not cached yet
  const radarEntry = await readPublicCatalogCache<CompanyRadarRecord[]>("company_radar_dataset");
  if (radarEntry?.data && radarEntry.data.length > 0) {
    const derived = deriveListingFromRadar(radarEntry.data);
    if (derived.length > 0) {
      await writePublicCatalogCache("companies_list", derived);
      return derived;
    }
  }

  return null;
}

/**
 * Fetches all companies with IndexedDB cache, background refresh when stale,
 * deduplication, and automatic fallback to cached records during Supabase outages.
 */
export async function fetchCompanies(
  options: FetchCacheOptions = {},
  onBackgroundRefresh?: (items: CompanyListingItem[]) => void
): Promise<CompanyListingItem[]> {
  const { forceRefresh = false } = options;

  if (!forceRefresh) {
    const cachedEntry = await readPublicCatalogCache<CompanyListingItem[]>("companies_list");
    if (cachedEntry?.data && cachedEntry.data.length > 0) {
      const deduped = dedupeCompaniesList(cachedEntry.data);
      if (!isCacheFresh(cachedEntry.updatedAt, LIST_CACHE_TTL_MS)) {
        scheduleBackgroundRefresh("companies_list", fetchCompaniesFromNetwork, onBackgroundRefresh);
      }
      return deduped;
    }
  }

  if (!isSupabaseConfigured || (!forceRefresh && isSupabaseInCooldown())) {
    const fallback = await readCompaniesCacheFallback();
    if (fallback && fallback.length > 0) {
      return fallback;
    }
  }

  try {
    const live = await fetchCompaniesFromNetwork();
    if (live.length > 0) {
      return live;
    }
    const fallback = await readCompaniesCacheFallback();
    return fallback && fallback.length > 0 ? fallback : live;
  } catch (err) {
    const fallback = await readCompaniesCacheFallback();
    if (fallback && fallback.length > 0) {
      return fallback;
    }
    throw err;
  }
}

function queryRetryPolicy(failureCount: number, error: unknown): boolean {
  if (failureCount >= 1) return false;
  if (isRateLimitError(error) || isSupabaseInCooldown()) return false;
  return true;
}

/**
 * 1. useCompanies()
 * Fetches all company cards / listings with IndexedDB fallback & background sync.
 */
export function useCompanies() {
  const queryClient = useQueryClient();
  return useQuery<CompanyListingItem[]>({
    queryKey: ["companies"],
    staleTime: LIST_CACHE_TTL_MS,
    retry: queryRetryPolicy,
    queryFn: () =>
      fetchCompanies({}, (fresh) => {
        if (fresh.length > 0) {
          queryClient.setQueryData(["companies"], fresh);
        }
      })
  });
}

async function fetchCompanyProfileFromNetwork(
  companyId: number
): Promise<CompanyDetailResult | null> {
  return runDeduplicated(`network:company_profile:${companyId}`, async () => {
    const client = requireSupabaseClient();

    try {
      const [jsonRes, baseRes] = await withTimeout(
        Promise.all([
          client
            .from("company_json")
            .select("company_id, short_json, full_json")
            .eq("company_id", companyId)
            .maybeSingle(),
          client
            .from("companies")
            .select(COMPANIES_FULL_COLUMNS)
            .eq("company_id", companyId)
            .maybeSingle()
        ]),
        SUPABASE_REQUEST_TIMEOUT_MS
      );

      if (jsonRes.error) {
        throw jsonRes.error;
      }
      if (baseRes.error) {
        throw baseRes.error;
      }

      let result: CompanyDetailResult | null = null;
      if (jsonRes.data) {
        const enrichedShort = mergeShortJsonWithCompanyRow(
          jsonRes.data.short_json,
          baseRes.data || undefined,
          jsonRes.data.company_id
        );
        result = {
          company_id: jsonRes.data.company_id,
          short_json: enrichedShort,
          full_json: jsonRes.data.full_json,
          summary: normalizeCompanySummary(enrichedShort, jsonRes.data.company_id),
          profile: normalizeCompanyProfile(jsonRes.data.full_json, enrichedShort)
        };
      } else if (baseRes.data) {
        const built = buildCompanyJsonFromRow(baseRes.data);
        result = {
          company_id: built.company_id,
          short_json: built.short_json,
          full_json: built.full_json,
          summary: normalizeCompanySummary(built.short_json, built.company_id),
          profile: normalizeCompanyProfile(built.full_json, built.short_json)
        };
      }

      if (result) {
        await writePublicCatalogCache(`company_profile:${companyId}`, result);
      }
      markSupabaseSuccess();
      return result;
    } catch (err) {
      markSupabaseFailure(err);
      throw err;
    }
  });
}

async function readCompanyProfileCacheFallback(
  companyId: number
): Promise<CompanyDetailResult | null> {
  const direct = await readPublicCatalogCache<CompanyDetailResult>(`company_profile:${companyId}`);
  if (direct?.data) {
    return direct.data;
  }

  // Reconstruct from full radar cache if available offline
  const radarEntry = await readPublicCatalogCache<CompanyRadarRecord[]>("company_radar_dataset");
  const match = radarEntry?.data?.find((r) => Number(r.company_id) === companyId);
  if (match) {
    return {
      company_id: match.company_id,
      short_json: match.short_json,
      full_json: match.full_json,
      summary: normalizeCompanySummary(match.short_json, match.company_id),
      profile: normalizeCompanyProfile(match.full_json, match.short_json)
    };
  }

  return null;
}

/**
 * Fetches full company details for a specific company_id with IndexedDB cache
 * and seamless offline/outage fallback.
 */
export async function fetchCompanyProfile(
  companyId: number,
  options: FetchCacheOptions = {},
  onBackgroundRefresh?: (detail: CompanyDetailResult | null) => void
): Promise<CompanyDetailResult | null> {
  const { forceRefresh = false } = options;
  const cacheKey = `company_profile:${companyId}`;

  if (!forceRefresh) {
    const cached = await readPublicCatalogCache<CompanyDetailResult>(cacheKey);
    if (cached?.data) {
      if (!isCacheFresh(cached.updatedAt, DETAIL_CACHE_TTL_MS)) {
        scheduleBackgroundRefresh(
          cacheKey,
          () => fetchCompanyProfileFromNetwork(companyId),
          onBackgroundRefresh
        );
      }
      return cached.data;
    }
  }

  if (!isSupabaseConfigured || (!forceRefresh && isSupabaseInCooldown())) {
    const fallback = await readCompanyProfileCacheFallback(companyId);
    if (fallback) {
      return fallback;
    }
  }

  try {
    const live = await fetchCompanyProfileFromNetwork(companyId);
    if (live) {
      return live;
    }
    const fallback = await readCompanyProfileCacheFallback(companyId);
    return fallback || live;
  } catch (err) {
    const fallback = await readCompanyProfileCacheFallback(companyId);
    if (fallback) {
      return fallback;
    }
    throw err;
  }
}

/**
 * 2. useCompanyProfile(id)
 * Fetches full company details from Supabase (with IndexedDB cache & fallback).
 */
export function useCompanyProfile(companyId: number | null | undefined) {
  const queryClient = useQueryClient();
  return useQuery<CompanyDetailResult | null>({
    queryKey: ["company_profile", companyId],
    enabled: companyId !== null && companyId !== undefined && companyId > 0,
    staleTime: DETAIL_CACHE_TTL_MS,
    retry: queryRetryPolicy,
    queryFn: async () => {
      if (!companyId || companyId <= 0) return null;
      return fetchCompanyProfile(companyId, {}, (fresh) => {
        if (fresh) {
          queryClient.setQueryData(["company_profile", companyId], fresh);
        }
      });
    }
  });
}

async function fetchSkillMasterCatalog(): Promise<SkillMasterCatalogCache> {
  const cached = await readPublicCatalogCache<SkillMasterCatalogCache>("skill_master_catalog");
  if (cached?.data && isCacheFresh(cached.updatedAt, MASTER_CATALOG_TTL_MS)) {
    return cached.data;
  }

  if (!isSupabaseConfigured || isSupabaseInCooldown()) {
    if (cached?.data) return cached.data;
  }

  return runDeduplicated("network:skill_master_catalog", async () => {
    const client = requireSupabaseClient();
    try {
      const [masterRes, profRes, topicsRows] = await Promise.all([
        withTimeout(
          Promise.resolve(
            client.from("skill_set_master").select("skill_set_id, skill_set_name, short_name")
          ),
          SUPABASE_REQUEST_TIMEOUT_MS
        ),
        withTimeout(
          Promise.resolve(
            client
              .from("proficiency_levels")
              .select("proficiency_level_id, proficiency_name, proficiency_code")
          ),
          SUPABASE_REQUEST_TIMEOUT_MS
        ),
        fetchAllRows((from, to) =>
          client
            .from("skill_set_topics")
            .select("skill_set_id, level_number, topics")
            .order("skill_set_id", { ascending: true })
            .order("level_number", { ascending: true })
            .range(from, to)
        )
      ]);

      if (masterRes.error) throw masterRes.error;
      if (profRes.error) throw profRes.error;

      const catalog: SkillMasterCatalogCache = {
        masterRows: masterRes.data || [],
        profRows: profRes.data || [],
        topicsRows: topicsRows || []
      };

      if (catalog.masterRows.length > 0 || catalog.topicsRows.length > 0) {
        await writePublicCatalogCache("skill_master_catalog", catalog);
      }
      markSupabaseSuccess();
      return catalog;
    } catch (err) {
      markSupabaseFailure(err);
      if (cached?.data) {
        return cached.data;
      }
      throw err;
    }
  });
}

function buildCompanySkillsResult(
  skillLevelRows: Array<{
    skill_set_id: number;
    required_level: number;
    required_proficiency_level_id?: number;
    skill_set_name?: string;
  }>,
  catalog: SkillMasterCatalogCache | null
): CompanySkillsResult {
  const masterMap: Record<number, string> = {};
  (catalog?.masterRows || []).forEach((m) => {
    masterMap[m.skill_set_id] = m.skill_set_name || m.short_name || `Skill ${m.skill_set_id}`;
  });

  const profMap: Record<number, string> = {};
  (catalog?.profRows || []).forEach((p) => {
    profMap[p.proficiency_level_id] = p.proficiency_name || p.proficiency_code || "Proficient";
  });

  const rawSkillLevels = skillLevelRows.map((row) => ({
    skill_set_id: row.skill_set_id,
    skill_set_name:
      row.skill_set_name || masterMap[row.skill_set_id] || `Skill #${row.skill_set_id}`,
    required_level: Number(row.required_level) || 1,
    required_proficiency:
      (row.required_proficiency_level_id && profMap[row.required_proficiency_level_id]) ||
      "Proficient"
  }));

  const normalizedSkills = normalizeDashboardSkills(rawSkillLevels);

  const roadmaps: Record<number, SkillRoadmapDefinition> = {};
  (catalog?.topicsRows || []).forEach((t) => {
    const sId = t.skill_set_id;
    if (!roadmaps[sId]) {
      roadmaps[sId] = {
        skill_set_id: sId,
        skill_set_name: masterMap[sId] || `Skill #${sId}`,
        levels: []
      };
    }
    roadmaps[sId].levels.push({
      level_number: Number(t.level_number) || 1,
      topic: String(t.topics || t.topic || `Competency Level ${t.level_number}`)
    });
  });

  Object.values(roadmaps).forEach((r) => {
    r.levels.sort((a, b) => a.level_number - b.level_number);
  });

  return {
    skills: normalizedSkills,
    roadmaps: Object.keys(roadmaps).length > 0 ? roadmaps : SKILL_TOPICS_ROADMAP
  };
}

async function fetchCompanySkillsFromNetwork(companyId: number): Promise<CompanySkillsResult> {
  return runDeduplicated(`network:company_skills:${companyId}`, async () => {
    const client = requireSupabaseClient();

    try {
      const [skillLevelsRes, catalog] = await Promise.all([
        withTimeout(
          Promise.resolve(
            client
              .from("company_skill_levels")
              .select("company_id, skill_set_id, required_level, required_proficiency_level_id")
              .eq("company_id", companyId)
          ),
          SUPABASE_REQUEST_TIMEOUT_MS
        ),
        fetchSkillMasterCatalog()
      ]);

      if (skillLevelsRes.error) {
        throw skillLevelsRes.error;
      }

      const result = buildCompanySkillsResult(skillLevelsRes.data || [], catalog);
      if (result.skills.length > 0) {
        await writePublicCatalogCache(`company_skills:${companyId}`, result);
      }
      markSupabaseSuccess();
      return result;
    } catch (err) {
      markSupabaseFailure(err);
      throw err;
    }
  });
}

async function readCompanySkillsCacheFallback(
  companyId: number
): Promise<CompanySkillsResult | null> {
  const direct = await readPublicCatalogCache<CompanySkillsResult>(`company_skills:${companyId}`);
  if (direct?.data && direct.data.skills.length > 0) {
    return direct.data;
  }

  // Reconstruct from cached radar dataset + master catalog if offline
  const [radarEntry, catalogEntry] = await Promise.all([
    readPublicCatalogCache<CompanyRadarRecord[]>("company_radar_dataset"),
    readPublicCatalogCache<SkillMasterCatalogCache>("skill_master_catalog")
  ]);

  const match = radarEntry?.data?.find((r) => Number(r.company_id) === companyId);
  if (match && match.skill_levels && match.skill_levels.length > 0) {
    return buildCompanySkillsResult(match.skill_levels, catalogEntry?.data || null);
  }

  return null;
}

/**
 * Fetches skill levels, proficiency names, master descriptions, and 10-level topic roadmaps
 * for a specific company_id with IndexedDB caching & fallback.
 */
export async function fetchCompanySkills(
  companyId: number,
  options: FetchCacheOptions = {},
  onBackgroundRefresh?: (res: CompanySkillsResult) => void
): Promise<CompanySkillsResult> {
  const { forceRefresh = false } = options;
  const cacheKey = `company_skills:${companyId}`;

  if (!forceRefresh) {
    const cached = await readPublicCatalogCache<CompanySkillsResult>(cacheKey);
    if (cached?.data && cached.data.skills.length > 0) {
      if (!isCacheFresh(cached.updatedAt, DETAIL_CACHE_TTL_MS)) {
        scheduleBackgroundRefresh(
          cacheKey,
          () => fetchCompanySkillsFromNetwork(companyId),
          onBackgroundRefresh
        );
      }
      return cached.data;
    }
  }

  if (!isSupabaseConfigured || (!forceRefresh && isSupabaseInCooldown())) {
    const fallback = await readCompanySkillsCacheFallback(companyId);
    if (fallback) {
      return fallback;
    }
  }

  try {
    const live = await fetchCompanySkillsFromNetwork(companyId);
    if (live.skills.length > 0) {
      return live;
    }
    const fallback = await readCompanySkillsCacheFallback(companyId);
    return fallback || live;
  } catch (err) {
    const fallback = await readCompanySkillsCacheFallback(companyId);
    if (fallback) {
      return fallback;
    }
    throw err;
  }
}

/**
 * 3. useCompanySkills(id)
 * Queries company_skill_levels, skill_set_master, proficiency_levels, and skill_set_topics.
 */
export function useCompanySkills(companyId: number | null | undefined) {
  const queryClient = useQueryClient();
  return useQuery<CompanySkillsResult>({
    queryKey: ["company_skills", companyId],
    enabled: companyId !== null && companyId !== undefined && companyId > 0,
    staleTime: DETAIL_CACHE_TTL_MS,
    retry: queryRetryPolicy,
    queryFn: async () => {
      if (!companyId || companyId <= 0) {
        return {
          skills: [],
          roadmaps: {}
        };
      }
      return fetchCompanySkills(companyId, {}, (fresh) => {
        if (fresh.skills.length > 0) {
          queryClient.setQueryData(["company_skills", companyId], fresh);
        }
      });
    }
  });
}

async function fetchRadarDatasetFromNetwork(): Promise<CompanyRadarRecord[]> {
  return runDeduplicated("network:company_radar_dataset", async () => {
    const client = requireSupabaseClient();

    try {
      const [jsonRows, baseRows, skillRows, masterRes] = await Promise.all([
        fetchAllRows((from, to) =>
          client
            .from("company_json")
            .select("company_id, short_json, full_json")
            .order("company_id", { ascending: true })
            .range(from, to)
        ),
        fetchAllRows((from, to) =>
          client
            .from("companies")
            .select(COMPANIES_FULL_COLUMNS)
            .order("company_id", { ascending: true })
            .range(from, to)
        ),
        fetchAllRows((from, to) =>
          client
            .from("company_skill_levels")
            .select("company_id, skill_set_id, required_level")
            .order("company_id", { ascending: true })
            .order("skill_set_id", { ascending: true })
            .range(from, to)
        ),
        withTimeout(
          Promise.resolve(
            client.from("skill_set_master").select("skill_set_id, skill_set_name, short_name")
          ),
          SUPABASE_REQUEST_TIMEOUT_MS
        )
      ]);

      if (masterRes.error) {
        throw masterRes.error;
      }

      const masterMap: Record<number, { name: string; short: string }> = {};
      (masterRes.data || []).forEach((m: any) => {
        masterMap[Number(m.skill_set_id)] = {
          name: String(m.skill_set_name || `Skill #${m.skill_set_id}`),
          short: String(m.short_name || m.skill_set_name || `S${m.skill_set_id}`)
        };
      });

      const skillsByCompany = new Map<
        number,
        Array<{
          skill_set_id: number;
          skill_set_name: string;
          short_name: string;
          required_level: number;
        }>
      >();

      skillRows.forEach((row: any) => {
        const cid = Number(row.company_id);
        const sid = Number(row.skill_set_id);
        const meta = masterMap[sid] || { name: `Skill #${sid}`, short: `S${sid}` };
        const list = skillsByCompany.get(cid) || [];
        // Deduplicate skill_set_id within a company
        if (!list.some((s) => s.skill_set_id === sid)) {
          list.push({
            skill_set_id: sid,
            skill_set_name: meta.name,
            short_name: meta.short,
            required_level: Number(row.required_level) || 1
          });
          skillsByCompany.set(cid, list);
        }
      });

      const baseById = new Map<number, Record<string, any>>();
      baseRows.forEach((row: any) => {
        const cid = Number(row.company_id);
        if (Number.isFinite(cid) && cid > 0) {
          baseById.set(cid, row);
        }
      });

      const recordsById = new Map<number, CompanyRadarRecord>();

      // 1. Existing company_json records (preserving existing payloads untouched)
      jsonRows.forEach((row: any) => {
        const cid = Number(row.company_id);
        if (!Number.isFinite(cid) || cid <= 0 || recordsById.has(cid)) return;
        const enrichedShort = mergeShortJsonWithCompanyRow(row.short_json, baseById.get(cid), cid);
        recordsById.set(cid, {
          company_id: cid,
          short_json: enrichedShort,
          full_json: row.full_json || {},
          skill_levels: skillsByCompany.get(cid) || []
        });
      });

      // 2. Newly added public.companies records absent from company_json (e.g. IDs 117-148)
      baseById.forEach((baseRow, cid) => {
        if (recordsById.has(cid)) return;
        const built = buildCompanyJsonFromRow(baseRow);
        recordsById.set(cid, {
          company_id: cid,
          short_json: built.short_json,
          full_json: built.full_json,
          skill_levels: skillsByCompany.get(cid) || []
        });
      });

      const result = Array.from(recordsById.values()).sort((a, b) => a.company_id - b.company_id);

      if (result.length > 0) {
        await writePublicCatalogCache("company_radar_dataset", result);
        // Cross-populate companies_list so Company Directory & Landing reuse cached records
        const derivedListing = deriveListingFromRadar(result);
        if (derivedListing.length > 0) {
          await writePublicCatalogCache("companies_list", derivedListing);
        }
      }

      markSupabaseSuccess();
      return result;
    } catch (err) {
      markSupabaseFailure(err);
      throw err;
    }
  });
}

/**
 * Fetches all companies (150 records across company_json + companies) and all associated
 * skill mappings (paginated across PostgREST 1,000-row limits) with IndexedDB caching & fallback.
 */
export async function fetchAllCompanyRadarDataset(
  options: FetchCacheOptions = {},
  onBackgroundRefresh?: (records: CompanyRadarRecord[]) => void
): Promise<CompanyRadarRecord[]> {
  const { forceRefresh = false } = options;

  if (!forceRefresh) {
    const cached = await readPublicCatalogCache<CompanyRadarRecord[]>("company_radar_dataset");
    if (cached?.data && cached.data.length > 0) {
      const deduped = dedupeRadarDataset(cached.data);
      if (!isCacheFresh(cached.updatedAt, LIST_CACHE_TTL_MS)) {
        scheduleBackgroundRefresh(
          "company_radar_dataset",
          fetchRadarDatasetFromNetwork,
          onBackgroundRefresh
        );
      }
      return deduped;
    }
  }

  if (!isSupabaseConfigured || (!forceRefresh && isSupabaseInCooldown())) {
    const cached = await readPublicCatalogCache<CompanyRadarRecord[]>("company_radar_dataset");
    if (cached?.data && cached.data.length > 0) {
      return dedupeRadarDataset(cached.data);
    }
  }

  try {
    const live = await fetchRadarDatasetFromNetwork();
    if (live.length > 0) {
      return live;
    }
    const cached = await readPublicCatalogCache<CompanyRadarRecord[]>("company_radar_dataset");
    return cached?.data && cached.data.length > 0 ? dedupeRadarDataset(cached.data) : live;
  } catch (err) {
    const cached = await readPublicCatalogCache<CompanyRadarRecord[]>("company_radar_dataset");
    if (cached?.data && cached.data.length > 0) {
      return dedupeRadarDataset(cached.data);
    }
    throw err;
  }
}

export function useCompanyRadarDataset() {
  const queryClient = useQueryClient();
  return useQuery<CompanyRadarRecord[]>({
    queryKey: ["company_radar_dataset"],
    staleTime: LIST_CACHE_TTL_MS,
    retry: queryRetryPolicy,
    queryFn: () =>
      fetchAllCompanyRadarDataset({}, (fresh) => {
        if (fresh.length > 0) {
          queryClient.setQueryData(["company_radar_dataset"], fresh);
          queryClient.setQueryData(["companies"], deriveListingFromRadar(fresh));
        }
      })
  });
}

export function __clearCompanyApiInFlightForTests(): void {
  inFlightRequests.clear();
  lastBackgroundRefreshAt.clear();
}
