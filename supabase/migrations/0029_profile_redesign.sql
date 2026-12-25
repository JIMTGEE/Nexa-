-- Nexa: profile redesign -- banner image, bio, skills, a combined achievements
-- view, browsable followers/following, an activity feed, and a "Verified" flag.
-- Purely additive.
--
-- Avatar/banner images follow the exact same shape as post-images
-- (0007_post_images.sql): a public bucket, own-folder-only write/delete. Existing
-- read helpers (get_profile_page, list_feed, list_people, ...) are deliberately
-- left untouched, same reasoning as 0007's own comment -- profiles_read already
-- lets any authenticated client select avatar_path/banner_path/bio/skills/verified
-- directly, so the client merges them in with a plain select rather than this
-- migration changing any existing RPC's return shape (which would mean dropping
-- and recreating it).
--
-- Verification is "operator sets it directly in the database" by design (per
-- this round's scoping): there is no admin panel in Nexa yet, so rather than
-- fake a self-serve request flow, the `verified` column simply cannot be
-- changed by the `authenticated` role at all -- only a direct database
-- connection (the Supabase SQL editor, a migration, etc.) can set it, the same
-- way `rights_status` on music/podcast/audiobook rows is cleared today.
--
-- A column-specific REVOKE alone does not achieve this: Postgres always unions
-- table-level and column-level grants, so a role that holds the table-level
-- UPDATE privilege (which `authenticated` does, granted when this project was
-- scaffolded) can still write every column regardless of any column-level
-- revoke layered on top. The only way to truly wall off one column is to
-- revoke the table-level grant entirely and re-grant UPDATE scoped to the
-- specific columns a user may change about their own profile.

alter table public.profiles
  add column bio text check (bio is null or char_length(bio) <= 300),
  add column skills text[] not null default '{}' check (cardinality(skills) <= 15),
  add column banner_path text check (banner_path is null or char_length(banner_path) between 1 and 300),
  add column verified boolean not null default false;

revoke update on public.profiles from authenticated;
grant update (display_name, avatar_path, banner_path, bio, skills, updated_at) on public.profiles to authenticated;

insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('profile-banners', 'profile-banners', true) on conflict (id) do nothing;

create policy avatars_read on storage.objects for select to authenticated using (bucket_id = 'avatars');
create policy avatars_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy profile_banners_read on storage.objects for select to authenticated using (bucket_id = 'profile-banners');
create policy profile_banners_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'profile-banners' and (storage.foldername(name))[1] = auth.uid()::text);
create policy profile_banners_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'profile-banners' and (storage.foldername(name))[1] = auth.uid()::text);

-- Flattened read helpers, same style as list_people() in 0005_people_directory.sql.
create function public.list_followers(p_user uuid, p_limit int default 50)
returns table(user_id uuid, display_name text, avatar_path text, followed_by_me boolean)
language sql stable security definer set search_path = public as $$
  select pr.id, pr.display_name, pr.avatar_path,
    exists (select 1 from follows f2 where f2.follower_id = auth.uid() and f2.followed_id = pr.id)
  from follows f
  join profiles pr on pr.id = f.follower_id
  where f.followed_id = p_user
  order by f.created_at desc
  limit greatest(1, least(coalesce(p_limit, 50), 100))
$$;

create function public.list_following(p_user uuid, p_limit int default 50)
returns table(user_id uuid, display_name text, avatar_path text, followed_by_me boolean)
language sql stable security definer set search_path = public as $$
  select pr.id, pr.display_name, pr.avatar_path,
    exists (select 1 from follows f2 where f2.follower_id = auth.uid() and f2.followed_id = pr.id)
  from follows f
  join profiles pr on pr.id = f.followed_id
  where f.follower_id = p_user
  order by f.created_at desc
  limit greatest(1, least(coalesce(p_limit, 50), 100))
$$;

-- "Milestones only" activity feed, per this round's scoping: posts, certificates,
-- badges, and game wins -- not every small event. A game win surfaces the
-- opponent's name and the game type only (no board state or answers), the same
-- level of detail a public badge already implies.
create function public.get_activity(p_user uuid, p_limit int default 30)
returns table(kind text, happened_at timestamptz, headline text, certificate_code text)
language sql stable security definer set search_path = public as $$
  select * from (
    select 'post'::text as kind, p.created_at as happened_at,
      case when char_length(p.content) > 140 then left(p.content, 140) || '…' else p.content end as headline,
      null::text as certificate_code
    from posts p where p.author_id = p_user
    union all
    select 'certificate', c.issued_at, 'Earned a certificate: ' || co.title, c.certificate_code
    from certificates c join courses co on co.id = c.course_id where c.user_id = p_user
    union all
    select 'badge', pb.earned_at, 'Earned the "' || b.name || '" badge', null::text
    from player_badges pb join badges b on b.code = pb.badge_code where pb.user_id = p_user
    union all
    select 'game_win', gm.updated_at,
      'Won a ' || (case gm.game_type when 'chess' then 'chess' else 'quiz battle' end)
        || ' match against ' || opp.display_name,
      null::text
    from game_matches gm
    join game_match_players gmp on gmp.match_id = gm.id and gmp.user_id <> p_user
    join profiles opp on opp.id = gmp.user_id
    where gm.winner_id = p_user and gm.status = 'completed'
  ) activity
  order by happened_at desc
  limit greatest(1, least(coalesce(p_limit, 30), 50))
$$;

revoke execute on function public.list_followers(uuid, int) from public, anon;
grant execute on function public.list_followers(uuid, int) to authenticated;
revoke execute on function public.list_following(uuid, int) from public, anon;
grant execute on function public.list_following(uuid, int) to authenticated;
revoke execute on function public.get_activity(uuid, int) from public, anon;
grant execute on function public.get_activity(uuid, int) to authenticated;
