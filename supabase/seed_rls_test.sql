-- =============================================================================
-- TEMPORARY SEED FOR RLS ISOLATION TESTING — REMOVE BEFORE PRODUCTION
-- =============================================================================
-- Instructions:
-- 1. Create User A and User B (with passwords) in Supabase Auth > Users.
-- 2. Replace 'user-a@example.com' and 'user-b@example.com' below with their emails.
-- 3. Run this script in the Supabase SQL Editor (it runs with elevated editor
--    privileges so it can seed visitors, visits, and pageviews).
-- 4. Run `node scripts/verify-rls.mjs` locally.
-- 5. Delete this seeded test data afterwards using the cleanup block at bottom,
--    and remove this file before deploying to production.
-- =============================================================================

do $$
declare
  v_user_a uuid;
  v_user_b uuid;
  v_site_a uuid;
  v_site_b uuid;
  v_visitor_a uuid;
  v_visit_a uuid;
begin
  select id into v_user_a from auth.users where email = 'user-a@example.com' limit 1;
  select id into v_user_b from auth.users where email = 'user-b@example.com' limit 1;

  if v_user_a is null or v_user_b is null then
    raise exception 'Create both test users in Supabase Auth first and update their emails in supabase/seed_rls_test.sql.';
  end if;

  insert into public.sites (user_id, name, domain, status, last_event_at)
  values (v_user_a, 'RLS Seed Site A', 'rls-test-a.vercel.app', 'connected', now())
  on conflict (user_id, lower(domain)) do update set name = excluded.name
  returning id into v_site_a;

  insert into public.sites (user_id, name, domain, status)
  values (v_user_b, 'RLS Seed Site B', 'rls-test-b.vercel.app', 'waiting')
  on conflict (user_id, lower(domain)) do update set name = excluded.name
  returning id into v_site_b;

  insert into public.visitors (site_id, visitor_key, location, device, browser, os, referrer, first_seen_at, last_seen_at)
  values (v_site_a, 'rls_seed_vis_a', 'Bengaluru, IN', 'Desktop', 'Chrome', 'macOS', 'vercel.com', now() - interval '5 minutes', now())
  on conflict (site_id, visitor_key) do update set last_seen_at = now()
  returning id into v_visitor_a;

  insert into public.visits (site_id, visitor_id, started_at, last_activity_at)
  values (v_site_a, v_visitor_a, now() - interval '5 minutes', now())
  returning id into v_visit_a;

  insert into public.pageviews (site_id, visit_id, visitor_id, path, title, active_seconds, viewed_at)
  values (v_site_a, v_visit_a, v_visitor_a, '/rls-check', 'RLS Seed Page', 42, now());
end $$;

-- =============================================================================
-- CLEANUP BLOCK — RUN AFTER TESTING TO REMOVE TEMPORARY SEED DATA
-- =============================================================================
-- delete from public.sites where domain in ('rls-test-a.vercel.app', 'rls-test-b.vercel.app');
