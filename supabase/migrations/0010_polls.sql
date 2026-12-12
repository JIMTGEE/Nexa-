-- Nexa: polls. A poll is just a post whose options live in poll_options -- posts.content
-- still holds the question text, and there is no extra "is_poll" flag: the client treats
-- a post as a poll when it has rows in poll_options. One vote per user per post, changing
-- it is an upsert; options are fixed by the post's author at creation time (no edit/delete
-- policy on poll_options beyond that, matching how curated catalog tables work in 0003).

create table public.poll_options (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts on delete cascade,
  label text not null check (char_length(label) between 1 and 80),
  position smallint not null default 0
);
create index poll_options_post_idx on public.poll_options (post_id, position);

create table public.poll_votes (
  post_id uuid not null references public.posts on delete cascade,
  option_id uuid not null references public.poll_options on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index poll_votes_option_idx on public.poll_votes (option_id);

alter table public.poll_options enable row level security;
alter table public.poll_votes enable row level security;

create policy poll_options_read on public.poll_options for select to authenticated using (true);
create policy poll_options_insert_own_post on public.poll_options for insert to authenticated
  with check (exists (select 1 from posts p where p.id = post_id and p.author_id = auth.uid()));

create policy poll_votes_read on public.poll_votes for select to authenticated using (true);
create policy poll_votes_insert_own on public.poll_votes for insert to authenticated with check (user_id = auth.uid());
create policy poll_votes_update_own on public.poll_votes for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy poll_votes_delete_own on public.poll_votes for delete to authenticated using (user_id = auth.uid());
