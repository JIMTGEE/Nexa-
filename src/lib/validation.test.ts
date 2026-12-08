import { describe, expect, it } from 'vitest';
import { commentBody, credentials, messageBody, postBody } from './validation';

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
  it('trims and accepts normal posts, rejects empty or oversized ones', () => {
    expect(postBody.parse('  hello feed  ')).toBe('hello feed');
    expect(postBody.safeParse('   ').success).toBe(false);
    expect(postBody.safeParse('x'.repeat(1001)).success).toBe(false);
  });
  it('trims and accepts normal comments, rejects empty or oversized ones', () => {
    expect(commentBody.parse('  nice post  ')).toBe('nice post');
    expect(commentBody.safeParse('   ').success).toBe(false);
    expect(commentBody.safeParse('x'.repeat(501)).success).toBe(false);
  });
});
