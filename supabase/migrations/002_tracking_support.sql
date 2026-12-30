-- Trace4Light tracking support migration
-- Leaves 001_initial_schema.sql untouched and preserves RLS & read-only user access.

alter table public.pageviews
  add column if not exists pageview_key text,
  add column if not exists last_heartbeat_at timestamptz,
  add column if not exists last_seq integer not null default 0 check (last_seq >= 0);

create unique index if not exists pageviews_site_key_unique
  on public.pageviews (site_id, pageview_key)
  where pageview_key is not null;

-- Cross-instance serverless rate limiter state (service_role only)
create table if not exists public.collect_rate_limits (
  bucket_key text primary key,
  window_start timestamptz not null,
  request_count integer not null default 1 check (request_count >= 1)
);

alter table public.collect_rate_limits enable row level security;

revoke all on public.collect_rate_limits from public, anon, authenticated;

-- Atomic fixed-window rate limiter shared across serverless instances
create or replace function public.check_collect_rate_limit(
  p_bucket_key text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_count integer;
begin
  insert into public.collect_rate_limits (bucket_key, window_start, request_count)
  values (p_bucket_key, v_now, 1)
  on conflict (bucket_key) do update
    set window_start = case
          when public.collect_rate_limits.window_start + make_interval(secs => p_window_seconds) <= v_now
            then v_now
          else public.collect_rate_limits.window_start
        end,
        request_count = case
          when public.collect_rate_limits.window_start + make_interval(secs => p_window_seconds) <= v_now
            then 1
          else public.collect_rate_limits.request_count + 1
        end
  returning request_count into v_count;

  if v_count = 1 then
    delete from public.collect_rate_limits
    where window_start < v_now - interval '1 hour'
      and bucket_key <> p_bucket_key;
  end if;

  return v_count <= p_limit;
end;
$$;

-- Atomic pageview recording with canonical lock order: visitor -> visit -> pageview
create or replace function public.record_pageview_event(
  p_site_id uuid,
  p_visitor_key text,
  p_pageview_key text,
  p_path text,
  p_title text default null,
  p_location text default null,
  p_device text default null,
  p_browser text default null,
  p_os text default null,
  p_referrer text default null
)
returns jsonb
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_visitor_id uuid;
  v_now timestamptz;
  v_visit record;
  v_visit_id uuid;
begin
  -- Step 1: Ensure and lock visitor row first without modifying last_seen_at yet
  loop
    select id into v_visitor_id
    from public.visitors
    where site_id = p_site_id
      and visitor_key = p_visitor_key
    for update;

    exit when found;

    v_now := clock_timestamp();
    insert into public.visitors (
      site_id,
      visitor_key,
      location,
      device,
      browser,
      os,
      referrer,
      first_seen_at,
      last_seen_at
    )
    values (
      p_site_id,
      p_visitor_key,
      p_location,
      p_device,
      p_browser,
      p_os,
      p_referrer,
      v_now,
      v_now
    )
    on conflict (site_id, visitor_key) do nothing;
  end loop;

  -- Capture wall-clock timestamp immediately after acquiring the visitor lock
  v_now := clock_timestamp();

  -- Step 2: Check idempotency before closing or creating any visit
  perform 1
  from public.pageviews
  where site_id = p_site_id
    and pageview_key = p_pageview_key
  limit 1;

  if found then
    return jsonb_build_object('recorded', false, 'duplicate', true);
  end if;

  -- Step 3: Lock visit -> insert pageview inside an atomic subtransaction
  begin
    select id, started_at, last_activity_at, ended_at
    into v_visit
    from public.visits
    where site_id = p_site_id
      and visitor_id = v_visitor_id
    order by last_activity_at desc
    limit 1
    for update;

    if not found
       or v_visit.ended_at is not null
       or (v_now - v_visit.last_activity_at) > interval '30 minutes' then
      if found and v_visit.ended_at is null then
        update public.visits
        set ended_at = v_visit.last_activity_at
        where id = v_visit.id;
      end if;

      insert into public.visits (
        site_id,
        visitor_id,
        started_at,
        last_activity_at
      )
      values (
        p_site_id,
        v_visitor_id,
        v_now,
        v_now
      )
      returning id into v_visit_id;
    else
      v_visit_id := v_visit.id;
      update public.visits
      set last_activity_at = v_now
      where id = v_visit_id;
    end if;

    insert into public.pageviews (
      site_id,
      visit_id,
      visitor_id,
      pageview_key,
      path,
      title,
      active_seconds,
      viewed_at,
      last_heartbeat_at,
      last_seq
    )
    values (
      p_site_id,
      v_visit_id,
      v_visitor_id,
      p_pageview_key,
      p_path,
      p_title,
      0,
      v_now,
      v_now,
      0
    );

    update public.visitors
    set last_seen_at = greatest(last_seen_at, v_now),
        location = coalesce(location, p_location),
        device = coalesce(device, p_device),
        browser = coalesce(browser, p_browser),
        os = coalesce(os, p_os),
        referrer = coalesce(referrer, p_referrer)
    where id = v_visitor_id;

    update public.sites
    set status = 'connected',
        last_event_at = greatest(coalesce(last_event_at, v_now), v_now)
    where id = p_site_id;

    return jsonb_build_object(
      'recorded', true,
      'duplicate', false,
      'visitor_id', v_visitor_id,
      'visit_id', v_visit_id
    );
  exception
    when unique_violation then
      -- Rolls back any visit created/closed in this subtransaction if another
      -- concurrent transaction with a different visitor_key inserted this pageview_key
      return jsonb_build_object('recorded', false, 'duplicate', true);
  end;
end;
$$;

-- Atomic heartbeat handler with canonical lock order: visitor -> visit -> pageview
create or replace function public.record_pageview_heartbeat(
  p_site_id uuid,
  p_visitor_key text,
  p_pageview_key text,
  p_seq integer,
  p_resumed boolean default false,
  p_max_step_seconds integer default 25
)
returns jsonb
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_visitor_id uuid;
  v_visit record;
  v_pv record;
  v_now timestamptz;
  v_anchor timestamptz;
  v_elapsed integer;
  v_delta integer;
  v_is_latest boolean;
  v_advance_visit boolean;
begin
  -- Step 1: Lock visitor
  select id into v_visitor_id
  from public.visitors
  where site_id = p_site_id
    and visitor_key = p_visitor_key
  for update;

  if not found then
    return jsonb_build_object('accepted', false, 'reason', 'missing_visitor');
  end if;

  -- Step 2: Lock target visit (scalar subquery avoids locking pageviews before visits)
  select v.id, v.started_at, v.last_activity_at, v.ended_at
  into v_visit
  from public.visits v
  where v.site_id = p_site_id
    and v.visitor_id = v_visitor_id
    and v.id = (
      select p.visit_id
      from public.pageviews p
      where p.site_id = p_site_id
        and p.visitor_id = v_visitor_id
        and p.pageview_key = p_pageview_key
      limit 1
    )
  for update;

  if not found then
    return jsonb_build_object('accepted', false, 'reason', 'missing_visit');
  end if;

  -- Step 3: Lock exact pageview
  select id, viewed_at, last_heartbeat_at, last_seq, active_seconds
  into v_pv
  from public.pageviews
  where site_id = p_site_id
    and visitor_id = v_visitor_id
    and visit_id = v_visit.id
    and pageview_key = p_pageview_key
  for update;

  if not found then
    return jsonb_build_object('accepted', false, 'reason', 'missing_pageview');
  end if;

  -- Capture consistent wall-clock timestamp only after all locks are held
  v_now := clock_timestamp();

  -- Reject duplicate or out-of-order sequence numbers without modifying state
  if p_seq is null or p_seq <= v_pv.last_seq then
    return jsonb_build_object('accepted', false, 'reason', 'stale_seq');
  end if;

  -- Reject closed or superseded visits without advancing last_activity_at
  if v_visit.ended_at is not null or exists (
    select 1
    from public.visits v2
    where v2.site_id = p_site_id
      and v2.visitor_id = v_visitor_id
      and v2.started_at > v_visit.started_at
  ) then
    if v_visit.ended_at is null then
      update public.visits
      set ended_at = v_visit.last_activity_at
      where id = v_visit.id;
    end if;
    return jsonb_build_object('accepted', false, 'reason', 'session_ended');
  end if;

  -- Reject visits expired after 30 minutes of inactivity without reviving them
  if (v_now - v_visit.last_activity_at) > interval '30 minutes' then
    update public.visits
    set ended_at = v_visit.last_activity_at
    where id = v_visit.id;
    return jsonb_build_object('accepted', false, 'reason', 'session_expired');
  end if;

  v_anchor := coalesce(v_pv.last_heartbeat_at, v_pv.viewed_at);
  v_elapsed := round(extract(epoch from (v_now - v_anchor)))::integer;

  if coalesce(p_resumed, false) then
    v_delta := 0;
  else
    v_delta := least(greatest(1, coalesce(p_max_step_seconds, 25)), greatest(0, v_elapsed));
  end if;

  update public.pageviews
  set active_seconds = active_seconds + v_delta,
      last_heartbeat_at = v_now,
      last_seq = p_seq
  where id = v_pv.id;

  select not exists (
    select 1
    from public.pageviews p2
    where p2.visit_id = v_visit.id
      and p2.viewed_at > v_pv.viewed_at
  )
  into v_is_latest;

  -- Only advance visit activity for non-resume beats on the latest pageview,
  -- or an older tab actively beating within a 45s cadence.
  v_advance_visit := (not coalesce(p_resumed, false))
    and (v_is_latest or (v_now - v_anchor) <= interval '45 seconds');

  if v_advance_visit then
    update public.visits
    set last_activity_at = v_now
    where id = v_visit.id;

    update public.visitors
    set last_seen_at = greatest(last_seen_at, v_now)
    where id = v_visitor_id;

    update public.sites
    set status = 'connected',
        last_event_at = greatest(coalesce(last_event_at, v_now), v_now)
    where id = p_site_id;
  end if;

  return jsonb_build_object(
    'accepted', true,
    'delta_seconds', v_delta,
    'advanced_visit', v_advance_visit
  );
end;
$$;

-- Restrict RPC execution strictly to service_role
revoke all on function public.check_collect_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_collect_rate_limit(text, integer, integer) to service_role;

revoke all on function public.record_pageview_event(uuid, text, text, text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.record_pageview_event(uuid, text, text, text, text, text, text, text, text, text) to service_role;

revoke all on function public.record_pageview_heartbeat(uuid, text, text, integer, boolean, integer) from public, anon, authenticated;
grant execute on function public.record_pageview_heartbeat(uuid, text, text, integer, boolean, integer) to service_role;
