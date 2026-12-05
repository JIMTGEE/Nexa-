// Pure game logic for Goal Rush, kept out of the component so it can be unit tested
// without a DOM or requestAnimationFrame.

export const SHOTS = 10;
export const ZONE_WIDTH = 16; // percent of the track
export const SPEED = 55; // percent per second

export type Direction = 1 | -1;

/** True when the ball is anywhere inside the goal zone, inclusive of both edges. */
export function isHit(ballPosition: number, zoneStart: number, zoneWidth = ZONE_WIDTH): boolean {
  return ballPosition >= zoneStart && ballPosition <= zoneStart + zoneWidth;
}

/** Advances the ball and flips direction at either edge of the 0–100 track. */
export function advance(position: number, dir: Direction, deltaSeconds: number, speed = SPEED): { position: number; dir: Direction } {
  let next = position + dir * speed * deltaSeconds;
  let nextDir = dir;
  if (next >= 100) { next = 100; nextDir = -1; }
  if (next <= 0) { next = 0; nextDir = 1; }
  return { position: next, dir: nextDir };
}

/** A fresh, in-bounds zone start so the zone never runs off the right edge of the track. */
export function randomZoneStart(zoneWidth = ZONE_WIDTH): number {
  return Math.random() * (100 - zoneWidth);
}
