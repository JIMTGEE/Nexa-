import { supabase } from '../lib/supabase';
import { displayName } from '../lib/validation';

export type Profile = { id: string; display_name: string };

export async function getMyProfile(userId: string): Promise<Profile> {
  const { data, error } = await supabase.from('profiles').select('id, display_name').eq('id', userId).single();
  if (error) throw error;
  return data as Profile;
}

export async function updateDisplayName(userId: string, name: string): Promise<void> {
  const parsed = displayName.parse(name);
  const { error } = await supabase
    .from('profiles')
    .update({ display_name: parsed, updated_at: new Date().toISOString() })
    .eq('id', userId);
  if (error) throw error;
}

/** Calls the delete-account Edge Function (service role, never in the frontend).
 *  supabase-js attaches the current session's access token automatically. */
export async function deleteAccount(): Promise<void> {
  const { error } = await supabase.functions.invoke('delete-account');
  if (error) throw error;
}
