import { expect, test } from 'bun:test';
import { courses, lap } from '../src/race/circuit';
import type { Grid } from '../src/race/grid';
import { orchard } from '../src/race/world/orchard';
import { panorama, season } from '../src/race/world/valley';
import { View } from '../src/race/world/view';

function landscape(course: number, distance: number, width: number) {
  const sky = new Set<string>(),
    objects = new Map<string, number[]>();
  let depth = 0,
    saves = 0,
    fills = 0;
  const ctx = new Proxy(
    {
      fillStyle: '',
      createLinearGradient: () => ({ addColorStop() {} }),
      save() {
        saves++;
      },
      restore() {
        saves--;
      },
      fill() {
        fills++;
        if (!depth) sky.add(this.fillStyle);
        else {
          if (!objects.has(this.fillStyle)) objects.set(this.fillStyle, []);
          objects.get(this.fillStyle)!.push(depth);
        }
      },
    },
    { get: (t, k) => Reflect.get(t, k) ?? (() => {}) },
  );
  const grid = { course, distance, lane: 0, boost: 0, time: 1, air: 0 } as Grid;
  const view = new View(ctx as unknown as CanvasRenderingContext2D, grid, width);
  panorama(view, season(course));
  orchard(view, season(course), (z, paint) => {
    depth = z;
    paint();
  });
  expect(saves).toBe(0);
  return { sky, objects, fills };
}

const marks = [
  // A unique sky ink, landmark and secondary roadside detail per course.
  ['#fc622e', '#dc3336', '#ff4935'], // balloon, mill, apples
  ['#396987', '#e53337', '#ff7340'], // gull, lighthouse, spinnaker
  ['#ffcf80', '#733438', '#ffce49'], // mesa rim, mine headframe, aspen
  ['#79ffd7', '#e3f5ff', '#ffce68'], // aurora, observatory, lamp
];

test('each skyline and roadside has its own silhouettes, without carrying the orchard over', () => {
  expect(courses).toHaveLength(4);
  for (const [course, [sky, hero, detail]] of marks.entries()) {
    const frames = Array.from({ length: 16 }, (_, i) => landscape(course, i * 60, 1440));
    expect(frames.some((f) => f.sky.has(sky))).toBeTrue();
    expect(frames.some((f) => f.objects.has(hero))).toBeTrue();
    expect(frames.some((f) => f.objects.has(detail))).toBeTrue();
    for (const [, other] of marks)
      if (other !== hero) expect(frames.some((f) => f.objects.has(other))).toBeFalse();
  }
});

test('landmarks approach in camera depth, repeat across laps and keep the orchard drawing budget', () => {
  expect(courses).toHaveLength(4);
  for (const width of [960, 1650]) {
    for (const course of [1, 2, 3]) {
      const hero = marks[course][1];
      let approaching = false,
        fills = 0;
      for (let d = 0; d < lap; d += 40) {
        const frame = landscape(course, d, width);
        fills += frame.fills;
        const depths = frame.objects.get(hero);
        if (!depths) continue;
        expect(depths).toEqual(landscape(course, d + lap, width).objects.get(hero) ?? []);
        const next = landscape(course, d + 4, width).objects.get(hero);
        if (next && next[0] < depths[0] && next[0] > depths[0] - 8) approaching = true;
      }
      expect(approaching).toBeTrue();
      expect(fills / (lap / 40)).toBeLessThan(800);
    }
  }
});
