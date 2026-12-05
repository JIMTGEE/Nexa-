import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { credentials, displayName } from '../lib/validation';

export async function getSession(): Promise<Session | null> {
  return (await supabase.auth.getSession()).data.session;
}

export function onSessionChange(cb: (s: Session | null) => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((_event, s) => cb(s));
  return () => data.subscription.unsubscribe();
}

export async function signUp(input: { email: string; password: string; name: string }) {
  const { email, password } = credentials.parse(input);
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName.parse(input.name) } },
  });
  if (error) throw error;
}

export async function signIn(input: { email: string; password: string }) {
  const { error } = await supabase.auth.signInWithPassword(credentials.parse(input));
  if (error) throw error;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}
