-- Syria Memory: secure intake and publication schema
-- Apply only to a new Supabase/PostgreSQL project after reviewing the policies.

create extension if not exists pgcrypto;

create type public.submission_status as enum ('pending', 'needs_more_info', 'approved', 'rejected');

create table if not exists public.submission_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  status public.submission_status not null default 'pending',
  applicant_user_id uuid references auth.users(id) on delete set null,
  full_name text not null check (char_length(trim(full_name)) between 2 and 180),
  relationship text not null check (relationship in ('family', 'revolution_companion', 'friend', 'other')),
  birth_date date not null,
  death_date date not null,
  hometown text not null check (char_length(trim(hometown)) between 2 and 180),
  death_place_general text not null check (char_length(trim(death_place_general)) between 2 and 180),
  occupation text,
  education text,
  story text,
  source_notes text,
  applicant_phone text,
  consent_to_review boolean not null default false check (consent_to_review = true),
  attachment_path text,
  reviewer_notes text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  constraint death_after_birth check (death_date >= birth_date),
  constraint attachment_path_is_relative check (attachment_path is null or attachment_path !~ '(^/|\.\.|\\)')
);

create index if not exists submission_requests_status_idx on public.submission_requests(status, created_at desc);
create index if not exists submission_requests_applicant_idx on public.submission_requests(applicant_user_id);

-- Only safe, approved fields go into the public table. Phone, notes and source material never do.
create table if not exists public.memorials (
  id uuid primary key default gen_random_uuid(),
  request_id uuid unique not null references public.submission_requests(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  full_name text not null,
  birth_date date not null,
  death_date date not null,
  hometown text not null,
  death_place_general text not null,
  occupation text,
  education text,
  story text,
  public_image_path text,
  is_published boolean not null default false
);

create index if not exists memorials_published_idx on public.memorials(is_published, death_date);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null check (action in ('create_request','review_request','approve','reject','request_more_info','publish','unpublish','download_attachment')),
  request_id uuid references public.submission_requests(id) on delete set null,
  memorial_id uuid references public.memorials(id) on delete set null,
  metadata jsonb not null default '{}'::jsonb
);

create index if not exists audit_logs_request_idx on public.audit_logs(request_id, created_at desc);

-- Keep updated_at server-controlled.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists submission_requests_set_updated_at on public.submission_requests;
create trigger submission_requests_set_updated_at before update on public.submission_requests
for each row execute function public.set_updated_at();

drop trigger if exists memorials_set_updated_at on public.memorials;
create trigger memorials_set_updated_at before update on public.memorials
for each row execute function public.set_updated_at();

-- RLS is enabled on every exposed table.
alter table public.submission_requests enable row level security;
alter table public.memorials enable row level security;
alter table public.audit_logs enable row level security;

revoke all on table public.submission_requests, public.memorials, public.audit_logs from anon, authenticated;
grant insert on table public.submission_requests to anon, authenticated;
grant select, insert, update on table public.memorials to authenticated;
grant select, insert on table public.audit_logs to authenticated;
grant select on table public.memorials to anon;

-- Public visitors can submit a request, but cannot read, edit, or delete any request.
drop policy if exists "Public can submit pending requests" on public.submission_requests;
create policy "Public can submit pending requests"
on public.submission_requests for insert to anon, authenticated
with check (status = 'pending' and consent_to_review = true and reviewed_by is null and reviewed_at is null);

-- Admin authorization is based on server-controlled app_metadata, never user-editable user_metadata.
drop policy if exists "Admins can read requests" on public.submission_requests;
create policy "Admins can read requests"
on public.submission_requests for select to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can review requests" on public.submission_requests;
create policy "Admins can review requests"
on public.submission_requests for update to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Public can read published memorials" on public.memorials;
create policy "Public can read published memorials"
on public.memorials for select to anon, authenticated
using (is_published = true);

drop policy if exists "Admins manage memorials" on public.memorials;
create policy "Admins manage memorials"
on public.memorials for all to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins read audit logs" on public.audit_logs;
create policy "Admins read audit logs"
on public.audit_logs for select to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins write audit logs" on public.audit_logs;
create policy "Admins write audit logs"
on public.audit_logs for insert to authenticated
with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin' and actor_id = (select auth.uid()));

-- Private bucket for submitted photos. Do not expose it publicly.
insert into storage.buckets (id, name, public)
values ('memorial-submissions', 'memorial-submissions', false)
on conflict (id) do update set public = false;

revoke all on table storage.objects from anon, authenticated;
grant insert, select, update, delete on table storage.objects to authenticated;

drop policy if exists "Admins manage submission files" on storage.objects;
create policy "Admins manage submission files"
on storage.objects for all to authenticated
using (bucket_id = 'memorial-submissions' and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check (bucket_id = 'memorial-submissions' and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

