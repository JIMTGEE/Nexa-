-- Nexa: social layer (public profiles, a feed of posts, follows, likes, comments).
-- RLS is deny-by-default, matching 0001_init.sql. Posts/likes/comments/follows are
-- readable by every authenticated user by design -- there is no private/connections-only
-- mode in this pass.

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users on delete cascade,
  content text not null check (char_length(content) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index posts_created_idx on public.posts (created_at desc);
create index posts_author_idx on public.posts (author_id, created_at desc);

create table public.post_likes (
  post_id uuid not null references public.posts on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts on delete cascade,
  author_id uuid not null references auth.users on delete cascade,
  content text not null check (char_length(content) between 1 and 500),
  created_at timestamptz not null default now()
);
create index post_comments_post_idx on public.post_comments (post_id, created_at);

create table public.follows (
  follower_id uuid not null references auth.users on delete cascade,
  followed_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followed_id),
  check (follower_id <> followed_id)
);
create index follows_followed_idx on public.follows (followed_id);

-- RLS
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.post_comments enable row level security;
alter table public.follows enable row level security;

create policy posts_read on public.posts for select to authenticated using (true);
-- One post per author every 10 seconds -- a simple spam guard, same spirit as
-- submit_game_score()'s rate limit in 0002, expressed as a plain insert check
-- since the only extra invariant here is "not too soon", not score clamping.
create policy posts_insert on public.posts for insert to authenticated
  with check (
    author_id = auth.uid()
    and not exists (
      select 1 from public.posts where author_id = auth.uid() and created_at > now() - interval '10 seconds'
    )
  );
create policy posts_delete_own on public.posts for delete to authenticated using (author_id = auth.uid());

create policy post_likes_read on public.post_likes for select to authenticated using (true);
create policy post_likes_insert on public.post_likes for insert to authenticated with check (user_id = auth.uid());
create policy post_likes_delete_own on public.post_likes for delete to authenticated using (user_id = auth.uid());

create policy post_comments_read on public.post_comments for select to authenticated using (true);
create policy post_comments_insert on public.post_comments for insert to authenticated with check (author_id = auth.uid());
create policy post_comments_delete_own on public.post_comments for delete to authenticated using (author_id = auth.uid());

create policy follows_read on public.follows for select to authenticated using (true);
create policy follows_insert on public.follows for insert to authenticated with check (follower_id = auth.uid());
create policy follows_delete_own on public.follows for delete to authenticated using (follower_id = auth.uid());

-- Flattened read helpers, same style as list_conversations() in 0001: join profiles
-- server-side and return counts/booleans the client can render directly.
create function public.list_feed(p_limit int default 20, p_before timestamptz default null)
returns table (
  post_id uuid, author_id uuid, author_name text, content text, created_at timestamptz,
  like_count bigint, comment_count bigint, liked_by_me boolean
)
language sql stable security definer set search_path = public as $$
  select p.id, p.author_id, pr.display_name, p.content, p.created_at,
    (select count(*) from post_likes l where l.post_id = p.id),
    (select count(*) from post_comments c where c.post_id = p.id),
    exists (select 1 from post_likes l2 where l2.post_id = p.id and l2.user_id = auth.uid())
  from posts p
  join profiles pr on pr.id = p.author_id
  where p_before is null or p.created_at < p_before
  order by p.created_at desc
  limit greatest(1, least(coalesce(p_limit, 20), 50))
$$;

create function public.list_user_posts(p_user uuid, p_limit int default 20)
returns table (
  post_id uuid, content text, created_at timestamptz,
  like_count bigint, comment_count bigint, liked_by_me boolean
)
language sql stable security definer set search_path = public as $$
  select p.id, p.content, p.created_at,
    (select count(*) from post_likes l where l.post_id = p.id),
    (select count(*) from post_comments c where c.post_id = p.id),
    exists (select 1 from post_likes l2 where l2.post_id = p.id and l2.user_id = auth.uid())
  from posts p
  where p.author_id = p_user
  order by p.created_at desc
  limit greatest(1, least(coalesce(p_limit, 20), 50))
$$;

create function public.list_comments(p_post uuid)
returns table (comment_id uuid, author_id uuid, author_name text, content text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select c.id, c.author_id, pr.display_name, c.content, c.created_at
  from post_comments c
  join profiles pr on pr.id = c.author_id
  where c.post_id = p_post
  order by c.created_at asc
  limit 200
$$;

create function public.get_profile_page(p_user uuid)
returns table (
  user_id uuid, display_name text, follower_count bigint, following_count bigint, followed_by_me boolean
)
language sql stable security definer set search_path = public as $$
  select pr.id, pr.display_name,
    (select count(*) from follows f where f.followed_id = pr.id),
    (select count(*) from follows f where f.follower_id = pr.id),
    exists (select 1 from follows f2 where f2.follower_id = auth.uid() and f2.followed_id = pr.id)
  from profiles pr
  where pr.id = p_user
$$;

revoke execute on function
  public.list_feed(int, timestamptz), public.list_user_posts(uuid, int),
  public.list_comments(uuid), public.get_profile_page(uuid)
  from public, anon;
grant execute on function
  public.list_feed(int, timestamptz), public.list_user_posts(uuid, int),
  public.list_comments(uuid), public.get_profile_page(uuid)
  to authenticated;
