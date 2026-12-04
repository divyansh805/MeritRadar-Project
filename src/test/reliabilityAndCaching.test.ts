import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  readPublicCatalogCache,
  writePublicCatalogCache,
  listPendingSubmissions,
  upsertPendingSubmission,
  sanitizeCachePayload,
  isAllowedPublicCatalogKey,
  __resetIndexedDbCacheForTests
} from "../lib/indexedDbCache";
import * as supabaseMod from "../lib/supabaseClient";
import {
  fetchCompanies,
  fetchCompanyProfile,
  fetchCompanySkills,
  fetchAllCompanyRadarDataset,
  __clearCompanyApiInFlightForTests
} from "../lib/companyApi";
import {
  submitCandidateProfileToSupabase,
  syncPendingSubmissionsForUser,
  getLatestPendingDraftForUser,
  computeProfileFingerprint,
  MAX_AUTO_SYNC_ATTEMPTS,
  __resetSubmissionSyncForTests
} from "../lib/submissionSync";
import { BLANK_CANDIDATE_PROFILE } from "../lib/candidateApi";
import type { CandidateProfile } from "../types/talentMatch";
import { ThemeProvider } from "../context/ThemeContext";
import { TooltipProvider } from "../components/ui/tooltip";
import { AuthProvider } from "../context/AuthContext";
import { CompanyProvider } from "../context/CompanyContext";
import { CandidateProvider } from "../context/CandidateContext";
import { LandingPage } from "../pages/LandingPage";

function createFakeSupabaseClient(handlers: {
  companyJsonRows?: any[];
  companiesRows?: any[];
  skillLevelRows?: any[];
  masterRows?: any[];
  profRows?: any[];
  topicRows?: any[];
  sessionUserId?: string | null;
  shouldFailCatalog?: Error | null;
  shouldFailAuthUpdate?: Error | null;
  shouldFailUpsert?: Error | null;
  onAuthUpdate?: (payload: any) => void;
  onProfileUpsert?: (payload: any) => void;
  onQueryTable?: (table: string) => void;
}) {
  const makeBuilder = (table: string) => {
    const state: { eqCol?: string; eqVal?: any; rangeFrom?: number; rangeTo?: number } = {};
    const builder: any = {
      select: () => builder,
      order: () => builder,
      eq: (col: string, val: any) => {
        state.eqCol = col;
        state.eqVal = val;
        return builder;
      },
      range: (from: number, to: number) => {
        state.rangeFrom = from;
        state.rangeTo = to;
        return builder;
      },
      maybeSingle: async () => {
        handlers.onQueryTable?.(table);
        if (handlers.shouldFailCatalog) {
          return { data: null, error: handlers.shouldFailCatalog };
        }
        const rows =
          table === "company_json"
            ? handlers.companyJsonRows || []
            : table === "companies"
            ? handlers.companiesRows || []
            : [];
        const found =
          state.eqCol === "company_id"
            ? rows.find((r) => Number(r.company_id) === Number(state.eqVal)) || null
            : rows[0] || null;
        return { data: found, error: null };
      },
      upsert: async (payload: any) => {
        handlers.onQueryTable?.(table);
        if (handlers.shouldFailUpsert) {
          return { data: null, error: handlers.shouldFailUpsert };
        }
        handlers.onProfileUpsert?.(payload);
        return { data: payload, error: null };
      },
      then: (resolve: (val: any) => void, reject?: (err: any) => void) => {
        try {
          handlers.onQueryTable?.(table);
          if (handlers.shouldFailCatalog) {
            resolve({ data: null, error: handlers.shouldFailCatalog });
            return;
          }
          let rows: any[] = [];
          if (table === "company_json") rows = handlers.companyJsonRows || [];
          else if (table === "companies") rows = handlers.companiesRows || [];
          else if (table === "company_skill_levels") rows = handlers.skillLevelRows || [];
          else if (table === "skill_set_master") rows = handlers.masterRows || [];
          else if (table === "proficiency_levels") rows = handlers.profRows || [];
          else if (table === "skill_set_topics") rows = handlers.topicRows || [];

          if (state.eqCol === "company_id") {
            rows = rows.filter((r) => Number(r.company_id) === Number(state.eqVal));
          }
          if (state.rangeFrom !== undefined && state.rangeTo !== undefined) {
            rows = rows.slice(state.rangeFrom, state.rangeTo + 1);
          }
          resolve({ data: rows, error: null });
        } catch (err) {
          reject?.(err);
        }
      }
    };
    return builder;
  };

  return {
    from: (table: string) => makeBuilder(table),
    auth: {
      getSession: async () => ({
        data: {
          session: handlers.sessionUserId
            ? { user: { id: handlers.sessionUserId } }
            : null
        },
        error: null
      }),
      updateUser: async (payload: any) => {
        if (handlers.shouldFailAuthUpdate) {
          return { data: null, error: handlers.shouldFailAuthUpdate };
        }
        handlers.onAuthUpdate?.(payload);
        return { data: { user: { id: handlers.sessionUserId } }, error: null };
      }
    }
  } as any;
}

describe("MeritRadar Reliability, IndexedDB Caching, Submission Sync & Security", () => {
  beforeEach(() => {
    __resetIndexedDbCacheForTests();
    __clearCompanyApiInFlightForTests();
    __resetSubmissionSyncForTests();
    supabaseMod.__resetSupabaseHealthForTests();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("1. Normal operation: fetches, deduplicates, caches read-only catalog in IndexedDB, and serves repeated reads from cache", async () => {
    let companyQueries = 0;
    const fakeClient = createFakeSupabaseClient({
      companyJsonRows: [
        {
          company_id: 1,
          short_json: { name: "Accenture plc", short_name: "Accenture", category: "Enterprise" },
          full_json: { overview_text: "Global services" }
        },
        // Duplicate ID should be deduplicated cleanly
        {
          company_id: 1,
          short_json: { name: "Accenture Duplicate", short_name: "AccDup" },
          full_json: {}
        }
      ],
      companiesRows: [
        {
          company_id: 1,
          name: "Accenture plc",
          short_name: "Accenture",
          category: "Enterprise",
          website_url: "https://www.accenture.com"
        },
        {
          company_id: 117,
          name: "Zoho Corporation",
          short_name: "Zoho",
          category: "SaaS",
          incorporation_year: 1996,
          website_url: "https://www.zoho.com"
        }
      ],
      onQueryTable: (table) => {
        if (table === "companies") companyQueries += 1;
      }
    });

    vi.spyOn(supabaseMod, "requireSupabaseClient").mockReturnValue(fakeClient);

    // Concurrent calls should deduplicate into 1 network fetch
    const [first, concurrent] = await Promise.all([fetchCompanies(), fetchCompanies()]);
    expect(first).toHaveLength(2);
    expect(concurrent).toHaveLength(2);
    expect(first.map((c) => c.company_id)).toEqual([1, 117]);
    expect(companyQueries).toBe(1);

    // Subsequent fresh read must reuse IndexedDB cache without hitting Supabase
    const cachedRead = await fetchCompanies();
    expect(cachedRead).toHaveLength(2);
    expect(companyQueries).toBe(1);

    const cacheEntry = await readPublicCatalogCache("companies_list");
    expect(cacheEntry?.itemCount).toBe(2);
  });

  it("2. Outage fallback & cache preservation: falls back to cached data on timeout/outage and never overwrites cache with empty results", async () => {
    const fakeWorkingClient = createFakeSupabaseClient({
      companyJsonRows: [
        {
          company_id: 1,
          short_json: { name: "Accenture plc", short_name: "Accenture" },
          full_json: { overview_text: "Consulting & Tech" }
        }
      ],
      companiesRows: [
        { company_id: 1, name: "Accenture plc", short_name: "Accenture" },
        { company_id: 118, name: "Freshworks", short_name: "Freshworks", category: "SaaS" }
      ],
      skillLevelRows: [
        { company_id: 1, skill_set_id: 1, required_level: 8 },
        { company_id: 118, skill_set_id: 1, required_level: 7 }
      ],
      masterRows: [{ skill_set_id: 1, skill_set_name: "Data Structures & Algorithms", short_name: "DSA" }],
      profRows: [{ proficiency_level_id: 1, proficiency_name: "Proficient" }],
      topicRows: [{ skill_set_id: 1, level_number: 1, topics: "Complexity analysis" }]
    });

    const clientSpy = vi
      .spyOn(supabaseMod, "requireSupabaseClient")
      .mockReturnValue(fakeWorkingClient);

    // Warm radar + skills caches while Supabase is healthy
    const radar = await fetchAllCompanyRadarDataset();
    expect(radar).toHaveLength(2);
    await fetchCompanySkills(1);

    // Now simulate Supabase outage / timeout
    const outageClient = createFakeSupabaseClient({
      shouldFailCatalog: Object.assign(new Error("Supabase request timed out."), {
        name: "TimeoutError"
      })
    });
    clientSpy.mockReturnValue(outageClient);

    // Force network failure -> must gracefully fall back to cached companies & never wipe cache
    const recoveredCompanies = await fetchCompanies({ forceRefresh: true });
    expect(recoveredCompanies).toHaveLength(2);
    expect(recoveredCompanies.map((c) => c.company_id)).toEqual([1, 118]);

    // Even an unvisited company (#118) profile & skills reconstruct from cached radar dataset offline!
    const offlineProfile = await fetchCompanyProfile(118, { forceRefresh: true });
    expect(offlineProfile?.summary.name).toBe("Freshworks");

    const offlineSkills = await fetchCompanySkills(118, { forceRefresh: true });
    expect(offlineSkills.skills[0].skill_set_name).toBe("Data Structures & Algorithms");

    // Writing empty array must be rejected so valid cache stays intact
    const wroteEmpty = await writePublicCatalogCache("companies_list", []);
    expect(wroteEmpty).toBe(false);
    const stillValid = await readPublicCatalogCache<any[]>("companies_list");
    expect(stillValid?.data).toHaveLength(2);
  });

  it("3. Landing page renders gracefully even during cold-cache Supabase unavailability (no crash or blank screen)", () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } }
    });

    const el = React.createElement;
    const html = renderToStaticMarkup(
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

    expect(html).toContain("Getting Started");
    expect(html).toContain("How");
    expect(html).toContain("Frequently Asked Questions");
  });

  it("4. Rate-limit (429) & timeout detection triggers bounded cooldown to protect Supabase usage", () => {
    const rateLimitErr = { status: 429, message: "Too Many Requests" };
    expect(supabaseMod.isRateLimitError(rateLimitErr)).toBe(true);
    expect(supabaseMod.isSupabaseInCooldown()).toBe(false);

    supabaseMod.markSupabaseFailure(rateLimitErr, 30_000);
    expect(supabaseMod.isSupabaseInCooldown()).toBe(true);
    expect(supabaseMod.getSupabaseHealthState().status).toBe("degraded");

    supabaseMod.markSupabaseSuccess();
    expect(supabaseMod.isSupabaseInCooldown()).toBe(false);
    expect(supabaseMod.getSupabaseHealthState().status).toBe("available");
  });

  it("5. Student submission reliability: queues failed sync as pending draft in IndexedDB, prevents duplicates, and syncs on recovery", async () => {
    const userId = "user-student-123";
    const profile: CandidateProfile = {
      ...BLANK_CANDIDATE_PROFILE,
      id: `cand-${userId}`,
      userId,
      fullName: "Divya Verma",
      email: "div200758@gmail.com",
      skills: [
        {
          id: "sk-1",
          category: "COD",
          skillName: "TypeScript",
          proficiencyLevel: 8,
          bloomLevel: "EV"
        }
      ],
      isCompleted: true,
      updatedAt: "2026-12-02T06:00:00.000Z"
    };

    let authUpdateCount = 0;
    let profileUpsertCount = 0;

    // Simulate temporary Supabase outage on initial submission
    const failingClient = createFakeSupabaseClient({
      sessionUserId: userId,
      shouldFailAuthUpdate: new Error("Failed to fetch")
    });
    vi.spyOn(supabaseMod, "supabase", "get").mockReturnValue(failingClient);
    vi.spyOn(supabaseMod, "isSupabaseConfigured", "get").mockReturnValue(true);

    const failedAttempt = await submitCandidateProfileToSupabase(profile, userId, {
      kind: "candidate_profile"
    });

    expect(failedAttempt.synced).toBe(false);
    expect(failedAttempt.pending).toBe(true);
    expect(failedAttempt.status).toBe("pending");

    const queued = await listPendingSubmissions<CandidateProfile>(userId);
    expect(queued).toHaveLength(1);
    expect(queued[0].payload.fullName).toBe("Divya Verma");
    expect(queued[0].status).toBe("pending");

    // Verify recovery sync when Supabase comes back online
    const recoveringClient = createFakeSupabaseClient({
      sessionUserId: userId,
      onAuthUpdate: () => {
        authUpdateCount += 1;
      },
      onProfileUpsert: () => {
        profileUpsertCount += 1;
      }
    });
    vi.spyOn(supabaseMod, "supabase", "get").mockReturnValue(recoveringClient);
    supabaseMod.markSupabaseSuccess();

    const recovery = await syncPendingSubmissionsForUser(userId, { resetAttemptLimit: true });
    expect(recovery.syncedCount).toBe(1);
    expect(recovery.remainingCount).toBe(0);
    expect(authUpdateCount).toBe(1);
    expect(profileUpsertCount).toBe(1);

    // Pending draft should be cleared after verified cloud sync
    const afterSyncPending = await getLatestPendingDraftForUser(userId);
    expect(afterSyncPending).toBeNull();

    // Retrying unchanged profile should be deduplicated without firing redundant Supabase writes
    const duplicateAttempt = await submitCandidateProfileToSupabase(profile, userId, {
      kind: "candidate_profile"
    });
    expect(duplicateAttempt.synced).toBe(true);
    expect(duplicateAttempt.deduplicated).toBe(true);
    expect(authUpdateCount).toBe(1);
  });

  it("6. Bounded retries: stops auto-retrying after MAX_AUTO_SYNC_ATTEMPTS so infinite retry loops never happen", async () => {
    const userId = "user-bounded-retry";
    const profile: CandidateProfile = {
      ...BLANK_CANDIDATE_PROFILE,
      id: `cand-${userId}`,
      userId,
      fullName: "Retry Test",
      isCompleted: true
    };

    await upsertPendingSubmission({
      id: `pending:${userId}:candidate_profile`,
      idempotencyKey: computeProfileFingerprint(profile),
      userId,
      kind: "candidate_profile",
      payload: profile,
      status: "pending",
      attempts: MAX_AUTO_SYNC_ATTEMPTS,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    let calls = 0;
    const mockClient = createFakeSupabaseClient({
      sessionUserId: userId,
      onAuthUpdate: () => {
        calls += 1;
      }
    });
    vi.spyOn(supabaseMod, "supabase", "get").mockReturnValue(mockClient);

    const res = await syncPendingSubmissionsForUser(userId, { resetAttemptLimit: false });
    expect(res.syncedCount).toBe(0);
    expect(res.remainingCount).toBe(1);
    expect(calls).toBe(0);
  });

  it("7. Security invariants: strips sensitive tokens/passwords, isolates per-user drafts, and enforces Auth/RLS session check", async () => {
    // Public catalog strictly rejects private student or credential keys
    expect(isAllowedPublicCatalogKey("companies_list")).toBe(true);
    expect(isAllowedPublicCatalogKey("company_profile:117")).toBe(true);
    expect(isAllowedPublicCatalogKey("candidate_profile:user1")).toBe(false);
    expect(isAllowedPublicCatalogKey("auth_session")).toBe(false);

    const blocked = await writePublicCatalogCache("candidate_profile:leak", { fullName: "Leak" });
    expect(blocked).toBe(false);

    // Credential sanitizer removes tokens/passwords/service_role keys before any local write
    const sanitized = sanitizeCachePayload({
      fullName: "Student",
      password: "super-secret-password",
      access_token: "jwt-access-token",
      refresh_token: "jwt-refresh-token",
      service_role_key: "sb_secret_123",
      nested: { token: "abc", skillName: "SQL" }
    }) as any;

    expect(sanitized.fullName).toBe("Student");
    expect(sanitized.nested.skillName).toBe("SQL");
    expect(sanitized.password).toBeUndefined();
    expect(sanitized.access_token).toBeUndefined();
    expect(sanitized.refresh_token).toBeUndefined();
    expect(sanitized.service_role_key).toBeUndefined();
    expect(sanitized.nested.token).toBeUndefined();

    // User isolation: userB cannot see userA's pending draft
    await upsertPendingSubmission({
      id: "pending:userA:candidate_profile",
      idempotencyKey: "k1",
      userId: "userA",
      kind: "candidate_profile",
      payload: { ...BLANK_CANDIDATE_PROFILE, fullName: "User A", password: "secret" },
      status: "pending",
      attempts: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    const userBDrafts = await listPendingSubmissions("userB");
    expect(userBDrafts).toHaveLength(0);
    const userADrafts = await listPendingSubmissions<any>("userA");
    expect(userADrafts).toHaveLength(1);
    expect(userADrafts[0].payload.password).toBeUndefined();

    // Session enforcement: mismatching session user cannot bypass RLS to sync another user's draft
    const mismatchClient = createFakeSupabaseClient({ sessionUserId: "different-user" });
    vi.spyOn(supabaseMod, "supabase", "get").mockReturnValue(mismatchClient);
    vi.spyOn(supabaseMod, "isSupabaseConfigured", "get").mockReturnValue(true);

    const rlsCheck = await submitCandidateProfileToSupabase(
      { ...BLANK_CANDIDATE_PROFILE, fullName: "User A" },
      "userA"
    );
    expect(rlsCheck.synced).toBe(false);
    expect(rlsCheck.pending).toBe(true);
    expect(rlsCheck.error).toContain("Active authenticated session is unavailable");
  });
});
