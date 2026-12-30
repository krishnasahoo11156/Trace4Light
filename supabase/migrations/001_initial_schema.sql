-- Trace4Light initial database schema and Row-Level Security (RLS)
-- Apply this in the Supabase SQL Editor before using /dashboard or running scripts/verify-rls.mjs.

create table if not exists public.sites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  domain text not null check (
    domain = lower(domain)
    and domain !~ '\s'
    and domain !~ '[/?#\\]'
    and domain ~ '^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$'
  ),
  status text not null default 'waiting' check (status in ('waiting', 'connected')),
  last_event_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index if not exists sites_user_domain_unique
  on public.sites (user_id, lower(domain));

create index if not exists sites_user_created_idx
  on public.sites (user_id, created_at desc);

create table if not exists public.visitors (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  visitor_key text not null check (char_length(trim(visitor_key)) > 0),
  location text,
  device text,
  browser text,
  os text,
  referrer text,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint visitors_site_key_unique unique (site_id, visitor_key),
  constraint visitors_id_site_unique unique (id, site_id)
);

create index if not exists visitors_site_last_seen_idx
  on public.visitors (site_id, last_seen_at desc);

create table if not exists public.visits (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  visitor_id uuid not null,
  started_at timestamptz not null default now(),
  last_activity_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  constraint visits_visitor_site_fkey
    foreign key (visitor_id, site_id)
    references public.visitors(id, site_id)
    on delete cascade,
  constraint visits_id_visitor_site_unique unique (id, visitor_id, site_id)
);

create index if not exists visits_site_started_idx
  on public.visits (site_id, started_at desc);

create index if not exists visits_visitor_activity_idx
  on public.visits (visitor_id, last_activity_at desc);

create table if not exists public.pageviews (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  visit_id uuid not null,
  visitor_id uuid not null,
  path text not null check (char_length(trim(path)) > 0),
  title text,
  active_seconds integer not null default 0 check (active_seconds >= 0),
  viewed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint pageviews_visitor_site_fkey
    foreign key (visitor_id, site_id)
    references public.visitors(id, site_id)
    on delete cascade,
  constraint pageviews_visit_visitor_site_fkey
    foreign key (visit_id, visitor_id, site_id)
    references public.visits(id, visitor_id, site_id)
    on delete cascade
);

create index if not exists pageviews_visit_viewed_idx
  on public.pageviews (visit_id, viewed_at asc);

create index if not exists pageviews_site_viewed_idx
  on public.pageviews (site_id, viewed_at desc);

-- Enable Row-Level Security on every table
alter table public.sites enable row level security;
alter table public.visitors enable row level security;
alter table public.visits enable row level security;
alter table public.pageviews enable row level security;

-- Lock down default privileges: zero access for anon, explicit grants for authenticated
revoke all on public.sites, public.visitors, public.visits, public.pageviews from public, anon, authenticated;
grant usage on schema public to authenticated;

-- Authenticated users can read, insert (name, domain only), rename (name only), and delete their own sites
grant select, delete on public.sites to authenticated;
grant insert (name, domain) on public.sites to authenticated;
grant update (name) on public.sites to authenticated;

-- Authenticated users can only SELECT visitors, visits, and pageviews (cascade deletes via sites)
grant select on public.visitors, public.visits, public.pageviews to authenticated;

-- Sites RLS policies
drop policy if exists "sites_select_own" on public.sites;
create policy "sites_select_own"
  on public.sites
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "sites_insert_own" on public.sites;
create policy "sites_insert_own"
  on public.sites
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "sites_update_own" on public.sites;
create policy "sites_update_own"
  on public.sites
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "sites_delete_own" on public.sites;
create policy "sites_delete_own"
  on public.sites
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- Visitors RLS policy (SELECT only)
drop policy if exists "visitors_select_own" on public.visitors;
create policy "visitors_select_own"
  on public.visitors
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.sites s
      where s.id = visitors.site_id
        and s.user_id = auth.uid()
    )
  );

-- Visits RLS policy (SELECT only)
drop policy if exists "visits_select_own" on public.visits;
create policy "visits_select_own"
  on public.visits
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.sites s
      where s.id = visits.site_id
        and s.user_id = auth.uid()
    )
  );

-- Pageviews RLS policy (SELECT only)
drop policy if exists "pageviews_select_own" on public.pageviews;
create policy "pageviews_select_own"
  on public.pageviews
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.sites s
      where s.id = pageviews.site_id
        and s.user_id = auth.uid()
    )
  );
