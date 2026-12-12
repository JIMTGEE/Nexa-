-- Notifications: additive only. Deny-by-default RLS with own-row read/
-- update/delete policies; rows are created solely by SECURITY DEFINER
-- trigger functions on the actions that should notify someone, never by
-- a direct client insert (there is no insert policy for `authenticated`).

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users(id) on delete cascade,
  actor_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('reaction', 'comment', 'follow', 'message')),
  post_id uuid references public.posts(id) on delete cascade,
  comment_id uuid references public.post_comments(id) on delete cascade,
  conversation_id uuid references public.conversations(id) on delete cascade,
  reaction text check (reaction is null or reaction in ('love','funny','fire','respect','insightful')),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_recipient_created_idx on public.notifications (recipient_id, created_at desc);
create index notifications_recipient_unread_idx on public.notifications (recipient_id) where read_at is null;

alter table public.notifications enable row level security;

create policy notifications_select_own on public.notifications
  for select to authenticated using (recipient_id = auth.uid());

create policy notifications_update_own on public.notifications
  for update to authenticated using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());

create policy notifications_delete_own on public.notifications
  for delete to authenticated using (recipient_id = auth.uid());

alter publication supabase_realtime add table public.notifications;

create or replace function public.notify_on_reaction()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_author uuid;
begin
  select author_id into v_author from public.posts where id = new.post_id;
  if v_author is not null and v_author <> new.user_id then
    insert into public.notifications (recipient_id, actor_id, kind, post_id, reaction)
    values (v_author, new.user_id, 'reaction', new.post_id, new.reaction);
  end if;
  return new;
end;
$$;

create trigger post_reactions_notify
  after insert on public.post_reactions
  for each row execute function public.notify_on_reaction();

create or replace function public.notify_on_comment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_author uuid;
begin
  select author_id into v_author from public.posts where id = new.post_id;
  if v_author is not null and v_author <> new.author_id then
    insert into public.notifications (recipient_id, actor_id, kind, post_id, comment_id)
    values (v_author, new.author_id, 'comment', new.post_id, new.id);
  end if;
  return new;
end;
$$;

create trigger post_comments_notify
  after insert on public.post_comments
  for each row execute function public.notify_on_comment();

create or replace function public.notify_on_follow()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.follower_id <> new.followed_id then
    insert into public.notifications (recipient_id, actor_id, kind)
    values (new.followed_id, new.follower_id, 'follow');
  end if;
  return new;
end;
$$;

create trigger follows_notify
  after insert on public.follows
  for each row execute function public.notify_on_follow();

create or replace function public.notify_on_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.notifications (recipient_id, actor_id, kind, conversation_id)
  select cm.user_id, new.sender_id, 'message', new.conversation_id
  from public.conversation_members cm
  where cm.conversation_id = new.conversation_id and cm.user_id <> new.sender_id;
  return new;
end;
$$;

create trigger messages_notify
  after insert on public.messages
  for each row execute function public.notify_on_message();
