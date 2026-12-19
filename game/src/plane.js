// The aircraft, drawn large in chase view: built, liveried and lit,
// never a silhouette. Bank, pitch, prop blur and nav lights all live.

export function drawAircraft(ctx, cx, cy, scale, plane, roll, pitch, t, opts = {}) {
  ctx.save();
  ctx.translate(cx, cy + pitch * 46 * scale);
  ctx.rotate(-roll * 0.60);
  ctx.scale(scale, scale);
  const paint = plane.paint, trim = plane.trim;
  const dark = shade(paint, -42), light = shade(paint, 34);

  // Propeller blur disc ahead of the nose, with two blade ghosts.
  ctx.save();
  ctx.translate(0, -88);
  const blur = ctx.createRadialGradient(0, 0, 4, 0, 0, 58);
  blur.addColorStop(0, 'rgba(240,240,235,0.05)');
  blur.addColorStop(0.75, 'rgba(230,230,225,0.16)');
  blur.addColorStop(1, 'rgba(230,230,225,0.02)');
  ctx.fillStyle = blur;
  ctx.beginPath(); ctx.ellipse(0, 0, 58, 58, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(250,250,245,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 0, 57, 57, 0, 0, Math.PI * 2); ctx.stroke();
  const bladeA = t * 34;
  ctx.strokeStyle = 'rgba(40,36,32,0.55)';
  ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (const off of [0, Math.PI]) {
    ctx.beginPath();
    ctx.moveTo(Math.cos(bladeA + off) * 10, Math.sin(bladeA + off) * 10);
    ctx.lineTo(Math.cos(bladeA + off) * 54, Math.sin(bladeA + off) * 54);
    ctx.stroke();
  }
  ctx.restore();

  // Main wing: two tapered panels with dihedral, aileron lines, tips.
  for (const side of [-1, 1]) {
    const tipX = side * 196, tipY = -34;
    const rootX = side * 26, rootY = -6;
    const grad = ctx.createLinearGradient(0, tipY - 16, 0, rootY + 34);
    grad.addColorStop(0, light); grad.addColorStop(0.55, paint); grad.addColorStop(1, dark);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(rootX, rootY - 20);
    ctx.lineTo(tipX, tipY - 13);
    ctx.quadraticCurveTo(tipX + side * 10, tipY, tipX, tipY + 15);
    ctx.lineTo(rootX, rootY + 30);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(30,24,20,0.45)'; ctx.lineWidth = 1.6; ctx.stroke();
    // Livery band near the tip + aileron hinge line.
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.moveTo(side * 158, -44); ctx.lineTo(side * 182, -46);
    ctx.lineTo(side * 182, -18); ctx.lineTo(side * 158, -14);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(30,24,20,0.35)';
    ctx.beginPath();
    ctx.moveTo(side * 60, 12); ctx.lineTo(side * 188, -16); ctx.stroke();
    // Wing struts down to the fuselage.
    ctx.strokeStyle = 'rgba(52,44,38,0.85)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(side * 92, -16); ctx.lineTo(side * 20, 34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side * 128, -22); ctx.lineTo(side * 22, 30); ctx.stroke();
    // Nav light: port red, starboard green, blinking strobe.
    const blink = (t * 1.4 + (side > 0 ? 0.5 : 0)) % 1 < 0.12;
    ctx.fillStyle = side < 0 ? '#ff3b30' : '#2ee66b';
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = blink ? 22 : 8;
    ctx.beginPath(); ctx.arc(tipX, tipY + 1, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Mail panniers slung under each wing root, stencilled.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#8a6a42';
    roundRect(ctx, side * 62 - 21, 16, 42, 30, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(50,36,20,0.6)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#f4ead2';
    ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('MAIL', side * 62, 35);
  }

  // Fuselage: tapered spine from nose to tail, sunlit top, shaded belly.
  const body = ctx.createLinearGradient(-30, 0, 30, 0);
  body.addColorStop(0, dark); body.addColorStop(0.38, light);
  body.addColorStop(0.62, paint); body.addColorStop(1, dark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -96);
  ctx.quadraticCurveTo(27, -82, 29, -38);
  ctx.quadraticCurveTo(28, 22, 15, 74);
  ctx.quadraticCurveTo(8, 96, 0, 100);
  ctx.quadraticCurveTo(-8, 96, -15, 74);
  ctx.quadraticCurveTo(-28, 22, -29, -38);
  ctx.quadraticCurveTo(-27, -82, 0, -96);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(30,24,20,0.5)'; ctx.lineWidth = 1.8; ctx.stroke();
  // Cheatline stripe + registration.
  ctx.fillStyle = trim;
  ctx.beginPath();
  ctx.moveTo(-28, -6); ctx.quadraticCurveTo(0, 4, 28, -6);
  ctx.lineTo(26, 8); ctx.quadraticCurveTo(0, 18, -26, 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,250,238,0.95)';
  ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(opts.reg || 'LP-07', 0, 58);

  // Cockpit canopy with sky reflection and the pilot's helmet.
  const glass = ctx.createLinearGradient(-16, -66, 16, -18);
  glass.addColorStop(0, '#bfe3f2'); glass.addColorStop(0.5, '#5d93b8'); glass.addColorStop(1, '#2c4a66');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(0, -70);
  ctx.quadraticCurveTo(17, -58, 16, -30);
  ctx.quadraticCurveTo(14, -14, 0, -12);
  ctx.quadraticCurveTo(-14, -14, -16, -30);
  ctx.quadraticCurveTo(-17, -58, 0, -70);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,0.7)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#f0d9b5';
  ctx.beginPath(); ctx.arc(0, -34, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a4a2b';
  ctx.beginPath(); ctx.arc(0, -38, 8.5, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.ellipse(-6, -52, 4, 11, 0.35, 0, Math.PI * 2); ctx.fill();

  // Tailplane + fin with the lantern roundel.
  for (const side of [-1, 1]) {
    ctx.fillStyle = paint;
    ctx.beginPath();
    ctx.moveTo(side * 8, 78); ctx.lineTo(side * 76, 66);
    ctx.lineTo(side * 78, 82); ctx.lineTo(side * 10, 94);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(30,24,20,0.45)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = trim;
    ctx.fillRect(side > 0 ? 58 : -76, 69, 18, 12);
  }
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(0, 44); ctx.quadraticCurveTo(7, 66, 6, 96);
  ctx.lineTo(-6, 96); ctx.quadraticCurveTo(-7, 66, 0, 44);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd9a0';
  ctx.shadowColor = '#ffb347'; ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.arc(0, 74, 7, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#8a5a16';
  ctx.beginPath(); ctx.arc(0, 74, 3, 0, Math.PI * 2); ctx.fill();

  // Landing gear when lowered: legs, spats and wheels.
  if (opts.gear) {
    for (const side of [-1, 1]) {
      ctx.strokeStyle = '#3a342e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(side * 18, 26); ctx.lineTo(side * 34, 62); ctx.stroke();
      ctx.fillStyle = '#24211e';
      ctx.beginPath(); ctx.ellipse(side * 36, 70, 9, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c9c2b4';
      ctx.beginPath(); ctx.arc(side * 36, 70, 4, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// Small distant aircraft for the rival, seen from behind-side.
export function drawDistantAircraft(ctx, x, y, s, headingDiff, paint, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(headingDiff) * 0.5);
  ctx.scale(s, s);
  ctx.fillStyle = paint;
  ctx.beginPath(); // wings
  ctx.moveTo(-46, 0); ctx.lineTo(46, 0); ctx.lineTo(40, 9); ctx.lineTo(-40, 9);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); // body
  ctx.ellipse(0, 2, 9, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); // tail
  ctx.moveTo(-18, 24); ctx.lineTo(18, 24); ctx.lineTo(14, 31); ctx.lineTo(-14, 31);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(240,240,235,0.35)';
  ctx.beginPath(); ctx.ellipse(0, -26, 20, 20, 0, 0, Math.PI * 2); ctx.fill();
  const blink = (t * 1.4) % 1 < 0.12;
  if (blink) {
    ctx.fillStyle = '#ffffff'; ctx.shadowColor = '#fff'; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(46, 4, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp255((n >> 16) + amt);
  const g = clamp255(((n >> 8) & 255) + amt);
  const b = clamp255((n & 255) + amt);
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}
function clamp255(v) { return Math.max(0, Math.min(255, v)); }
