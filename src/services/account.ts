import { supabase } from '../lib/supabase';
import { bio as bioSchema, displayName, skillTag } from '../lib/validation';
import { AVATAR_BUCKET, BANNER_BUCKET } from './social';

export type Profile = {
  id: string; display_name: string; bio: string | null; skills: string[];
  avatar_path: string | null; banner_path: string | null; verified: boolean;
};

const MAX_SKILLS = 15;
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const MAX_BANNER_BYTES = 8 * 1024 * 1024;

export async function getMyProfile(userId: string): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles').select('id, display_name, bio, skills, avatar_path, banner_path, verified').eq('id', userId).single();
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

export async function updateBio(userId: string, bio: string): Promise<void> {
  const parsed = bioSchema.parse(bio);
  const { error } = await supabase
    .from('profiles').update({ bio: parsed.length ? parsed : null, updated_at: new Date().toISOString() }).eq('id', userId);
  if (error) throw error;
}

/** Freeform tags the user types themselves -- no fixed taxonomy (per this
 *  round's scoping), just de-duplicated and capped at 15 like the DB check. */
export async function updateSkills(userId: string, skills: string[]): Promise<void> {
  const cleaned = Array.from(new Set(skills.map((s) => skillTag.parse(s)))).slice(0, MAX_SKILLS);
  const { error } = await supabase
    .from('profiles').update({ skills: cleaned, updated_at: new Date().toISOString() }).eq('id', userId);
  if (error) throw error;
}

function extOf(file: File, fallback: string): string {
  return file.name.includes('.') ? file.name.split('.').pop()! : fallback;
}

export async function uploadAvatar(userId: string, file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file.');
  if (file.size > MAX_AVATAR_BYTES) throw new Error('Avatar images must be 5MB or smaller.');
  const path = `${userId}/${crypto.randomUUID()}.${extOf(file, 'jpg')}`;
  const { error } = await supabase.storage.from(AVATAR_BUCKET).upload(path, file);
  if (error) throw error;
  return path;
}

export async function uploadBanner(userId: string, file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file.');
  if (file.size > MAX_BANNER_BYTES) throw new Error('Banner images must be 8MB or smaller.');
  const path = `${userId}/${crypto.randomUUID()}.${extOf(file, 'jpg')}`;
  const { error } = await supabase.storage.from(BANNER_BUCKET).upload(path, file);
  if (error) throw error;
  return path;
}

export async function updateAvatarPath(userId: string, path: string): Promise<void> {
  const { error } = await supabase
    .from('profiles').update({ avatar_path: path, updated_at: new Date().toISOString() }).eq('id', userId);
  if (error) throw error;
}

export async function updateBannerPath(userId: string, path: string): Promise<void> {
  const { error } = await supabase
    .from('profiles').update({ banner_path: path, updated_at: new Date().toISOString() }).eq('id', userId);
  if (error) throw error;
}

/** Calls the delete-account Edge Function (service role, never in the frontend).
 *  supabase-js attaches the current session's access token automatically. */
export async function deleteAccount(): Promise<void> {
  const { error } = await supabase.functions.invoke('delete-account');
  if (error) throw error;
}
