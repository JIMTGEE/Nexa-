-- Nexaura MVP schema: profiles, direct messaging, blocks, reports. RLS is deny-by-default.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'direct' check (kind = 'direct'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.conversation_members (
  conversation_id uuid not null references public.conversations on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  joined_at timestamptz not null default now(),
  last_read_at timestamptz,
  primary key (conversation_id, user_id)
);
create index on public.conversation_members (user_id);
create table public.messages (
  id uuid primary key default gen_random_uuid(),  -- client may supply it: retries are idempotent
  conversation_id uuid not null references public.conversations on delete cascade,
  sender_id uuid not null references auth.users on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index messages_page_idx on public.messages (conversation_id, created_at, id);
create table public.user_blocks (
  blocker_id uuid not null references auth.users on delete cascade,
  blocked_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id), check (blocker_id <> blocked_id)
);
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users on delete cascade,
  target_user_id uuid not null references auth.users on delete cascade,
  category text not null check (char_length(category) between 1 and 40),
  description text not null default '' check (char_length(description) <= 1000),
  status text not null default 'open',
  created_at timestamptz not null default now()
);

-- Helpers (security definer avoids recursive RLS lookups on conversation_members).
create function public.is_member(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from conversation_members where conversation_id = cid and user_id = auth.uid())
$$;
create function public.is_blocked_in(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from conversation_members m
    join user_blocks b on (b.blocker_id = m.user_id and b.blocked_id = auth.uid())
                       or (b.blocked_id = m.user_id and b.blocker_id = auth.uid())
    where m.conversation_id = cid and m.user_id <> auth.uid())
$$;

-- RLS
alter table public.profiles enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.user_blocks enable row level security;
alter table public.reports enable row level security;

create policy profiles_read on public.profiles for select to authenticated using (true);
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy conversations_read on public.conversations for select to authenticated using (public.is_member(id));
create policy members_read on public.conversation_members for select to authenticated using (public.is_member(conversation_id));
create policy members_update_own on public.conversation_members for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy messages_read on public.messages for select to authenticated using (public.is_member(conversation_id));
create policy messages_insert on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and public.is_member(conversation_id) and not public.is_blocked_in(conversation_id));
create policy blocks_read on public.user_blocks for select to authenticated using (blocker_id = auth.uid());
create policy blocks_insert on public.user_blocks for insert to authenticated with check (blocker_id = auth.uid());
create policy blocks_delete on public.user_blocks for delete to authenticated using (blocker_id = auth.uid());
create policy reports_insert on public.reports for insert to authenticated with check (reporter_id = auth.uid());
-- reports: no select policy on purpose. Operators read them with the service role.

-- New auth user -> profile
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name)
  values (new.id, coalesce(nullif(left(new.raw_user_meta_data ->> 'display_name', 40), ''), 'New user'));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Keep conversation ordering fresh
create function public.touch_conversation() returns trigger
language plpgsql security definer set search_path = public as $$
begin update conversations set updated_at = now() where id = new.conversation_id; return new; end $$;
create trigger messages_touch after insert on public.messages for each row execute function public.touch_conversation();

-- Trusted operations (the client cannot insert other users into conversations directly)
create function public.start_direct_conversation(other uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); cid uuid;
begin
  if me is null or other is null or other = me then raise exception 'invalid participants'; end if;
  if not exists (select 1 from profiles where id = other) then raise exception 'user not found'; end if;
  if exists (select 1 from user_blocks where (blocker_id = me and blocked_id = other) or (blocker_id = other and blocked_id = me))
    then raise exception 'not allowed'; end if;
  select a.conversation_id into cid from conversation_members a
    join conversation_members b on a.conversation_id = b.conversation_id
    where a.user_id = me and b.user_id = other limit 1;
  if cid is null then
    insert into conversations default values returning id into cid;
    insert into conversation_members (conversation_id, user_id) values (cid, me), (cid, other);
  end if;
  return cid;
end $$;
create function public.list_conversations()
returns table (conversation_id uuid, other_user_id uuid, other_name text, updated_at timestamptz)
language sql stable security definer set search_path = public as $$
  select c.id, o.user_id, p.display_name, c.updated_at
  from conversations c
  join conversation_members mine on mine.conversation_id = c.id and mine.user_id = auth.uid()
  join conversation_members o on o.conversation_id = c.id and o.user_id <> auth.uid()
  join profiles p on p.id = o.user_id
  order by c.updated_at desc
$$;

revoke execute on function public.is_member(uuid), public.is_blocked_in(uuid),
  public.start_direct_conversation(uuid), public.list_conversations() from public, anon;
grant execute on function public.is_member(uuid), public.is_blocked_in(uuid),
  public.start_direct_conversation(uuid), public.list_conversations() to authenticated;

alter publication supabase_realtime add table public.messages;  -- realtime respects the RLS above
