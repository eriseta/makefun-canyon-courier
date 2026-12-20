// Canyon Courier — Dawn Run: shared tuning constants.
// A sunrise mail run down a desert canyon: thread ten sun rings,
// ride the morning thermals, then flare onto the mesa strip.

export const W = 1280;
export const H = 720;
export const HORIZON = 300;

export const COURSE_LENGTH = 26000;      // metres of canyon before the strip
export const RING_COUNT = 10;
export const RING_RADIUS = 46;           // metres, generous on purpose
export const CANYON_HALF = 150;          // half width of the flyable slot
export const CEILING = 320;              // metres above the river
export const FLOOR = 14;

export const START_SPEED = 62;           // knots-ish, shown on the dial
export const MIN_SPEED = 34;             // below this the wing stalls
export const MAX_SPEED = 118;
export const BOOST_SPEED = 138;

export const PALETTE = {
  skyTop: '#2e1a4d',
  skyMid: '#8a3b5e',
  skyLow: '#e8763f',
  skyGlow: '#ffc46b',
  sun: '#fff3c4',
  mesaFar: '#6e3350',
  mesaMid: '#8f4438',
  wallDark: '#5d2a33',
  wallMid: '#93402f',
  wallLit: '#c96a3b',
  wallHi: '#eda25c',
  floor: '#7a4630',
  floorLit: '#a8663c',
  river: '#2e7f86',
  riverHi: '#7fd4c9',
  ring: '#ffd97a',
  ringDone: '#8fe3b0',
  cream: '#f6e3c5',
  ink: '#241019',
};
