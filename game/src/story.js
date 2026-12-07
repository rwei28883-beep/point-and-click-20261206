// story.js — the evening's plot: eight hotspots, one stuck tap, one lost pair of
// spectacles, and a ferryman who remembers exactly what you have done for him.

import { has } from './state.js';

const WREN = 'Wren';
const BRAM = 'Bram';

function bramMenu(api) {
  const f = api.state.flags;
  const choices = [
    {
      label: 'About the lantern\u2026',
      run(a) {
        if (!f.askedLantern) {
          f.askedLantern = true;
          a.converse([
            [BRAM, 'Dry as a sermon. No oil, no light, and the fog coming down like a curtain.'],
            [BRAM, 'The last ferry steers by that lamp, Wren. Light it before dark and we\u2019re heroes. Fail, and we\u2019re a cautionary tale.'],
            [WREN, 'Oil, then. Where do we keep it?'],
            [BRAM, 'Barrel by the crates. Tap\u2019s stuck, mind \u2014 everything here is stuck, including me.'],
          ], () => bramMenu(a));
        } else if (f.lanternLit) {
          a.converse([[BRAM, 'Look at that glow. Forty years I\u2019ve lit that lamp, and tonight you did it. I\u2019ll allow it.']], () => bramMenu(a));
        } else if (f.lanternOiled) {
          a.converse([[BRAM, f.gotMatches ? 'Oil\u2019s in, matches in your pocket. Strike one, apprentice.' : 'Oil\u2019s in. Now it wants a flame, and my matches want my spectacles back first. Fair trade.']], () => bramMenu(a));
        } else if (f.flaskFull) {
          a.converse([[BRAM, 'That flask is full and the lantern is thirsty. Introduce them.']], () => bramMenu(a));
        } else {
          a.converse([[BRAM, 'Barrel, flask, lantern. In that order, unless you fancy wearing the oil.']], () => bramMenu(a));
        }
      },
    },
    {
      label: 'Who is on the last ferry?',
      run(a) {
        if (!f.askedFerry) {
          f.askedFerry = true;
          a.converse([
            [BRAM, 'Old Fenna, coming home from market with more plums than sense. And a fiddler. And somebody\u2019s goat, probably.'],
            [WREN, 'A goat?'],
            [BRAM, 'There\u2019s always a goat, Wren. That\u2019s the first rule of ferries.'],
          ], () => bramMenu(a));
        } else {
          a.converse([[BRAM, 'Fenna, a fiddler, and the goat. The goat pays exact change, I\u2019ll give it that.']], () => bramMenu(a));
        }
      },
    },
  ];
  if (!f.gaveSpecs) {
    choices.push({
      label: has(api.state, 'spectacles') ? 'I found your spectacles.' : 'Lost something?',
      run(a) {
        if (has(a.state, 'spectacles')) return giveSpectacles(a, true);
        a.converse([
          [BRAM, 'My spectacles. Dropped them somewhere green, I expect. The reeds have been looking smug all afternoon.'],
          [WREN, 'And if I find them?'],
          [BRAM, 'Then my match tin is yours. A ferryman pays his debts, even to apprentices.'],
        ], () => bramMenu(a));
      },
    });
  }
  choices.push({
    label: 'Back to work.',
    run(a) {
      a.converse([[BRAM, f.lanternLit ? 'Aye. Watch her come in.' : 'Aye. The fog won\u2019t wait, and neither will Fenna.']]);
    },
  });
  return choices;
}

function giveSpectacles(api, fromMenu) {
  const f = api.state.flags;
  api.removeItem('spectacles');
  f.gaveSpecs = true;
  f.gotMatches = true;
  api.giveItem('matches');
  api.sound('pickup');
  const lines = [
    [WREN, 'One pair of spectacles, rescued from the reeds.'],
    [BRAM, 'Ha! The world has edges again. You\u2019re a credit to the dock, Wren.'],
    [BRAM, 'Here \u2014 my match tin. Dry as I promised. Now go and argue with that lantern.'],
  ];
  if (fromMenu) api.converse(lines, () => bramMenu(api));
  else api.converse(lines);
  return true;
}

export const HOTSPOTS = [
  {
    id: 'lantern', label: 'signal lantern', rect: [196, 168, 112, 168], walkX: 330, marker: [252, 196],
    act(api, used) {
      const f = api.state.flags;
      if (used === 'fullFlask') {
        if (f.lanternOiled) { api.converse([[WREN, 'It\u2019s already full. Any more and it\u2019s soup.']]); return true; }
        api.removeItem('fullFlask');
        api.giveItem('flask');
        f.lanternOiled = true;
        f.flaskFull = false;
        api.sound('pour');
        api.converse([
          [WREN, 'In you go. Amber, piney, and exactly enough.'],
          [BRAM, 'That\u2019s the smell of a job half done. Now it wants a flame.'],
        ]);
        return true;
      }
      if (used === 'matches') {
        if (f.lanternLit) { api.converse([[WREN, 'Already lit. I\u2019m good, but not twice-good.']]); return true; }
        if (!f.lanternOiled) {
          api.sound('deny');
          api.converse([[WREN, 'A dry wick and a match is just a small, sad firework. Oil first.']]);
          return true;
        }
        f.lanternLit = true;
        api.sound('match');
        api.converse([
          [WREN, 'Come on\u2026 come on\u2026'],
          [BRAM, 'There she is! Mosslight, shining like she means it!'],
        ], () => api.beginWin());
        return true;
      }
      if (used) return false;
      if (f.lanternLit) api.converse([[WREN, 'Steady and bright. The fog can knock all it likes.']]);
      else if (f.lanternOiled) api.converse([[WREN, 'Oiled and ready. It just needs a flame \u2014 Bram\u2019s matches, if I can earn them.']]);
      else api.converse([[WREN, 'The signal lantern. Cold glass, dry wick, and the whole evening riding on it.']]);
      return true;
    },
  },
  {
    id: 'bram', label: 'Bram the ferryman', rect: [922, 356, 176, 240], walkX: 884, marker: [1008, 392],
    act(api, used) {
      const f = api.state.flags;
      if (used === 'spectacles') return giveSpectacles(api, false);
      if (used) return false;
      f.bramChats += 1;
      if (!f.metBram) {
        f.metBram = true;
        api.converse([
          [BRAM, 'Evening, Wren. Mind you don\u2019t fall in \u2014 I\u2019ve only the one apprentice.'],
          [WREN, 'The lantern\u2019s dark, Bram. Isn\u2019t the last ferry due?'],
          [BRAM, 'Due, yes. Able to find us in this fog without that lamp? Less yes. Ask me things, then fix it.'],
        ], () => bramMenu(api));
      } else if (f.lanternLit) {
        api.converse([[BRAM, 'You lit her, apprentice. Sit a moment and watch Fenna come home.']], () => bramMenu(api));
      } else if (f.gaveSpecs) {
        api.converse([[BRAM, 'Spectacles on, matches yours, lantern still dark. One of those is your department.']], () => bramMenu(api));
      } else if (f.bramChats > 2) {
        api.converse([[BRAM, 'Still me. Still stuck to this stool. The lantern, however, is movable in spirit.']], () => bramMenu(api));
      } else {
        api.converse([[BRAM, 'Ask away. I\u2019m a fountain of local knowledge and tea.']], () => bramMenu(api));
      }
      return true;
    },
  },
  {
    id: 'barrel', label: 'oil barrel', rect: [562, 448, 140, 150], walkX: 560, marker: [640, 478],
    act(api, used) {
      const f = api.state.flags;
      if (used === 'wrench') {
        if (f.tapFree) { api.converse([[WREN, 'The tap turns freely now. The wrench has done its arguing.']]); return true; }
        f.tapFree = true;
        api.sound('squeak');
        setTimeout(() => api.sound('clank'), 240);
        api.converse([
          [WREN, 'Lefty-loosey, you rusty old\u2026 there!'],
          [BRAM, 'Heard that from here. My good wrench, earning its keep.'],
        ]);
        return true;
      }
      if (used === 'flask' || used === 'fullFlask') {
        if (!f.tapFree) {
          api.sound('deny');
          api.converse([[WREN, 'The tap won\u2019t budge a hair. I need a tool with opinions.']]);
          return true;
        }
        if (f.flaskFull) { api.converse([[WREN, 'Full to the cork already.']]); return true; }
        return fillFlask(api);
      }
      if (used) return false;
      if (!has(api.state, 'flask') && !has(api.state, 'fullFlask')) {
        api.converse([[WREN, 'A whole barrel of lamp oil and nothing to carry it in. Typical evening.']]);
      } else if (!f.tapFree) {
        api.converse([[WREN, 'The tap is rusted shut. Bram\u2019s toolbox probably holds the answer \u2014 locked, naturally.']]);
      } else if (f.flaskFull) {
        api.converse([[WREN, 'Oil secured. The lantern is next.']]);
      } else {
        return fillFlask(api);
      }
      return true;
    },
  },
  {
    id: 'crates', label: 'supply crates', rect: [344, 396, 208, 202], walkX: 470, marker: [424, 424],
    act(api, used) {
      if (used) return false;
      const f = api.state.flags;
      if (!f.tookFlask) {
        f.tookFlask = true;
        api.giveItem('flask');
        api.sound('pickup');
        api.toast('Took the oil flask');
        api.converse([[WREN, 'An oil flask, empty but willing. One problem at a time.']]);
      } else {
        api.converse([[WREN, 'Rope, tar, three kinds of nail. No second flask, sadly.']]);
      }
      return true;
    },
  },
  {
    id: 'plank', label: 'loose plank', rect: [416, 572, 196, 52], walkX: 512, marker: [452, 596],
    act(api, used) {
      if (used) return false;
      const f = api.state.flags;
      if (!f.tookKey) {
        f.tookKey = true;
        api.giveItem('key');
        api.sound('unlock');
        api.toast('Found a brass key');
        api.converse([
          [WREN, 'Hello. A brass key, hiding under the plank like it pays rent.'],
          [BRAM, 'That\u2019s where that went! Toolbox key. I\u2019ve been sitting on that secret all week.'],
        ]);
      } else {
        api.converse([[WREN, 'Just splinters and one very smug nail now.']]);
      }
      return true;
    },
  },
  {
    id: 'toolbox', label: 'red toolbox', rect: [712, 500, 156, 100], walkX: 716, marker: [788, 534],
    act(api, used) {
      const f = api.state.flags;
      if (used === 'key') {
        if (f.boxOpen) { api.converse([[WREN, 'Already open. The key can retire.']]); return true; }
        f.boxOpen = true;
        api.sound('unlock');
        api.converse([[WREN, 'Click. Bram\u2019s whole kingdom: one wrench, two screws, and a sandwich of unknown age.']]);
        return true;
      }
      if (used) return false;
      if (!f.boxOpen) {
        api.sound('clank');
        api.converse([[WREN, 'Locked. Padlock, red paint, and absolutely no intention of helping.']]);
      } else if (!f.tookWrench) {
        f.tookWrench = true;
        api.giveItem('wrench');
        api.sound('pickup');
        api.toast('Took the wrench');
        api.converse([[WREN, 'The good wrench. Heavy enough to argue with any tap.']]);
      } else {
        api.converse([[WREN, 'I am leaving the sandwich. Some mysteries are load-bearing.']]);
      }
      return true;
    },
  },
  {
    id: 'reeds', label: 'river reeds', rect: [1118, 356, 162, 256], walkX: 1108, marker: [1199, 540],
    act(api, used) {
      if (used) return false;
      const f = api.state.flags;
      f.reedSearches += 1;
      api.sound('rustle');
      if (!f.foundSpecs) {
        f.foundSpecs = true;
        api.giveItem('spectacles');
        api.toast('Found Bram\u2019s spectacles');
        api.converse([
          [WREN, 'Cold water, colder mud, and\u2026 spectacles! Round, brass, one lens misted.'],
          [BRAM, 'Is that\u2014? Wren, you beautiful magpie, bring those here.'],
        ]);
      } else if (f.reedSearches === 2) {
        api.converse([[WREN, 'A frog. We have agreed to never speak of this.']]);
      } else {
        api.converse([[WREN, 'The reeds have given up their one secret. The frog remains at large.']]);
      }
      return true;
    },
  },
  {
    id: 'signpost', label: 'ferry signpost', rect: [36, 366, 170, 228], walkX: 196, marker: [123, 404],
    act(api, used) {
      if (used) return false;
      api.converse([
        [WREN, '\u201CMoss Light Ferry. Mind the fog.\u201D'],
        [BRAM, 'Carved that myself. The fog has ignored it for forty years.'],
      ]);
      return true;
    },
  },
];

function fillFlask(api) {
  const f = api.state.flags;
  api.removeItem('flask');
  api.giveItem('fullFlask');
  f.flaskFull = true;
  api.sound('pour');
  api.toast('Filled the flask with lamp oil');
  api.converse([[WREN, 'Amber gold. Careful now \u2014 the lantern is thirsty and I am clumsy.']]);
  return true;
}

// What Wren says when an object meets the wrong hotspot: specific, never a shrug.
export function wrongUseLine(item, hotspotId) {
  const lines = {
    'key:lantern': 'The lantern has no keyhole. I checked twice, out of optimism.',
    'key:barrel': 'Unlocking the barrel with a key is how we get an oil fountain.',
    'key:bram': 'Bram is not locked. He is merely seated with conviction.',
    'wrench:lantern': 'I am not hitting the lantern. It has had a hard enough evening.',
    'wrench:bram': 'Bram does not need tightening. He is at factory settings.',
    'wrench:toolbox': 'The padlock laughs at wrenches. It fears only keys.',
    'matches:barrel': 'Matches plus a barrel of oil equals a very short story.',
    'matches:reeds': 'The reeds are damp, the frog is innocent, and no.',
    'flask:lantern': 'An empty flask helps the lantern exactly none.',
    'spectacles:lantern': 'The lantern can see fine. It is the ferry that needs help.',
    'spectacles:reeds': 'Back into the reeds? They just got out. Cruel.',
  };
  return lines[`${item}:${hotspotId}`] || 'That combination solves nothing, but it was worth a try.';
}
