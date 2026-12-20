// Chase-view renderer: layered canyon walls, a river ribbon, sun rings,
// balloons, thermals, dust, and the little mail biplane in frame.

import { W, H, HORIZON, PALETTE, CANYON_HALF, RING_RADIUS } from './config.js';
import { centreAt } from './world.js';

const FOCAL = 520;

// Project a world point (x right, y up, z ahead of the plane) to screen.
export function project(state, x, y, zAhead) {
  const dz = Math.max(zAhead, 1);
  const s = FOCAL / dz;
  return {
    x: W / 2 + (x - state.x) * s,
    y: HORIZON + (state.y - y) * s * 0.82 + state.pitchVis * 60,
    s,
  };
}

function sky(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON + 140);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.42, PALETTE.skyMid);
  g.addColorStop(0.74, PALETTE.skyLow);
  g.addColorStop(1, PALETTE.skyGlow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // The sun, low over the far end of the canyon.
  const sx = W / 2 + 130, sy = HORIZON - 58;
  const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 330);
  glow.addColorStop(0, 'rgba(255,243,196,0.95)');
  glow.addColorStop(0.18, 'rgba(255,196,107,0.55)');
  glow.addColorStop(1, 'rgba(255,150,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, HORIZON + 160);
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fill();

  // Thin dawn clouds catching the light.
  ctx.fillStyle = 'rgba(255,214,170,0.5)';
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 263 + t * 4) % (W + 320)) - 160;
    const cy = 46 + (i % 3) * 44;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 120 - i * 7, 9 + (i % 3) * 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Early stars still hanging on up top.
  ctx.fillStyle = 'rgba(255,240,210,0.75)';
  for (let i = 0; i < 40; i++) {
    const x = (i * 173) % W, y = (i * 61) % 130;
    ctx.globalAlpha = 0.25 + ((i * 37) % 10) / 16;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
}

function mesaSilhouettes(ctx, state) {
  for (const [dist, colour, lift] of [[9000, PALETTE.mesaFar, 46], [5200, PALETTE.mesaMid, 26]]) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(0, HORIZON + 4);
    for (let sx = 0; sx <= W; sx += 64) {
      const wx = state.x + (sx - W / 2) * (dist / FOCAL);
      const top = HORIZON - lift - Math.abs(Math.sin(wx * 0.0016 + dist)) * 74
        - Math.abs(Math.sin(wx * 0.0041)) * 30;
      ctx.lineTo(sx, top);
      ctx.lineTo(sx + 32, top + 6);
    }
    ctx.lineTo(W, HORIZON + 4);
    ctx.closePath();
    ctx.fill();
  }
}

// Canyon walls + floor + river, drawn far-to-near in slices.
function canyon(ctx, state) {
  const slices = [];
  for (let d = 2400; d >= 60; d -= d > 900 ? 260 : d > 380 ? 130 : 62) slices.push(d);
  for (const d of slices) {
    const z = state.z + d;
    const c = centreAt(z);
    const rimY = 300 + Math.sin(z * 0.0021) * 34;
    const near = 1 - d / 2400;
    const wall = near > 0.66 ? PALETTE.wallLit : near > 0.36 ? PALETTE.wallMid : PALETTE.wallDark;

    const floorL = project(state, c - CANYON_HALF - 60, 0, d);
    const floorR = project(state, c + CANYON_HALF + 60, 0, d);
    const rimL = project(state, c - CANYON_HALF - 210, rimY, d);
    const rimR = project(state, c + CANYON_HALF + 210, rimY, d);
    const midL = project(state, c - CANYON_HALF - 26, rimY * 0.45, d);
    const midR = project(state, c + CANYON_HALF + 26, rimY * 0.45, d);
    const dNext = Math.max(d - (d > 900 ? 260 : d > 380 ? 130 : 62), 40);
    const zN = state.z + dNext, cN = centreAt(zN);
    const rimYN = 300 + Math.sin(zN * 0.0021) * 34;
    const floorLN = project(state, cN - CANYON_HALF - 60, 0, dNext);
    const floorRN = project(state, cN + CANYON_HALF + 60, 0, dNext);
    const rimLN = project(state, cN - CANYON_HALF - 210, rimYN, dNext);
    const rimRN = project(state, cN + CANYON_HALF + 210, rimYN, dNext);
    const midLN = project(state, cN - CANYON_HALF - 26, rimYN * 0.45, dNext);
    const midRN = project(state, cN + CANYON_HALF + 26, rimYN * 0.45, dNext);

    const quad = (a, b, c2, e, fill) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c2.x, c2.y); ctx.lineTo(e.x, e.y);
      ctx.closePath(); ctx.fill();
    };
    // Sunlit strata bands on both walls.
    quad(rimL, midL, midLN, rimLN, wall);
    quad(midL, floorL, floorLN, midLN, near > 0.5 ? PALETTE.wallHi : wall);
    quad(rimR, midR, midRN, rimRN, near > 0.5 ? PALETTE.wallMid : PALETTE.wallDark);
    quad(midR, floorR, floorRN, midRN, wall);
    // Canyon floor, then the river ribbon down its middle.
    quad(floorL, floorR, floorRN, floorLN, near > 0.45 ? PALETTE.floorLit : PALETTE.floor);
    const rivL = project(state, c - 34, 1.5, d), rivR = project(state, c + 34, 1.5, d);
    const rivLN = project(state, cN - 34, 1.5, dNext), rivRN = project(state, cN + 34, 1.5, dNext);
    quad(rivL, rivR, rivRN, rivLN, PALETTE.river);
    const glint = project(state, c + 8, 2, d), glintN = project(state, cN + 8, 2, dNext);
    quad(glint, rivR, rivRN, glintN, 'rgba(127,212,201,0.55)');
  }
}

function ring(ctx, state, r, t, isNext) {
  const d = r.z - state.z;
  if (d < 30 || d > 2600) return;
  const p = project(state, r.x, r.y, d);
  const rad = RING_RADIUS * p.s;
  if (rad < 3) return;
  const pulse = isNext ? 1 + Math.sin(t * 5) * 0.045 : 1;
  ctx.save();
  ctx.lineWidth = Math.max(2.5, rad * 0.09);
  ctx.strokeStyle = r.taken ? PALETTE.ringDone : r.missed ? 'rgba(200,120,110,0.7)' : PALETTE.ring;
  ctx.shadowColor = r.taken ? PALETTE.ringDone : PALETTE.skyGlow;
  ctx.shadowBlur = isNext ? 26 : 10;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, rad * pulse, rad * 0.92 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  // Little pennants around the hoop so it reads as a gate, not a halo.
  if (!r.taken && rad > 16) {
    ctx.fillStyle = '#c94f4f';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + t * 0.6;
      const px = p.x + Math.cos(a) * rad * pulse, py = p.y + Math.sin(a) * rad * 0.92 * pulse;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(a) * rad * 0.16, py + Math.sin(a) * rad * 0.16);
      ctx.lineTo(px - Math.sin(a) * rad * 0.1, py + Math.cos(a) * rad * 0.1);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

function balloon(ctx, state, b, t) {
  const d = b.z - state.z;
  if (d < 60 || d > 3200) return;
  const bob = Math.sin(t * 0.7 + b.drift) * 7;
  const p = project(state, b.x + Math.sin(t * 0.22 + b.drift) * 14, b.y + bob, d);
  const r = Math.max(3, 26 * p.s);
  ctx.save();
  for (let i = -2; i <= 2; i++) {
    ctx.fillStyle = i % 2 === 0 ? b.hue : PALETTE.cream;
    ctx.beginPath();
    ctx.ellipse(p.x + i * r * 0.34, p.y, r * 0.36, r, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(36,16,25,0.65)';
  ctx.lineWidth = Math.max(1, r * 0.05);
  ctx.beginPath();
  ctx.moveTo(p.x - r * 0.4, p.y + r * 0.82); ctx.lineTo(p.x - r * 0.22, p.y + r * 1.5);
  ctx.moveTo(p.x + r * 0.4, p.y + r * 0.82); ctx.lineTo(p.x + r * 0.22, p.y + r * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#6e4630';
  ctx.fillRect(p.x - r * 0.26, p.y + r * 1.5, r * 0.52, r * 0.42);
  ctx.restore();
}

function thermal(ctx, state, th, t) {
  const d = th.z - state.z;
  if (d < 80 || d > 2200) return;
  const p = project(state, th.x, 60, d);
  const r = th.r * p.s;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,220,160,0.4)';
  ctx.lineWidth = Math.max(1.5, r * 0.03);
  for (let i = 0; i < 3; i++) {
    const yy = p.y - ((t * 46 + i * 64) % 190) * p.s * 0.9;
    ctx.beginPath();
    ctx.ellipse(p.x, yy, r * (0.55 + i * 0.16), r * 0.14, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function strip(ctx, state, course) {
  const d = course.stripZ - state.z;
  if (d < -400 || d > 3400) return;
  const top = project(state, course.stripX, 150, Math.max(d, 60));
  const near = project(state, course.stripX, 150, Math.max(d - 900, 60));
  const wFar = 60 * top.s, wNear = 60 * near.s;
  ctx.fillStyle = '#8a5a38';
  ctx.beginPath();
  ctx.moveTo(top.x - wFar, top.y); ctx.lineTo(top.x + wFar, top.y);
  ctx.lineTo(near.x + wNear, near.y); ctx.lineTo(near.x - wNear, near.y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = Math.max(2, wNear * 0.05);
  ctx.setLineDash([16, 14]);
  ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(near.x, near.y); ctx.stroke();
  ctx.setLineDash([]);
  // Threshold lamps.
  for (const side of [-1, 1]) {
    const lamp = project(state, course.stripX + side * 58, 156, Math.max(d, 60));
    ctx.fillStyle = PALETTE.ring;
    ctx.shadowColor = PALETTE.skyGlow; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.arc(lamp.x, lamp.y, Math.max(2.5, 5 * top.s), 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }
}

// The mail biplane, seen from behind and slightly above.
function plane(ctx, state, t) {
  const cx = W / 2, cy = H * 0.66 + Math.sin(t * 2.1) * 3;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.bank * 0.55);
  const s = 1.12;
  ctx.scale(s, s);

  // Tail feathers.
  ctx.fillStyle = '#a63d3d';
  ctx.beginPath();
  ctx.moveTo(-58, 26); ctx.lineTo(58, 26); ctx.lineTo(40, 40); ctx.lineTo(-40, 40);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 8); ctx.lineTo(13, 34); ctx.lineTo(-13, 34);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.cream;
  ctx.beginPath(); ctx.arc(0, 27, 7, 0, Math.PI * 2); ctx.fill();

  // Lower wing, fuselage, upper wing with struts.
  const wing = (y, half, colour) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(-half, y + 8);
    ctx.quadraticCurveTo(-half, y - 6, -half + 26, y - 7);
    ctx.lineTo(half - 26, y - 7);
    ctx.quadraticCurveTo(half, y - 6, half, y + 8);
    ctx.quadraticCurveTo(0, y + 20, -half, y + 8);
    ctx.closePath(); ctx.fill();
  };
  wing(16, 168, '#b34a3a');
  ctx.fillStyle = '#e8d9b8';
  ctx.beginPath();
  ctx.ellipse(0, 8, 26, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a4a30';
  ctx.beginPath(); ctx.ellipse(0, -12, 17, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2418';
  ctx.beginPath(); ctx.arc(0, -16, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c94f4f';
  ctx.beginPath(); ctx.arc(0, -19, 8.5, Math.PI, Math.PI * 2); ctx.fill();
  // Scarf streaming in the slipstream.
  ctx.strokeStyle = '#e8a13c';
  ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(6, -12);
  ctx.quadraticCurveTo(30 + Math.sin(t * 9) * 6, -2, 52 + Math.sin(t * 7.3) * 9, 12);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(58,36,24,0.85)';
  ctx.lineWidth = 4;
  for (const sx of [-118, -64, 64, 118]) {
    ctx.beginPath(); ctx.moveTo(sx, 12); ctx.lineTo(sx * 0.94, -26); ctx.stroke();
  }
  wing(-34, 196, '#c94f4f');
  ctx.fillStyle = 'rgba(246,227,197,0.9)';
  for (const sx of [-150, 150]) {
    ctx.beginPath(); ctx.arc(sx, -31, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a63d3d';
    ctx.beginPath(); ctx.arc(sx, -31, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(246,227,197,0.9)';
  }
  // Propeller blur at the nose.
  ctx.fillStyle = 'rgba(255,240,210,0.16)';
  ctx.beginPath(); ctx.ellipse(0, -44, 62, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function dust(ctx, state, t) {
  ctx.fillStyle = 'rgba(255,205,150,0.5)';
  for (let i = 0; i < 46; i++) {
    const speed = 0.35 + (i % 5) * 0.16;
    const x = ((i * 271 - t * 90 * speed * (state.speed / 70)) % (W + 80) + W + 80) % (W + 80) - 40;
    const y = 130 + ((i * 149) % 520) + Math.sin(t * 2 + i) * 6;
    ctx.globalAlpha = 0.12 + (i % 4) * 0.09;
    ctx.beginPath(); ctx.arc(x, y, 1.6 + (i % 3), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function renderWorld(ctx, state, course, t) {
  sky(ctx, t);
  mesaSilhouettes(ctx, state);
  canyon(ctx, state);
  strip(ctx, state, course);
  for (const th of course.thermals) thermal(ctx, state, th, t);
  for (const b of course.balloons) balloon(ctx, state, b, t);
  const next = course.rings.find((r) => !r.taken && !r.missed);
  for (const r of [...course.rings].reverse()) ring(ctx, state, r, t, r === next);
  dust(ctx, state, t);
  plane(ctx, state, t);
}
