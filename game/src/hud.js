// Lit instruments: brass-rimmed dials for speed, altitude and heading,
// plus throttle, fuel, hull, ring tally and the route ribbon.

import { W, H, PALETTE, RING_COUNT, COURSE_LENGTH } from './config.js';

function dial(ctx, x, y, r, label, value, frac, unit) {
  ctx.save();
  ctx.fillStyle = 'rgba(24,12,16,0.82)';
  ctx.strokeStyle = '#c9973f';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(246,227,197,0.55)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * 0.75 + (i / 8) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78);
    ctx.lineTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9);
    ctx.stroke();
  }
  const a = Math.PI * 0.75 + Math.min(Math.max(frac, 0), 1) * Math.PI * 1.5;
  ctx.strokeStyle = PALETTE.ring;
  ctx.lineWidth = 3.5; ctx.lineCap = 'round';
  ctx.shadowColor = PALETTE.skyGlow; ctx.shadowBlur = 7;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.cream;
  ctx.textAlign = 'center';
  ctx.font = `bold ${Math.round(r * 0.42)}px Georgia, serif`;
  ctx.fillText(value, x, y + r * 0.52);
  ctx.font = `${Math.round(r * 0.26)}px Georgia, serif`;
  ctx.globalAlpha = 0.85;
  ctx.fillText(`${label} ${unit}`, x, y - r * 0.34);
  ctx.restore();
}

function bar(ctx, x, y, w, label, frac, colour) {
  ctx.save();
  ctx.fillStyle = 'rgba(24,12,16,0.72)';
  ctx.fillRect(x - 6, y - 16, w + 12, 34);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = '12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 4);
  ctx.fillStyle = 'rgba(246,227,197,0.22)';
  ctx.fillRect(x, y + 2, w, 8);
  ctx.fillStyle = colour;
  ctx.fillRect(x, y + 2, w * Math.min(Math.max(frac, 0), 1), 8);
  ctx.restore();
}

export function renderHud(ctx, state, course) {
  const heading = ((Math.round(state.heading) % 360) + 360) % 360;
  dial(ctx, 86, H - 86, 58, 'SPEED', String(Math.round(state.speed)), state.speed / 140, 'kt');
  dial(ctx, 218, H - 86, 58, 'ALT', String(Math.round(state.y * 3.28)), state.y / 340, 'ft');
  dial(ctx, W - 86, H - 86, 58, 'HDG', String(heading).padStart(3, '0'), heading / 360, '°');

  bar(ctx, 316, H - 118, 150, 'THROTTLE', state.throttle, PALETTE.ring);
  bar(ctx, 316, H - 74, 150, 'FUEL', state.fuel / 100, state.fuel < 25 ? '#e05a4a' : '#8fe3b0');
  bar(ctx, W - 466, H - 118, 150, 'HULL', state.hull / 100, state.hull < 35 ? '#e05a4a' : '#7fd4c9');
  bar(ctx, W - 466, H - 74, 150, 'WIND', Math.abs(state.wind) / 22, '#e8a13c');

  // Ring tally + score, top centre.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(24,12,16,0.62)';
  ctx.fillRect(W / 2 - 190, 16, 380, 54);
  ctx.strokeStyle = 'rgba(201,151,63,0.8)';
  ctx.strokeRect(W / 2 - 190, 16, 380, 54);
  for (let i = 0; i < RING_COUNT; i++) {
    const r = course.rings[i];
    ctx.strokeStyle = r.taken ? PALETTE.ringDone : r.missed ? '#c96a5e' : PALETTE.ring;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(W / 2 - 168 + i * 22, 36, 8, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(`SCORE ${state.score}`, W / 2 + 128, 43);
  ctx.font = '13px Georgia, serif';
  ctx.globalAlpha = 0.9;
  const next = course.rings.find((r) => !r.taken && !r.missed);
  const label = state.phase === 'land'
    ? 'MESA STRIP AHEAD — FLARE GENTLY'
    : next
      ? `NEXT RING ${Math.max(0, Math.round(next.z - state.z))} m`
      : 'ALL RINGS FLOWN';
  ctx.fillText(label, W / 2, 63);
  ctx.restore();

  // Route ribbon along the top edge.
  ctx.save();
  ctx.fillStyle = 'rgba(246,227,197,0.25)';
  ctx.fillRect(60, 8, W - 120, 4);
  ctx.fillStyle = PALETTE.ring;
  ctx.fillRect(60, 8, (W - 120) * Math.min(state.z / COURSE_LENGTH, 1), 4);
  ctx.restore();

  if (state.message && state.messageT > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.messageT);
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.fillStyle = PALETTE.cream;
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 10;
    ctx.fillText(state.message, W / 2, 150);
    ctx.restore();
  }
  if (state.stalled) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillStyle = '#ff9a7a';
    ctx.fillText('STALL — NOSE DOWN, ADD POWER', W / 2, 196);
    ctx.restore();
  }
}
