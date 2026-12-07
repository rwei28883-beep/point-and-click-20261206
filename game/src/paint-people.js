// paint-people.js — the cast, drawn in code: Wren the apprentice, Bram the ferryman,
// and the little ferry that answers the lantern. Silhouette first, detail second.

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x, y, angle, length, width, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = colour;
  rr(ctx, -width / 2, 0, width, length, width / 2);
  ctx.fill();
  ctx.restore();
}

function shadow(ctx, x, y, rx) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 18, 22, 0.42)';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, rx * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Wren stands about 168px tall at scale 1, feet at (x, y).
export function drawWren(ctx, x, y, scale, facing, phase, walking, time) {
  const bob = walking ? Math.abs(Math.sin(phase)) * 4 : Math.sin(time * 1.7) * 1.4;
  const swing = walking ? Math.sin(phase) * 0.55 : 0.04;
  shadow(ctx, x, y + 4 * scale, 34 * scale);
  ctx.save();
  ctx.translate(x, y - bob * scale);
  ctx.scale(scale * facing, scale);

  // Legs and boots, swinging from the hip when she walks.
  limb(ctx, -7, -62, swing, 54, 13, '#33414e');
  limb(ctx, 7, -62, -swing, 54, 13, '#3c4c5a');
  ctx.fillStyle = '#5a3d28';
  for (const [hx, a] of [[-7, swing], [7, -swing]]) {
    const fx = hx + Math.sin(a) * 54;
    const fy = -62 + Math.cos(a) * 54;
    rr(ctx, fx - 6, fy - 4, 20, 9, 4);
    ctx.fill();
  }

  // Coat: a teal bell with a darker hem and a brass button row.
  const coat = ctx.createLinearGradient(0, -150, 0, -48);
  coat.addColorStop(0, '#2e7d7b');
  coat.addColorStop(1, '#1d575c');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-17, -148);
  ctx.quadraticCurveTo(0, -158, 17, -148);
  ctx.quadraticCurveTo(24, -100, 27, -52);
  ctx.quadraticCurveTo(0, -42, -27, -52);
  ctx.quadraticCurveTo(-24, -100, -17, -148);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 226, 160, 0.16)';
  ctx.beginPath();
  ctx.moveTo(2, -150);
  ctx.quadraticCurveTo(18, -146, 22, -100);
  ctx.quadraticCurveTo(24, -70, 26, -54);
  ctx.quadraticCurveTo(14, -50, 4, -52);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8b34b';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(5, -128 + i * 22, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Satchel on the back hip, flap and strap.
  ctx.strokeStyle = '#6e4a2c';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-14, -142);
  ctx.lineTo(18, -84);
  ctx.stroke();
  ctx.fillStyle = '#8a5f36';
  rr(ctx, 6, -92, 30, 26, 5);
  ctx.fill();
  ctx.fillStyle = '#744c29';
  rr(ctx, 6, -92, 30, 11, 5);
  ctx.fill();

  // Arms: near arm swings against the legs, far arm a shade darker.
  limb(ctx, -16, -140, -swing * 0.8 + 0.1, 52, 11, '#1d575c');
  limb(ctx, 16, -140, swing * 0.8 - 0.08, 52, 11, '#2e7d7b');
  ctx.fillStyle = '#f2c29b';
  for (const [hx, a] of [[-16, -swing * 0.8 + 0.1], [16, swing * 0.8 - 0.08]]) {
    ctx.beginPath();
    ctx.arc(hx + Math.sin(a) * 54, -140 + Math.cos(a) * 54, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mustard scarf, one tail lifted by the river breeze.
  ctx.fillStyle = '#e0a83c';
  rr(ctx, -15, -156, 32, 13, 6);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-12, -146);
  ctx.quadraticCurveTo(-26 - Math.sin(time * 2.2) * 3, -130, -20, -114);
  ctx.quadraticCurveTo(-12, -120, -6, -140);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(146, 94, 20, 0.55)';
  rr(ctx, -15, -148, 32, 4, 2);
  ctx.fill();

  // Head: warm skin, dark bob with a fringe, one visible eye looking where she goes.
  ctx.fillStyle = '#f2c29b';
  ctx.beginPath();
  ctx.arc(2, -172, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2a22';
  ctx.beginPath();
  ctx.arc(-1, -176, 21, Math.PI * 0.95, Math.PI * 2.05);
  ctx.quadraticCurveTo(20, -158, 14, -150);
  ctx.quadraticCurveTo(16, -172, 8, -182);
  ctx.quadraticCurveTo(-6, -190, -16, -180);
  ctx.quadraticCurveTo(-20, -164, -14, -150);
  ctx.quadraticCurveTo(-22, -160, -21, -176);
  ctx.fill();
  ctx.beginPath(); // fringe sweep
  ctx.moveTo(-17, -182);
  ctx.quadraticCurveTo(2, -196, 18, -184);
  ctx.quadraticCurveTo(8, -176, -4, -178);
  ctx.quadraticCurveTo(-12, -178, -17, -182);
  ctx.fill();
  ctx.fillStyle = '#e8b34b'; // hair pin
  ctx.beginPath();
  ctx.arc(-13, -186, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b2019';
  ctx.beginPath();
  ctx.arc(11, -170, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 70, 50, 0.8)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(12, -160, 4.5, 0.25, Math.PI * 0.75);
  ctx.stroke();
  ctx.fillStyle = 'rgba(232, 130, 110, 0.45)';
  ctx.beginPath();
  ctx.ellipse(14, -163, 5, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Bram sits on his stool at (x, y), broad as a barrel, mug in hand, watching the river.
export function drawBram(ctx, x, y, scale, time, hasSpecs) {
  shadow(ctx, x, y + 4 * scale, 52 * scale);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const breathe = Math.sin(time * 1.15) * 1.6;

  // Stool and boots.
  ctx.fillStyle = '#5a4028';
  rr(ctx, -34, -52, 68, 10, 3);
  ctx.fill();
  ctx.fillRect(-28, -44, 8, 44);
  ctx.fillRect(20, -44, 8, 44);
  limb(ctx, -20, -58, 1.25, 46, 16, '#4a4238'); // thighs, near horizontal
  limb(ctx, 18, -58, 1.35, 46, 16, '#554c40');
  limb(ctx, -62, -52, 0.06, 48, 14, '#4a4238'); // shins down to the planks
  limb(ctx, 58, -50, -0.05, 48, 14, '#554c40');
  ctx.fillStyle = '#3d2c1e';
  rr(ctx, -76, -8, 26, 10, 4);
  ctx.fill();
  rr(ctx, 44, -8, 26, 10, 4);
  ctx.fill();

  // Sweater belly, rust red with a cream yoke stripe.
  const sweater = ctx.createLinearGradient(0, -168, 0, -52);
  sweater.addColorStop(0, '#a8503c');
  sweater.addColorStop(1, '#7e3a2c');
  ctx.fillStyle = sweater;
  ctx.beginPath();
  ctx.moveTo(-36, -52);
  ctx.quadraticCurveTo(-46, -118 + breathe, -30, -152 + breathe);
  ctx.quadraticCurveTo(0, -168 + breathe, 30, -152 + breathe);
  ctx.quadraticCurveTo(46, -112 + breathe, 36, -52);
  ctx.quadraticCurveTo(0, -42, -36, -52);
  ctx.fill();
  ctx.fillStyle = '#e6d3ae';
  ctx.beginPath();
  ctx.moveTo(-31, -146 + breathe);
  ctx.quadraticCurveTo(0, -160 + breathe, 31, -146 + breathe);
  ctx.lineTo(33, -132 + breathe);
  ctx.quadraticCurveTo(0, -146 + breathe, -33, -132 + breathe);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(90, 40, 30, 0.5)';
  for (let i = 0; i < 5; i++) ctx.fillRect(-28 + i * 13, -126 + breathe, 5, 5);

  // Arms resting toward his knees; right hand holds a tin mug.
  limb(ctx, -34, -142 + breathe, 0.5, 58, 15, '#8c4433');
  limb(ctx, 34, -142 + breathe, -0.62, 58, 15, '#a8503c');
  ctx.fillStyle = '#e0aa80';
  ctx.beginPath();
  ctx.arc(-62, -94 + breathe, 8, 0, Math.PI * 2);
  ctx.arc(66, -96 + breathe, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b9c4c9';
  rr(ctx, 58, -112 + breathe, 20, 22, 3);
  ctx.fill();
  ctx.strokeStyle = '#8d9aa0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(80, -101 + breathe, 7, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240, 240, 235, 0.5)'; // tea steam
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  const sway = Math.sin(time * 2.4) * 3;
  ctx.moveTo(68, -116 + breathe);
  ctx.quadraticCurveTo(64 + sway, -130 + breathe, 70 + sway, -142 + breathe);
  ctx.stroke();

  // Head: weathered face, grey beard, flat cap. Spectacles appear once Wren returns them.
  ctx.fillStyle = '#e0aa80';
  ctx.beginPath();
  ctx.arc(0, -182 + breathe, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#cfd4d6';
  ctx.beginPath();
  ctx.moveTo(-22, -176 + breathe);
  ctx.quadraticCurveTo(-24, -138 + breathe, -8, -128 + breathe);
  ctx.quadraticCurveTo(0, -122 + breathe, 8, -128 + breathe);
  ctx.quadraticCurveTo(24, -138 + breathe, 22, -176 + breathe);
  ctx.quadraticCurveTo(12, -162 + breathe, 0, -163 + breathe);
  ctx.quadraticCurveTo(-12, -162 + breathe, -22, -176 + breathe);
  ctx.fill();
  ctx.fillStyle = '#b9c0c3';
  ctx.beginPath();
  ctx.ellipse(0, -160 + breathe, 13, 6, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#46586a'; // flat cap, sitting low over the brow
  ctx.beginPath();
  ctx.ellipse(0, -196 + breathe, 26, 14, 0, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  rr(ctx, -29, -198 + breathe, 64, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#2b2019';
  ctx.beginPath();
  ctx.arc(-9, -184 + breathe, 2.6, 0, Math.PI * 2);
  ctx.arc(10, -184 + breathe, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8ecec';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-15, -192 + breathe);
  ctx.lineTo(-4, -190 + breathe);
  ctx.moveTo(5, -190 + breathe);
  ctx.lineTo(16, -192 + breathe);
  ctx.stroke();
  if (hasSpecs) {
    ctx.strokeStyle = '#c9973f';
    ctx.lineWidth = 2.2;
    for (const cx of [-9, 10]) {
      ctx.beginPath();
      ctx.arc(cx, -184 + breathe, 7, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, -186 + breathe);
    ctx.lineTo(2, -186 + breathe);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(210, 110, 90, 0.4)';
  ctx.beginPath();
  ctx.ellipse(17, -174 + breathe, 6, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The ferry: a lantern-lit flat boat with a striped canopy, sliding in from the far shore.
export function drawFerry(ctx, x, y, scale, time) {
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 1.3) * 2.2 * scale);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(10, 24, 30, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 26, 118, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4c3626'; // hull
  ctx.beginPath();
  ctx.moveTo(-112, 0);
  ctx.lineTo(112, 0);
  ctx.quadraticCurveTo(96, 26, 62, 30);
  ctx.lineTo(-62, 30);
  ctx.quadraticCurveTo(-96, 26, -112, 0);
  ctx.fill();
  ctx.fillStyle = '#6e4f33';
  ctx.fillRect(-112, -6, 224, 8);
  ctx.fillStyle = '#8a6a44';
  for (let i = 0; i < 6; i++) ctx.fillRect(-100 + i * 36, 6, 4, 20);
  // Canopy on four posts, cream and teal stripes.
  ctx.strokeStyle = '#3d2c1e';
  ctx.lineWidth = 5;
  for (const px of [-78, 78]) {
    ctx.beginPath();
    ctx.moveTo(px, -4);
    ctx.lineTo(px, -64);
    ctx.stroke();
  }
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? '#e6d3ae' : '#2e7d7b';
    ctx.beginPath();
    ctx.moveTo(-96 + i * 24, -62);
    ctx.quadraticCurveTo(-84 + i * 24, -80, -72 + i * 24, -62);
    ctx.lineTo(-72 + i * 24, -52);
    ctx.quadraticCurveTo(-84 + i * 24, -66, -96 + i * 24, -52);
    ctx.closePath();
    ctx.fill();
  }
  // The ferryman's silhouette at the tiller, and the boat's own warm lantern.
  ctx.fillStyle = '#22303a';
  ctx.beginPath();
  ctx.arc(88, -44, 11, 0, Math.PI * 2);
  ctx.fill();
  rr(ctx, 76, -36, 24, 34, 8);
  ctx.fill();
  const glow = ctx.createRadialGradient(-92, -34, 2, -92, -34, 44);
  glow.addColorStop(0, 'rgba(255, 205, 110, 0.95)');
  glow.addColorStop(1, 'rgba(255, 205, 110, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(-92, -34, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  rr(ctx, -98, -44, 12, 18, 3);
  ctx.fill();
  ctx.strokeStyle = '#3d2c1e';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(-98, -44, 12, 18);
  ctx.restore();
}
