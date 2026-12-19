// LANTERNPOST — entry point: canvas, input (keyboard + mouse),
// state machine (route board → flight → results), medals saved.

import { ROUTES, SKIES, WEATHERS } from './config.js';
import { newFlight, stepFlight, clamp } from './flight.js';
import { makeCamera, renderScene } from './render.js';
import { drawHud } from './hud.js';
import { drawTitle, drawResults, drawHelp, drawPause, titleLayout } from './screens.js';
import { initAudio, updateAudio, toggleMute, sfx } from './audio.js';
import { shotScene } from './shots.js';
import { ISLES } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W = 1280, H = 800;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const shotState = shot ? shotScene(shot) : null;

const sel = { route: shotState && shotState.route !== undefined ? shotState.route : 0, aircraft: 1 };
let mode = shotState ? shotState.mode : 'title'; // title | flight | results
let flight = shotState && shotState.flight ? shotState.flight : null;
let paused = false, showHelp = false;
let medals = loadMedals();
let lastRingIdx = 0, lastSatchels = 0, wasStalled = false, resultPlayed = false;

function loadMedals() {
  try {
    const raw = localStorage.getItem('lanternpost-medals');
    if (raw) return JSON.parse(raw);
  } catch { /* private mode */ }
  return {};
}
function saveMedals() {
  try { localStorage.setItem('lanternpost-medals', JSON.stringify(medals)); } catch { /* ignore */ }
}

const keys = {};
let mouseSteer = null;

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  keys[k] = true;
  initAudio();
  if (k === 'm') { toggleMute(); return; }
  if (k === 'h') { showHelp = !showHelp; return; }
  if (mode === 'title') {
    if (k === 'arrowright' || k === 'd') sel.route = (sel.route + 1) % ROUTES.length;
    if (k === 'arrowleft' || k === 'a') sel.route = (sel.route + ROUTES.length - 1) % ROUTES.length;
    if (k === 'arrowdown' || k === 's') sel.route = (sel.route + 4) % ROUTES.length;
    if (k === 'arrowup' || k === 'w') sel.route = (sel.route + ROUTES.length - 4) % ROUTES.length;
    if (k === '1' || k === '2' || k === '3') sel.aircraft = Number(k) - 1;
    if (k === 'enter' || k === ' ') startFlight();
  } else if (mode === 'flight') {
    if (k === 'p') paused = !paused;
    if (k === 'escape') { mode = 'title'; paused = false; }
    if (k === 'r') startFlight();
    if (k === 'g' && flight) { flight.gear = !flight.gear; sfx.gear(); }
  } else if (mode === 'results') {
    if (k === 'enter' || k === ' ') startFlight();
    if (k === 'escape') mode = 'title';
  }
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

canvas.addEventListener('pointerdown', (e) => {
  initAudio();
  const x = e.clientX, y = e.clientY;
  if (mode === 'title') {
    for (const card of titleLayout.cards) {
      if (x >= card.x && x <= card.x + card.w && y >= card.y && y <= card.y + card.h) {
        sel.route = card.idx; sfx.click(); return;
      }
    }
    for (const plane of titleLayout.planes) {
      if (x >= plane.x && x <= plane.x + plane.w && y >= plane.y && y <= plane.y + plane.h) {
        sel.aircraft = plane.idx; sfx.click(); return;
      }
    }
    const fly = titleLayout.fly;
    if (fly && x >= fly.x && x <= fly.x + fly.w && y >= fly.y && y <= fly.y + fly.h) startFlight();
  } else if (mode === 'results') {
    mode = 'title';
  } else if (mode === 'flight') {
    mouseSteer = { x, y };
  }
});
canvas.addEventListener('pointermove', (e) => {
  if (mouseSteer && mode === 'flight') mouseSteer = { x: e.clientX, y: e.clientY };
});
window.addEventListener('pointerup', () => { mouseSteer = null; });
canvas.addEventListener('wheel', (e) => {
  if (mode === 'flight' && flight) {
    flight.throttle = clamp(flight.throttle - Math.sign(e.deltaY) * 0.06, 0, 1);
  }
}, { passive: true });

function startFlight() {
  flight = newFlight(sel.route, sel.aircraft);
  mode = 'flight';
  paused = false;
  lastRingIdx = 0; lastSatchels = 0; wasStalled = false; resultPlayed = false;
  sfx.click();
}

function readInput() {
  let pitch = 0, roll = 0, throttleDelta = 0;
  if (keys['arrowleft'] || keys['a']) roll -= 1;
  if (keys['arrowright'] || keys['d']) roll += 1;
  if (keys['arrowup'] || keys['w']) pitch += 1;
  if (keys['arrowdown'] || keys['s']) pitch -= 1;
  if (keys['shift'] || keys['+'] || keys['=']) throttleDelta += 1;
  if (keys['control'] || keys['-'] || keys['_']) throttleDelta -= 1;
  if (mouseSteer) {
    roll += clamp((mouseSteer.x - W / 2) / (W * 0.32), -1, 1);
    pitch += clamp((H * 0.45 - mouseSteer.y) / (H * 0.32), -1, 1);
  }
  return { pitch: clamp(pitch, -1, 1), roll: clamp(roll, -1, 1), throttleDelta, brake: !!keys['b'] };
}

function titleCamera(t) {
  // Slow orbit over Pelita at dawn behind the route board.
  const isle = ISLES[0];
  const a = t * 0.021 + 2.4;
  const pos = {
    x: isle.x + Math.cos(a) * 2350,
    y: 430 + Math.sin(t * 0.11) * 40,
    z: isle.z + Math.sin(a) * 2350,
  };
  const heading = Math.atan2(isle.x - pos.x, isle.z - pos.z);
  return makeCamera(pos, heading, -0.10, 0);
}

function flightCamera(f) {
  const back = 26;
  const pos = {
    x: f.pos.x - Math.sin(f.heading) * back,
    y: f.pos.y + 9,
    z: f.pos.z - Math.cos(f.heading) * back,
  };
  return makeCamera(pos, f.heading, f.pitch * 0.72 - 0.015, f.roll);
}

let lastTs = performance.now();
let clock = shotState ? shotState.t : 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - lastTs) / 1000);
  lastTs = now;
  if (!shotState) clock += dt;
  const t = clock;

  if (mode === 'title') {
    renderScene(ctx, W, H, { cam: titleCamera(t), sky: 'dawn', weather: 'calm' }, t);
    drawTitle(ctx, W, H, sel, medals, t);
    updateAudio(0, 0, false);
  } else if (flight) {
    if (mode === 'flight' && !paused && !showHelp && !shotState) {
      stepFlight(flight, readInput(), dt);
      if (flight.shake > 0) flight.shake = Math.max(0, flight.shake - dt * 1.6);
      if (flight.ringIdx !== lastRingIdx) {
        const prev = flight.rings[lastRingIdx];
        if (prev && prev.passed) sfx.ring(); else if (prev) sfx.missed();
        lastRingIdx = flight.ringIdx;
      }
      if (flight.satchelsGot !== lastSatchels) { sfx.satchel(); lastSatchels = flight.satchelsGot; }
      if (flight.stalled && !wasStalled) sfx.stall();
      wasStalled = flight.stalled;
      if (flight.finished && !resultPlayed) {
        resultPlayed = true;
        mode = 'results';
        if (flight.landed) {
          sfx.thump(); sfx.fanfare();
          const rank = { GOLD: 3, SILVER: 2, BRONZE: 1, DELIVERED: 0 };
          if ((rank[flight.medal] || 0) > (rank[medals[flight.routeIdx]] || 0)) {
            medals[flight.routeIdx] = flight.medal;
            saveMedals();
          }
        } else sfx.crash();
      }
    }
    renderScene(ctx, W, H, {
      cam: flightCamera(flight),
      sky: flight.route.sky,
      weather: flight.route.weather,
      flight,
      speed: flight.speed,
      lightning: !!(shotState && shotState.lightning) || flight.route.weather === 'squall',
    }, t);
    drawHud(ctx, W, H, flight, t);
    if (mode === 'results') drawResults(ctx, W, H, flight, medals);
    if (paused) drawPause(ctx, W, H);
    updateAudio(flight.throttle, flight.speed, mode === 'flight' && !paused);
  }
  if (showHelp) drawHelp(ctx, W, H);
  void SKIES; void WEATHERS;
}
requestAnimationFrame(frame);
