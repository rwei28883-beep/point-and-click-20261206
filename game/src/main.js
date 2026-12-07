// main.js — the engine room: walking, clicking, talking, pockets, and the win.
// Painting lives in paint-*.js, plot in story.js, memory in state.js.

import { createState, ITEMS, VIEW, give, take, objective, hint } from './state.js';
import { HOTSPOTS, wrongUseLine } from './story.js';
import { drawScene, drawAtmosphere } from './paint-scene.js';
import { drawWren, rr } from './paint-people.js';
import { drawItemIcon } from './paint-items.js';
import { wakeAudio, setMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

let state = createState();
let lastFrame = performance.now();
let clock = 0;
let stepSide = 1;

const BUTTONS = [
  { id: 'hint', label: 'Hint (H)', rect: [1006, 14, 82, 34] },
  { id: 'sound', label: 'Sound (M)', rect: [1096, 14, 88, 34] },
  { id: 'restart', label: 'Restart (R)', rect: [1192, 14, 76, 34] },
];
const SLOT = { y: 640, size: 68, gap: 12, x0: 392, count: 6 };

// ---------- the api story.js talks through ----------
const api = {
  get state() { return state; },
  converse(lines, after) {
    for (const [speaker, text] of lines) state.queue.push({ speaker, text });
    if (after) state.afterQueue = after;
    if (!state.dialogue) nextLine();
  },
  giveItem(item) { give(state, item); },
  removeItem(item) { take(state, item); },
  toast(text) { state.toast = { text, until: clock + 3.4 }; },
  sound(name) { if (sfx[name]) sfx[name](); },
  beginWin() {
    if (state.flags.won || state.ferry > 0) return;
    sfx.bell();
    state.winStartedAt = clock;
  },
};

function nextLine() {
  const line = state.queue.shift();
  if (line) {
    state.dialogue = { ...line, shown: state.shot ? line.text.length : 0, choices: null };
    statusEl.textContent = `${line.speaker}: ${line.text}`;
    return;
  }
  state.dialogue = null;
  if (state.afterQueue) {
    const after = state.afterQueue;
    state.afterQueue = null;
    const choices = after();
    if (Array.isArray(choices) && choices.length) {
      state.dialogue = { speaker: 'Bram', text: 'Well? Ask, or fix. The fog is not getting thinner.', shown: 999, choices };
      statusEl.textContent = 'Choose what to say to Bram.';
    }
  }
}

function advanceDialogue() {
  const d = state.dialogue;
  if (!d || d.choices) return;
  if (d.shown < d.text.length) { d.shown = d.text.length; return; }
  sfx.blip();
  nextLine();
}

// ---------- interaction ----------
function hotspotAt(x, y) {
  for (let i = HOTSPOTS.length - 1; i >= 0; i--) {
    const [hx, hy, hw, hh] = HOTSPOTS[i].rect;
    if (x >= hx && x <= hx + hw && y >= hy && y <= hy + hh) return HOTSPOTS[i];
  }
  return null;
}

function slotAt(x, y) {
  for (let i = 0; i < SLOT.count; i++) {
    const sx = SLOT.x0 + i * (SLOT.size + SLOT.gap);
    if (x >= sx && x <= sx + SLOT.size && y >= SLOT.y && y <= SLOT.y + SLOT.size) return i;
  }
  return -1;
}

function inRect(x, y, [rx, ry, rw, rh]) {
  return x >= rx && x <= rx + rw && y >= ry && y <= ry + rh;
}

function walkTo(x, pending) {
  const w = state.wren;
  w.tx = Math.max(86, Math.min(1196, x));
  w.facing = w.tx >= w.x ? 1 : -1;
  w.walking = Math.abs(w.tx - w.x) > 4;
  state.pending = pending || null;
  if (!w.walking && state.pending) {
    const act = state.pending;
    state.pending = null;
    act();
  }
}

function useHotspot(hotspot) {
  const used = state.selected;
  walkTo(hotspot.walkX, () => {
    state.wren.facing = hotspot.marker[0] >= state.wren.x ? 1 : -1;
    const handled = hotspot.act(api, used);
    if (!handled && used) {
      sfx.deny();
      api.converse([['Wren', wrongUseLine(used, hotspot.id)]]);
    }
    if (used && handled) state.selected = null;
    statusEl.textContent = objective(state);
  });
}

function restart() {
  const muted = state.muted;
  state = createState();
  state.muted = muted;
  state.startedAt = clock;
  intro();
}

function intro() {
  api.converse([
    ['Wren', 'Dusk, fog coming down, and the signal lantern dark. The last ferry will never find us like this.'],
    ['Bram', 'Evening, apprentice. Come and hear the bad news properly.'],
  ]);
}

function pressButton(id) {
  if (id === 'hint') {
    state.toast = { text: hint(state), until: clock + 5.2 };
    sfx.blip();
  } else if (id === 'sound') {
    state.muted = !state.muted;
    setMuted(state.muted);
    state.toast = { text: state.muted ? 'Sound off' : 'Sound on', until: clock + 1.6 };
  } else if (id === 'restart') {
    restart();
  }
}

function canvasPoint(event) {
  const box = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - box.left) * (VIEW.w / box.width),
    y: (event.clientY - box.top) * (VIEW.h / box.height),
  };
}

canvas.addEventListener('pointermove', (event) => {
  const p = canvasPoint(event);
  state.mouse = p;
  state.hover = p.y < VIEW.sceneBottom ? hotspotAt(p.x, p.y) : null;
  const slot = slotAt(p.x, p.y);
  state.hoverItem = slot >= 0 ? (state.pockets[slot] || null) : null;
  canvas.style.cursor = (state.hover || state.hoverItem || BUTTONS.some((b) => inRect(p.x, p.y, b.rect))) ? 'pointer' : 'default';
});

canvas.addEventListener('pointerdown', (event) => {
  wakeAudio();
  const p = canvasPoint(event);
  state.clicks += 1;
  if (!state.startedAt) state.startedAt = clock;

  if (state.flags.won && inRect(p.x, p.y, [540, 452, 200, 52])) { restart(); return; }
  for (const b of BUTTONS) if (inRect(p.x, p.y, b.rect)) { pressButton(b.id); return; }

  const d = state.dialogue;
  if (d && d.choices) {
    const idx = choiceAt(p.x, p.y, d.choices.length);
    if (idx >= 0) {
      const choice = d.choices[idx];
      state.dialogue = null;
      sfx.blip();
      choice.run(api);
    }
    return;
  }
  if (d) { advanceDialogue(); return; }

  const slot = slotAt(p.x, p.y);
  if (slot >= 0) {
    const item = state.pockets[slot];
    if (item) {
      if (state.selected === item) {
        api.converse([['Wren', ITEMS[item].look]]);
        state.selected = null;
      } else {
        state.selected = item;
        sfx.blip();
        state.toast = { text: `${ITEMS[item].name} in hand — click where to use it`, until: clock + 2.6 };
      }
    }
    return;
  }
  if (p.y >= VIEW.sceneBottom) return;
  const hotspot = hotspotAt(p.x, p.y);
  if (hotspot) useHotspot(hotspot);
  else walkTo(p.x, null);
});

window.addEventListener('keydown', (event) => {
  wakeAudio();
  const key = event.key.toLowerCase();
  if (key === 'tab') {
    event.preventDefault();
    state.tabIndex = (state.tabIndex + (event.shiftKey ? HOTSPOTS.length - 1 : 1)) % HOTSPOTS.length;
    state.hover = HOTSPOTS[state.tabIndex];
    state.mouse = { x: state.hover.marker[0], y: state.hover.marker[1] - 26 };
    statusEl.textContent = state.hover.label;
  } else if (key === 'enter' || key === ' ') {
    event.preventDefault();
    if (state.dialogue && !state.dialogue.choices) advanceDialogue();
    else if (state.tabIndex >= 0) useHotspot(HOTSPOTS[state.tabIndex]);
  } else if (['1', '2', '3', '4'].includes(key) && state.dialogue?.choices) {
    const choice = state.dialogue.choices[Number(key) - 1];
    if (choice) { state.dialogue = null; choice.run(api); }
  } else if (key === 'arrowleft' || key === 'a') walkTo(state.wren.x - 150, null);
  else if (key === 'arrowright' || key === 'd') walkTo(state.wren.x + 150, null);
  else if (key === 'h') pressButton('hint');
  else if (key === 'm') pressButton('sound');
  else if (key === 'r') pressButton('restart');
  else if (key === 'escape') state.selected = null;
});

// ---------- update ----------
function update(dt) {
  const w = state.wren;
  if (w.walking) {
    const dir = Math.sign(w.tx - w.x);
    w.x += dir * 272 * dt;
    w.phase += dt * 11.5;
    const side = Math.sign(Math.sin(w.phase)) || 1;
    if (side !== stepSide) { stepSide = side; sfx.step(); }
    if ((dir > 0 && w.x >= w.tx) || (dir < 0 && w.x <= w.tx)) {
      w.x = w.tx;
      w.walking = false;
      if (state.pending) {
        const act = state.pending;
        state.pending = null;
        act();
      }
    }
  }
  const d = state.dialogue;
  if (d && !d.choices && d.shown < d.text.length) d.shown = Math.min(d.text.length, d.shown + dt * 58);
  if (state.winStartedAt && state.ferry < 1) {
    state.ferry = Math.min(1, (clock - state.winStartedAt) / 6.5);
    if (state.ferry >= 1 && !state.flags.won) {
      state.flags.won = true;
      state.winAt = clock;
      sfx.win();
      api.converse([
        ['Bram', 'Fenna, a fiddler, and the goat. All home, because my apprentice lit the way.'],
        ['Wren', 'Same time tomorrow, Bram?'],
        ['Bram', 'Aye. Bring matches.'],
      ]);
    }
  }
}

// ---------- drawing the interface ----------
function wrapText(text, maxWidth, font) {
  ctx.font = font;
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

function pill(x, y, text, font, fg, bg) {
  ctx.font = font;
  const w = ctx.measureText(text).width + 26;
  ctx.fillStyle = bg;
  rr(ctx, x - w / 2, y - 17, w, 34, 17);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240, 214, 160, 0.35)';
  ctx.lineWidth = 1.4;
  rr(ctx, x - w / 2, y - 17, w, 34, 17);
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
  ctx.textBaseline = 'alphabetic';
  return w;
}

function drawTopBar() {
  ctx.fillStyle = 'rgba(13, 24, 30, 0.72)';
  ctx.fillRect(0, 0, VIEW.w, 56);
  ctx.fillStyle = '#f2e2bc';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('MOSSLIGHT FERRY', 22, 36);
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillStyle = 'rgba(242, 226, 188, 0.72)';
  ctx.fillText('a point-and-click miniature', 236, 36);
  pill(660, 28, objective(state), '600 16px Georgia, serif', '#ffe9b0', 'rgba(24, 40, 46, 0.88)');
  for (const b of BUTTONS) {
    const [x, y, w, h] = b.rect;
    const hot = inRect(state.mouse.x, state.mouse.y, b.rect);
    ctx.fillStyle = hot ? 'rgba(64, 92, 96, 0.95)' : 'rgba(30, 48, 54, 0.9)';
    rr(ctx, x, y, w, h, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(240, 214, 160, 0.4)';
    ctx.lineWidth = 1.3;
    rr(ctx, x, y, w, h, 9);
    ctx.stroke();
    ctx.fillStyle = '#f2e2bc';
    ctx.font = '600 14.5px Georgia, serif';
    ctx.textAlign = 'center';
    const label = b.id === 'sound' && state.muted ? 'Muted (M)' : b.label;
    ctx.fillText(label, x + w / 2, y + 22);
  }
}

function drawHotspotHints(time) {
  for (const h of HOTSPOTS) {
    const [mx, my] = h.marker;
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.6 + mx * 0.02);
    const isHover = state.hover === h;
    ctx.fillStyle = `rgba(255, 220, 150, ${isHover ? 0.95 : 0.35 + pulse * 0.3})`;
    ctx.beginPath();
    ctx.arc(mx, my, isHover ? 5 : 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 220, 150, ${isHover ? 0.8 : 0.22 + pulse * 0.2})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(mx, my, (isHover ? 13 : 9) + pulse * 3, 0, Math.PI * 2);
    ctx.stroke();
    if (isHover) {
      const [hx, hy, hw, hh] = h.rect;
      ctx.strokeStyle = 'rgba(255, 233, 176, 0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 6]);
      rr(ctx, hx, hy, hw, hh, 14);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  // The verb line follows the cursor, so the game always says what a click will do.
  if (state.hover && !state.dialogue) {
    const verb = state.selected
      ? `Use ${ITEMS[state.selected].name} on ${state.hover.label}`
      : state.hover.id === 'bram' ? 'Talk to Bram the ferryman' : `Examine the ${state.hover.label}`;
    const x = Math.max(150, Math.min(1130, state.mouse.x));
    const y = Math.max(84, state.mouse.y - 34);
    pill(x, y, verb, '600 17px Georgia, serif', '#1d2b33', 'rgba(255, 233, 176, 0.94)');
  }
  if (state.forceLabels) {
    for (const id of state.forceLabels) {
      const h = HOTSPOTS.find((spot) => spot.id === id);
      if (h) pill(h.marker[0], h.marker[1] - 34, h.label, '600 16px Georgia, serif', '#ffe9b0', 'rgba(24, 40, 46, 0.88)');
    }
  }
}

function choiceRect(i, count) {
  // Choices stack upward from just above the dialogue panel, clear of Bram.
  return [238, 512 - (count - i) * 40, 552, 34];
}

function choiceAt(x, y, count) {
  for (let i = 0; i < count; i++) {
    if (inRect(x, y, choiceRect(i, count))) return i;
  }
  return -1;
}

function drawDialogue() {
  const d = state.dialogue;
  if (!d) return;
  if (d.choices) {
    d.choices.forEach((choice, i) => {
      const [cx, y, cw] = choiceRect(i, d.choices.length);
      const hot = inRect(state.mouse.x, state.mouse.y, choiceRect(i, d.choices.length));
      ctx.fillStyle = hot ? 'rgba(88, 64, 40, 0.97)' : 'rgba(30, 42, 48, 0.94)';
      rr(ctx, cx, y, cw, 34, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(240, 214, 160, 0.55)';
      ctx.lineWidth = 1.5;
      rr(ctx, cx, y, cw, 34, 10);
      ctx.stroke();
      ctx.fillStyle = '#ffe9b0';
      ctx.font = '600 17px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${i + 1}.  ${choice.label}`, cx + 24, y + 23);
    });
  }
  const visible = d.text.slice(0, Math.floor(d.shown));
  const lines = wrapText(visible, 900, '21px Georgia, serif').slice(0, 3);
  const panelH = 44 + lines.length * 27;
  const y = VIEW.sceneBottom - panelH - 10;
  ctx.fillStyle = 'rgba(16, 28, 34, 0.93)';
  rr(ctx, 150, y, 980, panelH, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240, 214, 160, 0.5)';
  ctx.lineWidth = 1.8;
  rr(ctx, 150, y, 980, panelH, 14);
  ctx.stroke();
  // Speaker name on a little brass tab.
  ctx.font = 'bold 17px Georgia, serif';
  const nameW = ctx.measureText(d.speaker).width + 30;
  ctx.fillStyle = d.speaker === 'Bram' ? '#a8503c' : '#2e7d7b';
  rr(ctx, 176, y - 15, nameW, 30, 9);
  ctx.fill();
  ctx.fillStyle = '#fff3d8';
  ctx.textAlign = 'center';
  ctx.fillText(d.speaker, 176 + nameW / 2, y + 6);
  ctx.fillStyle = '#f6ecd4';
  ctx.font = '21px Georgia, serif';
  ctx.textAlign = 'left';
  lines.forEach((line, i) => ctx.fillText(line, 190, y + 40 + i * 27));
  if (!d.choices && d.shown >= d.text.length) {
    const bob = Math.sin(clock * 4) * 3;
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath();
    ctx.moveTo(1086, y + panelH - 24 + bob);
    ctx.lineTo(1102, y + panelH - 24 + bob);
    ctx.lineTo(1094, y + panelH - 12 + bob);
    ctx.closePath();
    ctx.fill();
  }
}

function drawInventory() {
  const bar = ctx.createLinearGradient(0, VIEW.sceneBottom, 0, VIEW.h);
  bar.addColorStop(0, '#3a2c20');
  bar.addColorStop(1, '#241a12');
  ctx.fillStyle = bar;
  ctx.fillRect(0, VIEW.sceneBottom, VIEW.w, VIEW.h - VIEW.sceneBottom);
  ctx.fillStyle = 'rgba(240, 214, 160, 0.28)';
  ctx.fillRect(0, VIEW.sceneBottom, VIEW.w, 2);
  ctx.fillStyle = '#e8d5a8';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('POCKETS', 26, 656);
  ctx.font = 'italic 14.5px Georgia, serif';
  ctx.fillStyle = 'rgba(232, 213, 168, 0.78)';
  const note = state.selected
    ? `${ITEMS[state.selected].name} in hand`
    : state.hoverItem ? ITEMS[state.hoverItem].name : 'click an object, then a hotspot';
  wrapText(note, 300, 'italic 14.5px Georgia, serif').slice(0, 2)
    .forEach((line, i) => ctx.fillText(line, 26, 682 + i * 19));
  ctx.textAlign = 'right';
  ctx.fillText('Tab: hotspots · Enter: use', 1254, 656);
  ctx.fillText('H: hint · M: sound · R: restart', 1254, 682);

  for (let i = 0; i < SLOT.count; i++) {
    const x = SLOT.x0 + i * (SLOT.size + SLOT.gap);
    const item = state.pockets[i];
    const isSel = item && state.selected === item;
    const isHot = item && state.hoverItem === item;
    ctx.fillStyle = isSel ? '#5d4a2c' : '#31424c';
    rr(ctx, x, SLOT.y, SLOT.size, SLOT.size, 11);
    ctx.fill();
    ctx.strokeStyle = isSel ? '#ffd98a' : isHot ? 'rgba(255, 233, 176, 0.8)' : 'rgba(240, 214, 160, 0.3)';
    ctx.lineWidth = isSel ? 3 : 1.6;
    rr(ctx, x, SLOT.y, SLOT.size, SLOT.size, 11);
    ctx.stroke();
    if (item) {
      drawItemIcon(ctx, item, x + SLOT.size / 2, SLOT.y + SLOT.size / 2 + 2, 0.92);
    } else {
      ctx.fillStyle = 'rgba(240, 214, 160, 0.16)';
      ctx.beginPath();
      ctx.arc(x + SLOT.size / 2, SLOT.y + SLOT.size / 2, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawToast() {
  if (!state.toast || clock > state.toast.until) return;
  const lines = wrapText(state.toast.text, 760, '600 18px Georgia, serif');
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 44;
  const h = lines.length * 25 + 20;
  ctx.fillStyle = 'rgba(24, 40, 46, 0.93)';
  rr(ctx, 640 - w / 2, 72, w, h, 13);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 217, 138, 0.6)';
  ctx.lineWidth = 1.6;
  rr(ctx, 640 - w / 2, 72, w, h, 13);
  ctx.stroke();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '600 18px Georgia, serif';
  ctx.textAlign = 'center';
  lines.forEach((line, i) => ctx.fillText(line, 640, 72 + 32 + i * 25));
}

function drawWinCard() {
  if (!state.flags.won || state.dialogue) return;
  ctx.fillStyle = 'rgba(10, 18, 24, 0.45)';
  ctx.fillRect(0, 56, VIEW.w, VIEW.sceneBottom - 56);
  ctx.fillStyle = 'rgba(22, 36, 42, 0.96)';
  rr(ctx, 390, 196, 500, 316, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 217, 138, 0.7)';
  ctx.lineWidth = 2;
  rr(ctx, 390, 196, 500, 316, 18);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 38px Georgia, serif';
  ctx.fillText('The last ferry is home.', 640, 268);
  ctx.fillStyle = '#f6ecd4';
  ctx.font = '19px Georgia, serif';
  const mins = Math.floor((state.winAt - state.startedAt) / 60);
  const secs = Math.floor((state.winAt - state.startedAt) % 60);
  wrapText('Fenna, a fiddler, and one exact-change goat — all guided in by the light you lit.', 420, '19px Georgia, serif')
    .forEach((line, i) => ctx.fillText(line, 640, 312 + i * 27));
  ctx.font = '600 17px Georgia, serif';
  ctx.fillStyle = 'rgba(246, 236, 212, 0.85)';
  ctx.fillText(`Evening saved in ${mins}:${String(secs).padStart(2, '0')} · ${state.clicks} clicks`, 640, 408);
  const hot = inRect(state.mouse.x, state.mouse.y, [540, 452, 200, 52]);
  ctx.fillStyle = hot ? '#2e7d7b' : '#256664';
  rr(ctx, 540, 452, 200, 52, 12);
  ctx.fill();
  ctx.fillStyle = '#fff3d8';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText('Play again', 640, 485);
}

function draw(time) {
  drawScene(ctx, state, time);
  const w = state.wren;
  drawWren(ctx, w.x, w.y, 1.0, w.facing, w.phase, w.walking, time);
  drawAtmosphere(ctx, time);
  drawHotspotHints(time);
  drawTopBar();
  drawInventory();
  drawDialogue();
  drawToast();
  drawWinCard();
  // A small brass ring rides the cursor inside the scene, so aim is never a guess.
  if (state.mouse.y < VIEW.sceneBottom && state.mouse.y > 56) {
    ctx.strokeStyle = 'rgba(255, 233, 176, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(state.mouse.x, state.mouse.y, state.hover ? 11 : 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 233, 176, 0.9)';
    ctx.beginPath();
    ctx.arc(state.mouse.x, state.mouse.y, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  if (state.frozenTime === null) {
    clock += dt;
    update(dt);
  }
  draw(state.frozenTime === null ? clock : state.frozenTime);
  requestAnimationFrame(frame);
}

// ---------- screenshot staging: ?shot=cover|talk|use|win freezes a real game state ----------
function stageShot(name) {
  state.shot = name;
  state.frozenTime = 12.4;
  clock = 12.4;
  const f = state.flags;
  f.metBram = true;
  f.askedLantern = true;
  if (name === 'cover') {
    f.tookFlask = true; f.tookKey = true; f.boxOpen = true; f.tookWrench = true;
    f.tapFree = true; f.flaskFull = true;
    state.pockets = ['fullFlask', 'wrench'];
    state.wren.x = 478; state.wren.facing = 1;
    state.forceLabels = ['lantern', 'barrel', 'bram'];
    state.hover = HOTSPOTS[0];
    state.mouse = { x: 252, y: 252 };
    api.converse([['Bram', 'Oil in hand, fog coming down. Light that lantern, Wren, and Fenna finds her way home.']]);
  } else if (name === 'talk') {
    f.tookFlask = true; f.tookKey = true;
    state.pockets = ['flask', 'key'];
    state.wren.x = 872; state.wren.facing = 1;
    state.mouse = { x: 1008, y: 430 };
    const bram = HOTSPOTS.find((h) => h.id === 'bram');
    bram.act(api, null);
    // Walk the conversation to the choice menu for the shot.
    while (state.dialogue && !state.dialogue.choices) nextLine();
  } else if (name === 'use') {
    f.tookFlask = true; f.tookKey = true; f.boxOpen = true; f.tookWrench = true;
    f.tapFree = true; f.foundSpecs = true; f.gaveSpecs = true; f.gotMatches = true;
    f.lanternOiled = true;
    state.pockets = ['flask', 'matches'];
    state.selected = 'matches';
    state.wren.x = 356; state.wren.facing = -1;
    state.hover = HOTSPOTS[0];
    state.mouse = { x: 252, y: 252 };
    api.converse([['Wren', 'Oil\u2019s in, Bram\u2019s matches are dry. One strike and the fog loses.']]);
  } else if (name === 'win') {
    f.tookFlask = true; f.gaveSpecs = true; f.gotMatches = true;
    f.lanternOiled = true; f.lanternLit = true;
    state.pockets = ['flask', 'matches'];
    state.ferry = 0.93;
    state.wren.x = 560; state.wren.facing = 1;
    state.mouse = { x: 820, y: 420 };
    api.converse([['Bram', 'There she is! Fenna, a fiddler, and the goat \u2014 all coming home by your light.']]);
  }
}

const shotName = new URLSearchParams(location.search).get('shot');
if (shotName) stageShot(shotName);
else intro();
statusEl.textContent = objective(state);
requestAnimationFrame(frame);
