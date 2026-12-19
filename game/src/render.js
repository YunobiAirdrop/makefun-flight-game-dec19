// Chase-view renderer: projected terrain quads with patchwork fields
// and terraces, sea, villages, lighthouses with rotating beams,
// runways with edge lights, glowing mail rings, clouds and weather.

import { ISLES, SKIES, WEATHERS } from './config.js';
import {
  terrainHeight, lighthousePos, RUNWAYS, HOUSES, TREES, CLOUDS, BIRDS, hash2,
} from './world.js';
import { drawAircraft, drawDistantAircraft } from './plane.js';
import { rivalPos, clamp } from './flight.js';

export function makeCamera(pos, heading, pitch, roll) {
  const cp = Math.cos(pitch);
  const fwd = { x: Math.sin(heading) * cp, y: Math.sin(pitch), z: Math.cos(heading) * cp };
  const right = { x: -fwd.z, y: 0, z: fwd.x };
  const rl = Math.hypot(right.x, right.z) || 1;
  right.x /= rl; right.z /= rl;
  const up = {
    x: right.y * fwd.z - right.z * fwd.y,
    y: right.z * fwd.x - right.x * fwd.z,
    z: right.x * fwd.y - right.y * fwd.x,
  };
  return { pos, heading, pitch, roll, fwd, right, up };
}

export function projector(cam, W, H) {
  const f = H * 1.05;
  return function project(x, y, z) {
    const dx = x - cam.pos.x, dy = y - cam.pos.y, dz = z - cam.pos.z;
    const cz = dx * cam.fwd.x + dy * cam.fwd.y + dz * cam.fwd.z;
    if (cz < 4) return null;
    const cx = dx * cam.right.x + dy * cam.right.y + dz * cam.right.z;
    const cy = dx * cam.up.x + dy * cam.up.y + dz * cam.up.z;
    return { x: W / 2 + (cx / cz) * f, y: H * 0.46 - (cy / cz) * f, z: cz, s: f / cz };
  };
}

const FIELD_COLORS = ['#7fae4c', '#93bc57', '#c9b458', '#6d9c46', '#a8bf5e', '#d9c26a', '#5d8f4e'];
const TERRACE_COLORS = ['#8fbc5a', '#79a84e', '#a5c464', '#6b9a48'];

export function renderScene(ctx, W, H, view, t) {
  const sky = SKIES[view.sky];
  const weather = WEATHERS[view.weather];
  const cam = view.cam;
  const project = projector(cam, W, H);

  drawSky(ctx, W, H, sky, cam, t, view);
  drawSeaBase(ctx, W, H, sky, cam);
  drawTerrain(ctx, W, H, cam, project, sky, weather);
  drawObjects(ctx, W, H, cam, project, sky, weather, view, t);
  drawClouds(ctx, project, sky, weather, cam, t);
  drawBirds(ctx, project, t);
  if (weather.rain > 0) drawRain(ctx, W, H, weather.rain, t, view.speed || 50);
  if (view.lightning) drawLightning(ctx, W, H, t);

  if (view.flight) {
    const f = view.flight;
    // Aircraft shadow on the ground below, shrinking with height.
    const groundY = Math.max(0, terrainHeight(f.pos.x, f.pos.z));
    const sh = project(f.pos.x, groundY + 1, f.pos.z);
    if (sh && f.pos.y - groundY < 700) {
      const a = clamp(0.4 - (f.pos.y - groundY) / 1600, 0.05, 0.4);
      ctx.fillStyle = 'rgba(10,20,16,' + a.toFixed(3) + ')';
      ctx.beginPath();
      ctx.ellipse(sh.x, sh.y, clamp(11 * sh.s, 16, 130), clamp(2.2 * sh.s, 4, 26), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const shakeX = f.shake > 0 ? (Math.random() - 0.5) * 14 * f.shake : 0;
    const shakeY = f.shake > 0 ? (Math.random() - 0.5) * 10 * f.shake : 0;
    drawAircraft(ctx, W / 2 + shakeX, H * 0.585 + shakeY, Math.min(W, H) / 760,
      f.plane, f.roll, f.pitch, t, { gear: f.gear, reg: 'LP-0' + (f.routeIdx % 9 + 1) });
    if (f.speed > 74) drawSpeedLines(ctx, W, H, f.speed, t);
  }
}

function drawSky(ctx, W, H, sky, cam, t, view) {
  const horizonY = H * 0.46 + Math.tan(cam.pitch) * H * 1.05;
  const grad = ctx.createLinearGradient(0, 0, 0, Math.max(horizonY, H * 0.4));
  grad.addColorStop(0, sky.top);
  grad.addColorStop(0.55, sky.mid);
  grad.addColorStop(1, sky.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Sun (or moon) placed by heading so it swings as you turn.
  const sunAz = 2.25; // fixed world azimuth, east-ish dawn
  let dAz = sunAz - cam.heading;
  while (dAz > Math.PI) dAz -= Math.PI * 2;
  while (dAz < -Math.PI) dAz += Math.PI * 2;
  if (Math.abs(dAz) < 1.5) {
    const sx = W / 2 + Math.tan(dAz) * H * 1.05;
    const sy = horizonY - sky.sunEl * H * 0.85;
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, H * 0.30);
    glow.addColorStop(0, hexA(sky.sun, 0.95));
    glow.addColorStop(0.12, hexA(sky.sun, 0.38));
    glow.addColorStop(1, hexA(sky.sun, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = sky.sun;
    ctx.beginPath(); ctx.arc(sx, sy, view.sky === 'night' ? 19 : 25, 0, Math.PI * 2); ctx.fill();
    if (view.sky === 'night') {
      ctx.fillStyle = sky.top;
      ctx.beginPath(); ctx.arc(sx + 11, sy - 6, 17, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (view.sky === 'night' || view.sky === 'dusk') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 130; i++) {
      const hx = hash2(i, 91), hy = hash2(i, 57);
      const x = ((hx * W * 2 - cam.heading * 220) % W + W) % W;
      const y = hy * horizonY * 0.75;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.3 + i));
      ctx.globalAlpha = tw * (view.sky === 'night' ? 0.9 : 0.45);
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
}

function drawSeaBase(ctx, W, H, sky, cam) {
  const horizonY = H * 0.46 + Math.tan(cam.pitch) * H * 1.05;
  const grad = ctx.createLinearGradient(0, horizonY, 0, H);
  grad.addColorStop(0, mix(sky.low, '#2e6f8e', 0.45));
  grad.addColorStop(0.25, mix('#2e7fa3', sky.fog, 0.25));
  grad.addColorStop(1, '#1d5a78');
  ctx.fillStyle = grad;
  ctx.fillRect(0, Math.max(0, horizonY), W, H);
}

function drawTerrain(ctx, W, H, cam, project, sky, weather) {
  const STEP = 92, EXT = 30; // ~2,900 m of terrain around the camera
  const cx = Math.round(cam.pos.x / STEP) * STEP;
  const cz = Math.round(cam.pos.z / STEP) * STEP;
  const quads = [];
  for (let i = -EXT; i < EXT; i++) {
    for (let j = -EXT; j < EXT; j++) {
      const x0 = cx + i * STEP, z0 = cz + j * STEP;
      const mx = x0 + STEP / 2, mz = z0 + STEP / 2;
      const dx = mx - cam.pos.x, dz = mz - cam.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > weather.fog + 900 || dist > 2900) continue;
      // Skip quads clearly behind the camera.
      if (dx * cam.fwd.x + dz * cam.fwd.z < -STEP * 2) continue;
      const h00 = terrainHeight(x0, z0);
      const h10 = terrainHeight(x0 + STEP, z0);
      const h11 = terrainHeight(x0 + STEP, z0 + STEP);
      const h01 = terrainHeight(x0, z0 + STEP);
      quads.push({ x0, z0, h00, h10, h11, h01, dist, mx, mz });
    }
  }
  quads.sort((a, b) => b.dist - a.dist);
  for (const q of quads) {
    const p00 = project(q.x0, q.h00, q.z0);
    const p10 = project(q.x0 + STEP, q.h10, q.z0);
    const p11 = project(q.x0 + STEP, q.h11, q.z0 + STEP);
    const p01 = project(q.x0, q.h01, q.z0 + STEP);
    if (!p00 || !p10 || !p11 || !p01) continue;
    if (p00.y < -80 && p10.y < -80 && p11.y < -80 && p01.y < -80) continue;
    const hAvg = (q.h00 + q.h10 + q.h11 + q.h01) / 4;
    const slope = Math.max(Math.abs(q.h10 - q.h00), Math.abs(q.h01 - q.h00)) / STEP;
    ctx.fillStyle = groundColor(q, hAvg, slope, sky, weather);
    ctx.beginPath();
    ctx.moveTo(p00.x, p00.y); ctx.lineTo(p10.x, p10.y);
    ctx.lineTo(p11.x, p11.y); ctx.lineTo(p01.x, p01.y);
    ctx.closePath(); ctx.fill();
    // Terrace contour lines on cultivated slopes.
    if (hAvg > 26 && hAvg < 150 && slope > 0.10 && q.dist < 2400) {
      ctx.strokeStyle = 'rgba(70,90,40,0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
}

function groundColor(q, h, slope, sky, weather) {
  let c;
  const cellHash = hash2(Math.floor(q.x0 / 260), Math.floor(q.z0 / 260));
  if (h < 0.6) {
    const sparkle = hash2(Math.floor(q.x0 / 368), Math.floor(q.z0 / 368));
    c = sparkle > 0.86 ? '#3589ad' : sparkle > 0.5 ? '#2e7fa3' : '#2a7599';
  } else if (h < 5) {
    c = '#e3cf9e'; // sand
  } else if (h > 235) {
    c = slope > 0.5 ? '#8d8578' : '#cfd4d2'; // bare summit
  } else if (slope > 0.62) {
    c = '#7d7466'; // cliff rock
  } else if (h > 26 && h < 155 && slope > 0.10) {
    const band = Math.floor(h / 13) % TERRACE_COLORS.length;
    c = TERRACE_COLORS[band];
  } else if (cellHash > 0.72) {
    c = '#4e7d3e'; // forest patch
  } else {
    c = FIELD_COLORS[Math.floor(cellHash * FIELD_COLORS.length) % FIELD_COLORS.length];
  }
  // Sun-side shading from slope direction, then ambient + fog.
  const shadeAmt = clamp((q.h10 - q.h00) / 130, -0.5, 0.5) * 26;
  c = shift(c, shadeAmt * sky.amb);
  c = scaleColor(c, sky.amb);
  const fogT = clamp(1 - Math.exp(-q.dist / weather.fog), 0, 0.92);
  return mix(c, sky.fog, fogT);
}

function drawObjects(ctx, W, H, cam, project, sky, weather, view, t) {
  const items = [];
  const near = (x, z, max) => Math.hypot(x - cam.pos.x, z - cam.pos.z) < max;

  for (const rw of RUNWAYS) if (near(rw.x, rw.z, weather.fog + 600)) items.push({ d: dist(cam, rw.x, rw.z), kind: 'runway', rw });
  ISLES.forEach((isle) => {
    const lp = lighthousePos(isle);
    if (near(lp.x, lp.z, weather.fog + 800)) items.push({ d: dist(cam, lp.x, lp.z), kind: 'lighthouse', isle, lp });
  });
  for (const house of HOUSES) if (near(house.x, house.z, 2600)) items.push({ d: dist(cam, house.x, house.z), kind: 'house', house });
  for (const tree of TREES) if (near(tree.x, tree.z, 2100)) items.push({ d: dist(cam, tree.x, tree.z), kind: 'tree', tree });

  const f = view.flight;
  if (f) {
    f.rings.forEach((ring, i) => { if (!ring.passed && !ring.missed) items.push({ d: dist(cam, ring.x, ring.z), kind: 'ring', ring, idx: i }); });
    for (const s of f.satchels) if (!s.got) items.push({ d: dist(cam, s.x, s.z), kind: 'satchel', s });
    const rp = rivalPos(f);
    items.push({ d: dist(cam, rp.x, rp.z), kind: 'rival', rp });
  }
  items.sort((a, b) => b.d - a.d);
  for (const item of items) {
    if (item.kind === 'runway') drawRunway(ctx, project, item.rw, sky, t, f);
    else if (item.kind === 'lighthouse') drawLighthouse(ctx, project, item.isle, item.lp, sky, t);
    else if (item.kind === 'house') drawHouse(ctx, project, item.house, sky);
    else if (item.kind === 'tree') drawTree(ctx, project, item.tree, sky);
    else if (item.kind === 'ring') drawRing(ctx, project, item.ring, item.idx, f, t);
    else if (item.kind === 'satchel') drawSatchel(ctx, project, item.s, t);
    else if (item.kind === 'rival') drawRival(ctx, project, item.rp, cam, t);
  }
}

function drawRunway(ctx, project, rw, sky, t, flight) {
  const hl = rw.length / 2, hw = rw.width / 2;
  const corners = [
    project(rw.x - hl, rw.elev + 0.4, rw.z - hw),
    project(rw.x + hl, rw.elev + 0.4, rw.z - hw),
    project(rw.x + hl, rw.elev + 0.4, rw.z + hw),
    project(rw.x - hl, rw.elev + 0.4, rw.z + hw),
  ];
  if (corners.some((p) => !p)) return;
  ctx.fillStyle = scaleColor('#4a4d52', sky.amb + 0.12);
  poly(ctx, corners); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2;
  ctx.stroke();
  // Threshold bars + centreline dashes, projected segment by segment.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 8; i++) {
    const zOff = -hw + 6 + i * ((rw.width - 12) / 7);
    const a = project(rw.x - hl + 14, rw.elev + 0.6, rw.z + zOff - 2);
    const b = project(rw.x - hl + 58, rw.elev + 0.6, rw.z + zOff + 2);
    if (a && b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineWidth = Math.max(1, 3 * a.s); ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.stroke(); }
  }
  for (let x = -hl + 90; x < hl - 40; x += 74) {
    const a = project(rw.x + x, rw.elev + 0.6, rw.z);
    const b = project(rw.x + x + 36, rw.elev + 0.6, rw.z);
    if (a && b) {
      ctx.strokeStyle = 'rgba(255,244,200,0.95)';
      ctx.lineWidth = Math.max(1, 2.6 * a.s);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }
  // Edge lights, amber, brighter at dusk/night and on the target strip.
  const isTarget = flight && flight.runway === rw;
  for (let x = -hl; x <= hl; x += 62) {
    for (const side of [-1, 1]) {
      const p = project(rw.x + x, rw.elev + 2, rw.z + side * (hw + 5));
      if (!p) continue;
      ctx.fillStyle = isTarget ? '#ffd166' : '#e8c98a';
      ctx.shadowColor = '#ffb347';
      ctx.shadowBlur = isTarget ? 12 : 5;
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.4, 2.2 * p.s), 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.shadowBlur = 0;
  if (isTarget) {
    // Approach light gantry: a row of green lights before the threshold.
    for (let i = 1; i <= 5; i++) {
      const p = project(rw.x - hl - i * 70, rw.elev + 3, rw.z);
      if (!p) continue;
      ctx.fillStyle = '#3dff8e'; ctx.shadowColor = '#3dff8e'; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.6, 2.6 * p.s), 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
  }
}

function drawLighthouse(ctx, project, isle, lp, sky, t) {
  const HGT = 92;
  const base = project(lp.x, lp.y, lp.z);
  const top = project(lp.x, lp.y + HGT, lp.z);
  if (!base || !top) return;
  const wBase = Math.max(2, 15 * base.s);
  const wTop = Math.max(1.4, 9 * top.s);
  // Striped tapered tower.
  const bands = 5;
  for (let i = 0; i < bands; i++) {
    const y0 = base.y + (top.y - base.y) * (i / bands);
    const y1 = base.y + (top.y - base.y) * ((i + 1) / bands);
    const w0 = wBase + (wTop - wBase) * (i / bands);
    const w1 = wBase + (wTop - wBase) * ((i + 1) / bands);
    ctx.fillStyle = scaleColor(i % 2 === 0 ? isle.paint : isle.band, sky.amb + 0.08);
    ctx.beginPath();
    ctx.moveTo(base.x - w0, y0); ctx.lineTo(base.x + w0, y0);
    ctx.lineTo(base.x + w1, y1); ctx.lineTo(base.x - w1, y1);
    ctx.closePath(); ctx.fill();
  }
  // Gallery + lamp room.
  ctx.fillStyle = '#2e2a26';
  ctx.fillRect(top.x - wTop * 1.5, top.y - 4 * top.s, wTop * 3, Math.max(2, 3.4 * top.s));
  const lampY = top.y - 11 * top.s;
  const lit = sky.amb < 0.95;
  ctx.fillStyle = lit ? '#ffe9a8' : '#cfd8dc';
  ctx.shadowColor = '#ffca6a'; ctx.shadowBlur = lit ? 26 : 0;
  ctx.beginPath(); ctx.arc(top.x, lampY, Math.max(2.4, 6.4 * top.s), 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#2e2a26';
  ctx.beginPath();
  ctx.moveTo(top.x - wTop * 1.25, lampY - 6 * top.s);
  ctx.lineTo(top.x, lampY - 16 * top.s);
  ctx.lineTo(top.x + wTop * 1.25, lampY - 6 * top.s);
  ctx.closePath(); ctx.fill();
  // Rotating beam when the light is lit.
  if (lit) {
    const ang = t * 0.55 + isle.x * 0.001;
    const beamLen = 340 * top.s;
    for (const dir of [0, Math.PI]) {
      const bx = top.x + Math.cos(ang + dir) * beamLen;
      const by = lampY + Math.sin(ang + dir) * beamLen * 0.16;
      const grad = ctx.createLinearGradient(top.x, lampY, bx, by);
      grad.addColorStop(0, 'rgba(255,233,168,0.34)');
      grad.addColorStop(1, 'rgba(255,233,168,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(top.x, lampY);
      ctx.lineTo(bx, by - 13 * top.s);
      ctx.lineTo(bx, by + 13 * top.s);
      ctx.closePath(); ctx.fill();
    }
  }
}

function drawHouse(ctx, project, house, sky) {
  const c = Math.cos(house.rot), s = Math.sin(house.rot);
  const corner = (lx, ly, lz) => project(
    house.x + lx * c - lz * s, house.y + ly, house.z + lx * s + lz * c);
  const hw = house.w / 2, hd = house.d / 2, hh = house.h;
  const b = [corner(-hw, 0, -hd), corner(hw, 0, -hd), corner(hw, 0, hd), corner(-hw, 0, hd)];
  const tp = [corner(-hw, hh, -hd), corner(hw, hh, -hd), corner(hw, hh, hd), corner(-hw, hh, hd)];
  if (b.some((p) => !p) || tp.some((p) => !p)) return;
  ctx.fillStyle = scaleColor(house.wall, sky.amb);
  poly(ctx, [b[0], b[1], tp[1], tp[0]]); ctx.fill();
  ctx.fillStyle = scaleColor(house.wall, sky.amb * 0.82);
  poly(ctx, [b[1], b[2], tp[2], tp[1]]); ctx.fill();
  // Pitched roof along the long axis.
  const r0 = corner(-hw - 2, hh, 0), r1 = corner(hw + 2, hh, 0);
  const peak0 = corner(-hw - 2, hh + hh * 0.55, 0), peak1 = corner(hw + 2, hh + hh * 0.55, 0);
  if (!r0 || !r1 || !peak0 || !peak1) return;
  ctx.fillStyle = scaleColor(house.roof, sky.amb + 0.05);
  poly(ctx, [tp[0], tp[1], peak1, peak0]); ctx.fill();
  ctx.fillStyle = scaleColor(house.roof, sky.amb * 0.8);
  poly(ctx, [tp[2], tp[3], peak0, peak1]); ctx.fill();
  // Lit windows at dusk/night.
  if (sky.amb < 0.9 && b[0].s > 0.004) {
    ctx.fillStyle = '#ffd98a';
    ctx.shadowColor = '#ffb347'; ctx.shadowBlur = 6;
    const wx = (b[0].x + b[1].x) / 2, wy = (tp[0].y + b[0].y) / 2;
    ctx.fillRect(wx - 2, wy - 2, 4, 5);
    ctx.shadowBlur = 0;
  }
}

function drawTree(ctx, project, tree, sky) {
  const base = project(tree.x, tree.y, tree.z);
  const top = project(tree.x, tree.y + 26 * tree.s, tree.z);
  if (!base || !top) return;
  const w = Math.max(1.2, 11 * tree.s * base.s);
  ctx.strokeStyle = scaleColor('#5d4630', sky.amb);
  ctx.lineWidth = Math.max(1, 1.6 * base.s);
  ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(base.x, base.y - (base.y - top.y) * 0.3); ctx.stroke();
  const greens = ['#3e7038', '#4e8540', '#356331', '#5d9448'];
  ctx.fillStyle = scaleColor(greens[Math.floor(tree.hue * 4) % 4], sky.amb);
  ctx.beginPath();
  ctx.moveTo(base.x, top.y);
  ctx.lineTo(base.x + w, base.y - (base.y - top.y) * 0.22);
  ctx.lineTo(base.x - w, base.y - (base.y - top.y) * 0.22);
  ctx.closePath(); ctx.fill();
}

function drawRing(ctx, project, ring, idx, flight, t) {
  const p = project(ring.x, ring.y, ring.z);
  if (!p) return;
  const r = ring.r * p.s;
  if (r < 3) return;
  const isNext = flight && idx === flight.ringIdx;
  const done = ring.passed, missed = ring.missed;
  // Beacon column to the ground for the next ring.
  if (isNext) {
    const g = project(ring.x, Math.max(0, terrainHeight(ring.x, ring.z)), ring.z);
    if (g) {
      const grad = ctx.createLinearGradient(p.x, p.y, g.x, g.y);
      grad.addColorStop(0, 'rgba(255,209,102,0.5)');
      grad.addColorStop(1, 'rgba(255,209,102,0.02)');
      ctx.fillStyle = grad;
      ctx.fillRect(p.x - Math.max(2, r * 0.10), p.y, Math.max(4, r * 0.2), g.y - p.y);
    }
  }
  const pulse = isNext ? 1 + Math.sin(t * 4) * 0.045 : 1;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.strokeStyle = done ? 'rgba(80,220,140,0.55)'
    : missed ? 'rgba(200,90,80,0.4)'
    : isNext ? '#ffd166' : 'rgba(255,225,160,0.62)';
  ctx.lineWidth = Math.max(2, r * 0.085);
  ctx.shadowColor = isNext ? '#ffb347' : 'transparent';
  ctx.shadowBlur = isNext ? 24 : 0;
  ctx.beginPath(); ctx.arc(0, 0, r * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;
  // Rotating dashed inner ring + chevrons on the next gate.
  ctx.strokeStyle = isNext ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = Math.max(1.2, r * 0.035);
  ctx.setLineDash([r * 0.22, r * 0.16]);
  ctx.lineDashOffset = -t * r * 0.7;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.86 * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  if (isNext && r > 26) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold ' + Math.max(13, r * 0.34) + 'px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(idx + 1), 0, -r * pulse - 10);
  }
  ctx.restore();
}

function drawSatchel(ctx, project, s, t) {
  const bob = Math.sin(t * 2.2 + s.x * 0.01) * 6;
  const p = project(s.x, s.y + bob, s.z);
  if (!p) return;
  const size = clamp(11 * p.s, 4, 23);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.sin(t * 1.7 + s.z * 0.01) * 0.18);
  ctx.shadowColor = '#ffb347'; ctx.shadowBlur = 16;
  ctx.fillStyle = '#f7d774';
  ctx.fillRect(-size, -size * 0.66, size * 2, size * 1.32);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#a87b1e'; ctx.lineWidth = Math.max(1, size * 0.09);
  ctx.strokeRect(-size, -size * 0.66, size * 2, size * 1.32);
  ctx.beginPath();
  ctx.moveTo(-size, -size * 0.66); ctx.lineTo(0, size * 0.1); ctx.lineTo(size, -size * 0.66);
  ctx.stroke();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath(); ctx.arc(0, size * 0.12, size * 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawRival(ctx, project, rp, cam, t) {
  const p = project(rp.x, rp.y, rp.z);
  if (!p || p.z < 30) return;
  const s = clamp(340 / p.z, 0.12, 2.4);
  drawDistantAircraft(ctx, p.x, p.y, s, rp.heading - cam.heading, '#2456a6', t);
}

function drawClouds(ctx, project, sky, weather, cam, t) {
  const list = CLOUDS.slice(0, weather.clouds + 26)
    .map((c) => ({ c, d: Math.hypot(c.x - cam.pos.x, c.z - cam.pos.z) }))
    .filter((o) => o.d < 9000)
    .sort((a, b) => b.d - a.d);
  for (const { c } of list) {
    const drift = (t * weather.wind * 0.7) % 400;
    const p = project(c.x + drift, c.y, c.z);
    if (!p) continue;
    const w = c.s * p.s;
    if (w < 8) continue;
    const alpha = clamp(0.82 - p.z / 12000, 0.25, 0.82);
    for (let i = 0; i < c.puffs; i++) {
      const ox = (hash2(i, Math.floor(c.seed)) - 0.5) * w * 1.5;
      const oy = (hash2(i, Math.floor(c.seed) + 9) - 0.5) * w * 0.34;
      const pr = w * (0.34 + hash2(i, Math.floor(c.seed) + 3) * 0.3);
      const grad = ctx.createRadialGradient(p.x + ox, p.y + oy - pr * 0.3, pr * 0.1, p.x + ox, p.y + oy, pr);
      const lit = mix('#ffffff', sky.low, sky.amb < 0.9 ? 0.45 : 0.08);
      grad.addColorStop(0, hexA(lit, alpha));
      grad.addColorStop(0.7, hexA(mix(lit, sky.mid, 0.35), alpha * 0.75));
      grad.addColorStop(1, hexA(sky.mid, 0));
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.ellipse(p.x + ox, p.y + oy, pr * 1.35, pr * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawBirds(ctx, project, t) {
  ctx.strokeStyle = 'rgba(30,36,44,0.8)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (const b of BIRDS) {
    const a = b.phase + t * b.speed;
    const x = b.cx + Math.cos(a) * b.rad;
    const z = b.cz + Math.sin(a) * b.rad;
    const y = b.cy + Math.sin(t * 0.7 + b.phase) * 14;
    const p = project(x, y, z);
    if (!p || p.z > 2600) continue;
    const s = clamp(260 / p.z, 0.5, 3.2);
    const flap = Math.sin(t * 9 + b.phase * 7) * 4.5 * s;
    ctx.beginPath();
    ctx.moveTo(p.x - 9 * s, p.y - flap);
    ctx.quadraticCurveTo(p.x - 3 * s, p.y + 2 * s, p.x, p.y);
    ctx.quadraticCurveTo(p.x + 3 * s, p.y + 2 * s, p.x + 9 * s, p.y - flap);
    ctx.stroke();
  }
}

function drawRain(ctx, W, H, intensity, t, speed) {
  ctx.strokeStyle = 'rgba(200,225,245,0.5)';
  ctx.lineWidth = 1.4;
  const n = Math.floor(240 * intensity);
  const slant = clamp(speed / 9, 3, 11);
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const hx = hash2(i, 13), hy = hash2(i, 29);
    const x = ((hx * W + t * 260) % W + W) % W;
    const y = ((hy * H + t * 980) % H + H) % H;
    ctx.moveTo(x, y);
    ctx.lineTo(x - slant, y + 17);
  }
  ctx.stroke();
}

function drawLightning(ctx, W, H, t) {
  const phase = (t * 0.37) % 1;
  if (phase > 0.05) return;
  ctx.fillStyle = 'rgba(230,240,255,' + (0.34 * (1 - phase / 0.05)).toFixed(3) + ')';
  ctx.fillRect(0, 0, W, H);
  const bx = W * (0.24 + hash2(Math.floor(t * 0.37), 7) * 0.5);
  ctx.strokeStyle = 'rgba(255,255,240,0.95)';
  ctx.lineWidth = 3;
  ctx.shadowColor = '#cfe4ff'; ctx.shadowBlur = 18;
  ctx.beginPath();
  let x = bx, y = 0;
  ctx.moveTo(x, y);
  for (let i = 0; i < 7; i++) {
    x += (hash2(i, Math.floor(t * 0.37) + 2) - 0.5) * 90;
    y += H * 0.055;
    ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;
}

function drawSpeedLines(ctx, W, H, speed, t) {
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  const n = 26;
  for (let i = 0; i < n; i++) {
    const a = hash2(i, 71) * Math.PI * 2;
    const r0 = H * (0.34 + hash2(i, 73) * 0.2);
    const len = (speed - 70) * 1.6 + hash2(i, Math.floor(t * 8)) * 30;
    const cx = W / 2, cy = H * 0.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.72);
    ctx.lineTo(cx + Math.cos(a) * (r0 + len), cy + Math.sin(a) * (r0 + len) * 0.72);
    ctx.stroke();
  }
}

function poly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
}
function dist(cam, x, z) { return Math.hypot(x - cam.pos.x, z - cam.pos.z); }

export function hexA(hex, a) {
  const c = parseRgb(hex); // accepts #rrggbb and rgb() alike
  return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
}
export function mix(c1, c2, t) {
  const a = parseRgb(c1), b = parseRgb(c2);
  return 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * t) + ','
    + Math.round(a[1] + (b[1] - a[1]) * t) + ','
    + Math.round(a[2] + (b[2] - a[2]) * t) + ')';
}
export function shift(c, amt) {
  const a = parseRgb(c);
  return 'rgb(' + clamp255(a[0] + amt) + ',' + clamp255(a[1] + amt) + ',' + clamp255(a[2] + amt) + ')';
}
export function scaleColor(c, k) {
  const a = parseRgb(c);
  return 'rgb(' + clamp255(a[0] * k) + ',' + clamp255(a[1] * k) + ',' + clamp255(a[2] * k) + ')';
}
function parseRgb(c) {
  if (c[0] === '#') {
    const n = parseInt(c.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  }
  return c.match(/\d+/g).map(Number);
}
function clamp255(v) { return Math.max(0, Math.min(255, Math.round(v))); }
