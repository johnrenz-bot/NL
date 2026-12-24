-- NathLee's Firebase blueprint -> Supabase relational core.
-- Non-destructive: no DROP/TRUNCATE, no data seed, and public.profiles is not recreated.
-- Firebase Auth UIDs cannot be assumed to equal Supabase UUIDs; legacy UID columns are
-- retained where user-submitted rows need an explicit later identity mapping.

create or replace function public.is_nathlee_admin()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

revoke all on function public.is_nathlee_admin() from public;
grant execute on function public.is_nathlee_admin() to anon, authenticated;

-- Existing own-profile RLS policies should not permit privilege escalation.
-- Trusted SQL operators and Supabase service-role operations can still administer roles.
create or replace function public.protect_nathlee_profile_role()
returns trigger
language plpgsql
set search_path = pg_catalog, auth
as $$
begin
  if ((tg_op = 'INSERT' and new.role is distinct from 'member')
      or (tg_op = 'UPDATE' and new.role is distinct from old.role))
     and current_user not in ('postgres', 'supabase_admin')
     and coalesce(auth.role(), '') <> 'service_role'
     and coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'Profile roles can only be changed by a trusted administrator';
  end if;
  return new;
end;
$$;

do $$ begin
  if not exists (
    select 1 from pg_trigger
    where tgname = 'protect_nathlee_profile_role_trigger'
      and tgrelid = 'public.profiles'::regclass and not tgisinternal
  ) then
    create trigger protect_nathlee_profile_role_trigger
      before insert or update on public.profiles
      for each row execute function public.protect_nathlee_profile_role();
  end if;
end $$;

create table if not exists public.creators (
  id text primary key,
  handle text not null unique check (handle ~ '^[A-Za-z0-9._-]{2,40}$'),
  name text not null,
  role text not null,
  role_filter text not null check (role_filter in ('director','editor','designer','writer','artist')),
  specialty_tags text[] not null default '{}',
  bio text not null default '',
  location text not null default '',
  joined_date text not null default '',
  nathlee_verification_status text not null default 'unverified'
    check (nathlee_verification_status in ('nathlee_verified','pending','rejected','unverified')),
  featured boolean not null default false,
  works_count integer not null default 0 check (works_count >= 0),
  avatar_url text,
  banner_url text,
  poster_variant text,
  monogram text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.creator_private_info (
  id text primary key,
  creator_id text not null references public.creators(id) on delete cascade,
  contact_email text,
  internal_notes text,
  updated_at timestamptz not null default now()
);
create index if not exists creator_private_info_creator_idx on public.creator_private_info(creator_id);

create table if not exists public.social_accounts (
  id text primary key,
  creator_id text not null references public.creators(id) on delete cascade,
  platform text not null check (platform in ('x','tiktok','instagram','youtube','facebook','pinterest','tumblr')),
  platform_account_id text not null,
  username text not null,
  profile_url text not null,
  follower_count bigint check (follower_count is null or follower_count >= 0),
  stats_source text not null check (stats_source in ('official_api','creator_submitted','admin_maintained','unavailable')),
  stats_source_label text not null default '',
  platform_verification_status text not null default 'unknown'
    check (platform_verification_status in ('platform_verified','unverified','unknown')),
  ownership_status text not null default 'unverified'
    check (ownership_status in ('verified','pending_review','rejected','unverified')),
  sync_status text not null default 'manual'
    check (sync_status in ('synced','credentials_missing','api_error','not_supported','manual')),
  sync_message text not null default '',
  note text,
  last_stats_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint social_accounts_platform_identity_unique unique(platform, platform_account_id)
);
create index if not exists social_accounts_creator_idx on public.social_accounts(creator_id);

-- The old socialAccountIndex collection is represented by the unique platform identity
-- constraint above; a second mutable index table would duplicate authoritative data.
create table if not exists public.stats_history (
  id text primary key,
  creator_id text not null references public.creators(id) on delete cascade,
  account_id text not null references public.social_accounts(id) on delete cascade,
  platform text not null check (platform in ('x','tiktok','instagram','youtube','facebook','pinterest','tumblr')),
  follower_count bigint check (follower_count is null or follower_count >= 0),
  previous_follower_count bigint check (previous_follower_count is null or previous_follower_count >= 0),
  stats_source text not null check (stats_source in ('official_api','creator_submitted','admin_maintained','unavailable')),
  note text not null default '',
  recorded_at timestamptz not null default now()
);
create index if not exists stats_history_account_time_idx on public.stats_history(account_id, recorded_at desc);

create table if not exists public.verification_records (
  id text primary key,
  creator_id text not null references public.creators(id) on delete cascade,
  account_id text references public.social_accounts(id) on delete set null,
  scope text not null check (scope in ('creator_identity','social_ownership','stats_correction')),
  decision text not null check (decision in ('nathlee_verified','verified','pending','rejected','unverified','updated')),
  reviewer_id uuid references auth.users(id) on delete set null,
  legacy_reviewer_uid text,
  evidence_note text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists verification_records_creator_time_idx on public.verification_records(creator_id, created_at desc);

create table if not exists public.creations (
  id text primary key,
  title text not null,
  creator_id text references public.creators(id) on delete set null,
  creator_handle text not null,
  creator_name text not null,
  category text not null check (category in ('design','edit','story','art','photo','merch','project','wattpad')),
  category_label text not null,
  platform text not null,
  platform_url text not null,
  fandom text not null default '',
  description text not null default '',
  saves_count bigint not null default 0 check (saves_count >= 0),
  views_count bigint not null default 0 check (views_count >= 0),
  featured boolean not null default false,
  image text,
  poster_variant text,
  poster_code text,
  duration text,
  edit_type text,
  story_tags text[] not null default '{}',
  story_status text,
  story_subgenre text,
  language text,
  chapters integer check (chapters is null or chapters >= 0),
  source_type text check (source_type in ('external','upload','curated')),
  fan_category text,
  platform_id text,
  external_post_id text,
  external_key text,
  creator_username text,
  creator_display_name text,
  creator_avatar_url text,
  creator_profile_url text,
  media_url text,
  media_kind text check (media_kind is null or media_kind in ('embed','image','video','text')),
  status text check (status is null or status in ('pending','approved','rejected','needs_correction')),
  published boolean not null default false,
  curated_by_admin boolean not null default false,
  submitted_by uuid references auth.users(id) on delete set null,
  legacy_submitted_by_uid text,
  submitted_by_handle text,
  permission_confirmed boolean,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint creations_external_key_unique unique(external_key)
);
create index if not exists creations_published_time_idx on public.creations(created_at desc) where published;
create index if not exists creations_creator_handle_idx on public.creations(creator_handle);

create table if not exists public.collections (
  id text primary key,
  title text not null,
  curator_handle text not null,
  description text not null default '',
  era text not null default '',
  image text,
  created_at timestamptz not null default now()
);
create table if not exists public.collection_items (
  collection_id text not null references public.collections(id) on delete cascade,
  creation_id text not null references public.creations(id) on delete cascade,
  position integer not null check (position >= 0),
  primary key (collection_id, creation_id),
  unique (collection_id, position)
);

create table if not exists public.collab_posts (
  id text primary key,
  looking_for text not null,
  title text not null,
  author_id uuid references auth.users(id) on delete set null,
  legacy_author_uid text,
  author_handle text not null,
  details text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists collab_posts_time_idx on public.collab_posts(created_at desc);

create table if not exists public.submissions (
  id text primary key,
  title text not null,
  creator_handle text not null,
  category text not null check (category in ('design','edit','story','art','photo','merch','project','wattpad')),
  platform text not null,
  platform_url text not null,
  description text not null default '',
  submitted_by uuid references auth.users(id) on delete set null,
  legacy_submitted_by_uid text,
  status text not null default 'pending' check (status in ('pending','approved','rejected','needs_correction')),
  fan_category text,
  source_type text check (source_type is null or source_type in ('external','upload','curated')),
  platform_id text,
  external_post_id text,
  external_key text,
  creator_display_name text,
  creator_avatar_url text,
  creator_profile_url text,
  media_url text,
  media_kind text check (media_kind is null or media_kind in ('embed','image','video','text')),
  permission_confirmed boolean,
  submitted_by_handle text,
  correction_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists submissions_owner_time_idx on public.submissions(submitted_by, created_at desc);
create index if not exists submissions_review_queue_idx on public.submissions(created_at) where status = 'pending';

create table if not exists public.creator_claims (
  id text primary key,
  display_name text not null,
  requested_handle text not null,
  role text not null,
  platform text not null check (platform in ('x','tiktok','instagram','youtube','facebook','pinterest','tumblr')),
  platform_username text not null,
  profile_url text not null,
  evidence_note text not null default '',
  submitted_by uuid references auth.users(id) on delete set null,
  legacy_submitted_by_uid text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists creator_claims_owner_time_idx on public.creator_claims(submitted_by, created_at desc);

-- Additional rule/type-backed features not represented in firebase-blueprint.json.
create table if not exists public.cafe_notes (
  id text primary key,
  message text not null check (char_length(message) between 3 and 400),
  author_name text not null check (char_length(author_name) between 1 and 60),
  author_id uuid references auth.users(id) on delete set null,
  legacy_author_uid text,
  mood text not null check (mood in ('warm','appreciation','thought','cheer')),
  created_at timestamptz not null default now()
);
create index if not exists cafe_notes_created_idx on public.cafe_notes(created_at desc);

-- Discovery is persisted locally/optionally mirrored to Firestore today. These tables
-- model its current TypeScript types; JSONB is limited to nested/versioned payloads.
create table if not exists public.discovery_config (
  id text primary key,
  enabled_platforms jsonb not null default '{}'::jsonb,
  keywords jsonb not null default '[]'::jsonb,
  known_creators jsonb not null default '[]'::jsonb,
  auto_publish boolean not null default false,
  interval_minutes integer not null default 360,
  max_total_requests_per_run integer not null default 30,
  last_run_at timestamptz,
  last_success_at timestamptz,
  next_run_at timestamptz,
  status text not null default 'idle' check (status in ('idle','running','completed','partial','error')),
  lock_until timestamptz,
  last_summary jsonb,
  updated_at timestamptz not null default now()
);
create table if not exists public.discovered_posts (
  id text primary key,
  external_key text not null unique,
  platform text not null check (platform in ('x','tiktok','instagram')),
  post_id text not null,
  url text not null,
  normalized_url text not null,
  title text not null,
  description text not null default '',
  subject text not null check (subject in ('nathlee','nathan','gehlee')),
  media_type text not null check (media_type in ('photo','video')),
  thumbnail_url text,
  aspect_ratio numeric,
  creator jsonb not null,
  discovery_source text not null,
  discovery_keyword text not null,
  source_url text,
  embed_status text not null,
  metadata_status text not null,
  availability_status text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  first_discovered_at timestamptz not null,
  last_discovered_at timestamptz not null,
  published_creation_id text,
  linked_creator_id text references public.creators(id) on delete set null,
  admin_note text,
  last_error text
);
create index if not exists discovered_posts_review_idx on public.discovered_posts(status, last_discovered_at desc);
create table if not exists public.discovery_runs (
  id text primary key,
  trigger text not null check (trigger in ('manual','scheduled')),
  status text not null check (status in ('idle','running','completed','partial','error')),
  started_at timestamptz not null,
  finished_at timestamptz not null,
  duration_ms bigint not null default 0,
  total_candidates integer not null default 0,
  new_posts integer not null default 0,
  auto_published integer not null default 0,
  duplicates_skipped integer not null default 0,
  new_creators integer not null default 0,
  updated_creators integer not null default 0,
  unavailable_posts integer not null default 0,
  failed_requests integer not null default 0,
  platform_logs jsonb not null default '[]'::jsonb,
  errors text[] not null default '{}'
);
create index if not exists discovery_runs_started_idx on public.discovery_runs(started_at desc);

-- All blueprint-backed tables use RLS. Public content is readable; private and
-- moderation data are owner/admin scoped. Role writes are guarded above.
do $$ declare t text; begin
  foreach t in array array['creators','creator_private_info','social_accounts','stats_history','verification_records','creations','collections','collection_items','collab_posts','submissions','creator_claims','cafe_notes','discovery_config','discovered_posts','discovery_runs'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='creators' and policyname='creators_public_read') then
    create policy creators_public_read on public.creators for select to anon, authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='creators' and policyname='creators_admin_write') then
    create policy creators_admin_write on public.creators for all to authenticated using (public.is_nathlee_admin()) with check (public.is_nathlee_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='creator_private_info' and policyname='creator_private_admin_only') then
    create policy creator_private_admin_only on public.creator_private_info for all to authenticated using (public.is_nathlee_admin()) with check (public.is_nathlee_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='social_accounts' and policyname='social_accounts_public_read') then
    create policy social_accounts_public_read on public.social_accounts for select to anon, authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='social_accounts' and policyname='social_accounts_admin_write') then
    create policy social_accounts_admin_write on public.social_accounts for all to authenticated using (public.is_nathlee_admin()) with check (public.is_nathlee_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='stats_history' and policyname='stats_history_public_read') then
    create policy stats_history_public_read on public.stats_history for select to anon, authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='stats_history' and policyname='stats_history_admin_insert') then
    create policy stats_history_admin_insert on public.stats_history for insert to authenticated with check (public.is_nathlee_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='verification_records' and policyname='verification_records_admin_only') then
    create policy verification_records_admin_only on public.verification_records for all to authenticated using (public.is_nathlee_admin()) with check (public.is_nathlee_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='creations' and policyname='creations_public_read') then
    create policy creations_public_read on public.creations for select to anon, authenticated using ((published and coalesce(status,'approved')='approved') or public.is_nathlee_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='creations' and policyname='creations_admin_write') then
    create policy creations_admin_write on public.creations for all to authenticated using (public.is_nathlee_admin()) with check (public.is_nathlee_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='collections' and policyname='collections_public_read') then
    create policy collections_public_read on public.collections for select to anon, authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='collections' and policyname='collections_admin_write') then
    create policy collections_admin_write on public.collections for all to authenticated using (public.is_nathlee_admin()) with check (public.is_nathlee_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='collection_items' and policyname='collection_items_public_read') then
    create policy collection_items_public_read on public.collection_items for select to anon, authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='collection_items' and policyname='collection_items_admin_write') then
    create policy collection_items_admin_write on public.collection_items for all to authenticated using (public.is_nathlee_admin()) with check (public.is_nathlee_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='collab_posts' and policyname='collab_posts_public_read') then
    create policy collab_posts_public_read on public.collab_posts for select to anon, authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='collab_posts' and policyname='collab_posts_owner_insert') then
    create policy collab_posts_owner_insert on public.collab_posts for insert to authenticated with check (author_id=auth.uid() and coalesce((auth.jwt()->>'email_verified')::boolean,false));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='collab_posts' and policyname='collab_posts_owner_update') then
    create policy collab_posts_owner_update on public.collab_posts for update to authenticated using (author_id=auth.uid() or public.is_nathlee_admin()) with check (author_id=auth.uid() or public.is_nathlee_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='collab_posts' and policyname='collab_posts_owner_delete') then
    create policy collab_posts_owner_delete on public.collab_posts for delete to authenticated using (author_id=auth.uid() or public.is_nathlee_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='submissions' and policyname='submissions_owner_or_admin_read') then
    create policy submissions_owner_or_admin_read on public.submissions for select to authenticated using (submitted_by=auth.uid() or public.is_nathlee_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='submissions' and policyname='submissions_owner_insert') then
    create policy submissions_owner_insert on public.submissions for insert to authenticated with check (submitted_by=auth.uid() and status='pending' and coalesce((auth.jwt()->>'email_verified')::boolean,false));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='submissions' and policyname='submissions_admin_update') then
    create policy submissions_admin_update on public.submissions for update to authenticated using (public.is_nathlee_admin()) with check (public.is_nathlee_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='submissions' and policyname='submissions_admin_delete') then
    create policy submissions_admin_delete on public.submissions for delete to authenticated using (public.is_nathlee_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='creator_claims' and policyname='creator_claims_owner_or_admin_read') then
    create policy creator_claims_owner_or_admin_read on public.creator_claims for select to authenticated using (submitted_by=auth.uid() or public.is_nathlee_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='creator_claims' and policyname='creator_claims_owner_insert') then
    create policy creator_claims_owner_insert on public.creator_claims for insert to authenticated with check (submitted_by=auth.uid() and status='pending' and coalesce((auth.jwt()->>'email_verified')::boolean,false));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='creator_claims' and policyname='creator_claims_admin_update') then
    create policy creator_claims_admin_update on public.creator_claims for update to authenticated using (public.is_nathlee_admin()) with check (public.is_nathlee_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='creator_claims' and policyname='creator_claims_admin_delete') then
    create policy creator_claims_admin_delete on public.creator_claims for delete to authenticated using (public.is_nathlee_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='cafe_notes' and policyname='cafe_notes_public_read') then
    create policy cafe_notes_public_read on public.cafe_notes for select to anon, authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='cafe_notes' and policyname='cafe_notes_verified_insert') then
    create policy cafe_notes_verified_insert on public.cafe_notes for insert to authenticated with check (author_id=auth.uid() and coalesce((auth.jwt()->>'email_verified')::boolean,false));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='cafe_notes' and policyname='cafe_notes_owner_admin_delete') then
    create policy cafe_notes_owner_admin_delete on public.cafe_notes for delete to authenticated using (author_id=auth.uid() or public.is_nathlee_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='discovery_config' and policyname='discovery_config_admin_only') then
    create policy discovery_config_admin_only on public.discovery_config for all to authenticated using (public.is_nathlee_admin()) with check (public.is_nathlee_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='discovered_posts' and policyname='discovered_posts_admin_only') then
    create policy discovered_posts_admin_only on public.discovered_posts for all to authenticated using (public.is_nathlee_admin()) with check (public.is_nathlee_admin());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='discovery_runs' and policyname='discovery_runs_admin_only') then
    create policy discovery_runs_admin_only on public.discovery_runs for all to authenticated using (public.is_nathlee_admin()) with check (public.is_nathlee_admin());
  end if;
end $$;

grant select on public.creators, public.social_accounts, public.stats_history,
  public.creations, public.collections, public.collection_items, public.collab_posts to anon, authenticated;
grant select, insert, update, delete on public.creators, public.creator_private_info,
  public.social_accounts, public.verification_records, public.creations, public.collections,
  public.collection_items, public.collab_posts, public.submissions, public.creator_claims,
  public.cafe_notes, public.discovery_config, public.discovered_posts, public.discovery_runs to authenticated;
grant select, insert on public.stats_history to authenticated;
grant select on public.cafe_notes to anon;
grant select, insert, delete on public.cafe_notes to authenticated;

-- Storage object keys keep the owner UUID as the first folder segment. This is a new
-- Supabase bucket; existing Firebase objects are not copied or deleted by this migration.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('nathlee-fan-content', 'nathlee-fan-content', true, 26214400, array['image/*','video/*'])
on conflict (id) do nothing;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='nathlee_fan_content_public_read') then
    create policy nathlee_fan_content_public_read on storage.objects for select to anon, authenticated using (bucket_id='nathlee-fan-content');
  end if;
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='nathlee_fan_content_owner_insert') then
    create policy nathlee_fan_content_owner_insert on storage.objects for insert to authenticated with check (bucket_id='nathlee-fan-content' and (storage.foldername(name))[1]=auth.uid()::text and coalesce((auth.jwt()->>'email_verified')::boolean,false));
  end if;
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='nathlee_fan_content_owner_delete') then
    create policy nathlee_fan_content_owner_delete on storage.objects for delete to authenticated using (bucket_id='nathlee-fan-content' and ((storage.foldername(name))[1]=auth.uid()::text or public.is_nathlee_admin()));
  end if;
end $$;
