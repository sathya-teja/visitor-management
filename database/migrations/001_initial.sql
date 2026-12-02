create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  name varchar(100) not null,
  email varchar(255) not null unique,
  password_hash text not null,
  role text not null check (role in ('SUPER_ADMIN','ADMIN')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.visits (
  id uuid primary key default gen_random_uuid(),
  full_name varchar(100) not null,
  mobile_number varchar(20) not null,
  organization varchar(120) not null,
  purpose varchar(500) not null,
  host_name varchar(100) not null,
  photo_path text not null,
  tracking_token_hash text not null unique,
  status text not null default 'PENDING' check (status in ('PENDING','APPROVED','REJECTED','CHECKED_OUT')),
  created_at timestamptz not null default now(),
  decision_at timestamptz,
  decided_by uuid references public.admin_users(id),
  rejection_reason varchar(500),
  checkout_at timestamptz,
  constraint checkout_requires_approval check (checkout_at is null or status = 'CHECKED_OUT')
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.admin_users(id),
  visit_id uuid references public.visits(id) on delete set null,
  action varchar(80) not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists visits_created_at_idx on public.visits(created_at desc);
create index if not exists visits_status_created_idx on public.visits(status, created_at desc);
create index if not exists visits_name_idx on public.visits using gin (to_tsvector('simple', full_name));
create index if not exists audit_logs_created_at_idx on public.audit_logs(created_at desc);

-- Tables are accessed only by the trusted API using the service-role key.
alter table public.admin_users enable row level security;
alter table public.visits enable row level security;
alter table public.audit_logs enable row level security;

-- Atomic state transitions: the WHERE clause prevents two admins/checkouts winning the same request.
create or replace function public.decide_visit(p_visit_id uuid, p_admin_id uuid, p_decision text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v visits%rowtype;
begin
  if p_decision not in ('APPROVED','REJECTED') then raise exception 'invalid decision'; end if;
  update visits set status=p_decision, decision_at=now(), decided_by=p_admin_id
  where id=p_visit_id and status='PENDING' returning * into v;
  if not found then raise exception 'visit is not pending'; end if;
  return jsonb_build_object('id',v.id,'status',v.status,'decision_at',v.decision_at,'decided_by',v.decided_by);
end; $$;

create or replace function public.checkout_visit(p_token_hash text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  update visits set status='CHECKED_OUT', checkout_at=now()
  where tracking_token_hash=p_token_hash and status='APPROVED' and checkout_at is null
  returning id into v_id;
  if not found then raise exception 'visit is not eligible or already checked out'; end if;
  return v_id;
end; $$;

-- Supabase Storage setup: create a PRIVATE bucket named visitor-photos in Dashboard > Storage.
-- Keep service-role credentials only on the backend. Do not enable public bucket access.
-- This prototype accesses the database through the backend service role; do not expose service role keys.

revoke all on function public.decide_visit(uuid,uuid,text) from public, anon, authenticated;
revoke all on function public.checkout_visit(text) from public, anon, authenticated;
grant execute on function public.decide_visit(uuid,uuid,text) to service_role;
grant execute on function public.checkout_visit(text) to service_role;
