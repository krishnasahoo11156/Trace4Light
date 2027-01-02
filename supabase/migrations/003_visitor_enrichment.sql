-- Trace4Light visitor enrichment migration (GPS, Android model, ISP/Org, screen, language, timezone)
-- Leaves 001_initial_schema.sql and 002_tracking_support.sql untouched.
-- Signed-in users retain SELECT-only RLS access on visitors; raw IPs are never stored.

alter table public.visitors
  add column if not exists device_model text,
  add column if not exists isp text,
  add column if not exists gps_lat double precision check (gps_lat is null or (gps_lat >= -90 and gps_lat <= 90)),
  add column if not exists gps_lng double precision check (gps_lng is null or (gps_lng >= -180 and gps_lng <= 180)),
  add column if not exists gps_accuracy_m integer check (gps_accuracy_m is null or gps_accuracy_m >= 0),
  add column if not exists screen_size text,
  add column if not exists language text,
  add column if not exists timezone text;

-- Replace 10-arg function cleanly to prevent ambiguous PostgREST overload resolution
drop function if exists public.record_pageview_event(
  uuid,
  text,
  text,
  text,
  text,
  text,
  text,
  text,
  text,
  text
);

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
  p_referrer text default null,
  p_device_model text default null,
  p_isp text default null,
  p_screen_size text default null,
  p_language text default null,
  p_timezone text default null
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
      device_model,
      browser,
      os,
      isp,
      screen_size,
      language,
      timezone,
      referrer,
      first_seen_at,
      last_seen_at
    )
    values (
      p_site_id,
      p_visitor_key,
      p_location,
      p_device,
      nullif(trim(p_device_model), ''),
      p_browser,
      p_os,
      nullif(trim(p_isp), ''),
      nullif(trim(p_screen_size), ''),
      nullif(trim(p_language), ''),
      nullif(trim(p_timezone), ''),
      p_referrer,
      v_now,
      v_now
    )
    on conflict (site_id, visitor_key) do nothing;
  end loop;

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
        location = coalesce(nullif(trim(p_location), ''), location),
        device = coalesce(nullif(trim(p_device), ''), device),
        device_model = coalesce(nullif(trim(p_device_model), ''), device_model),
        browser = coalesce(nullif(trim(p_browser), ''), browser),
        os = coalesce(nullif(trim(p_os), ''), os),
        isp = coalesce(nullif(trim(p_isp), ''), isp),
        screen_size = coalesce(nullif(trim(p_screen_size), ''), screen_size),
        language = coalesce(nullif(trim(p_language), ''), language),
        timezone = coalesce(nullif(trim(p_timezone), ''), timezone),
        referrer = coalesce(nullif(trim(p_referrer), ''), referrer)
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
      return jsonb_build_object('recorded', false, 'duplicate', true);
  end;
end;
$$;

-- Asynchronous enrichment RPC for GPS, high-entropy Android model / OS, and client specs
create or replace function public.record_visitor_enrichment(
  p_site_id uuid,
  p_visitor_key text,
  p_device_model text default null,
  p_os text default null,
  p_gps_lat double precision default null,
  p_gps_lng double precision default null,
  p_gps_accuracy_m integer default null,
  p_screen_size text default null,
  p_language text default null,
  p_timezone text default null
)
returns jsonb
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_visitor_id uuid;
  v_has_gps boolean;
begin
  select id into v_visitor_id
  from public.visitors
  where site_id = p_site_id
    and visitor_key = p_visitor_key
  for update;

  if not found then
    return jsonb_build_object('enriched', false, 'reason', 'missing_visitor');
  end if;

  v_has_gps :=
    p_gps_lat is not null
    and p_gps_lng is not null
    and p_gps_lat >= -90 and p_gps_lat <= 90
    and p_gps_lng >= -180 and p_gps_lng <= 180;

  update public.visitors
  set device_model = coalesce(nullif(trim(p_device_model), ''), device_model),
      os = coalesce(nullif(trim(p_os), ''), os),
      gps_lat = case when v_has_gps then p_gps_lat else gps_lat end,
      gps_lng = case when v_has_gps then p_gps_lng else gps_lng end,
      gps_accuracy_m = case
        when v_has_gps then
          case
            when p_gps_accuracy_m is not null and p_gps_accuracy_m >= 0 then p_gps_accuracy_m
            else null
          end
        else gps_accuracy_m
      end,
      screen_size = coalesce(nullif(trim(p_screen_size), ''), screen_size),
      language = coalesce(nullif(trim(p_language), ''), language),
      timezone = coalesce(nullif(trim(p_timezone), ''), timezone)
  where id = v_visitor_id;

  return jsonb_build_object('enriched', true, 'visitor_id', v_visitor_id);
end;
$$;

revoke all on function public.record_pageview_event(
  uuid, text, text, text, text, text, text, text, text, text, text, text, text, text, text
) from public, anon, authenticated;
grant execute on function public.record_pageview_event(
  uuid, text, text, text, text, text, text, text, text, text, text, text, text, text, text
) to service_role;

revoke all on function public.record_visitor_enrichment(
  uuid, text, text, text, double precision, double precision, integer, text, text, text
) from public, anon, authenticated;
grant execute on function public.record_visitor_enrichment(
  uuid, text, text, text, double precision, double precision, integer, text, text, text
) to service_role;
