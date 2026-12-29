-- 两个人的日程 · Supabase schema v1
--
-- 使用方法：
--   1. 在 Supabase Dashboard 的 SQL Editor 新建查询，粘贴本文件并 Run。
--   2. 在 Authentication → Sign In / Providers 里开启 Anonymous sign-ins。
--   3. 把 Project URL 和 anon public key 填进项目根目录的 config.js。
--
-- 设计说明：
--   - 一个 auth 用户最多属于一个连接（pair_members.user_id 唯一）。
--   - 配对、重新生成口令、取消连接只能通过 security definer 函数完成；
--     浏览器端不能直接插入 pairs / pair_members。
--   - 同一个 pair 的两个成员可以互相读取全部日程；
--     但只有日程的 owner 可以新增、修改、删除自己的日程。
--   - 这里没有实现“解除已经配对的连接”，只实现了配对前取消；
--     配对后要重置，可在 Table Editor 里删除对应的 pair（会级联删除成员和日程）。

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.pairs (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users (id) on delete cascade,
  invite_code text unique,
  invite_expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.pair_members (
  pair_id uuid not null references public.pairs (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  slot smallint not null check (slot in (1, 2)),
  joined_at timestamptz not null default now(),
  primary key (pair_id, user_id),
  unique (user_id),
  unique (pair_id, slot)
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  pair_id uuid not null references public.pairs (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  note text not null default '' check (char_length(note) <= 300),
  level text not null default 'day' check (level in ('day', 'week', 'month')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint events_time_range_check check (ends_at > starts_at)
);

-- 兼容之前已经执行过 v1 schema 的数据库。
do $$
begin
  if not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'events'
      and column_name = 'level'
  ) then
    alter table public.events
      add column level text not null default 'day'
        check (level in ('day', 'week', 'month'));
  end if;
end;
$$;

do $$
begin
  if not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'events'
      and column_name = 'ends_at'
  ) then
    alter table public.events
      add column ends_at timestamptz;
  end if;

  update public.events
     set ends_at = starts_at + interval '1 hour'
   where ends_at is null;

  alter table public.events
    alter column ends_at set not null;
end;
$$;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.events'::regclass
      and conname = 'events_time_range_check'
  ) then
    alter table public.events
      add constraint events_time_range_check check (ends_at > starts_at);
  end if;
end;
$$;

create index if not exists events_pair_starts_at_idx
  on public.events (pair_id, starts_at);

-- 让 Realtime 的 DELETE 变更也带上旧数据（pair_id 过滤需要）。
alter table public.events replica identity full;

-- ---------------------------------------------------------------------------
-- Helper: is the current user a member of this pair?
-- ---------------------------------------------------------------------------

create or replace function public.is_pair_member(target_pair uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.pair_members pm
    where pm.pair_id = target_pair
      and pm.user_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------------
-- RPC: create a pair and return its one-time invite code
-- ---------------------------------------------------------------------------

create or replace function public.create_pair()
returns table (
  pair_id uuid,
  invite_code text,
  invite_expires_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_pair_id uuid;
  v_code text;
  v_expires timestamptz := now() + interval '24 hours';
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_i int;
  v_attempt int := 0;
begin
  if v_user is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  if exists (select 1 from public.pair_members pm where pm.user_id = v_user) then
    raise exception 'ALREADY_PAIRED';
  end if;

  loop
    v_code := '';
    for v_i in 1..8 loop
      v_code := v_code || substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.pairs p where p.invite_code = v_code);
    v_attempt := v_attempt + 1;
    if v_attempt > 20 then
      raise exception 'CODE_GENERATION_FAILED';
    end if;
  end loop;

  insert into public.pairs (created_by, invite_code, invite_expires_at)
  values (v_user, v_code, v_expires)
  returning id into v_pair_id;

  insert into public.pair_members (pair_id, user_id, slot)
  values (v_pair_id, v_user, 1);

  return query select v_pair_id, v_code, v_expires;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: join an existing pair using its invite code
-- ---------------------------------------------------------------------------

create or replace function public.join_pair(p_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_pair public.pairs%rowtype;
  v_code text;
  v_count int;
  v_slot int;
begin
  if v_user is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  if exists (select 1 from public.pair_members pm where pm.user_id = v_user) then
    raise exception 'ALREADY_PAIRED';
  end if;

  v_code := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  if v_code !~ '^[A-Z0-9]{8}$' then
    raise exception 'INVALID_CODE';
  end if;

  select p.*
  into v_pair
  from public.pairs p
  where p.invite_code = v_code
  for update;

  if not found then
    raise exception 'INVALID_CODE';
  end if;

  if v_pair.invite_expires_at is null or v_pair.invite_expires_at <= now() then
    raise exception 'CODE_EXPIRED';
  end if;

  select count(*)
  into v_count
  from public.pair_members pm
  where pm.pair_id = v_pair.id;

  if v_count >= 2 then
    raise exception 'PAIR_FULL';
  end if;

  v_slot := v_count + 1;

  insert into public.pair_members (pair_id, user_id, slot)
  values (v_pair.id, v_user, v_slot);

  update public.pairs p
  set invite_code = null,
      invite_expires_at = null
  where p.id = v_pair.id;

  return v_pair.id;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: regenerate the invite code while still waiting for the other person
-- ---------------------------------------------------------------------------

create or replace function public.regenerate_invite()
returns table (
  invite_code text,
  invite_expires_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_pair_id uuid;
  v_count int;
  v_code text;
  v_expires timestamptz := now() + interval '24 hours';
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_i int;
  v_attempt int := 0;
begin
  if v_user is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  select pm.pair_id
  into v_pair_id
  from public.pair_members pm
  where pm.user_id = v_user;

  if v_pair_id is null then
    raise exception 'NO_PAIR';
  end if;

  perform 1
  from public.pairs p
  where p.id = v_pair_id
  for update;

  select count(*)
  into v_count
  from public.pair_members pm
  where pm.pair_id = v_pair_id;

  if v_count >= 2 then
    raise exception 'PAIR_FULL';
  end if;

  loop
    v_code := '';
    for v_i in 1..8 loop
      v_code := v_code || substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.pairs p where p.invite_code = v_code);
    v_attempt := v_attempt + 1;
    if v_attempt > 20 then
      raise exception 'CODE_GENERATION_FAILED';
    end if;
  end loop;

  update public.pairs p
  set invite_code = v_code,
      invite_expires_at = v_expires
  where p.id = v_pair_id;

  return query select v_code, v_expires;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: cancel before the other person has joined
-- ---------------------------------------------------------------------------

create or replace function public.cancel_pair()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_pair_id uuid;
  v_count int;
begin
  if v_user is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  select pm.pair_id
  into v_pair_id
  from public.pair_members pm
  where pm.user_id = v_user;

  if v_pair_id is null then
    raise exception 'NO_PAIR';
  end if;

  perform 1
  from public.pairs p
  where p.id = v_pair_id
  for update;

  select count(*)
  into v_count
  from public.pair_members pm
  where pm.pair_id = v_pair_id;

  if v_count > 1 then
    raise exception 'PAIR_ACTIVE';
  end if;

  delete from public.pairs p where p.id = v_pair_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- updated_at
-- ---------------------------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists events_touch_updated_at on public.events;
create trigger events_touch_updated_at
before update on public.events
for each row
execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.pairs enable row level security;
alter table public.pair_members enable row level security;
alter table public.events enable row level security;

drop policy if exists pairs_select_members on public.pairs;
create policy pairs_select_members
on public.pairs
for select
to authenticated
using (public.is_pair_member(id));

drop policy if exists pair_members_select_members on public.pair_members;
create policy pair_members_select_members
on public.pair_members
for select
to authenticated
using (public.is_pair_member(pair_id));

drop policy if exists events_select_members on public.events;
create policy events_select_members
on public.events
for select
to authenticated
using (public.is_pair_member(pair_id));

drop policy if exists events_insert_own on public.events;
create policy events_insert_own
on public.events
for insert
to authenticated
with check (owner_id = auth.uid() and public.is_pair_member(pair_id));

drop policy if exists events_update_own on public.events;
create policy events_update_own
on public.events
for update
to authenticated
using (owner_id = auth.uid() and public.is_pair_member(pair_id))
with check (owner_id = auth.uid() and public.is_pair_member(pair_id));

drop policy if exists events_delete_own on public.events;
create policy events_delete_own
on public.events
for delete
to authenticated
using (owner_id = auth.uid() and public.is_pair_member(pair_id));

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;

revoke all on table public.pairs from anon, authenticated;
revoke all on table public.pair_members from anon, authenticated;
revoke all on table public.events from anon, authenticated;

grant select on table public.pairs to authenticated;
grant select on table public.pair_members to authenticated;
grant select, insert, update, delete on table public.events to authenticated;

revoke all on function public.is_pair_member(uuid) from public;
revoke all on function public.is_pair_member(uuid) from anon;
grant execute on function public.is_pair_member(uuid) to authenticated;

revoke all on function public.create_pair() from public;
revoke all on function public.create_pair() from anon;
grant execute on function public.create_pair() to authenticated;

revoke all on function public.join_pair(text) from public;
revoke all on function public.join_pair(text) from anon;
grant execute on function public.join_pair(text) to authenticated;

revoke all on function public.regenerate_invite() from public;
revoke all on function public.regenerate_invite() from anon;
grant execute on function public.regenerate_invite() to authenticated;

revoke all on function public.cancel_pair() from public;
revoke all on function public.cancel_pair() from anon;
grant execute on function public.cancel_pair() to authenticated;

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1
       from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'events'
     )
  then
    alter publication supabase_realtime add table public.events;
  end if;
end
$$;

-- Ask PostgREST to pick up the new tables and RPCs immediately.
notify pgrst, 'reload schema';
