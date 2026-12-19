// LANTERNPOST — dawn mail over the twelve lighthouse isles.
// Static data: isles, routes, aircraft, weathers, skies, landmarks.
// Every count the title screen, README and HUD claim is derived from
// these tables, so the numbers are real in code.

export const ISLES = [
  // name, x, z (metres, world is 13.2 km square), radius, peak height,
  // lighthouse paint, landmark, village houses
  { name: 'Pelita',   x: -4200, z:  3800, r: 1500, peak: 210, paint: '#e8e3d5', band: '#c0392b', landmark: 'First Light Tower', houses: 22 },
  { name: 'Seroja',   x: -1500, z:  4400, r: 1150, peak: 150, paint: '#f4ead2', band: '#1d7a6f', landmark: 'Lotus Windmill', houses: 16 },
  { name: 'Karang',   x:  1400, z:  4100, r: 1350, peak: 260, paint: '#e8e3d5', band: '#2456a6', landmark: 'Coral Observatory', houses: 18 },
  { name: 'Banyu',    x:  4300, z:  3600, r: 1250, peak: 180, paint: '#f7e8c8', band: '#d97b16', landmark: 'Banyu Waterwheel', houses: 20 },
  { name: 'Cempaka',  x: -4600, z:   900, r: 1200, peak: 170, paint: '#e8e3d5', band: '#7d3c98', landmark: 'Cempaka Bell Arch', houses: 15 },
  { name: 'Tanjung',  x: -1700, z:  1300, r: 1600, peak: 300, paint: '#f4ead2', band: '#c0392b', landmark: 'Cape Signal Mast', houses: 26 },
  { name: 'Melati',   x:  1500, z:  1100, r: 1100, peak: 140, paint: '#e8e3d5', band: '#1d7a6f', landmark: 'Jasmine Clocktower', houses: 17 },
  { name: 'Ombak',    x:  4500, z:   700, r: 1450, peak: 240, paint: '#f7e8c8', band: '#2456a6', landmark: 'Wavebreaker Gate', houses: 19 },
  { name: 'Pandan',   x: -4300, z: -2300, r: 1300, peak: 190, paint: '#e8e3d5', band: '#d97b16', landmark: 'Pandan Smokehouse', houses: 16 },
  { name: 'Kirana',   x: -1400, z: -1900, r: 1550, peak: 320, paint: '#f4ead2', band: '#7d3c98', landmark: 'Kirana Star Dome', houses: 24 },
  { name: 'Layar',    x:  1600, z: -2200, r: 1200, peak: 165, paint: '#e8e3d5', band: '#c0392b', landmark: 'Sailcloth Cannery', houses: 18 },
  { name: 'Samudra',  x:  4400, z: -2600, r: 1650, peak: 280, paint: '#f7e8c8', band: '#1d7a6f', landmark: 'Ocean Post Office', houses: 28 },
];

export const SKIES = {
  dawn:  { label: 'Dawn',  top: '#2c4a7c', mid: '#7fa6c9', low: '#f6c177', sun: '#ffd9a0', sunEl: 0.10, fog: '#e8c9a8', amb: 0.92 },
  noon:  { label: 'Noon',  top: '#2f6fb4', mid: '#79b5dd', low: '#cfe8f2', sun: '#fff3d6', sunEl: 0.85, fog: '#cfe0ea', amb: 1.0 },
  dusk:  { label: 'Dusk',  top: '#2a2a5e', mid: '#8a4a7a', low: '#f08a4b', sun: '#ffb37a', sunEl: 0.06, fog: '#d99a7a', amb: 0.82 },
  night: { label: 'Night', top: '#060d24', mid: '#12264d', low: '#274b73', sun: '#e8efff', sunEl: 0.55, fog: '#16283f', amb: 0.55 },
};

export const WEATHERS = {
  calm:    { label: 'Glass Calm',    wind: 2,  gust: 0,  rain: 0,    fog: 5200, clouds: 14 },
  trades:  { label: 'Trade Wind',    wind: 9,  gust: 3,  rain: 0,    fog: 4600, clouds: 22 },
  mist:    { label: 'Sea Mist',      wind: 4,  gust: 1,  rain: 0,    fog: 2100, clouds: 30 },
  squall:  { label: 'Rain Squall',   wind: 13, gust: 7,  rain: 1,    fog: 2600, clouds: 38 },
  thermal: { label: 'Thermal Lift',  wind: 5,  gust: 2,  rain: 0,    fog: 4800, clouds: 18, lift: 2.6 },
  gale:    { label: 'Lantern Gale',  wind: 18, gust: 10, rain: 0.45, fog: 3200, clouds: 34 },
};

// 12 mail routes. from/to are isle indices; rings are threaded along a
// curved path between them; par is the gold-medal time in seconds.
export const ROUTES = [
  { name: 'First Light Run',    from: 0,  to: 1,  rings: 7,  sky: 'dawn',  weather: 'calm',    par: 95,  rival: 'Pippa Vale' },
  { name: 'Lotus Post',         from: 1,  to: 2,  rings: 8,  sky: 'dawn',  weather: 'trades',  par: 110, rival: 'Marco Senn' },
  { name: 'Coral Observatory',  from: 2,  to: 3,  rings: 8,  sky: 'noon',  weather: 'thermal', par: 105, rival: 'Ines Duarte' },
  { name: 'Bell Arch Crossing', from: 3,  to: 7,  rings: 9,  sky: 'noon',  weather: 'trades',  par: 120, rival: 'Tomas Rey' },
  { name: 'Cape Signal',        from: 4,  to: 5,  rings: 9,  sky: 'dusk',  weather: 'mist',    par: 125, rival: 'Ana Kirana' },
  { name: 'Jasmine Clocktower', from: 5,  to: 6,  rings: 10, sky: 'dusk',  weather: 'calm',    par: 130, rival: 'Pippa Vale' },
  { name: 'Wavebreaker',        from: 6,  to: 7,  rings: 10, sky: 'dawn',  weather: 'squall',  par: 140, rival: 'Marco Senn' },
  { name: 'Smokehouse Drop',    from: 8,  to: 9,  rings: 10, sky: 'noon',  weather: 'thermal', par: 135, rival: 'Ines Duarte' },
  { name: 'Star Dome Night',    from: 9,  to: 10, rings: 11, sky: 'night', weather: 'calm',    par: 145, rival: 'Tomas Rey' },
  { name: 'Sailcloth Cannery',  from: 10, to: 11, rings: 11, sky: 'dusk',  weather: 'trades',  par: 150, rival: 'Ana Kirana' },
  { name: 'Gale Post',          from: 7,  to: 11, rings: 12, sky: 'dawn',  weather: 'gale',    par: 165, rival: 'Marco Senn' },
  { name: 'The Long Lantern',   from: 0,  to: 11, rings: 12, sky: 'night', weather: 'mist',    par: 240, rival: 'Ana Kirana' },
];

export const AIRCRAFT = [
  { id: 'kite',      name: 'Kite',      full: 'Kite Mk II',      role: 'nimble trainer',  vmax: 62,  accel: 14, turn: 1.25, stall: 24, fuel: 100, paint: '#e8b13c', trim: '#2456a6', desc: 'Turns on a coin, forgives a stall.' },
  { id: 'heron',     name: 'Heron',     full: 'Heron Postplane', role: 'the mail workhorse', vmax: 78, accel: 17, turn: 1.0, stall: 28, fuel: 130, paint: '#c0392b', trim: '#f4ead2', desc: 'Balanced speed, climb and tank.' },
  { id: 'albatross', name: 'Albatross', full: 'Albatross GT',    role: 'fast and heavy',  vmax: 96,  accel: 20, turn: 0.78, stall: 34, fuel: 160, paint: '#1d7a6f', trim: '#ffd9a0', desc: 'Quickest route times, widest turns.' },
];

export const SATCHELS_PER_ROUTE = 5;

export const COUNTS = {
  isles: ISLES.length,
  routes: ROUTES.length,
  rings: ROUTES.reduce((s, r) => s + r.rings, 0),
  satchels: ROUTES.length * SATCHELS_PER_ROUTE,
  medals: ROUTES.length * 3,
  lighthouses: ISLES.length,
  landmarks: ISLES.length,
  aircraft: AIRCRAFT.length,
  weathers: Object.keys(WEATHERS).length,
  skies: Object.keys(SKIES).length,
  houses: ISLES.reduce((s, i) => s + i.houses, 0),
};

export function medalFor(route, seconds) {
  if (seconds <= route.par) return 'GOLD';
  if (seconds <= route.par * 1.35) return 'SILVER';
  if (seconds <= route.par * 1.8) return 'BRONZE';
  return 'DELIVERED';
}

export function fmtTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return m + ':' + String(s).padStart(2, '0');
}

export function compassLabel(deg) {
  const pts = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return pts[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
}
