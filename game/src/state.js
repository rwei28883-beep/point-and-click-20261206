// state.js — everything the story remembers: flags, pockets, and where Wren stands.

export const VIEW = { w: 1280, h: 720, sceneBottom: 628, dockY: 566 };

export const ITEMS = {
  flask:     { name: 'oil flask',       look: 'A dented tin flask. It sloshes faintly — mostly air and optimism.' },
  fullFlask: { name: 'flask of lamp oil', look: 'Full of amber lamp oil. It smells of pine resin and patience.' },
  key:       { name: 'brass key',       look: 'A small brass key, still warm from hiding under the plank.' },
  wrench:    { name: 'wrench',          look: 'Bram\u2019s good wrench. Heavy enough to argue with any tap.' },
  spectacles:{ name: 'Bram\u2019s spectacles', look: 'Round spectacles, one lens freckled with river mist.' },
  matches:   { name: 'tin of matches',  look: 'Bram\u2019s match tin. Dry, rattling, and smug about it.' },
};

export function createState() {
  return {
    flags: {
      metBram: false, askedLantern: false, askedFerry: false,
      tookFlask: false, tookKey: false, boxOpen: false, tookWrench: false,
      tapFree: false, flaskFull: false, foundSpecs: false, gaveSpecs: false,
      gotMatches: false, lanternOiled: false, lanternLit: false, won: false,
      reedSearches: 0, bramChats: 0,
    },
    pockets: [],          // item ids, in the order Wren picked them up
    selected: null,       // item id currently in hand, or null
    wren: { x: 470, y: VIEW.dockY, tx: 470, facing: 1, walking: false, phase: 0 },
    pending: null,        // hotspot action waiting for Wren to arrive
    dialogue: null,       // { speaker, text, shown, choices } while a line is up
    queue: [],            // lines waiting their turn
    hover: null,          // hotspot under the cursor
    hoverItem: null,      // inventory slot under the cursor
    mouse: { x: -99, y: -99 },
    tabIndex: -1,         // keyboard hotspot cursor
    clicks: 0,
    startedAt: 0,
    winAt: 0,
    muted: false,
    hintUntil: 0,
    toast: null,          // { text, until } small floating note
    ferry: 0,             // 0 = far shore, 1 = docked (win sequence)
    shot: null,           // screenshot staging mode, set from the query string
    frozenTime: null,
  };
}

export function has(state, item) {
  return state.pockets.includes(item);
}

export function give(state, item) {
  if (!has(state, item)) state.pockets.push(item);
}

export function take(state, item) {
  state.pockets = state.pockets.filter((id) => id !== item);
  if (state.selected === item) state.selected = null;
}

// The one-line objective at the top of the scene, always the next story beat.
export function objective(state) {
  const f = state.flags;
  if (f.won) return 'The ferry is home. Mosslight keeps its light.';
  if (f.lanternLit) return 'Watch the far shore\u2026';
  if (f.lanternOiled) return f.gotMatches ? 'Light the lantern with the matches.' : 'The lantern is oiled. It still needs a flame.';
  if (f.flaskFull) return 'Pour the lamp oil into the signal lantern.';
  if (f.tapFree) return 'Fill the flask at the oil barrel.';
  if (has(state, 'wrench')) return 'Use the wrench on the barrel\u2019s stuck tap.';
  if (f.boxOpen) return 'Take the wrench from the toolbox.';
  if (has(state, 'key')) return 'Unlock the red toolbox with the brass key.';
  if (f.tookFlask) return 'The barrel tap is stuck. Find a tool \u2014 or a key.';
  if (f.metBram) return 'Find something to carry lamp oil in.';
  return 'Talk to Bram, the ferryman.';
}

// A nudge that names the exact next click, for the H key and the Hint button.
export function hint(state) {
  const f = state.flags;
  if (f.won) return 'You did it. Press R to play the evening again.';
  if (f.lanternOiled && !f.gotMatches) return 'Bram keeps matches. He might trade for his spectacles \u2014 try the reeds.';
  if (f.lanternOiled) return 'Select the tin of matches, then click the signal lantern.';
  if (f.flaskFull) return 'Select the flask of lamp oil, then click the signal lantern.';
  if (f.tapFree) return 'Click the oil barrel and Wren will fill the flask.';
  if (has(state, 'wrench')) return 'Select the wrench in your pockets, then click the oil barrel.';
  if (f.boxOpen) return 'Click the open toolbox to take the wrench.';
  if (has(state, 'key')) return 'Select the brass key in your pockets, then click the red toolbox.';
  if (f.tookFlask) return 'Something glints under the loose plank by the crates.';
  if (f.metBram) return 'The crate by the signpost holds an oil flask.';
  return 'Click Bram. Ferrymen explain things, eventually.';
}
