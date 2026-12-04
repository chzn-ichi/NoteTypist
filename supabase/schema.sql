-- =====================================================================
-- NoteTypist: complete database schema for Supabase
--
-- How to use: Supabase dashboard > SQL Editor > New query, paste this
-- whole file, and click Run. It is meant for a NEW project, and it is
-- safe to run again on an existing one (it only creates what is missing
-- and replaces the rules and functions).
--
-- Tables:
--   typing_sessions  every finished typing session of a user
--   note_sets        one set per saved document (also the library entry)
--   note_parts       the typeable parts of each set
--   reports          reports about shared sets
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------

create table if not exists public.typing_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  note_id text not null,           -- a sample id like "what-is-ai", or a note part id
  note_title text not null,
  mode text not null check (mode in ('strict', 'free')),
  wpm integer not null check (wpm >= 0),
  accuracy integer not null check (accuracy between 0 and 100),
  seconds integer not null check (seconds >= 0),
  chars integer not null check (chars > 0),
  missed jsonb not null default '{}'::jsonb,   -- how often each key was missed
  created_at timestamptz not null default now()
);

create table if not exists public.note_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  minutes integer not null check (minutes between 1 and 15),
  created_at timestamptz not null default now(),

  -- Sharing in the public library (private by default)
  is_public boolean not null default false,
  subject text check (char_length(subject) <= 60),
  description text check (char_length(description) <= 300),
  published_at timestamptz,

  -- Moderation: a set is hidden automatically after 3 different reports
  moderation_status text not null default 'ok' check (moderation_status in ('ok', 'hidden')),

  -- Copies from the library
  copies_count integer not null default 0,
  copied_from uuid references public.note_sets (id) on delete set null,
  is_copy boolean not null default false,

  -- A copy can never be shared again
  constraint copies_cannot_be_public check (not is_copy or not is_public)
);

create table if not exists public.note_parts (
  id uuid primary key default gen_random_uuid(),
  set_id uuid not null references public.note_sets (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  position integer not null check (position >= 1),
  title text not null check (char_length(title) between 1 and 120),
  text text not null check (char_length(text) between 20 and 8000),
  key_items jsonb not null default '[]'::jsonb,
  coverage jsonb,
  created_at timestamptz not null default now(),
  unique (set_id, position)
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  set_id uuid not null references public.note_sets (id) on delete cascade,
  reporter_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  reason text not null check (reason in ('copyright', 'inappropriate', 'personal_info', 'spam', 'other')),
  details text check (char_length(details) <= 500),
  created_at timestamptz not null default now(),
  unique (set_id, reporter_id)     -- one report per person per set
);


-- ---------------------------------------------------------------------
-- 2. Indexes
-- ---------------------------------------------------------------------

create index if not exists typing_sessions_user_created_idx
  on public.typing_sessions (user_id, created_at desc);
create index if not exists typing_sessions_note_idx
  on public.typing_sessions (note_id);

create index if not exists note_sets_user_created_idx
  on public.note_sets (user_id, created_at desc);
create index if not exists note_sets_public_idx
  on public.note_sets (published_at desc)
  where is_public and moderation_status = 'ok';

-- A user can hold only one copy of the same library set
create unique index if not exists note_sets_one_copy_per_user
  on public.note_sets (user_id, copied_from)
  where copied_from is not null;
-- Makes it quick to find every copy of a set (used when removing copies after a takedown)
create index if not exists note_sets_copied_from_idx
  on public.note_sets (copied_from)
  where copied_from is not null;


-- ---------------------------------------------------------------------
-- 3. Row Level Security: the database itself decides who sees what
-- ---------------------------------------------------------------------

alter table public.typing_sessions enable row level security;
alter table public.note_sets enable row level security;
alter table public.note_parts enable row level security;
alter table public.reports enable row level security;

-- typing_sessions: your own sessions only
drop policy if exists "Users can read their own sessions" on public.typing_sessions;
create policy "Users can read their own sessions" on public.typing_sessions
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can add their own sessions" on public.typing_sessions;
create policy "Users can add their own sessions" on public.typing_sessions
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

-- note_sets: you manage your own, and anyone can read public ones
drop policy if exists "Own sets: read" on public.note_sets;
create policy "Own sets: read" on public.note_sets
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Own sets: add" on public.note_sets;
create policy "Own sets: add" on public.note_sets
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Own sets: change" on public.note_sets;
create policy "Own sets: change" on public.note_sets
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Own sets: delete" on public.note_sets;
create policy "Own sets: delete" on public.note_sets
  for delete to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Anyone can read public sets" on public.note_sets;
create policy "Anyone can read public sets" on public.note_sets
  for select to anon, authenticated
  using (is_public and moderation_status = 'ok');

-- note_parts: same idea, and a part can only be added to your own set
drop policy if exists "Own parts: read" on public.note_parts;
create policy "Own parts: read" on public.note_parts
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Own parts: add" on public.note_parts;
create policy "Own parts: add" on public.note_parts
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.note_sets s
      where s.id = set_id and s.user_id = (select auth.uid())
    )
  );

drop policy if exists "Own parts: change" on public.note_parts;
create policy "Own parts: change" on public.note_parts
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Own parts: delete" on public.note_parts;
create policy "Own parts: delete" on public.note_parts
  for delete to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Anyone can read parts of public sets" on public.note_parts;
create policy "Anyone can read parts of public sets" on public.note_parts
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.note_sets s
      where s.id = set_id and s.is_public and s.moderation_status = 'ok'
    )
  );

-- reports: logged-in users can send reports, and nobody can read them from the app.
-- You read them in the Supabase dashboard (Table Editor > reports).
drop policy if exists "Logged-in users can report" on public.reports;
create policy "Logged-in users can report" on public.reports
  for insert to authenticated
  with check ((select auth.uid()) = reporter_id);


-- ---------------------------------------------------------------------
-- 4. Table privileges
--    Row Level Security decides WHICH rows. These decide which actions
--    and columns are allowed at all. We start from nothing and give back
--    only what the app needs, so these do not depend on Supabase defaults.
-- ---------------------------------------------------------------------

revoke all on public.typing_sessions from anon, authenticated;
grant select, insert on public.typing_sessions to authenticated;

-- On note_sets, owners can change only the fields they should control.
-- This stops anyone from un-hiding their own set or faking a copy count.
revoke all on public.note_sets from anon, authenticated;
grant select on public.note_sets to anon, authenticated;
grant insert (user_id, title, minutes) on public.note_sets to authenticated;
grant update (title, subject, description, is_public, published_at) on public.note_sets to authenticated;
grant delete on public.note_sets to authenticated;

revoke all on public.note_parts from anon, authenticated;
grant select on public.note_parts to anon, authenticated;
grant insert, update, delete on public.note_parts to authenticated;

revoke all on public.reports from anon, authenticated;
grant insert on public.reports to authenticated;


-- ---------------------------------------------------------------------
-- 5. Functions
-- ---------------------------------------------------------------------

-- Copy a public set into your own account, in one safe step.
-- Copies are marked is_copy, so they can never be shared again.
create or replace function public.copy_public_set(source_set uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
  existing_id uuid;
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not logged in';
  end if;

  if not exists (
    select 1 from public.note_sets s
    where s.id = source_set and s.is_public and s.moderation_status = 'ok'
  ) then
    raise exception 'Notes not found';
  end if;

  if exists (
    select 1 from public.note_sets s
    where s.id = source_set and s.user_id = uid
  ) then
    raise exception 'You cannot copy your own notes';
  end if;

  -- Already copied? Return the copy you already have instead of making another
  select s.id into existing_id
  from public.note_sets s
  where s.user_id = uid and s.copied_from = source_set
  limit 1;

  if existing_id is not null then
    return existing_id;
  end if;

  insert into public.note_sets (user_id, title, minutes, copied_from, is_copy)
  select uid, s.title, s.minutes, s.id, true
  from public.note_sets s
  where s.id = source_set
  returning id into new_id;

  insert into public.note_parts (set_id, user_id, position, title, text, key_items)
  select new_id, uid, p.position, p.title, p.text, p.key_items
  from public.note_parts p
  where p.set_id = source_set;

  update public.note_sets set copies_count = copies_count + 1 where id = source_set;

  return new_id;
end;
$$;

revoke all on function public.copy_public_set(uuid) from public, anon;
grant execute on function public.copy_public_set(uuid) to authenticated;

-- Hide a set automatically once 3 different people have reported it
create or replace function public.hide_after_reports()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.reports r where r.set_id = new.set_id) >= 3 then
    update public.note_sets set moderation_status = 'hidden' where id = new.set_id;
  end if;
  return new;
end;
$$;

revoke all on function public.hide_after_reports() from public, anon, authenticated;

drop trigger if exists reports_hide_trigger on public.reports;
create trigger reports_hide_trigger
  after insert on public.reports
  for each row execute function public.hide_after_reports();


-- ---------------------------------------------------------------------
-- 6. Check: every table below should show rls_enabled = true
-- ---------------------------------------------------------------------

select c.relname as table_name, c.relrowsecurity as rls_enabled
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
order by c.relname;


-- =====================================================================
-- ADMIN HELPERS (everything below is commented out and does nothing
-- unless you copy a query into the SQL editor and run it by itself)
-- =====================================================================

-- See the latest reports together with the notes they are about:
--   select r.created_at, r.reason, r.details, s.id as set_id, s.title, s.subject, s.moderation_status
--   from public.reports r
--   join public.note_sets s on s.id = r.set_id
--   order by r.created_at desc
--   limit 50;

-- Hide a set by hand:
--   update public.note_sets set moderation_status = 'hidden' where id = 'PUT-SET-ID-HERE';

-- Bring a hidden set back (and clear its reports so it is not hidden again by the next one):
--   update public.note_sets set moderation_status = 'ok' where id = 'PUT-SET-ID-HERE';
--   delete from public.reports where set_id = 'PUT-SET-ID-HERE';

-- Remove every copy of a set after a takedown. Hide the original FIRST and do this
-- BEFORE deleting the original, because deleting the original erases the link to its copies:
--   delete from public.note_sets where copied_from = 'PUT-ORIGINAL-SET-ID-HERE';