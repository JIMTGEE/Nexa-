import { describe, expect, it } from 'vitest';
import { advance, isHit } from './goalRush';

describe('goalRush', () => {
  it('hits at the zone edges and just outside them', () => {
    expect(isHit(20, 20, 16)).toBe(true);
    expect(isHit(36, 20, 16)).toBe(true);
    expect(isHit(19.99, 20, 16)).toBe(false);
    expect(isHit(36.01, 20, 16)).toBe(false);
  });

  it('bounces off the top edge and flips direction', () => {
    const { position, dir } = advance(95, 1, 1, 55);
    expect(position).toBe(100);
    expect(dir).toBe(-1);
  });

  it('bounces off the bottom edge and flips direction', () => {
    const { position, dir } = advance(5, -1, 1, 55);
    expect(position).toBe(0);
    expect(dir).toBe(1);
  });

  it('moves without flipping when nowhere near an edge', () => {
    const { position, dir } = advance(50, 1, 0.1, 55);
    expect(position).toBeCloseTo(55.5);
    expect(dir).toBe(1);
  });
});
