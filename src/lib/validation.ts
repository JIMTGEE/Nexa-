import { z } from 'zod';

export const messageBody = z.string().trim().min(1).max(2000);
export const displayName = z.string().trim().min(1).max(40);
export const credentials = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8).max(72),
});
