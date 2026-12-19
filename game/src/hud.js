// Lit instruments: compass tape, speed and altitude tapes, a panel of
// six round gauges, throttle/fuel/hull bars and the route minimap.
// Altitude, speed and heading are always on screen, in figures.

import { ISLES, fmtTime, compassLabel } from './config.js';
import { roundRect } from './plane.js';
import { clamp } from './flight.js';

const AMBER = '#ffb347';
const CREAM = '#f7ecd2';

export function drawHud(ctx, W, H, f, t) {
  drawObjective(ctx, f);
  drawCompassTape(ctx, W, f);
  drawTape(ctx, 26, H * 0.30, 'KT', Math.round(f.speed * 1.94), 10, f.plane.stall * 1.94);
  drawTape(ctx, W - 92, H * 0.30, 'FT', Math.round(f.pos.y * 3.28), 200, -1);
  drawPanel(ctx, W, H, f, t);
  drawMinimap(ctx, W, H, f, t);
  drawWarnings(ctx, W, H, f, t);
  drawRingArrow(ctx, W, H, f);
}

function drawObjective(ctx, f) {
  ctx.save();
  ctx.fillStyle = 'rgba(16,22,34,0.72)';
  roundRect(ctx, 18, 16, 330, 92, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,71,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = AMBER;
  ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('LANTERNPOST · ' + f.route.name.toUpperCase(), 34, 40);
  ctx.fillStyle = CREAM;
  ctx.font = '15px Georgia, serif';
  const dest = ISLES[f.route.to].name;
  const ringText = f.ringIdx >= f.rings.length
    ? 'rings complete'
    : 'ring ' + (f.ringIdx + 1) + '/' + f.rings.length;
  ctx.fillText('Mail for ' + dest + ' · ' + ringText
    + ' · satchels ' + f.satchelsGot + '/5', 34, 64);
  ctx.fillText('Time ' + fmtTime(f.time) + ' · par ' + fmtTime(f.route.par)
    + ' · score ' + f.score + ' · rival ' + f.route.rival, 34, 88);
  ctx.restore();
}

function drawCompassTape(ctx, W, f) {
  const headingDeg = ((f.heading * 180 / Math.PI) % 360 + 360) % 360;
  const w = 420, x0 = W / 2 - w / 2, y = 16;
  ctx.save();
  ctx.fillStyle = 'rgba(16,22,34,0.72)';
  roundRect(ctx, x0, y, w, 52, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,71,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.beginPath(); ctx.rect(x0 + 8, y, w - 16, 52); ctx.clip();
  ctx.textAlign = 'center';
  for (let d = -70; d <= 70; d += 5) {
    const deg = ((Math.round(headingDeg / 5) * 5 + d) % 360 + 360) % 360;
    const x = W / 2 + (d - (headingDeg - Math.round(headingDeg / 5) * 5)) * 3.1;
    const major = deg % 30 === 0;
    ctx.strokeStyle = major ? CREAM : 'rgba(247,236,210,0.5)';
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath(); ctx.moveTo(x, y + 34); ctx.lineTo(x, y + (major ? 22 : 28)); ctx.stroke();
    if (major) {
      ctx.fillStyle = deg % 90 === 0 ? AMBER : CREAM;
      ctx.font = 'bold 14px Georgia, serif';
      ctx.fillText(deg % 90 === 0 ? compassLabel(deg) : String(deg / 10), x, y + 18);
    }
  }
  ctx.restore();
  // Lubber line + digital heading.
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 7, y + 52); ctx.lineTo(W / 2 + 7, y + 52); ctx.lineTo(W / 2, y + 40);
  ctx.closePath(); ctx.fill();
  ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(String(Math.round(headingDeg)).padStart(3, '0') + '° ' + compassLabel(headingDeg), W / 2, y + 76);
}

function drawTape(ctx, x, y, unit, value, step, stallMark) {
  const h = 210;
  ctx.save();
  ctx.fillStyle = 'rgba(16,22,34,0.66)';
  roundRect(ctx, x, y, 66, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,71,0.45)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.beginPath(); ctx.rect(x, y + 6, 66, h - 12); ctx.clip();
  ctx.textAlign = 'center';
  const pxPer = unit === 'KT' ? 2.2 : 0.11;
  const base = Math.round(value / step) * step;
  for (let v = base - step * 6; v <= base + step * 6; v += step) {
    if (v < 0) continue;
    const yy = y + h / 2 - (v - value) * pxPer;
    if (yy < y + 8 || yy > y + h - 8) continue;
    ctx.strokeStyle = 'rgba(247,236,210,0.65)';
    ctx.beginPath(); ctx.moveTo(x + 8, yy); ctx.lineTo(x + 20, yy); ctx.stroke();
    ctx.fillStyle = CREAM;
    ctx.font = '12px Georgia, serif';
    ctx.fillText(String(v), x + 42, yy + 4);
  }
  if (stallMark > 0) {
    const yy = y + h / 2 - (stallMark - value) * pxPer;
    ctx.fillStyle = 'rgba(220,60,50,0.85)';
    ctx.fillRect(x + 4, yy, 6, h / 2 - (yy - y));
  }
  ctx.restore();
  // Digital readout box at tape centre.
  ctx.fillStyle = '#101826';
  roundRect(ctx, x - 4, y + h / 2 - 17, 74, 34, 7); ctx.fill();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 18px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(String(value), x + 33, y + h / 2 + 7);
  ctx.fillStyle = AMBER;
  ctx.font = 'bold 11px Georgia, serif';
  ctx.fillText(unit, x + 33, y - 8);
}

function drawPanel(ctx, W, H, f, t) {
  const panelH = 148;
  const y0 = H - panelH;
  ctx.save();
  const grad = ctx.createLinearGradient(0, y0, 0, H);
  grad.addColorStop(0, '#2b2118');
  grad.addColorStop(0.12, '#3d2f20');
  grad.addColorStop(1, '#241a10');
  ctx.fillStyle = grad;
  ctx.fillRect(0, y0, W, panelH);
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(0, y0, W, 4);
  // Rivets along the panel edge.
  ctx.fillStyle = '#c9a86a';
  for (let x = 26; x < W; x += 92) {
    ctx.beginPath(); ctx.arc(x, y0 + 14, 3, 0, Math.PI * 2); ctx.fill();
  }
  const gy = y0 + 74;
  const gauges = [
    { label: 'AIRSPEED kt', value: f.speed * 1.94, min: 0, max: 200, div: 10 },
    { label: 'ALTITUDE ft', value: (f.pos.y * 3.28) % 1000, min: 0, max: 1000, div: 100, sub: Math.floor(f.pos.y * 3.28 / 1000) + 'k' },
    { label: 'HORIZON', horizon: true },
    { label: 'HEADING', value: ((f.heading * 180 / Math.PI) % 360 + 360) % 360, min: 0, max: 360, compass: true },
    { label: 'VERT SPEED', value: f.vsi * 196.85, min: -2000, max: 2000, div: 1000 },
    { label: 'FUEL', value: f.fuel, min: 0, max: f.plane.fuel, div: 10 },
  ];
  const startX = W / 2 - 330;
  gauges.forEach((g, i) => drawGauge(ctx, startX + i * 132, gy, 47, g, f, t));
  // Throttle, fuel and hull bars at the panel's left end.
  drawBar(ctx, 34, y0 + 38, 150, 'THROTTLE', f.throttle, AMBER);
  drawBar(ctx, 34, y0 + 74, 150, 'FUEL', f.fuel / f.plane.fuel, f.fuel < 18 ? '#e74c3c' : '#7fc97f');
  drawBar(ctx, 34, y0 + 110, 150, 'HULL', f.hull / 100, f.hull < 35 ? '#e74c3c' : '#7fb8c9');
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText(f.gear ? 'GEAR DOWN ●' : 'GEAR UP ○', 214, y0 + 44);
  ctx.fillStyle = f.stalled ? '#ff6b5e' : 'rgba(247,236,210,0.55)';
  ctx.fillText(f.stalled ? 'STALL ●' : 'STALL ○', 214, y0 + 72);
  ctx.fillStyle = 'rgba(247,236,210,0.75)';
  ctx.font = '12px Georgia, serif';
  ctx.fillText(f.plane.name, 214, y0 + 100);
  ctx.fillText('wind ' + Math.round(f.route ? windSpeed(f) : 0) + ' kt', 214, y0 + 122);
  ctx.restore();
}

function windSpeed(f) {
  const table = { calm: 4, trades: 17, mist: 8, squall: 25, thermal: 10, gale: 35 };
  return table[f.route.weather] || 0;
}

function drawBar(ctx, x, y, w, label, frac, color) {
  ctx.fillStyle = 'rgba(247,236,210,0.8)';
  ctx.font = 'bold 10px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 5);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x, y, w, 11, 5); ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, x, y, Math.max(4, w * clamp(frac, 0, 1)), 11, 5); ctx.fill();
}

function drawGauge(ctx, cx, cy, r, g, f, t) {
  ctx.save();
  // Brass bezel + dark glass face, lit from within.
  const bezel = ctx.createRadialGradient(cx - r * 0.4, cy - r * 0.4, r * 0.2, cx, cy, r);
  bezel.addColorStop(0, '#d9b878'); bezel.addColorStop(0.85, '#8a6a42'); bezel.addColorStop(1, '#5d4630');
  ctx.fillStyle = bezel;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  const face = ctx.createRadialGradient(cx, cy - r * 0.25, r * 0.1, cx, cy, r * 0.88);
  face.addColorStop(0, '#2c3648'); face.addColorStop(1, '#131a26');
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2); ctx.clip();

  if (g.horizon) {
    ctx.translate(cx, cy);
    ctx.rotate(-f.roll * 0.9);
    const pitchPx = f.pitch * r * 1.5;
    ctx.fillStyle = '#5d93b8';
    ctx.fillRect(-r, -r + pitchPx, r * 2, r);
    ctx.fillStyle = '#8a6a42';
    ctx.fillRect(-r, pitchPx, r * 2, r);
    ctx.strokeStyle = CREAM; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-r, pitchPx); ctx.lineTo(r, pitchPx); ctx.stroke();
    ctx.strokeStyle = 'rgba(247,236,210,0.6)'; ctx.lineWidth = 1.2;
    for (const off of [-0.45, -0.22, 0.22, 0.45]) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.32, pitchPx + off * r);
      ctx.lineTo(r * 0.32, pitchPx + off * r);
      ctx.stroke();
    }
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2); ctx.clip();
    ctx.strokeStyle = AMBER; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.52, cy); ctx.lineTo(cx - r * 0.16, cy);
    ctx.lineTo(cx - r * 0.16, cy + r * 0.14);
    ctx.moveTo(cx + r * 0.52, cy); ctx.lineTo(cx + r * 0.16, cy);
    ctx.lineTo(cx + r * 0.16, cy + r * 0.14);
    ctx.stroke();
    ctx.fillStyle = AMBER;
    ctx.beginPath(); ctx.arc(cx, cy, 3.4, 0, Math.PI * 2); ctx.fill();
  } else {
    const frac = clamp((g.value - g.min) / (g.max - g.min), 0, 1);
    const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
    // Ticks + numerals.
    ctx.fillStyle = CREAM; ctx.textAlign = 'center';
    for (let i = 0; i <= 10; i++) {
      const a = a0 + (a1 - a0) * (i / 10);
      const major = i % 2 === 0;
      ctx.strokeStyle = major ? CREAM : 'rgba(247,236,210,0.5)';
      ctx.lineWidth = major ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72);
      ctx.lineTo(cx + Math.cos(a) * r * 0.83, cy + Math.sin(a) * r * 0.83);
      ctx.stroke();
      if (major) {
        ctx.font = 'bold ' + Math.round(r * 0.21) + 'px Georgia, serif';
        const label = g.compass
          ? ['W', 'SW', 'S', 'SE', 'E', 'NE'][i / 2] || ''
          : String(Math.round((g.min + (g.max - g.min) * (i / 10)) / (g.div || 10)));
        ctx.fillText(label, cx + Math.cos(a) * r * 0.56, cy + Math.sin(a) * r * 0.56 + 4);
      }
    }
    if (g.sub) {
      ctx.fillStyle = AMBER;
      ctx.font = 'bold 13px Georgia, serif';
      ctx.fillText(g.sub, cx, cy + r * 0.42);
    }
    // Needle.
    const na = a0 + (a1 - a0) * frac;
    ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.shadowColor = AMBER; ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(na) * r * 0.16, cy - Math.sin(na) * r * 0.16);
    ctx.lineTo(cx + Math.cos(na) * r * 0.74, cy + Math.sin(na) * r * 0.74);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#d9b878';
    ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // Glass highlight.
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.beginPath(); ctx.ellipse(cx - r * 0.34, cy - r * 0.44, r * 0.42, r * 0.2, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(247,236,210,0.92)';
  ctx.font = 'bold 10.5px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(g.label, cx, cy + r + 15);
  void t;
  ctx.restore();
}

function drawMinimap(ctx, W, H, f, t) {
  const r = 74;
  const cx = W - r - 24, cy = H - 148 - r - 34;
  ctx.save();
  ctx.fillStyle = 'rgba(16,34,52,0.82)';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,71,0.7)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r - 2, 0, Math.PI * 2); ctx.clip();
  const scale = (r - 8) / 6800;
  const mx = (x) => cx + x * scale;
  const mz = (z) => cy - z * scale;
  // Isles.
  for (const isle of ISLES) {
    ctx.fillStyle = 'rgba(127,174,76,0.9)';
    ctx.beginPath(); ctx.arc(mx(isle.x), mz(isle.z), Math.max(3, isle.r * scale), 0, Math.PI * 2); ctx.fill();
  }
  // Route path + rings.
  ctx.strokeStyle = 'rgba(255,209,102,0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  f.path.forEach((p, i) => { if (i === 0) ctx.moveTo(mx(p.x), mz(p.z)); else ctx.lineTo(mx(p.x), mz(p.z)); });
  ctx.stroke();
  f.rings.forEach((ring, i) => {
    ctx.fillStyle = ring.passed ? '#50dc8c' : i === f.ringIdx ? '#ffd166' : 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(mx(ring.x), mz(ring.z), i === f.ringIdx ? 4.4 : 2.8, 0, Math.PI * 2); ctx.fill();
  });
  // Destination strip.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(mx(f.runway.x) - 6, mz(f.runway.z) - 1.6, 12, 3.2);
  // Own aircraft triangle, heading up-rotated.
  ctx.translate(mx(f.pos.x), mz(f.pos.z));
  ctx.rotate(f.heading);
  ctx.fillStyle = '#ffb347';
  ctx.strokeStyle = '#20160a'; ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -8); ctx.lineTo(5.5, 6); ctx.lineTo(0, 3); ctx.lineTo(-5.5, 6);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('N', cx, cy - r + 14);
  ctx.fillStyle = 'rgba(16,22,34,0.82)';
  roundRect(ctx, cx - 62, cy + r + 4, 124, 18, 8); ctx.fill();
  ctx.fillStyle = AMBER;
  ctx.font = 'bold 10.5px Georgia, serif';
  ctx.fillText(ISLES[f.route.from].name + ' → ' + ISLES[f.route.to].name, cx, cy + r + 17);
  void t;
  ctx.restore();
}

function drawWarnings(ctx, W, H, f, t) {
  ctx.save();
  ctx.textAlign = 'center';
  if (f.stalled && Math.sin(t * 10) > -0.2) {
    ctx.fillStyle = 'rgba(160,30,22,0.88)';
    roundRect(ctx, W / 2 - 110, H * 0.24, 220, 44, 10); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText('⚠ STALL', W / 2, H * 0.24 + 31);
  }
  if (f.messageT > 0 && f.message) {
    ctx.globalAlpha = clamp(f.messageT / 0.5, 0, 1);
    ctx.font = 'bold 21px Georgia, serif';
    const w = ctx.measureText(f.message).width + 44;
    ctx.fillStyle = 'rgba(16,22,34,0.78)';
    roundRect(ctx, W / 2 - w / 2, H * 0.20, w, 40, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,179,71,0.6)'; ctx.stroke();
    ctx.fillStyle = CREAM;
    ctx.fillText(f.message, W / 2, H * 0.20 + 27);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawRingArrow(ctx, W, H, f) {
  const ring = f.rings[f.ringIdx];
  const target = ring || { x: f.runway.x, z: f.runway.z };
  const bearing = Math.atan2(target.x - f.pos.x, target.z - f.pos.z);
  let rel = bearing - f.heading;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  const dist = Math.round(Math.hypot(target.x - f.pos.x, target.z - f.pos.z));
  ctx.save();
  ctx.translate(W / 2, 116);
  ctx.rotate(rel);
  ctx.fillStyle = ring ? '#ffd166' : '#3dff8e';
  ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(0, -15); ctx.lineTo(9, 8); ctx.lineTo(0, 3); ctx.lineTo(-9, 8);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText((ring ? 'ring ' + (f.ringIdx + 1) : 'runway') + ' · ' + dist + ' m', W / 2, 152);
}
