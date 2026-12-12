-- Nexa: richer reactions. Replace the single like with five reaction kinds (one
-- reaction per user per post; changing it is an upsert, not a second row). list_feed
-- and list_user_posts are left untouched -- the client reads post_reactions directly
-- (posts_read-style open read) and merges it in client-side, the same way image_path
-- is merged, rather than changing those RPCs' return shape.

create table public.post_reactions (
  post_id uuid not null references public.posts on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  reaction text not null check (reaction in ('love', 'funny', 'fire', 'respect', 'insightful')),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index post_reactions_post_idx on public.post_reactions (post_id);

alter table public.post_reactions enable row level security;

create policy post_reactions_read on public.post_reactions for select to authenticated using (true);
create policy post_reactions_insert_own on public.post_reactions for insert to authenticated with check (user_id = auth.uid());
create policy post_reactions_update_own on public.post_reactions for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy post_reactions_delete_own on public.post_reactions for delete to authenticated using (user_id = auth.uid());

-- Carry the existing plain likes forward as the 'love' reaction, so real engagement
-- data is not lost when the UI switches from a single like button to this.
insert into public.post_reactions (post_id, user_id, reaction, created_at)
select post_id, user_id, 'love', created_at from public.post_likes
on conflict (post_id, user_id) do nothing;
