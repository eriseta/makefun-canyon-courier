// Deterministic canyon: the course is generated from a seed so every
// pilot flies the same dawn, and screenshots are reproducible.

import { COURSE_LENGTH, RING_COUNT, CANYON_HALF } from './config.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The canyon centreline meanders; centreAt(z) is the slot's x at distance z.
export function centreAt(z) {
  return Math.sin(z * 0.00042) * 120 + Math.sin(z * 0.00113 + 1.7) * 55;
}

export function buildCourse(seed = 20261220) {
  const rand = mulberry32(seed);
  const rings = [];
  for (let i = 0; i < RING_COUNT; i++) {
    const z = 2200 + i * ((COURSE_LENGTH - 5200) / (RING_COUNT - 1));
    rings.push({
      z,
      x: centreAt(z) + (rand() * 2 - 1) * (CANYON_HALF - 70),
      y: 70 + rand() * 170,
      taken: false,
      missed: false,
    });
  }
  const balloons = [];
  for (let i = 0; i < 9; i++) {
    const z = 1500 + rand() * (COURSE_LENGTH - 3000);
    balloons.push({
      z,
      x: centreAt(z) + (rand() * 2 - 1) * 260,
      y: 150 + rand() * 190,
      hue: ['#c94f4f', '#e8a13c', '#4f86c9', '#7a4fc9'][i % 4],
      drift: rand() * Math.PI * 2,
    });
  }
  const thermals = [];
  for (let i = 0; i < 6; i++) {
    const z = 3000 + i * 3800 + rand() * 1200;
    thermals.push({ z, x: centreAt(z) + (rand() * 2 - 1) * 80, r: 90 });
  }
  return {
    rings,
    balloons,
    thermals,
    stripZ: COURSE_LENGTH,
    stripX: centreAt(COURSE_LENGTH),
  };
}
