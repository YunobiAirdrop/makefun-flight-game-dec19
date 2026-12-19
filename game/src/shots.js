// Deterministic screenshot scenes (?shot=cover|landing|storm|title):
// real flight states posed at fixed times so renders are reproducible.

import { newFlight } from './flight.js';
import { ISLES } from './config.js';

export function shotScene(name) {
  if (name === 'title') return { mode: 'title', t: 4.2, route: 6, aircraft: 1 };
  if (name === 'landing') {
    // Dusk final approach to Melati: gear down, strip lights ahead.
    const f = newFlight(5, 1);
    const rw = f.runway;
    f.pos = { x: rw.x - 900, y: rw.elev + 98, z: rw.z + 150 };
    f.heading = Math.atan2(rw.x + 260 - f.pos.x, rw.z - 60 - f.pos.z);
    f.pitch = -0.07; f.roll = 0.08;
    f.speed = 41; f.throttle = 0.34; f.vsi = -2.3;
    f.gear = true; f.time = 118; f.score = 2840;
    f.rings.forEach((r) => { r.passed = true; });
    f.ringIdx = f.rings.length;
    f.satchels[0].got = true; f.satchels[1].got = true; f.satchels[2].got = true;
    f.satchelsGot = 3; f.fuel = 74; f.hull = 100;
    f.message = 'All rings threaded — land on the strip!';
    f.messageT = 2.4;
    return { mode: 'flight', flight: f, t: 7.3 };
  }
  if (name === 'storm') {
    // Rain squall over Ombak, threading ring 4 in a bank.
    const f = newFlight(6, 2);
    const ring = f.rings[3];
    f.pos = {
      x: ring.x - Math.sin(ring.heading) * 430,
      y: ring.y + 26,
      z: ring.z - Math.cos(ring.heading) * 430,
    };
    f.heading = ring.heading + 0.05;
    f.pitch = 0.03; f.roll = -0.42;
    f.speed = 71; f.throttle = 0.82; f.vsi = 2.1;
    f.time = 64; f.score = 1610; f.ringIdx = 3;
    f.rings[0].passed = true; f.rings[1].passed = true; f.rings[2].passed = true;
    f.satchels[0].got = true; f.satchelsGot = 1;
    f.fuel = 121; f.hull = 88;
    f.message = 'Ring 3/10  +412';
    f.messageT = 2.2;
    return { mode: 'flight', flight: f, t: 10.62, lightning: true };
  }
  // Cover: dawn chase view, ring 2 dead ahead over the terraces,
  // Pelita's lighthouse and village below, rival in the distance.
  const f = newFlight(0, 1);
  const ring = f.rings[1];
  f.pos = {
    x: ring.x - Math.sin(ring.heading) * 430 + Math.cos(ring.heading) * 105,
    y: ring.y + 22,
    z: ring.z - Math.cos(ring.heading) * 430 - Math.sin(ring.heading) * 105,
  };
  f.heading = ring.heading - 0.10;
  f.pitch = -0.05; f.roll = 0.26;
  f.speed = 58; f.throttle = 0.68; f.vsi = 0.9;
  f.time = 31; f.score = 845; f.ringIdx = 1;
  f.rings[0].passed = true;
  f.satchels[0].got = true; f.satchelsGot = 1;
  f.fuel = 112; f.hull = 100;
  f.rivalT = 0.30;
  f.message = 'Ring 1/7  +445';
  f.messageT = 2.4;
  void ISLES;
  return { mode: 'flight', flight: f, t: 5.8 };
}
