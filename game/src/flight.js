// Flight model: bank-to-turn, throttle, stall, wind, fuel, hull,
// ring threading, satchel pickups, landing grades and crashes.
// Throttle and turn discipline are the game: fast is quick but wide,
// slow is nimble until the wing lets go.

import { AIRCRAFT, WEATHERS, medalFor } from './config.js';
import { buildRoute, terrainHeight } from './world.js';

const DEG = Math.PI / 180;

export function newFlight(routeIdx, aircraftIdx) {
  const built = buildRoute(routeIdx);
  const plane = AIRCRAFT[aircraftIdx];
  const first = built.rings[0];
  const heading = Math.atan2(first.x - built.start.x, first.z - built.start.z);
  return {
    routeIdx, aircraftIdx, plane,
    route: built.route, rings: built.rings, satchels: built.satchels,
    path: built.path, runway: built.runway,
    pos: { x: built.start.x, y: built.start.y, z: built.start.z },
    heading, pitch: 0, roll: 0,
    speed: 46, throttle: 0.62, vsi: 0,
    fuel: plane.fuel, hull: 100,
    time: 0, score: 0, ringIdx: 0, satchelsGot: 0,
    stalled: false, gear: false, landed: false, crashed: false,
    crashReason: '', landingGrade: '', medal: '',
    rivalT: 0.04, message: '', messageT: 0,
    windDir: 0.7 + routeIdx * 0.55,
    shake: 0, finished: false,
  };
}

// input: { pitch:-1..1, roll:-1..1, throttleDelta, brake }
export function stepFlight(f, input, dt) {
  if (f.finished) return;
  const w = WEATHERS[f.route.weather];
  const p = f.plane;
  f.time += dt;
  if (f.messageT > 0) f.messageT -= dt;

  // Throttle spools toward the lever; speed chases throttle, trades
  // with climb and dive, and bleeds in hard turns.
  f.throttle = clamp(f.throttle + input.throttleDelta * dt * 0.55, 0, 1);
  const targetSpeed = 14 + f.throttle * (p.vmax - 14);
  f.speed += (targetSpeed - f.speed) * Math.min(1, dt * (p.accel / 26));
  f.speed -= Math.sin(f.pitch) * 21 * dt;              // climb costs speed
  f.speed -= Math.abs(Math.sin(f.roll)) * 4.5 * dt;    // hard bank drags
  if (input.brake) f.speed -= 16 * dt;
  f.speed = clamp(f.speed, 6, p.vmax + 26);

  // Controls bite harder with airflow; a stalled wing barely answers.
  const authority = clamp(f.speed / 52, 0.25, 1.15) * (f.stalled ? 0.35 : 1);
  f.roll += (input.roll * 1.15 - f.roll) * Math.min(1, dt * 3.4);
  f.pitch += (input.pitch * 0.52 * authority - f.pitch) * Math.min(1, dt * 2.2);

  // Stall: below the wing's speed the nose drops and lift vanishes.
  const wasStalled = f.stalled;
  f.stalled = f.speed < p.stall && f.pos.y > terrainHeight(f.pos.x, f.pos.z) + 4;
  if (f.stalled && !wasStalled) say(f, 'STALL — nose down, add throttle!');
  if (f.stalled) f.pitch += (-0.42 - f.pitch) * Math.min(1, dt * 1.8);

  // Bank to turn: heading rate follows roll and speed.
  f.heading += Math.sin(f.roll) * 0.62 * p.turn * authority * dt;

  // Wind pushes the airframe; gusts breathe with time.
  const gust = 1 + Math.sin(f.time * 0.9 + f.pos.x * 0.001) * (w.gust / Math.max(1, w.wind));
  const windX = Math.sin(f.windDir) * w.wind * gust;
  const windZ = Math.cos(f.windDir) * w.wind * gust;

  const vx = Math.sin(f.heading) * Math.cos(f.pitch) * f.speed + windX;
  const vz = Math.cos(f.heading) * Math.cos(f.pitch) * f.speed + windZ;
  let vy = Math.sin(f.pitch) * f.speed;
  if (f.stalled) vy -= 13;
  if (w.lift) vy += w.lift * Math.max(0, Math.sin(f.time * 0.35 + f.pos.x * 0.0006));
  if (f.gear) vy -= 0.6; // gear drag settles the descent a touch
  f.vsi = vy;

  f.pos.x += vx * dt;
  f.pos.z += vz * dt;
  f.pos.y += vy * dt;
  f.pos.y = Math.min(f.pos.y, 1500);

  // Fuel burn follows throttle; an empty tank glides, then lands hard.
  f.fuel = Math.max(0, f.fuel - dt * (0.35 + f.throttle * 1.15));
  if (f.fuel === 0) {
    f.throttle = 0;
    if (!f._fuelWarned) { f._fuelWarned = true; say(f, 'TANK DRY — glide her in!'); }
  }

  // Rival post-plane flies the same route at par pace.
  const routeLen = f.path.length - 1;
  f.rivalT = Math.min(0.985, f.rivalT + dt / (f.route.par * 1.12));

  checkRing(f);
  checkSatchels(f);
  checkGround(f, dt);
  void routeLen;
}

function checkRing(f) {
  const ring = f.rings[f.ringIdx];
  if (!ring) return;
  const d = dist3(f.pos, ring);
  if (d < ring.r) {
    ring.passed = true;
    const centreBonus = Math.round((1 - d / ring.r) * 150);
    f.score += 300 + centreBonus;
    say(f, 'Ring ' + (f.ringIdx + 1) + '/' + f.rings.length + '  +' + (300 + centreBonus));
    f.ringIdx++;
    if (f.ringIdx >= f.rings.length) say(f, 'All rings threaded — land on the strip!');
    return;
  }
  // Flew well past it without threading: mark missed, move on.
  const dx = f.pos.x - ring.x, dz = f.pos.z - ring.z;
  const ahead = dx * Math.sin(ring.heading) + dz * Math.cos(ring.heading);
  if (ahead > 260 && d > ring.r) {
    ring.missed = true;
    f.score = Math.max(0, f.score - 120);
    say(f, 'Ring missed  −120');
    f.ringIdx++;
  }
}

function checkSatchels(f) {
  for (const s of f.satchels) {
    if (s.got) continue;
    if (dist3(f.pos, s) < 42) {
      s.got = true;
      f.satchelsGot++;
      f.score += 250;
      f.fuel = Math.min(f.plane.fuel, f.fuel + 6);
      say(f, 'Letter satchel! +250, +6 fuel');
    }
  }
}

function checkGround(f, dt) {
  const ground = terrainHeight(f.pos.x, f.pos.z);
  const rw = f.runway;
  const onStrip = Math.abs(f.pos.x - rw.x) < rw.length / 2
    && Math.abs(f.pos.z - rw.z) < rw.width / 2 + 14;
  const floorY = onStrip ? rw.elev : Math.max(ground, 0);
  if (f.pos.y > floorY + 2.2) return;

  const headingDeg = ((f.heading / DEG) % 360 + 360) % 360;
  const aligned = Math.abs(angleDiff(headingDeg, rw.heading)) < 24
    || Math.abs(angleDiff(headingDeg, rw.heading + 180)) < 24;
  const gentle = f.vsi > -7.5;
  const slow = f.speed < 52;

  if (onStrip && aligned && gentle && slow && f.gear) {
    f.pos.y = rw.elev + 2.2;
    f.landed = true;
    f.finished = true;
    const softness = clamp(1 - Math.abs(f.vsi) / 7.5, 0, 1);
    f.landingGrade = softness > 0.8 ? 'SILK' : softness > 0.55 ? 'SMOOTH' : softness > 0.3 ? 'FIRM' : 'BOUNCED';
    f.medal = medalFor(f.route, f.time);
    f.score += 500 + Math.round(softness * 400)
      + (f.medal === 'GOLD' ? 600 : f.medal === 'SILVER' ? 350 : f.medal === 'BRONZE' ? 150 : 0)
      + Math.round(f.hull) * 2 + Math.round(f.fuel);
    return;
  }
  if (onStrip && !f.gear && gentle && slow) {
    f.hull -= 34;
    f.shake = 1;
    say(f, 'Belly landing! Gear down with G');
    f.pos.y = floorY + 16;
    f.pitch = Math.max(f.pitch, 0.12);
    if (f.hull <= 0) crash(f, 'The belly landing tore her apart.');
    return;
  }
  // A gentle, slow, gear-down arrival just off the strip is a rough
  // landing in the grass, not a crash: bounce, damage, fly on.
  const nearStrip = Math.abs(f.pos.x - rw.x) < rw.length * 1.3
    && Math.abs(f.pos.z - rw.z) < 230;
  if (!onStrip && nearStrip && gentle && slow && f.gear) {
    if (f.time - (f._roughAt || -9) > 2.5) {
      f._roughAt = f.time;
      f.hull -= 18;
      say(f, 'Rough grass arrival — hull ' + Math.max(0, Math.round(f.hull)) + '%');
    }
    f.shake = 0.8;
    f.pos.y = floorY + 24;
    f.speed = Math.max(f.speed, 42);
    if (f.hull <= 0) crash(f, 'One arrival too many for the airframe.');
    return;
  }
  // Everything else that touches is a crash, graded by violence.
  if (f.speed > 58 || f.vsi < -11 || ground > 2 && !onStrip) {
    crash(f, ground <= 0 && !onStrip
      ? 'Ditched in the sea short of the strip.'
      : 'Flew into the hillside. The mail is soggy.');
  } else {
    f.hull -= 26;
    f.shake = 1;
    say(f, 'Hard arrival — hull ' + Math.max(0, Math.round(f.hull)) + '%');
    f.pos.y = floorY + 22;
    f.speed = Math.max(f.speed, 38);
    if (f.hull <= 0) crash(f, 'One arrival too many for the airframe.');
  }
  void dt;
}

function crash(f, reason) {
  f.crashed = true;
  f.finished = true;
  f.crashReason = reason;
  f.hull = 0;
  f.shake = 1.6;
}

export function rivalPos(f) {
  const idx = Math.min(f.path.length - 1, Math.floor(f.rivalT * (f.path.length - 1)));
  const p = f.path[idx];
  const q = f.path[Math.min(f.path.length - 1, idx + 3)];
  return { x: p.x, y: p.y, z: p.z, heading: Math.atan2(q.x - p.x, q.z - p.z) };
}

export function say(f, text) {
  f.message = text;
  f.messageT = 2.6;
}

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function dist3(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}
function angleDiff(a, b) {
  let d = (a - b) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}
