// paint-items.js — pocket objects as little painted icons, each drawn around (0, 0)
// inside a 64px slot, plus the same drawings reused small in the scene.

import { rr } from './paint-people.js';

export function drawItemIcon(ctx, item, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const painter = ICONS[item];
  if (painter) painter(ctx);
  ctx.restore();
}

function flaskBody(ctx, fillLevel) {
  const tin = ctx.createLinearGradient(-16, 0, 16, 0);
  tin.addColorStop(0, '#7d8b91');
  tin.addColorStop(0.45, '#c3ced2');
  tin.addColorStop(1, '#6b7a80');
  ctx.fillStyle = tin;
  rr(ctx, -15, -8, 30, 34, 7);
  ctx.fill();
  if (fillLevel > 0) {
    ctx.save();
    rr(ctx, -15, -8, 30, 34, 7);
    ctx.clip();
    ctx.fillStyle = '#e8a33c';
    ctx.fillRect(-15, 26 - 30 * fillLevel, 30, 32);
    ctx.fillStyle = 'rgba(255, 224, 150, 0.8)';
    ctx.fillRect(-15, 26 - 30 * fillLevel, 30, 3);
    ctx.restore();
  }
  ctx.fillStyle = '#5d6b71';
  rr(ctx, -7, -18, 14, 11, 2);
  ctx.fill();
  ctx.fillStyle = '#8a5f36';
  rr(ctx, -8, -24, 16, 8, 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(40, 52, 58, 0.55)';
  ctx.lineWidth = 2;
  rr(ctx, -15, -8, 30, 34, 7);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-15, 6);
  ctx.lineTo(15, 6);
  ctx.stroke();
}

const ICONS = {
  flask(ctx) { flaskBody(ctx, 0.12); },
  fullFlask(ctx) { flaskBody(ctx, 0.92); },

  key(ctx) {
    ctx.strokeStyle = '#c9973f';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(-13, -12, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, -5);
    ctx.lineTo(17, 18);
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(9, 10);
    ctx.lineTo(19, 4);
    ctx.moveTo(15, 16);
    ctx.lineTo(25, 11);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 230, 170, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-16, -15, 7, Math.PI * 0.8, Math.PI * 1.5);
    ctx.stroke();
  },

  wrench(ctx) {
    ctx.save();
    ctx.rotate(-0.7);
    ctx.fillStyle = '#9fb0b7';
    rr(ctx, -6, -6, 12, 36, 5);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -14, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#31424c'; // the jaw notch, cut to the slot colour behind it
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(14, -26);
    ctx.lineTo(15, -8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    rr(ctx, -4, -4, 3.4, 30, 2);
    ctx.fill();
    ctx.restore();
  },

  spectacles(ctx) {
    ctx.strokeStyle = '#c9973f';
    ctx.lineWidth = 3.4;
    for (const cx of [-15, 15]) {
      ctx.beginPath();
      ctx.arc(cx, 2, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(190, 225, 235, 0.28)';
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(-2, -2);
    ctx.quadraticCurveTo(0, -7, 2, -2);
    ctx.moveTo(-28, -2);
    ctx.lineTo(-33, -14);
    ctx.moveTo(28, -2);
    ctx.lineTo(33, -14);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-21, 8);
    ctx.lineTo(-11, -4);
    ctx.moveTo(9, 8);
    ctx.lineTo(19, -4);
    ctx.stroke();
  },

  matches(ctx) {
    ctx.fillStyle = '#a8503c';
    rr(ctx, -24, -14, 48, 32, 5);
    ctx.fill();
    ctx.fillStyle = '#e6d3ae';
    rr(ctx, -24, -14, 48, 12, 5);
    ctx.fill();
    ctx.fillStyle = '#7e3a2c';
    ctx.font = 'bold 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('MATCHES', 0, -4);
    // Three matchsticks leaning out of the tin, one already struck to a flame.
    for (const [mx, tilt] of [[-12, -0.24], [0, 0.05], [12, 0.28]]) {
      ctx.save();
      ctx.translate(mx, -14);
      ctx.rotate(tilt);
      ctx.fillStyle = '#e8cf9e';
      ctx.fillRect(-2, -20, 4, 20);
      ctx.fillStyle = '#8c3b2e';
      ctx.beginPath();
      ctx.ellipse(0, -22, 3.6, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    const flame = ctx.createRadialGradient(1, -44, 1, 1, -40, 15);
    flame.addColorStop(0, 'rgba(255, 240, 190, 1)');
    flame.addColorStop(0.45, 'rgba(255, 176, 66, 0.9)');
    flame.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.ellipse(1, -40, 8, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  },
};
