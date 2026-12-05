import { describe, expect, it } from 'vitest';
import { credentials, messageBody } from './validation';

describe('validation', () => {
  it('trims and accepts normal messages', () => {
    expect(messageBody.parse('  hi  ')).toBe('hi');
  });
  it('rejects empty and oversized messages', () => {
    expect(messageBody.safeParse('   ').success).toBe(false);
    expect(messageBody.safeParse('x'.repeat(2001)).success).toBe(false);
  });
  it('rejects weak credentials', () => {
    expect(credentials.safeParse({ email: 'nope', password: 'longenough' }).success).toBe(false);
    expect(credentials.safeParse({ email: 'a@b.co', password: 'short' }).success).toBe(false);
  });
});
