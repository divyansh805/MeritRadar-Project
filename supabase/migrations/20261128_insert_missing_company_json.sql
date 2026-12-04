-- Safe, non-destructive, idempotent migration to backfill missing companies
-- (IDs 117-148 and any other public.companies rows absent from public.company_json)
-- into public.company_json using compatible short_json and full_json payloads.
-- Preserves all 118 existing public.company_json rows without modification or duplicates.

BEGIN;

DO $$
DECLARE
  v_has_default boolean := false;
  v_next_json_id bigint := 0;
  v_seq_name text;
BEGIN
  SELECT (a.atthasdef OR a.attidentity IN ('a', 'd'))
  INTO v_has_default
  FROM pg_attribute a
  JOIN pg_class tbl ON tbl.oid = a.attrelid
  JOIN pg_namespace ns ON ns.oid = tbl.relnamespace
  WHERE ns.nspname = 'public'
    AND tbl.relname = 'company_json'
    AND a.attname = 'json_id'
    AND NOT a.attisdropped;

  IF COALESCE(v_has_default, false) THEN
    INSERT INTO public.company_json (company_id, short_json, full_json)
    SELECT
      c.company_id,
      jsonb_build_object(
        'company_id', c.company_id,
        'name', COALESCE(NULLIF(BTRIM(c.name), ''), 'Company #' || c.company_id::text),
        'short_name', COALESCE(NULLIF(BTRIM(c.short_name), ''), NULLIF(BTRIM(c.name), ''), 'Company #' || c.company_id::text),
        'logo_url', '',
        'category', COALESCE(NULLIF(BTRIM(c.category), ''), 'Technology'),
        'company_type', 'Dream',
        'incorporation_year', CASE
          WHEN c.incorporation_year::text ~ '^\s*\d{4}\s*$' THEN BTRIM(c.incorporation_year::text)::integer
          ELSE NULL
        END,
        'employee_size', NULLIF(BTRIM(COALESCE(c.employee_size::text, '')), ''),
        'headquarters_address', NULLIF(BTRIM(COALESCE(c.headquarters_address, '')), ''),
        'operating_countries', '',
        'office_locations', NULLIF(BTRIM(COALESCE(c.headquarters_address, '')), ''),
        'yoy_growth_rate', NULL,
        'website_url', NULLIF(BTRIM(COALESCE(c.website_url, '')), '')
      ) AS short_json,
      jsonb_build_object(
        'company_id', c.company_id,
        'name', COALESCE(NULLIF(BTRIM(c.name), ''), 'Company #' || c.company_id::text),
        'short_name', COALESCE(NULLIF(BTRIM(c.short_name), ''), NULLIF(BTRIM(c.name), ''), 'Company #' || c.company_id::text),
        'logo_url', '',
        'category', COALESCE(NULLIF(BTRIM(c.category), ''), 'Technology'),
        'company_type', 'Dream',
        'incorporation_year', CASE
          WHEN c.incorporation_year::text ~ '^\s*\d{4}\s*$' THEN BTRIM(c.incorporation_year::text)::integer
          ELSE NULL
        END,
        'nature_of_company', c.nature_of_company,
        'headquarters_address', c.headquarters_address,
        'office_count', c.office_count,
        'office_locations', c.headquarters_address,
        'employee_size', c.employee_size,
        'website_url', c.website_url,
        'linkedin_url', c.linkedin_url,
        'twitter_handle', c.twitter_handle,
        'facebook_url', c.facebook_url,
        'instagram_url', c.instagram_url,
        'primary_contact_email', c.primary_contact_email,
        'primary_phone_number', c.primary_phone_number,
        'overview_text', c.overview_text,
        'vision_statement', c.vision_statement,
        'mission_statement', c.mission_statement,
        'legal_issues', c.legal_issues,
        'carbon_footprint', c.carbon_footprint
      ) AS full_json
    FROM public.companies c
    WHERE NOT EXISTS (
      SELECT 1
      FROM public.company_json cj
      WHERE cj.company_id = c.company_id
    )
    ORDER BY c.company_id
    ON CONFLICT DO NOTHING;
  ELSE
    SELECT COALESCE(MAX(json_id), 0) INTO v_next_json_id FROM public.company_json;

    INSERT INTO public.company_json (json_id, company_id, short_json, full_json)
    SELECT
      v_next_json_id + ROW_NUMBER() OVER (ORDER BY c.company_id),
      c.company_id,
      jsonb_build_object(
        'company_id', c.company_id,
        'name', COALESCE(NULLIF(BTRIM(c.name), ''), 'Company #' || c.company_id::text),
        'short_name', COALESCE(NULLIF(BTRIM(c.short_name), ''), NULLIF(BTRIM(c.name), ''), 'Company #' || c.company_id::text),
        'logo_url', '',
        'category', COALESCE(NULLIF(BTRIM(c.category), ''), 'Technology'),
        'company_type', 'Dream',
        'incorporation_year', CASE
          WHEN c.incorporation_year::text ~ '^\s*\d{4}\s*$' THEN BTRIM(c.incorporation_year::text)::integer
          ELSE NULL
        END,
        'employee_size', NULLIF(BTRIM(COALESCE(c.employee_size::text, '')), ''),
        'headquarters_address', NULLIF(BTRIM(COALESCE(c.headquarters_address, '')), ''),
        'operating_countries', '',
        'office_locations', NULLIF(BTRIM(COALESCE(c.headquarters_address, '')), ''),
        'yoy_growth_rate', NULL,
        'website_url', NULLIF(BTRIM(COALESCE(c.website_url, '')), '')
      ) AS short_json,
      jsonb_build_object(
        'company_id', c.company_id,
        'name', COALESCE(NULLIF(BTRIM(c.name), ''), 'Company #' || c.company_id::text),
        'short_name', COALESCE(NULLIF(BTRIM(c.short_name), ''), NULLIF(BTRIM(c.name), ''), 'Company #' || c.company_id::text),
        'logo_url', '',
        'category', COALESCE(NULLIF(BTRIM(c.category), ''), 'Technology'),
        'company_type', 'Dream',
        'incorporation_year', CASE
          WHEN c.incorporation_year::text ~ '^\s*\d{4}\s*$' THEN BTRIM(c.incorporation_year::text)::integer
          ELSE NULL
        END,
        'nature_of_company', c.nature_of_company,
        'headquarters_address', c.headquarters_address,
        'office_count', c.office_count,
        'office_locations', c.headquarters_address,
        'employee_size', c.employee_size,
        'website_url', c.website_url,
        'linkedin_url', c.linkedin_url,
        'twitter_handle', c.twitter_handle,
        'facebook_url', c.facebook_url,
        'instagram_url', c.instagram_url,
        'primary_contact_email', c.primary_contact_email,
        'primary_phone_number', c.primary_phone_number,
        'overview_text', c.overview_text,
        'vision_statement', c.vision_statement,
        'mission_statement', c.mission_statement,
        'legal_issues', c.legal_issues,
        'carbon_footprint', c.carbon_footprint
      ) AS full_json
    FROM public.companies c
    WHERE NOT EXISTS (
      SELECT 1
      FROM public.company_json cj
      WHERE cj.company_id = c.company_id
    )
    ORDER BY c.company_id
    ON CONFLICT DO NOTHING;
  END IF;

  -- Keep any serial sequence synchronized with MAX(json_id)
  v_seq_name := pg_get_serial_sequence('public.company_json', 'json_id');
  IF v_seq_name IS NOT NULL THEN
    PERFORM setval(
      v_seq_name,
      GREATEST(COALESCE((SELECT MAX(json_id) FROM public.company_json), 1), 1),
      true
    );
  END IF;
END $$;

COMMIT;
