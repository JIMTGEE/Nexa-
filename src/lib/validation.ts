import { z } from 'zod';

export const messageBody = z.string().trim().min(1).max(2000);
export const displayName = z.string().trim().min(1).max(40);
export const postBody = z.string().trim().min(1).max(1000);
export const commentBody = z.string().trim().min(1).max(500);
export const bio = z.string().trim().max(300);
export const skillTag = z.string().trim().min(1).max(40);
export const credentials = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8).max(72),
});
