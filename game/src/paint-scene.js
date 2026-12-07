// paint-scene.js — the Mosslight dock at dusk, painted in layers of canvas shapes:
// sky, far shore, river, planks, props. Deterministic brushwork, so every frame matches.

import { drawBram, drawFerry, rr } from './paint-people.js';
import { drawItemIcon } from './paint-items.js';

export const LANTERN = { x: 252, y: 252 };
export const BRAM = { x: 1008, y: 590 };

// A tiny seeded generator: the same stars, strokes and fireflies on every visit.
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STARS = (() => {
  const rnd = seeded(712367);
  return Array.from({ length: 130 }, () => ({ x: rnd() * 1280, y: rnd() * 250, r: 0.6 + rnd() * 1.5, p: rnd() * 6.28 }));
})();

const FIREFLIES = (() => {
  const rnd = seeded(90210);
  return Array.from({ length: 26 }, () => ({ x: 60 + rnd() * 1160, y: 330 + rnd() * 240, p: rnd() * 6.28, s: 0.5 + rnd() }));
})();

const RIVER_STREAKS = (() => {
  const rnd = seeded(4451);
  return Array.from({ length: 90 }, () => ({ x: rnd() * 1280, y: 345 + rnd() * 125, w: 14 + rnd() * 64, p: rnd() * 6.28 }));
})();

function paintSky(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, 360);
  sky.addColorStop(0, '#16283e');
  sky.addColorStop(0.42, '#2c4a63');
  sky.addColorStop(0.74, '#7d6a72');
  sky.addColorStop(1, '#d99a5c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 365);
  for (const star of STARS) {
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.7 + star.p));
    ctx.fillStyle = `rgba(255, 246, 220, ${0.75 * tw * (1 - star.y / 300)})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // The moon, low and amber, with a halo the fog is already eating.
  const halo = ctx.createRadialGradient(1078, 104, 8, 1078, 104, 130);
  halo.addColorStop(0, 'rgba(255, 214, 150, 0.5)');
  halo.addColorStop(1, 'rgba(255, 214, 150, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(930, -30, 300, 270);
  ctx.fillStyle = '#f6ddae';
  ctx.beginPath();
  ctx.arc(1078, 104, 37, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(214, 178, 128, 0.55)';
  for (const [cx, cy, r] of [[1064, 92, 8], [1092, 116, 6], [1072, 122, 4.5]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Long dusk clouds, brushed in translucent bands.
  const rnd = seeded(778);
  for (let i = 0; i < 26; i++) {
    const y = 36 + rnd() * 250;
    const x = rnd() * 1280;
    const w = 140 + rnd() * 340;
    ctx.fillStyle = y > 210 ? 'rgba(240, 176, 120, 0.13)' : 'rgba(190, 205, 225, 0.10)';
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, 7 + rnd() * 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintFarShore(ctx, time) {
  // Two hill ridges, then a pine line with three lit windows across the water.
  ctx.fillStyle = '#31485c';
  ctx.beginPath();
  ctx.moveTo(0, 338);
  ctx.quadraticCurveTo(240, 262, 520, 322);
  ctx.quadraticCurveTo(820, 252, 1280, 330);
  ctx.lineTo(1280, 368);
  ctx.lineTo(0, 368);
  ctx.fill();
  ctx.fillStyle = '#22384a';
  ctx.beginPath();
  ctx.moveTo(0, 356);
  ctx.quadraticCurveTo(360, 300, 720, 348);
  ctx.quadraticCurveTo(1020, 306, 1280, 352);
  ctx.lineTo(1280, 380);
  ctx.lineTo(0, 380);
  ctx.fill();
  const rnd = seeded(31337);
  ctx.fillStyle = '#182b3a';
  for (let x = -10; x < 1300; x += 17) {
    const h = 34 + rnd() * 46;
    const base = 366 + rnd() * 8;
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.lineTo(x + 9, base - h);
    ctx.lineTo(x + 18, base);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x + 7.5, base - 6, 3, 8);
  }
  for (const [wx, wy] of [[214, 344], [688, 338], [1136, 346]]) {
    const flicker = 0.75 + 0.25 * Math.sin(time * 3 + wx);
    ctx.fillStyle = `rgba(255, 196, 102, ${0.9 * flicker})`;
    ctx.fillRect(wx, wy, 7, 9);
    ctx.fillStyle = 'rgba(255, 196, 102, 0.18)';
    ctx.fillRect(wx - 4, wy - 4, 15, 17);
  }
}

function paintRiver(ctx, time, lanternLit) {
  const water = ctx.createLinearGradient(0, 358, 0, 505);
  water.addColorStop(0, '#8a6a68');
  water.addColorStop(0.25, '#4c5f6e');
  water.addColorStop(1, '#22383f');
  ctx.fillStyle = water;
  ctx.fillRect(0, 358, 1280, 150);
  // Moon path and sky streaks, shimmering sideways.
  for (const s of RIVER_STREAKS) {
    const nearMoon = Math.max(0, 1 - Math.abs(s.x - 1078) / 260);
    const shimmer = 0.5 + 0.5 * Math.sin(time * 1.6 + s.p);
    ctx.fillStyle = nearMoon > 0.25
      ? `rgba(246, 205, 145, ${0.12 + 0.3 * nearMoon * shimmer})`
      : `rgba(200, 220, 230, ${0.05 + 0.09 * shimmer})`;
    rr(ctx, s.x + Math.sin(time + s.p) * 5, s.y, s.w, 2.6, 1.3);
    ctx.fill();
  }
  if (lanternLit) {
    // The lit lantern throws a second, nearer path of light toward the viewer.
    for (let i = 0; i < 16; i++) {
      const y = 392 + i * 7;
      const w = 26 + i * 7 + Math.sin(time * 2.4 + i * 1.7) * 9;
      ctx.fillStyle = `rgba(255, 196, 102, ${0.34 - i * 0.016})`;
      rr(ctx, LANTERN.x - w / 2, y, w, 3.4, 1.7);
      ctx.fill();
    }
  }
  // Fog banks drifting in off the water — the reason the lantern matters.
  for (let i = 0; i < 5; i++) {
    const fx = ((time * (7 + i * 2.2) + i * 330) % 1560) - 160;
    const fog = ctx.createRadialGradient(fx, 392 + i * 17, 10, fx, 392 + i * 17, 210);
    fog.addColorStop(0, 'rgba(226, 232, 234, 0.16)');
    fog.addColorStop(1, 'rgba(226, 232, 234, 0)');
    ctx.fillStyle = fog;
    ctx.fillRect(fx - 220, 330 + i * 17, 440, 130);
  }
}

function paintDock(ctx) {
  // Planks in perspective: a back edge at the water, boards widening toward the viewer.
  ctx.fillStyle = '#4a3826';
  ctx.beginPath();
  ctx.moveTo(0, 628);
  ctx.lineTo(0, 500);
  ctx.quadraticCurveTo(640, 472, 1280, 496);
  ctx.lineTo(1280, 628);
  ctx.closePath();
  ctx.fill();
  const rnd = seeded(60606);
  for (let row = 0; row < 7; row++) {
    const y = 492 + row * 21 + row * row * 0.7;
    const h = 19 + row * 1.6;
    for (let x = -40; x < 1320; x += 168) {
      const tone = 0.9 + rnd() * 0.24;
      ctx.fillStyle = `rgb(${Math.floor(112 * tone)}, ${Math.floor(84 * tone)}, ${Math.floor(56 * tone)})`;
      rr(ctx, x + (row % 2) * 70, y, 160, h, 3);
      ctx.fill();
      ctx.strokeStyle = 'rgba(46, 32, 20, 0.35)';
      ctx.lineWidth = 1.4;
      for (let g = 0; g < 3; g++) {
        const gy = y + 4 + rnd() * (h - 8);
        ctx.beginPath();
        ctx.moveTo(x + (row % 2) * 70 + 8, gy);
        ctx.quadraticCurveTo(x + 84, gy + rnd() * 3 - 1.5, x + (row % 2) * 70 + 152, gy);
        ctx.stroke();
      }
    }
  }
  ctx.fillStyle = 'rgba(255, 205, 140, 0.10)'; // last light raking across the boards
  ctx.beginPath();
  ctx.moveTo(0, 628);
  ctx.lineTo(360, 486);
  ctx.lineTo(900, 480);
  ctx.lineTo(1280, 628);
  ctx.closePath();
  ctx.fill();
  // Mooring posts and a sagging rope along the water edge.
  for (const px of [70, 560, 1160]) {
    ctx.fillStyle = '#3d2c1e';
    rr(ctx, px - 9, 452, 18, 92, 5);
    ctx.fill();
    ctx.fillStyle = '#5a4230';
    rr(ctx, px - 11, 448, 22, 12, 5);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(196, 164, 116, 0.85)';
  ctx.lineWidth = 4;
  for (const [x1, x2] of [[70, 560], [560, 1160]]) {
    ctx.beginPath();
    ctx.moveTo(x1, 464);
    ctx.quadraticCurveTo((x1 + x2) / 2, 502, x2, 464);
    ctx.stroke();
  }
}

function paintSignpost(ctx) {
  ctx.fillStyle = '#4a3624';
  rr(ctx, 116, 392, 14, 202, 4);
  ctx.fill();
  ctx.save();
  ctx.translate(123, 404);
  ctx.rotate(-0.035);
  ctx.fillStyle = '#6e5136';
  rr(ctx, -78, -26, 168, 52, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(46, 32, 20, 0.6)';
  ctx.lineWidth = 2;
  rr(ctx, -78, -26, 168, 52, 6);
  ctx.stroke();
  ctx.fillStyle = '#f2e2bc';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('MOSS LIGHT', 6, -2);
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('FERRY \u2192', 6, 19);
  ctx.restore();
  ctx.save();
  ctx.translate(123, 468);
  ctx.rotate(0.05);
  ctx.fillStyle = '#5d4430';
  rr(ctx, -62, -17, 128, 34, 5);
  ctx.fill();
  ctx.fillStyle = '#e8d5a8';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('mind the fog', 2, 5);
  ctx.restore();
}

function paintLantern(ctx, state, time) {
  const { x, y } = LANTERN;
  const f = state.flags;
  ctx.fillStyle = '#2c3438';
  rr(ctx, x - 7, y + 44, 14, 300, 5);
  ctx.fill();
  ctx.fillStyle = '#39444a';
  rr(ctx, x - 26, y + 330, 52, 16, 4);
  ctx.fill();
  ctx.beginPath(); // curved brace
  ctx.moveTo(x, y + 96);
  ctx.quadraticCurveTo(x + 44, y + 84, x + 40, y + 40);
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#2c3438';
  ctx.stroke();
  if (f.lanternLit) {
    const glow = ctx.createRadialGradient(x, y, 6, x, y, 240);
    glow.addColorStop(0, 'rgba(255, 214, 130, 0.85)');
    glow.addColorStop(0.35, 'rgba(255, 186, 92, 0.34)');
    glow.addColorStop(1, 'rgba(255, 186, 92, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 250, y - 250, 500, 500);
  }
  // The lantern house: cap, glass panes, oil reservoir, finial.
  ctx.fillStyle = '#232b2f';
  ctx.beginPath();
  ctx.moveTo(x - 46, y - 34);
  ctx.lineTo(x, y - 72);
  ctx.lineTo(x + 46, y - 34);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 78, 7, 0, Math.PI * 2);
  ctx.fill();
  const glass = ctx.createLinearGradient(x - 34, y, x + 34, y);
  if (f.lanternLit) {
    glass.addColorStop(0, '#ffb45e');
    glass.addColorStop(0.5, '#ffe9b0');
    glass.addColorStop(1, '#ff9e46');
  } else {
    glass.addColorStop(0, '#5d707c');
    glass.addColorStop(0.5, '#93a8b2');
    glass.addColorStop(1, '#54666f');
  }
  ctx.fillStyle = glass;
  rr(ctx, x - 34, y - 34, 68, 78, 6);
  ctx.fill();
  if (f.lanternLit) {
    const flick = Math.sin(time * 11) * 2 + Math.sin(time * 23) * 1.2;
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath();
    ctx.ellipse(x + flick * 0.4, y + 8, 11, 24 + flick, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffbe55';
    ctx.beginPath();
    ctx.ellipse(x, y + 16, 16, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(240, 248, 250, 0.35)'; // a cold diagonal sheen on the glass
    ctx.beginPath();
    ctx.moveTo(x - 26, y + 40);
    ctx.lineTo(x + 2, y - 30);
    ctx.lineTo(x + 16, y - 30);
    ctx.lineTo(x - 12, y + 40);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a2f26'; // the unlit wick, waiting
    rr(ctx, x - 4, y + 6, 8, 26, 3);
    ctx.fill();
  }
  ctx.strokeStyle = '#1d2428';
  ctx.lineWidth = 5;
  rr(ctx, x - 34, y - 34, 68, 78, 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y - 34);
  ctx.lineTo(x, y + 44);
  ctx.moveTo(x - 34, y + 5);
  ctx.lineTo(x + 34, y + 5);
  ctx.stroke();
  ctx.fillStyle = '#2c3438';
  rr(ctx, x - 40, y + 44, 80, 16, 4);
  ctx.fill();
  if (f.lanternOiled && !f.lanternLit) {
    ctx.fillStyle = '#e8a33c'; // amber oil level in the reservoir window
    rr(ctx, x - 30, y + 50, 60, 5, 2);
    ctx.fill();
  }
}

function paintCrates(ctx, state) {
  const crate = (x, y, w, h, tone) => {
    ctx.fillStyle = tone;
    rr(ctx, x, y, w, h, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(46, 32, 20, 0.55)';
    ctx.lineWidth = 3;
    rr(ctx, x + 3, y + 3, w - 6, h - 6, 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 3, y + 3);
    ctx.lineTo(x + w - 3, y + h - 3);
    ctx.moveTo(x + w - 3, y + 3);
    ctx.lineTo(x + 3, y + h - 3);
    ctx.stroke();
  };
  crate(352, 516, 118, 78, '#7d5c3a');
  crate(446, 536, 96, 58, '#6e5136');
  crate(378, 448, 92, 70, '#8a6a44');
  ctx.fillStyle = 'rgba(30, 44, 40, 0.85)';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.save();
  ctx.translate(411, 558);
  ctx.rotate(-0.02);
  ctx.fillText('LAMP OIL', 0, 0);
  ctx.restore();
  if (!state.flags.tookFlask) drawItemIcon(ctx, 'flask', 424, 420, 0.95);
  // A coiled rope and a bucket keep the crates company.
  ctx.strokeStyle = '#b39468';
  ctx.lineWidth = 6;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(548, 584 - i * 7, 30 - i * 4, 10 - i * 1.6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function paintPlank(ctx, state, time) {
  ctx.save();
  ctx.translate(512, 604);
  ctx.rotate(-0.045);
  ctx.fillStyle = 'rgba(10, 16, 18, 0.4)';
  rr(ctx, -86, 8, 180, 16, 4);
  ctx.fill();
  ctx.fillStyle = '#8a6a44';
  rr(ctx, -92, -8, 184, 20, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(46, 32, 20, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-84, 0);
  ctx.quadraticCurveTo(0, 4, 84, -1);
  ctx.stroke();
  ctx.fillStyle = '#4a4238';
  for (const nx of [-78, 78]) {
    ctx.beginPath();
    ctx.arc(nx, 2, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (!state.flags.tookKey) {
    const glint = 0.55 + 0.45 * Math.sin(time * 3.2);
    ctx.fillStyle = `rgba(255, 220, 140, ${glint})`;
    ctx.beginPath();
    ctx.arc(452, 596, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 220, 140, ${glint * 0.8})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(438, 596);
    ctx.lineTo(466, 596);
    ctx.moveTo(452, 582);
    ctx.lineTo(452, 610);
    ctx.stroke();
  }
}

function paintBarrel(ctx, state, time) {
  const x = 640;
  ctx.fillStyle = 'rgba(10, 16, 18, 0.4)';
  ctx.beginPath();
  ctx.ellipse(x, 596, 62, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  const wood = ctx.createLinearGradient(x - 52, 0, x + 52, 0);
  wood.addColorStop(0, '#5d4430');
  wood.addColorStop(0.4, '#8a6a44');
  wood.addColorStop(1, '#4e3826');
  ctx.fillStyle = wood;
  ctx.beginPath();
  ctx.moveTo(x - 46, 472);
  ctx.quadraticCurveTo(x - 60, 532, x - 44, 592);
  ctx.lineTo(x + 44, 592);
  ctx.quadraticCurveTo(x + 60, 532, x + 46, 472);
  ctx.quadraticCurveTo(x, 458, x - 46, 472);
  ctx.fill();
  ctx.strokeStyle = 'rgba(46, 32, 20, 0.45)';
  ctx.lineWidth = 2.4;
  for (const dx of [-30, -12, 8, 28]) {
    ctx.beginPath();
    ctx.moveTo(x + dx, 466);
    ctx.quadraticCurveTo(x + dx * 1.25, 532, x + dx, 590);
    ctx.stroke();
  }
  ctx.fillStyle = '#333c42';
  for (const y of [492, 548]) {
    rr(ctx, x - 55, y, 110, 11, 4);
    ctx.fill();
  }
  ctx.fillStyle = '#a37f52';
  ctx.beginPath();
  ctx.ellipse(x, 468, 47, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6e5136';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('OIL', x, 530);
  // The tap: a brass spout low on the barrel, handle angled until the wrench frees it.
  ctx.fillStyle = '#c9973f';
  rr(ctx, x - 70, 552, 26, 12, 4);
  ctx.fill();
  rr(ctx, x - 72, 552, 10, 22, 4);
  ctx.fill();
  ctx.save();
  ctx.translate(x - 57, 550);
  ctx.rotate(state.flags.tapFree ? -0.15 : 0.85);
  ctx.fillStyle = '#a87c2e';
  rr(ctx, -20, -5, 40, 9, 4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-20, 0, 7, 0, Math.PI * 2);
  ctx.arc(20, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (state.flags.tapFree && !state.flags.flaskFull) {
    const drip = (time * 0.7) % 1;
    ctx.fillStyle = 'rgba(232, 163, 60, 0.9)';
    ctx.beginPath();
    ctx.ellipse(x - 67, 578 + drip * 14, 3, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintToolbox(ctx, state) {
  const x = 788;
  ctx.fillStyle = 'rgba(10, 16, 18, 0.4)';
  ctx.beginPath();
  ctx.ellipse(x, 598, 76, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  if (state.flags.boxOpen) {
    ctx.fillStyle = '#7e3428'; // lid tipped back behind the box, seen edge-on
    ctx.beginPath();
    ctx.moveTo(x - 66, 542);
    ctx.lineTo(x - 50, 498);
    ctx.lineTo(x + 58, 498);
    ctx.lineTo(x + 66, 542);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a2c26';
    rr(ctx, x - 64, 528, 128, 18, 4);
    ctx.fill();
    if (!state.flags.tookWrench) drawItemIcon(ctx, 'wrench', x + 6, 522, 0.9);
  }
  const red = ctx.createLinearGradient(x - 66, 0, x + 66, 0);
  red.addColorStop(0, '#8c3b2e');
  red.addColorStop(0.45, '#b04a38');
  red.addColorStop(1, '#7e3428');
  ctx.fillStyle = red;
  rr(ctx, x - 66, 540, 132, 56, 7);
  ctx.fill();
  if (!state.flags.boxOpen) {
    ctx.fillStyle = '#9c4232';
    rr(ctx, x - 66, 524, 132, 24, 7);
    ctx.fill();
    ctx.strokeStyle = '#5d4430';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(x, 524, 30, Math.PI, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#c9973f'; // latch and padlock
  rr(ctx, x - 10, 540, 20, 16, 3);
  ctx.fill();
  if (!state.flags.boxOpen) {
    ctx.strokeStyle = '#8d9aa0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, 560, 9, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#b9c4c9';
    rr(ctx, x - 12, 558, 24, 22, 4);
    ctx.fill();
    ctx.fillStyle = '#333c42';
    ctx.beginPath();
    ctx.arc(x, 568, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintReeds(ctx, state, time) {
  const rnd = seeded(2718);
  for (let i = 0; i < 46; i++) {
    const x = 1128 + rnd() * 146;
    const h = 130 + rnd() * 150;
    const sway = Math.sin(time * 1.1 + x * 0.05) * 6;
    ctx.strokeStyle = i % 3 ? 'rgba(74, 110, 84, 0.92)' : 'rgba(104, 138, 96, 0.92)';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x, 612);
    ctx.quadraticCurveTo(x + sway * 0.4, 612 - h * 0.6, x + sway, 612 - h);
    ctx.stroke();
    if (i % 5 === 0) { // cattail head
      ctx.fillStyle = '#6e4a2c';
      ctx.beginPath();
      ctx.ellipse(x + sway, 606 - h, 5, 17, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (!state.flags.foundSpecs) {
    const glint = 0.5 + 0.5 * Math.sin(time * 2.6 + 1.3);
    ctx.strokeStyle = `rgba(255, 232, 170, ${0.35 + glint * 0.6})`;
    ctx.lineWidth = 2.4;
    for (const cx of [1186, 1212]) {
      ctx.beginPath();
      ctx.arc(cx, 548, 11, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function paintRowboat(ctx, time) {
  ctx.save();
  ctx.translate(120, 462 + Math.sin(time * 1.25) * 2.4);
  ctx.rotate(Math.sin(time * 0.9) * 0.012);
  ctx.fillStyle = '#3f5a5e';
  ctx.beginPath();
  ctx.moveTo(-104, 0);
  ctx.lineTo(104, 0);
  ctx.quadraticCurveTo(84, 30, 44, 34);
  ctx.lineTo(-48, 34);
  ctx.quadraticCurveTo(-86, 30, -104, 0);
  ctx.fill();
  ctx.fillStyle = '#5d7d80';
  ctx.fillRect(-104, -6, 208, 8);
  ctx.fillStyle = '#8a6a44';
  ctx.fillRect(-52, 4, 104, 7);
  ctx.strokeStyle = '#6e5136';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(20, 6);
  ctx.lineTo(96, -22);
  ctx.stroke();
  ctx.fillStyle = '#8a6a44';
  ctx.beginPath();
  ctx.ellipse(102, -25, 13, 5, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawScene(ctx, state, time) {
  paintSky(ctx, time);
  paintFarShore(ctx, time);
  paintRiver(ctx, time, state.flags.lanternLit);
  if (state.ferry > 0) {
    const t = state.ferry;
    const ease = 1 - Math.pow(1 - t, 2);
    drawFerry(ctx, 1150 - ease * 330, 352 + ease * 72, 0.42 + ease * 0.46, time);
  }
  paintRowboat(ctx, time);
  paintDock(ctx);
  paintReeds(ctx, state, time);
  paintSignpost(ctx);
  paintLantern(ctx, state, time);
  paintCrates(ctx, state);
  paintBarrel(ctx, state, time);
  paintToolbox(ctx, state);
  paintPlank(ctx, state, time);
  drawBram(ctx, BRAM.x, BRAM.y, 1.02, time, state.flags.gaveSpecs);
  // Fireflies over the planks, brighter as the dark comes down.
  for (const fly of FIREFLIES) {
    const fx = fly.x + Math.sin(time * 0.6 * fly.s + fly.p) * 26;
    const fy = fly.y + Math.cos(time * 0.8 * fly.s + fly.p * 2) * 14;
    const glow = Math.max(0, Math.sin(time * 1.4 + fly.p * 3));
    if (glow < 0.25) continue;
    ctx.fillStyle = `rgba(255, 232, 150, ${glow * 0.85})`;
    ctx.beginPath();
    ctx.arc(fx, fy, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 232, 150, ${glow * 0.18})`;
    ctx.beginPath();
    ctx.arc(fx, fy, 8, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Grain and vignette over the scene only, so the painted look holds together.
let grainCanvas = null;
export function drawAtmosphere(ctx, time) {
  if (!grainCanvas) {
    grainCanvas = document.createElement('canvas');
    grainCanvas.width = 320;
    grainCanvas.height = 180;
    const g = grainCanvas.getContext('2d');
    const img = g.createImageData(320, 180);
    const rnd = seeded(1357);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.floor(rnd() * 255);
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 14;
    }
    g.putImageData(img, 0, 0);
  }
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = 0.5;
  const ox = Math.floor((time * 13) % 320);
  for (let x = -ox; x < 1280; x += 320) {
    for (let y = 0; y < 628; y += 180) ctx.drawImage(grainCanvas, x, y);
  }
  ctx.restore();
  const vig = ctx.createRadialGradient(640, 330, 380, 640, 340, 860);
  vig.addColorStop(0, 'rgba(6, 12, 16, 0)');
  vig.addColorStop(1, 'rgba(6, 12, 16, 0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 1280, 628);
}
