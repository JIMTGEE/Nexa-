-- Nexa: people directory. searchPeople() in chat.ts only ever matched a typed
-- name (min 2 chars), so there was no way to browse who else is on the platform.
-- list_people() covers both: pass p_query to search, or omit it to browse everyone,
-- newest accounts first, with a follow flag so the UI can render Follow/Following
-- inline. follows_me() is additive (kept separate from get_profile_page rather than
-- changing that function's return shape) so a profile page can also show "Follows you".

create function public.list_people(p_query text default null, p_limit int default 30)
returns table (user_id uuid, display_name text, followed_by_me boolean)
language sql stable security definer set search_path = public as $$
  select pr.id, pr.display_name,
    exists (select 1 from follows f where f.follower_id = auth.uid() and f.followed_id = pr.id)
  from profiles pr
  where pr.id <> auth.uid()
    and (p_query is null or pr.display_name ilike '%' || replace(replace(replace(p_query, '\', '\\'), '%', '\%'), '_', '\_') || '%')
  order by (p_query is null), pr.created_at desc, pr.display_name
  limit greatest(1, least(coalesce(p_limit, 30), 50))
$$;

revoke execute on function public.list_people(text, int) from public, anon;
grant execute on function public.list_people(text, int) to authenticated;

create function public.follows_me(p_target uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from follows f where f.follower_id = p_target and f.followed_id = auth.uid())
$$;

revoke execute on function public.follows_me(uuid) from public, anon;
grant execute on function public.follows_me(uuid) to authenticated;
