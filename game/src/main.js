// Canyon Courier — Dawn Run. One sunrise mail run: thread ten sun rings
// down the canyon, mind the crosswind, fuel and hull, ride the thermals,
// then flare onto the mesa strip before the coffee goes cold.

import {
  W, H, PALETTE, COURSE_LENGTH, CANYON_HALF, CEILING, FLOOR,
  START_SPEED, MIN_SPEED, MAX_SPEED, BOOST_SPEED, RING_RADIUS,
} from './config.js';
import { buildCourse, centreAt } from './world.js';
import { renderWorld } from './render.js';
import { renderHud } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const course = buildCourse();
let state;
let audio = null;
let muted = false;
const keys = new Set();
let mouse = null;

function freshState() {
  return {
    mode: 'title',           // title | play | paused | won | lost
    phase: 'rings',          // rings | land
    x: centreAt(0), y: 150, z: 0,
    vx: 0, vy: 0,
    speed: START_SPEED, throttle: 0.55, heading: 90, bank: 0, pitchVis: 0,
    fuel: 100, hull: 100, wind: 0, score: 0,
    stalled: false, message: '', messageT: 0, shake: 0, time: 0,
  };
}
state = freshState();

function say(text) { state.message = text; state.messageT = 2.4; }

function ensureAudio() {
  if (audio || muted) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ac = new AC();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 72;
    gain.gain.value = 0.0;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    osc.connect(filter).connect(gain).connect(ac.destination);
    osc.start();
    audio = { ac, osc, gain };
  } catch { audio = null; }
}

function chime(freq = 880, dur = 0.22) {
  if (!audio || muted) return;
  const { ac } = audio;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = 'sine'; o.frequency.value = freq;
  g.gain.setValueAtTime(0.16, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination);
  o.start(); o.stop(ac.currentTime + dur);
}

function start() {
  const keep = state.mode;
  state = freshState();
  state.mode = 'play';
  if (keep === 'title') say('Thread the sun rings!');
  ensureAudio();
}

function step(dt) {
  if (state.mode !== 'play') return;
  state.time += dt;
  state.messageT = Math.max(0, state.messageT - dt);

  const left = keys.has('ArrowLeft') || keys.has('a');
  const right = keys.has('ArrowRight') || keys.has('d');
  const up = keys.has('ArrowUp');
  const down = keys.has('ArrowDown');
  let steerX = (right ? 1 : 0) - (left ? 1 : 0);
  let steerY = (up ? 1 : 0) - (down ? 1 : 0);
  if (mouse) {
    steerX += Math.max(-1, Math.min(1, (mouse.x - W / 2) / 320));
    steerY += Math.max(-1, Math.min(1, (H * 0.55 - mouse.y) / 260));
  }
  if (keys.has('w')) state.throttle = Math.min(1, state.throttle + dt * 0.55);
  if (keys.has('s')) state.throttle = Math.max(0, state.throttle - dt * 0.55);
  const boost = keys.has(' ') && state.fuel > 0;

  // Morning crosswind, gusting harder deeper into the canyon.
  state.wind = Math.sin(state.z * 0.0009) * 13 + Math.sin(state.time * 0.7) * 6;

  const target = MIN_SPEED + state.throttle * (MAX_SPEED - MIN_SPEED) + (boost ? BOOST_SPEED - MAX_SPEED : 0);
  state.speed += (target - state.speed) * Math.min(1, dt * 0.9);
  state.speed -= steerY * dt * 7;              // climbing bleeds speed
  state.stalled = state.speed < MIN_SPEED + 3 && steerY > 0.2;

  state.vx += (steerX * 58 + state.wind - state.vx) * Math.min(1, dt * 2.4);
  state.vy += (steerY * 42 - state.vy) * Math.min(1, dt * 2.2);
  if (state.stalled) state.vy -= 55 * dt;

  // Thermals lift you for free — the courier's favourite weather.
  for (const th of course.thermals) {
    if (Math.abs(th.z - state.z) < 160 && Math.abs(th.x - state.x) < th.r) {
      state.vy += 26 * dt;
      if (!th.told) { th.told = true; say('Thermal lift!'); chime(660, 0.3); }
    }
  }

  state.x += state.vx * dt;
  state.y += state.vy * dt;
  state.z += state.speed * 2.35 * dt;
  state.bank += ((steerX * 0.85) - state.bank) * Math.min(1, dt * 4);
  state.pitchVis += ((steerY * 0.5) - state.pitchVis) * Math.min(1, dt * 3);
  state.heading = 90 + state.vx * 0.55;
  state.fuel = Math.max(0, state.fuel - dt * (0.34 + state.throttle * 0.55 + (boost ? 1.2 : 0)));
  if (state.fuel <= 0) { state.throttle = 0; say('Out of fuel — glide!'); }

  // Canyon walls and floor bite.
  const c = centreAt(state.z);
  const scrape = (amount, text) => {
    state.hull -= amount * dt;
    state.shake = Math.min(1, state.shake + dt * 3);
    if (Math.random() < dt * 2) say(text);
  };
  if (state.x < c - CANYON_HALF) { state.x = c - CANYON_HALF; scrape(16, 'Wall scrape!'); }
  if (state.x > c + CANYON_HALF) { state.x = c + CANYON_HALF; scrape(16, 'Wall scrape!'); }
  if (state.y < FLOOR) { state.y = FLOOR; state.vy = Math.abs(state.vy) * 0.4; scrape(22, 'Too low!'); }
  if (state.y > CEILING) { state.y = CEILING; state.vy = Math.min(state.vy, 0); }
  state.shake = Math.max(0, state.shake - dt * 2.2);

  // Rings.
  for (const r of course.rings) {
    if (r.taken || r.missed) continue;
    if (state.z >= r.z) {
      const dist = Math.hypot(state.x - r.x, (state.y - r.y) * 1.15);
      if (dist <= RING_RADIUS) {
        r.taken = true;
        const bonus = Math.round(150 + (1 - dist / RING_RADIUS) * 150);
        state.score += bonus;
        say(`Ring! +${bonus}`);
        chime(880 + course.rings.filter((q) => q.taken).length * 60);
      } else {
        r.missed = true;
        say('Ring missed');
        chime(300, 0.3);
      }
    }
  }
  if (state.phase === 'rings' && course.rings.every((r) => r.taken || r.missed)) {
    state.phase = 'land';
    say('Mesa strip ahead — bring her home');
  }

  // Landing: cross the strip low and slow, or overshoot into the dawn.
  if (state.phase === 'land' && state.z >= course.stripZ - 60) {
    const onStrip = Math.abs(state.x - course.stripX) < 62;
    const gentle = state.y < 196 && state.speed < 96;
    if (onStrip && gentle) {
      state.mode = 'won';
      state.score += Math.round(state.hull * 4 + state.fuel * 3);
      chime(1046, 0.5);
    } else if (state.z > course.stripZ + 1500) {
      state.mode = 'lost';
      say('You overshot the mesa');
    }
  }
  if (state.hull <= 0) { state.mode = 'lost'; say('The canyon wins this round'); }

  if (audio && !muted) {
    audio.osc.frequency.value = 54 + state.throttle * 58 + (boost ? 22 : 0);
    audio.gain.gain.value = state.mode === 'play' ? 0.035 + state.throttle * 0.03 : 0;
  }
}

function panel(title, lines, footer) {
  ctx.save();
  ctx.fillStyle = 'rgba(24,12,16,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.cream;
  ctx.shadowColor = 'rgba(0,0,0,0.75)';
  ctx.shadowBlur = 12;
  ctx.font = 'bold 74px Georgia, serif';
  ctx.fillText(title, W / 2, 238);
  ctx.font = '25px Georgia, serif';
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 308 + i * 40));
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillStyle = PALETTE.ring;
  ctx.fillText(footer, W / 2, 308 + lines.length * 40 + 58);
  ctx.restore();
}

function draw(t) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * 14 * state.shake, (Math.random() - 0.5) * 10 * state.shake);
  }
  renderWorld(ctx, state, course, t);
  ctx.restore();
  renderHud(ctx, state, course);

  if (state.mode === 'title') {
    panel('CANYON COURIER', [
      'Dawn Run — the sunrise mail flight',
      'Thread ten sun rings down the canyon, ride the thermals,',
      'mind the crosswind, fuel and hull, then flare onto the mesa strip.',
      'Arrows or mouse steer · W/S throttle · Space boost',
    ], 'Press Enter or click to take off');
  } else if (state.mode === 'won') {
    const taken = course.rings.filter((r) => r.taken).length;
    panel('MAIL DELIVERED', [
      `Rings threaded: ${taken} of ${course.rings.length}`,
      `Hull ${Math.round(state.hull)}% · Fuel ${Math.round(state.fuel)}% left`,
      `Final score ${state.score}`,
    ], 'Press Enter to fly again');
  } else if (state.mode === 'lost') {
    panel('DOWN IN THE CANYON', [
      state.message || 'The dawn run ends early.',
      `Score ${state.score} · Rings ${course.rings.filter((r) => r.taken).length} of ${course.rings.length}`,
    ], 'Press Enter to try again');
  } else if (state.mode === 'paused') {
    panel('PAUSED', ['The coffee waits.'], 'Press P to resume');
  }
}

// Screenshot poses: ?shot=cover|ring|land|won places the plane mid-scene.
function applyShot(name) {
  state.mode = 'play';
  if (name === 'cover') {
    const r = course.rings[2];
    state.z = r.z - 620; state.x = r.x - 26; state.y = r.y + 8;
    state.speed = 88; state.throttle = 0.72; state.bank = 0.34; state.score = 420;
    course.rings[0].taken = true; course.rings[1].taken = true;
    say('Ring ahead!');
  } else if (name === 'ring') {
    const r = course.rings[4];
    state.z = r.z - 330; state.x = r.x + 14; state.y = r.y - 4;
    state.speed = 96; state.throttle = 0.8; state.bank = -0.22; state.score = 1150;
    course.rings.slice(0, 4).forEach((q) => { q.taken = true; });
    say('Thread it!');
  } else if (name === 'land') {
    state.phase = 'land';
    course.rings.forEach((q, i) => { q.taken = i < 8; q.missed = i >= 8; });
    state.z = course.stripZ - 1150; state.x = course.stripX + 18; state.y = 178;
    state.speed = 74; state.throttle = 0.42; state.score = 2380; state.fuel = 46;
    say('Mesa strip ahead');
  } else if (name === 'title') {
    state.mode = 'title';
    state.z = 900; state.x = centreAt(900); state.y = 168;
  }
}

addEventListener('keydown', (e) => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  keys.add(k);
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
  if (k === 'Enter' && state.mode !== 'play') start();
  if (k === 'p' && (state.mode === 'play' || state.mode === 'paused')) {
    state.mode = state.mode === 'play' ? 'paused' : 'play';
  }
  if (k === 'm') {
    muted = !muted;
    if (audio) audio.gain.gain.value = 0;
  }
});
addEventListener('keyup', (e) => {
  keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
});
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  mouse = {
    x: (e.clientX - rect.left) * (W / rect.width),
    y: (e.clientY - rect.top) * (H / rect.height),
  };
});
canvas.addEventListener('click', () => { if (state.mode !== 'play') start(); });

if (shot) applyShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) step(dt);
  else state.messageT = 2;
  draw(now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Headless autopilot hook for local play-testing.
window.__canyon = { get state() { return state; }, course, start, step, keys };
