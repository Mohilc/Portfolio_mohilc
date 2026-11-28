import { describe, expect, it } from 'vitest';
import { INTERACTIVE_TRIGGERS, WORLD_BOUNDS } from '../src/world/HouseData.js';
import { worldToMapPx } from '../src/ui/WorldMap.js';
import { TOUR_STEPS } from '../src/ui/TourGuide.js';

describe('Interactive World Map & Guided Tour Steps', () => {
  it('maps world bounds accurately into canvas coordinates', () => {
    const tl = worldToMapPx(WORLD_BOUNDS.minX, WORLD_BOUNDS.minZ, 600, 520);
    const br = worldToMapPx(WORLD_BOUNDS.maxX, WORLD_BOUNDS.maxZ, 600, 520);
    const center = worldToMapPx(0, 5, 600, 520);

    expect(tl.x).toBeCloseTo(0, 3);
    expect(tl.y).toBeCloseTo(0, 3);
    expect(br.x).toBeCloseTo(600, 3);
    expect(br.y).toBeCloseTo(520, 3);
    expect(center.x).toBeCloseTo(300, 1);
  });

  it('ensures every interactive tour step references a valid world trigger', () => {
    const triggerIds = new Set(INTERACTIVE_TRIGGERS.map((t) => t.id));
    expect(TOUR_STEPS.length).toBeGreaterThanOrEqual(8);
    for (const step of TOUR_STEPS) {
      expect(triggerIds.has(step.triggerId)).toBe(true);
    }
  });
});
