-- These are trigger functions only; PostgREST exposes every function in
-- the public schema as an RPC endpoint by default, which the security
-- advisor flags. Revoking direct execute keeps them callable solely by
-- the trigger mechanism (which runs independent of role grants).

revoke execute on function public.notify_on_reaction() from public, anon, authenticated;
revoke execute on function public.notify_on_comment() from public, anon, authenticated;
revoke execute on function public.notify_on_follow() from public, anon, authenticated;
revoke execute on function public.notify_on_message() from public, anon, authenticated;
