// Deletes the calling user's own account. Deployed with Supabase's default
// verify_jwt (the platform rejects a request with no valid session before this
// code ever runs), then re-derives the caller's identity from that same token —
// never from a client-supplied id — before using the service-role key to delete.
//
// Deploy: supabase functions deploy delete-account
// No extra secrets to set: SUPABASE_URL, SUPABASE_ANON_KEY and
// SUPABASE_SERVICE_ROLE_KEY are provided to every Edge Function automatically.
import { createClient } from 'npm:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'method not allowed' }), { status: 405 });
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return new Response(JSON.stringify({ error: 'missing authorization' }), { status: 401 });
  }

  // Scoped to the caller's own token — this is how we find out *who* is asking,
  // not an escalation. It can only ever resolve to the token owner's own id.
  const asCaller = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: userError } = await asCaller.auth.getUser();
  if (userError || !userData.user) {
    return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401 });
  }

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
  const { error: deleteError } = await admin.auth.admin.deleteUser(userData.user.id);
  if (deleteError) {
    return new Response(JSON.stringify({ error: deleteError.message }), { status: 500 });
  }

  // Every table with user-owned rows (profiles, conversation_members, messages,
  // game_scores, lesson_progress, user_blocks, reports) references auth.users
  // with "on delete cascade" — see 0001_init.sql and 0002_games_learning.sql —
  // so deleting the auth user above removes the rest of their data too.
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
});
