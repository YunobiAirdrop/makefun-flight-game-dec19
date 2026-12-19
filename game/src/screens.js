// Title / route board, results, help and pause overlays, drawn over
// the live archipelago so the game never leaves its world.

import { ROUTES, AIRCRAFT, ISLES, SKIES, WEATHERS, COUNTS, fmtTime } from './config.js';
import { roundRect } from './plane.js';

const AMBER = '#ffb347';
const CREAM = '#f7ecd2';

export const titleLayout = { cards: [], planes: [], fly: null };

export function drawTitle(ctx, W, H, sel, medals, t) {
  // Soft vignette so type sits on the dawn scene.
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(10,16,30,0.42)');
  grad.addColorStop(0.4, 'rgba(10,16,30,0.10)');
  grad.addColorStop(1, 'rgba(10,16,30,0.55)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd9a0';
  ctx.shadowColor = 'rgba(255,150,60,0.8)'; ctx.shadowBlur = 26;
  ctx.font = 'bold 74px Georgia, serif';
  ctx.fillText('LANTERNPOST', W / 2, 92);
  ctx.shadowBlur = 0;
  ctx.fillStyle = CREAM;
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillText('the dawn mail over twelve lighthouse isles', W / 2, 126);

  // Counts strip — every figure derived from the data tables.
  ctx.font = 'bold 16.5px Georgia, serif';
  ctx.fillStyle = AMBER;
  ctx.fillText(
    COUNTS.routes + ' mail routes · ' + COUNTS.rings + ' rings · ' + COUNTS.satchels
    + ' letter satchels · ' + COUNTS.lighthouses + ' lighthouses · ' + COUNTS.landmarks
    + ' landmarks · ' + COUNTS.aircraft + ' aircraft · ' + COUNTS.weathers + ' weathers · '
    + COUNTS.skies + ' skies · ' + COUNTS.medals + ' medals',
    W / 2, 158);

  // Route board: 12 cards, 4 across.
  titleLayout.cards = [];
  const cardW = Math.min(292, (W - 120) / 4), cardH = 96;
  const x0 = W / 2 - (cardW * 4 + 36) / 2, y0 = 182;
  ROUTES.forEach((route, i) => {
    const x = x0 + (i % 4) * (cardW + 12);
    const y = y0 + Math.floor(i / 4) * (cardH + 12);
    titleLayout.cards.push({ x, y, w: cardW, h: cardH, idx: i });
    const selected = i === sel.route;
    ctx.fillStyle = selected ? 'rgba(64,44,20,0.92)' : 'rgba(16,24,40,0.82)';
    roundRect(ctx, x, y, cardW, cardH, 12); ctx.fill();
    ctx.strokeStyle = selected ? AMBER : 'rgba(247,236,210,0.35)';
    ctx.lineWidth = selected ? 2.6 : 1.2;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = selected ? '#ffd9a0' : CREAM;
    ctx.font = 'bold 16.5px Georgia, serif';
    ctx.fillText((i + 1) + '. ' + route.name, x + 14, y + 26);
    ctx.font = '13.5px Georgia, serif';
    ctx.fillStyle = 'rgba(247,236,210,0.88)';
    ctx.fillText(ISLES[route.from].name + ' → ' + ISLES[route.to].name
      + ' · ' + route.rings + ' rings · par ' + fmtTime(route.par), x + 14, y + 48);
    ctx.fillText(SKIES[route.sky].label + ' · ' + WEATHERS[route.weather].label
      + ' · rival ' + route.rival, x + 14, y + 68);
    // Medal dots earned on this route.
    const earned = medals[i] || '';
    ['BRONZE', 'SILVER', 'GOLD'].forEach((m, k) => {
      const cx = x + cardW - 58 + k * 20, cy = y + cardH - 16;
      const has = earned === 'GOLD' || (earned === 'SILVER' && k < 2) || (earned === 'BRONZE' && k === 0);
      ctx.fillStyle = has ? ['#cd8f52', '#d8dee6', '#ffd166'][k] : 'rgba(247,236,210,0.18)';
      ctx.beginPath(); ctx.arc(cx, cy, 6.5, 0, Math.PI * 2); ctx.fill();
    });
  });

  // Aircraft picker.
  const py = y0 + 3 * (cardH + 12) + 8;
  titleLayout.planes = [];
  AIRCRAFT.forEach((plane, i) => {
    const w = 330, x = W / 2 - (w * 3 + 24) / 2 + i * (w + 12);
    titleLayout.planes.push({ x, y: py, w, h: 74, idx: i });
    const selected = i === sel.aircraft;
    ctx.fillStyle = selected ? 'rgba(64,44,20,0.92)' : 'rgba(16,24,40,0.82)';
    roundRect(ctx, x, py, w, 74, 12); ctx.fill();
    ctx.strokeStyle = selected ? AMBER : 'rgba(247,236,210,0.35)';
    ctx.lineWidth = selected ? 2.6 : 1.2;
    ctx.stroke();
    ctx.fillStyle = plane.paint;
    ctx.beginPath(); ctx.arc(x + 30, py + 30, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = plane.trim;
    ctx.beginPath(); ctx.arc(x + 30, py + 30, 7, 0, Math.PI * 2); ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = selected ? '#ffd9a0' : CREAM;
    ctx.font = 'bold 15.5px Georgia, serif';
    ctx.fillText(plane.full + ' — ' + plane.role, x + 56, py + 28);
    ctx.font = '13px Georgia, serif';
    ctx.fillStyle = 'rgba(247,236,210,0.88)';
    ctx.fillText('top ' + Math.round(plane.vmax * 1.94) + ' kt · stall '
      + Math.round(plane.stall * 1.94) + ' kt · tank ' + plane.fuel, x + 56, py + 50);
    ctx.fillText(plane.desc, x + 56, py + 67);
  });

  // Fly button + controls footer.
  const flyY = py + 92;
  const pulse = 1 + Math.sin(t * 3) * 0.02;
  titleLayout.fly = { x: W / 2 - 170, y: flyY, w: 340, h: 52 };
  ctx.save();
  ctx.translate(W / 2, flyY + 26); ctx.scale(pulse, pulse); ctx.translate(-W / 2, -(flyY + 26));
  const bg = ctx.createLinearGradient(0, flyY, 0, flyY + 52);
  bg.addColorStop(0, '#e8912d'); bg.addColorStop(1, '#b45f16');
  ctx.fillStyle = bg;
  roundRect(ctx, W / 2 - 170, flyY, 340, 52, 14); ctx.fill();
  ctx.strokeStyle = '#ffd9a0'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fff7e8';
  ctx.font = 'bold 23px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('✈  FLY THE MAIL', W / 2, flyY + 35);
  ctx.restore();

  ctx.fillStyle = 'rgba(247,236,210,0.92)';
  ctx.font = '14.5px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('←→ / A D bank · ↑↓ / W S pitch · Shift/Ctrl or +/− throttle · G gear · B brake · '
    + 'mouse steers too · P pause · H help · M mute · R restart', W / 2, H - 18);
}

export function drawResults(ctx, W, H, f, medals) {
  ctx.fillStyle = 'rgba(8,12,22,0.55)';
  ctx.fillRect(0, 0, W, H);
  const w = 560, h = 470, x = W / 2 - w / 2, y = H / 2 - h / 2;
  ctx.fillStyle = 'rgba(20,26,40,0.94)';
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center';
  if (f.landed) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.fillText('MAIL DELIVERED', W / 2, y + 64);
    ctx.fillStyle = CREAM;
    ctx.font = 'italic 19px Georgia, serif';
    ctx.fillText(ISLES[f.route.to].name + ' thanks you · landing: ' + f.landingGrade, W / 2, y + 96);
    // Medal medallion.
    const medalColor = { GOLD: '#ffd166', SILVER: '#d8dee6', BRONZE: '#cd8f52', DELIVERED: '#8a97a8' }[f.medal];
    ctx.fillStyle = medalColor;
    ctx.shadowColor = medalColor; ctx.shadowBlur = 22;
    ctx.beginPath(); ctx.arc(W / 2, y + 158, 34, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#3d2f20';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText('✈', W / 2, y + 169);
    ctx.fillStyle = medalColor;
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText(f.medal === 'DELIVERED' ? 'DELIVERED — NO MEDAL' : f.medal + ' MEDAL', W / 2, y + 222);
  } else {
    ctx.fillStyle = '#ff8a7a';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.fillText('THE MAIL IS WET', W / 2, y + 64);
    ctx.fillStyle = CREAM;
    ctx.font = 'italic 19px Georgia, serif';
    ctx.fillText(f.crashReason, W / 2, y + 100);
    ctx.font = '52px Georgia, serif';
    ctx.fillText('💌', W / 2, y + 176);
  }
  const ringsDone = f.rings.filter((r) => r.passed).length;
  const rows = [
    ['Route', f.route.name + ' (' + ISLES[f.route.from].name + ' → ' + ISLES[f.route.to].name + ')'],
    ['Time', fmtTime(f.time) + '  (gold par ' + fmtTime(f.route.par) + ')'],
    ['Rings threaded', ringsDone + ' / ' + f.rings.length],
    ['Letter satchels', f.satchelsGot + ' / 5'],
    ['Hull / fuel left', Math.max(0, Math.round(f.hull)) + '% / ' + Math.round(f.fuel)],
    ['Score', String(f.score)],
  ];
  ctx.font = '17px Georgia, serif';
  rows.forEach((row, i) => {
    const ry = y + 262 + i * 30;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(247,236,210,0.75)';
    ctx.fillText(row[0], x + 70, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = CREAM;
    ctx.fillText(row[1], x + w - 70, ry);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = AMBER;
  ctx.font = 'bold 16px Georgia, serif';
  const totalMedals = medals.filter(Boolean).length;
  ctx.fillText('Enter: fly again · Esc: route board · medals held ' + totalMedals + ' / ' + COUNTS.medals,
    W / 2, y + h - 24);
}

export function drawHelp(ctx, W, H) {
  ctx.fillStyle = 'rgba(8,12,22,0.72)';
  ctx.fillRect(0, 0, W, H);
  const w = 680, h = 520, x = W / 2 - w / 2, y = H / 2 - h / 2;
  ctx.fillStyle = 'rgba(20,26,40,0.96)';
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd9a0';
  ctx.font = 'bold 32px Georgia, serif';
  ctx.fillText('HOW TO FLY THE MAIL', W / 2, y + 52);
  const lines = [
    ['Bank / turn', '← → or A / D — bank to turn, level to stop'],
    ['Pitch', '↑ ↓ or W / S — climb trades speed, dive buys it back'],
    ['Throttle', 'Shift / Ctrl, + / −, or mouse wheel'],
    ['Mouse', 'hold and drag, or move with button held, to steer'],
    ['Gear', 'G — must be down to land; belly landings hurt'],
    ['Brake', 'B — air brake for the approach'],
    ['Pause / help / mute', 'P / H / M'],
    ['Restart / board', 'R restarts the route · Esc returns to the board'],
    ['', ''],
    ['The job', 'Thread every golden ring in order, grab letter'],
    ['', 'satchels for +250 and fuel, then land gently on'],
    ['', 'the lit strip. Beat par for gold; the rival plane'],
    ['', 'flies at silver pace. Watch fuel, hull and stall:'],
    ['', 'below stall speed the nose drops until speed returns.'],
  ];
  ctx.font = '16.5px Georgia, serif';
  lines.forEach((line, i) => {
    const ly = y + 98 + i * 29;
    ctx.textAlign = 'right';
    ctx.fillStyle = AMBER;
    ctx.fillText(line[0], x + 240, ly);
    ctx.textAlign = 'left';
    ctx.fillStyle = CREAM;
    ctx.fillText(line[1], x + 262, ly);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(247,236,210,0.8)';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText('press H or Esc to close', W / 2, y + h - 22);
}

export function drawPause(ctx, W, H) {
  ctx.fillStyle = 'rgba(8,12,22,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd9a0';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('PAUSED', W / 2, H / 2 - 10);
  ctx.fillStyle = CREAM;
  ctx.font = '18px Georgia, serif';
  ctx.fillText('the mail waits · P to resume · Esc for the route board', W / 2, H / 2 + 30);
}
