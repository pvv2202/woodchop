// The viking. All art is inline SVG so it scales crisply on any screen.
//
// States:
//   work  – outside, standing with his axe (tasks to do)
//   idle  – outside, sitting on the chopping block (new day, nothing planned yet)
//   fire  – inside, relaxing by a lit fire (everything done; click the fire)
//   rest  – inside, no fire (you said "no tasks today")

const C = {
  skin: '#f1c9a5', beard: '#d4772c', beardD: '#b35d1c', tunic: '#9c3b2e', tunicD: '#7a2c22',
  pants: '#5d4b3a', boot: '#3b2a1e', steel: '#b4bbc2', steelD: '#7b838b', handle: '#6b4423',
  bark: '#8a5a33', barkD: '#6e3f1c', wood: '#e0b47a', woodD: '#c98b4e',
};

const reduceMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function tween(ms, fn, ease = (t) => t) {
  if (reduceMotion) ms = Math.min(ms, 30);
  return new Promise((resolve) => {
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / ms);
      fn(ease(t));
      if (t < 1) requestAnimationFrame(step); else resolve();
    };
    requestAnimationFrame(step);
  });
}
const wait = (ms) => new Promise((r) => setTimeout(r, reduceMotion ? 0 : ms));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeIn = (t) => t * t * t;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a, b, t) => a + (b - a) * t;

// ─────────────────────────── Parts ───────────────────────────
function head() {
  return `
  <g class="v-head" id="head">
    <circle cx="0" cy="0" r="12" fill="${C.skin}"/>
    <circle cx="-12" cy="2" r="3" fill="${C.skin}"/>
    <path d="M-12 1 Q-14 21 0 27 Q14 21 12 1 Q6 8 0 7 Q-6 8 -12 1Z" fill="${C.beard}"/>
    <path d="M-3 20 L0 30 L3 20Z" fill="${C.beardD}"/>
    <path d="M-7 5.5 Q0 2 7 5.5 Q3 8 0 6.5 Q-3 8 -7 5.5Z" fill="${C.beardD}"/>
    <circle class="v-eye" cx="-4.5" cy="0.5" r="1.5" fill="#2a1d14"/>
    <circle class="v-eye" cx="4.5" cy="0.5" r="1.5" fill="#2a1d14"/>
    <path d="M-14 -2 A14 14 0 0 1 14 -2Z" fill="${C.steel}"/>
    <path d="M-9 -9 A10 10 0 0 1 -2 -13" stroke="#e3e7ea" stroke-width="2" fill="none" stroke-linecap="round"/>
    <rect x="-14.5" y="-5" width="29" height="4" rx="1.5" fill="${C.steelD}"/>
    <rect x="-1.3" y="-4" width="2.6" height="7.5" rx="1" fill="${C.steelD}"/>
    <path d="M-13 -7 Q-22 -10 -24 -22 Q-18 -14 -12 -12Z" fill="#efe4cc" stroke="#cbb894" stroke-width="0.8"/>
    <path d="M13 -7 Q22 -10 24 -22 Q18 -14 12 -12Z" fill="#efe4cc" stroke="#cbb894" stroke-width="0.8"/>
  </g>`;
}

function axe() {
  // Drawn pointing "down" from the shoulder; the blade faces local +x.
  return `
    <line x1="0" y1="0" x2="0" y2="22" stroke="${C.tunicD}" stroke-width="8" stroke-linecap="round"/>
    <line x1="0" y1="14" x2="0" y2="62" stroke="${C.handle}" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M1 50 L11 45 Q16 55 11 65 L1 60Z" fill="${C.steel}" stroke="${C.steelD}" stroke-width="1"/>
    <path d="M11.5 46 Q15.5 55 11.5 64" stroke="#eef1f3" stroke-width="1.4" fill="none"/>
    <circle cx="0" cy="25" r="4.3" fill="${C.skin}"/>`;
}

function vikingStanding(x, y) {
  return `
  <g transform="translate(${x},${y})" class="viking" id="viking">
    <ellipse cx="0" cy="1" rx="26" ry="4" fill="#000" opacity=".18"/>
    <rect x="-15" y="-7" width="12" height="7" rx="2.5" fill="${C.boot}"/>
    <rect x="3" y="-7" width="12" height="7" rx="2.5" fill="${C.boot}"/>
    <rect x="-13" y="-34" width="8" height="28" fill="${C.pants}"/>
    <rect x="5" y="-34" width="8" height="28" fill="${C.pants}"/>
    <path d="M-13 -26h8M-13 -20h8M-13 -14h8M5 -26h8M5 -20h8M5 -14h8" stroke="#8b7355" stroke-width="1.6"/>
    <path d="M14 -64 L20 -40" stroke="${C.tunicD}" stroke-width="8" stroke-linecap="round"/>
    <circle cx="20.5" cy="-37" r="4" fill="${C.skin}"/>
    <path d="M-17 -68 Q0 -72 17 -68 L21 -30 Q0 -27 -21 -30Z" fill="${C.tunic}"/>
    <path d="M-19 -36 Q0 -33 19 -36" stroke="${C.tunicD}" stroke-width="2" fill="none"/>
    <rect x="-20" y="-47" width="40" height="5" rx="1" fill="#3e2a1b"/>
    <rect x="-3.5" y="-48" width="7" height="7" rx="1" fill="#d9b44a"/>
    <g transform="translate(0,-81)">${head()}</g>
    <g transform="translate(-12,-64)"><g id="axeArm" transform="rotate(20)">${axe()}</g></g>
  </g>`;
}

function vikingSitting(x, y, { mug = false, axeLeaning = false } = {}) {
  // Origin is the seat (hips). Facing left.
  return `
  <g transform="translate(${x},${y})" class="viking sitting" id="viking">
    ${axeLeaning ? `<g transform="translate(26,30) rotate(-14)">
        <line x1="0" y1="0" x2="0" y2="-52" stroke="${C.handle}" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M-1 -44 L-11 -49 Q-16 -40 -11 -30 L-1 -35Z" fill="${C.steel}" stroke="${C.steelD}"/></g>` : ''}
    <rect x="-30" y="-6" width="32" height="11" rx="5" fill="${C.pants}"/>
    <rect x="-32" y="0" width="9" height="27" fill="${C.pants}"/>
    <path d="M-32 9h9M-32 15h9M-32 21h9" stroke="#8b7355" stroke-width="1.6"/>
    <rect x="-38" y="25" width="15" height="7" rx="2.5" fill="${C.boot}"/>
    <path d="M-16 -40 Q0 -44 16 -40 L18 2 Q0 5 -18 2Z" fill="${C.tunic}"/>
    <rect x="-17" y="-18" width="35" height="5" rx="1" fill="#3e2a1b"/>
    <rect x="-4" y="-19" width="7" height="7" rx="1" fill="#d9b44a"/>
    <g transform="translate(0,-53)">${head()}</g>
    ${mug
      ? `<path d="M-9 -36 L-20 -20 L-27 -22" stroke="${C.tunicD}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
         <rect x="-37" y="-33" width="11" height="13" rx="2" fill="#8a5a33" stroke="#5a3a1e"/>
         <path d="M-26 -30 q5 1 0 7" stroke="#5a3a1e" stroke-width="2" fill="none"/>
         <circle cx="-28" cy="-22" r="4.2" fill="${C.skin}"/>
         <g class="steam"><path d="M-33 -37 q-3 -5 0 -9 q3 -4 0 -9" stroke="#fff" stroke-width="1.6" fill="none" opacity=".6"/></g>`
      : `<path d="M-9 -36 L-20 -16 L-27 -8" stroke="${C.tunicD}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
         <circle cx="-28" cy="-7" r="4.2" fill="${C.skin}"/>`}
  </g>`;
}

function logEnd(x, y, r, cls = '') {
  return `<g class="pile-log ${cls}" transform="translate(${x},${y})">
    <circle r="${r}" fill="${C.woodD}" stroke="${C.barkD}" stroke-width="2"/>
    <circle r="${r * 0.55}" fill="none" stroke="#a86a35" stroke-width="1"/>
    <circle r="${r * 0.18}" fill="#a86a35"/></g>`;
}

// Woodpile geometry: rows that narrow toward the top.
function pileSlots(x0, baseY, r, rows = 6) {
  const slots = [];
  for (let k = 0; k < rows; k++) {
    for (let j = 0; j < rows - k; j++) slots.push({ x: x0 + k * r + j * 2 * r, y: baseY - r - k * r * 1.74 });
  }
  return slots;
}

function pile(n, x0, baseY, r, popLast = false) {
  const slots = pileSlots(x0, baseY, r);
  const shown = Math.min(n, slots.length);
  let out = '';
  for (let i = 0; i < shown; i++) out += logEnd(slots[i].x, slots[i].y, r, popLast && i === shown - 1 ? 'pop' : '');
  if (n > slots.length) {
    const top = slots[slots.length - 1];
    out += `<g transform="translate(${top.x},${top.y - r - 12})"><rect x="-17" y="-9" width="34" height="16" rx="8" fill="#3b2a1e" opacity=".85"/>
      <text text-anchor="middle" y="3" font-size="10" fill="#f4e9d0" font-family="system-ui">×${n}</text></g>`;
  }
  return out;
}

function pine(x, y, s, fill) {
  return `<g transform="translate(${x},${y}) scale(${s})">
    <rect x="-2" y="-6" width="4" height="8" fill="#4a3526"/>
    <path d="M0 -50 L14 -22 L7 -22 L18 -4 L-18 -4 L-7 -22 L-14 -22Z" fill="${fill}"/></g>`;
}

// ─────────────────────────── Scenes ───────────────────────────
const PILE_OUT = { x0: 26, baseY: 236, r: 8 };
const BLOCK = { x: 182, y: 207 };

function outside(state, pileCount) {
  const sitting = state === 'idle';
  return `
  <svg viewBox="0 0 400 260" xmlns="http://www.w3.org/2000/svg" role="img"
       aria-label="${sitting ? 'The viking sits on his chopping block, waiting for the day' : 'The viking stands ready with his axe'}">
    <defs>
      <linearGradient id="sky-gradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fb6cc"/><stop offset="1" stop-color="#f3dcb2"/></linearGradient>
    </defs>
    <rect id="sky" width="400" height="260" fill="url(#sky-gradient)"/>
    <circle id="sun" cx="335" cy="52" r="20" fill="#fbe7a1" opacity=".95"/>
    <g fill="#fff" opacity=".7" class="clouds" id="clouds">
      <ellipse cx="80" cy="45" rx="26" ry="8"/><ellipse cx="98" cy="40" rx="16" ry="8"/>
      <ellipse cx="230" cy="30" rx="20" ry="6"/>
    </g>
    <g id="mountains"><path d="M0 175 L55 112 L100 150 L165 88 L235 160 L295 108 L350 150 L400 120 L400 205 L0 205Z" fill="#7d93a3"/>
    <path d="M165 88 L150 104 L158 101 L165 108 L172 100 L180 104Z M295 108 L284 120 L291 118 L297 124 L303 118Z M55 112 L45 124 L52 121 L58 126Z" fill="#eef3f6"/></g>
    <g id="trees">${pine(18, 200, 0.9, '#3f5a45')}${pine(118, 196, 0.7, '#46634c')}${pine(140, 200, 1, '#3f5a45')}${pine(282, 198, 0.75, '#46634c')}</g>
    <g id="ground"><path d="M0 198 Q200 182 400 198 L400 260 L0 260Z" fill="#76864a"/>
    <path d="M0 236 Q200 228 400 238 L400 260 L0 260Z" fill="#65743d"/></g>
    <g class="cabin" id="cabin">
      <rect x="302" y="150" width="92" height="74" fill="#7a4f2e"/>
      <path d="M302 162h92M302 174h92M302 186h92M302 198h92M302 210h92" stroke="#5c3a20" stroke-width="2"/>
      <path d="M292 153 L348 110 L404 153Z" fill="#4b3526"/>
      <path d="M340 117 L332 104 M356 117 L364 104" stroke="#4b3526" stroke-width="4" stroke-linecap="round"/>
      <rect x="333" y="182" width="24" height="42" rx="2" fill="#3d2717"/>
      <circle cx="352" cy="204" r="1.8" fill="#d9b44a"/>
      <rect x="310" y="168" width="16" height="14" fill="#f3d9a0" stroke="#3d2717" stroke-width="2"/>
    </g>
    <g id="pile">${pile(pileCount, PILE_OUT.x0, PILE_OUT.baseY, PILE_OUT.r)}</g>
    <g class="block" id="chopping-block" transform="translate(${BLOCK.x},${BLOCK.y})">
      <ellipse cx="0" cy="29" rx="26" ry="4" fill="#000" opacity=".18"/>
      <rect x="-20" y="0" width="40" height="29" fill="${C.bark}"/>
      <path d="M-12 4v22M2 2v25M12 6v20" stroke="${C.barkD}" stroke-width="1.5"/>
      <ellipse cx="0" cy="0" rx="20" ry="5" fill="${C.wood}" stroke="${C.barkD}" stroke-width="1.5"/>
      <ellipse cx="0" cy="0" rx="10" ry="2.4" fill="none" stroke="${C.woodD}"/>
    </g>
    ${sitting
      ? vikingSitting(BLOCK.x + 4, BLOCK.y - 2, { axeLeaning: true })
      : vikingStanding(250, 236)}
    <g id="fx"></g>
  </svg>`;
}

const PILE_IN = { x0: 196, baseY: 214, r: 6 };

function inside(state, pileCount) {
  const lit = state === 'fire';
  return `
  <svg viewBox="0 0 400 260" xmlns="http://www.w3.org/2000/svg" role="img"
       aria-label="${lit ? 'The viking relaxes by a warm fire' : 'The viking rests inside by a cold hearth'}">
    <defs>
      <radialGradient id="glow-gradient" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stop-color="#ffb347" stop-opacity=".75"/><stop offset="1" stop-color="#ff7a1a" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2a4a"/><stop offset="1" stop-color="#3a4e75"/></linearGradient>
    </defs>
    <rect id="wall" width="400" height="260" fill="#4a3324"/>
    <path d="M0 30h400M0 62h400M0 94h400M0 126h400M0 158h400M0 190h400" stroke="#3a281b" stroke-width="3"/>
    <rect x="0" y="0" width="400" height="16" fill="#2f2016"/>
    <rect id="window" x="300" y="40" width="70" height="62" rx="3" fill="url(#night)" stroke="#2f2016" stroke-width="6"/>
    <path d="M335 40v62M300 71h70" stroke="#2f2016" stroke-width="4"/>
    <circle cx="352" cy="56" r="7" fill="#f4ecd0"/><circle cx="355" cy="54" r="6" fill="url(#night)"/>
    <g fill="#fff"><circle cx="312" cy="52" r="1"/><circle cx="322" cy="84" r="1"/><circle cx="358" cy="88" r="1.2"/><circle cx="345" cy="62" r=".8"/></g>
    <rect x="0" y="212" width="400" height="48" fill="#3a271b"/>
    <path d="M0 230h400M0 248h400" stroke="#2c1d13" stroke-width="2"/>
    ${lit ? `<circle cx="120" cy="175" r="120" fill="url(#glow-gradient)" class="glow" id="glow"/>` : ''}
    <ellipse cx="170" cy="234" rx="110" ry="14" fill="${lit ? '#8b3a2b' : '#5a3a35'}"/>
    <ellipse cx="170" cy="234" rx="96" ry="10" fill="none" stroke="#d9b44a" stroke-width="1.5" stroke-dasharray="4 4" opacity=".6"/>
    <g class="hearth ${lit ? 'lit' : 'cold'}" ${lit ? 'id="fire" tabindex="0" role="button" aria-label="See everything you did today"' : ''}>
      <rect x="50" y="88" width="140" height="128" rx="4" fill="#77706a"/>
      <g fill="#8a837c" stroke="#5c5650" stroke-width="1.2">
        <rect x="54" y="92" width="30" height="16" rx="3"/><rect x="88" y="92" width="36" height="16" rx="3"/><rect x="128" y="92" width="26" height="16" rx="3"/><rect x="158" y="92" width="28" height="16" rx="3"/>
        <rect x="54" y="112" width="20" height="18" rx="3"/><rect x="166" y="112" width="20" height="18" rx="3"/>
        <rect x="54" y="134" width="20" height="18" rx="3"/><rect x="166" y="134" width="20" height="18" rx="3"/>
        <rect x="54" y="156" width="20" height="18" rx="3"/><rect x="166" y="156" width="20" height="18" rx="3"/>
        <rect x="54" y="178" width="20" height="34" rx="3"/><rect x="166" y="178" width="20" height="34" rx="3"/>
      </g>
      <rect x="44" y="82" width="152" height="10" rx="2" fill="#5b3a22"/>
      <path d="M78 214 L78 150 Q120 116 162 150 L162 214Z" fill="#1c120c"/>
      <g transform="translate(120,212)">
        <rect x="-30" y="-8" width="60" height="8" rx="4" fill="${C.bark}" transform="rotate(-8)"/>
        <rect x="-30" y="-8" width="60" height="8" rx="4" fill="${C.barkD}" transform="rotate(8)"/>
        ${lit ? `
        <g class="flames" id="flames">
          <path class="flame f1" d="M-22 -6 Q-30 -30 -14 -52 Q-12 -34 -4 -30 Q-2 -48 6 -64 Q14 -40 16 -30 Q20 -40 26 -44 Q32 -22 20 -6Z" fill="#ff7a1a"/>
          <path class="flame f2" d="M-14 -6 Q-20 -24 -8 -40 Q-4 -26 2 -24 Q4 -38 10 -48 Q18 -28 14 -6Z" fill="#ffb02e"/>
          <path class="flame f3" d="M-6 -6 Q-10 -18 -2 -28 Q2 -20 4 -18 Q8 -26 10 -30 Q14 -16 8 -6Z" fill="#ffe08a"/>
        </g>
        <g class="embers" id="embers" fill="#ffcf6b"><circle cx="-8" cy="-40" r="1.3"/><circle cx="6" cy="-50" r="1"/><circle cx="14" cy="-36" r="1.2"/></g>`
        : `<g fill="#6d6d6d" opacity=".8"><ellipse cx="0" cy="-2" rx="26" ry="4"/></g>
           <path class="smoke" d="M0 -12 q-5 -8 0 -16 q5 -8 0 -16" stroke="#9aa3ad" stroke-width="2" fill="none" opacity=".45"/>`}
      </g>
    </g>
    <g id="pile">${pile(pileCount, PILE_IN.x0, PILE_IN.baseY, PILE_IN.r)}</g>
    <g class="chair" id="chair">
      <rect x="292" y="140" width="10" height="76" rx="2" fill="#5b3a22"/>
      <rect x="250" y="178" width="52" height="10" rx="3" fill="#6b4423"/>
      <rect x="252" y="186" width="6" height="30" fill="#5b3a22"/><rect x="292" y="186" width="6" height="30" fill="#5b3a22"/>
      <path d="M286 150 Q296 140 300 150 L300 182 L286 182Z" fill="#c2a36b"/>
    </g>
    ${vikingSitting(276, 178, { mug: lit })}
    ${lit ? '' : `<g class="zzz" id="zzz" font-family="Georgia,serif" fill="#e8dcc0" font-weight="bold">
        <text x="290" y="108" font-size="10">z</text><text x="298" y="96" font-size="13">z</text><text x="308" y="82" font-size="16">Z</text></g>
        <rect width="400" height="260" fill="#1c2f4a" opacity=".28" pointer-events="none"/>`}
    ${lit ? `<g class="fire-hint" pointer-events="none"><rect x="84" y="56" width="72" height="18" rx="9" fill="#2a1b10" opacity=".8"/>
        <text x="120" y="68.5" text-anchor="middle" font-size="9.5" fill="#ffd89a" font-family="system-ui">tap the fire</text></g>` : ''}
  </svg>`;
}

// Standalone SVG for one state (used to export art for editing in Figma etc.).
export function renderSceneSVG(state, count = 3) {
  return state === 'fire' || state === 'rest' ? inside(state, count) : outside(state, count);
}


// ─────────────────────────── Your art (Figma exports) ───────────────────────────
// Scenes in art/figma/ replace the built-in drawings above. The app finds parts by
// layer name (exported as ids): axeArm, chopping-block, pile, fire, flames, glow,
// embers, and optionally shoulder, zzz, smoke, steam, and a "tap the fire" hint.
// A missing file falls back to the built-in art for that scene.
// Bump when you replace the art, so browsers that cached the old files fetch the new ones.
const ART_VERSION = 7;
const ART_FILES = { work: 'outside-work.svg', idle: 'outside-idle.svg', fire: 'inside-fire.svg', rest: 'inside-rest.svg' };
const LABELS = {
  work: 'The viking stands ready with his axe',
  idle: 'The viking sits on his chopping block, waiting for the day',
  fire: 'The viking relaxes by a warm fire',
  rest: 'The viking rests inside by a cold hearth',
};
const ns = 'http://www.w3.org/2000/svg';
const byId = (root, id) => root.querySelector(`[id="${id}"]`);

async function fetchText(url) {
  try { const r = await fetch(url); return r.ok ? await r.text() : null; } catch { return null; }
}

// Mount an SVG off-screen (but rendered) so getBBox works, and measure the parts we animate.
function measure(text) {
  const box = document.createElement('div');
  box.style.cssText = 'position:absolute;left:-10000px;top:0;width:400px;height:260px;visibility:hidden;pointer-events:none';
  box.innerHTML = text;
  document.body.appendChild(box);
  try {
    const svg = box.querySelector('svg');
    const g = {};
    const pileEl = byId(svg, 'pile');
    if (pileEl && pileEl.children.length) {
      const logs = [...pileEl.children].map((el) => ({ el, b: el.getBBox() }));
      const first = logs[0];
      const r = (first.b.width + first.b.height) / 4;
      const centers = logs.map(({ b }) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2, bottom: b.y + b.height }));
      const baseY = Math.max(...centers.map((c) => c.bottom));
      const bottomRow = centers.filter((c) => c.bottom > baseY - r).map((c) => c.x).sort((a, b) => a - b);
      let sp = 2 * r;
      if (bottomRow.length > 1) sp = Math.min(...bottomRow.slice(1).map((x, k) => x - bottomRow[k]));
      const tpl = first.el.cloneNode(true);
      tpl.removeAttribute('id');
      tpl.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
      g.pile = { x0: Math.min(...bottomRow), baseY, r, sp: Math.max(sp, r), tpl: tpl.outerHTML, cx: first.b.x + first.b.width / 2, cy: first.b.y + first.b.height / 2 };
    }
    const extent = (el) => { if (!el) return null; const b = el.getBBox(); return { x: b.x, y: b.y, r: b.x + b.width, b: b.y + b.height }; };
    g.viking = extent(byId(svg, 'vikingStanding') || byId(svg, 'vikingSitting'));
    g.vikingKind = byId(svg, 'vikingStanding') ? 'standing' : byId(svg, 'vikingSitting') ? 'sitting' : null;
    g.chair = extent(byId(svg, 'chair'));
    g.blockBox = extent(byId(svg, 'chopping-block'));
    const block = byId(svg, 'chopping-block');
    if (block) { const b = block.getBBox(); g.block = { x: b.x + b.width / 2, y: b.y + Math.min(5, b.height * 0.15) }; }
    const arm = byId(svg, 'axeArm');
    if (arm) {
      let pivot = null;
      const sh = byId(svg, 'shoulder');
      if (sh) { const b = sh.getBBox(); pivot = { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }
      if (!pivot) {
        // The thickest stroke in the arm is the sleeve; its first point is the shoulder.
        let best = null, w = 0;
        arm.querySelectorAll('path[stroke-width]').forEach((p) => { const sw = parseFloat(p.getAttribute('stroke-width')); if (sw > w) { w = sw; best = p; } });
        const m = best && /M\s*([-\d.]+)[ ,]+([-\d.]+)/.exec(best.getAttribute('d'));
        if (m) pivot = { x: +m[1], y: +m[2] };
      }
      if (!pivot) { const b = arm.getBBox(); pivot = { x: b.x + b.width / 2, y: b.y }; }
      const head = byId(svg, 'axeHead') || arm;
      const hb = head.getBBox();
      const rest = Math.atan2(hb.y + hb.height / 2 - pivot.y, hb.x + hb.width / 2 - pivot.x) * 180 / Math.PI;
      const tgt = g.block || { x: pivot.x - 45, y: pivot.y };
      const aim = Math.atan2(tgt.y - 24 - pivot.y, tgt.x - pivot.x) * 180 / Math.PI;
      let strike = ((aim - rest) % 360 + 540) % 360 - 180;
      const dir = Math.sign(strike) || 1;
      g.arm = { pivot, raise: dir * 160, strike };
    }
    return g;
  } finally { box.remove(); }
}

async function loadArt() {
  const base = new URL('../art/figma/', import.meta.url);
  const out = {};
  await Promise.all(Object.entries(ART_FILES).map(async ([state, file]) => {
    let text = await fetchText(new URL(file + '?v=' + ART_VERSION, base));
    if (!text || !text.includes('<svg')) return;
    text = text.replace(/id="scene"/g, 'id="scene-art"'); // the page already has a #scene
    try { out[state] = { text, geo: measure(text) }; } catch (e) { console.warn('Could not use', file, e); }
  }));
  out.dog = dogArt(await fetchText(new URL('dog.svg?v=' + ART_VERSION, base)));
  return out;
}

function figmaSlots(p, rows = 6) {
  const slots = [];
  for (let k = 0; k < rows; k++) {
    for (let j = 0; j < rows - k; j++) slots.push({ x: p.x0 + k * p.sp / 2 + j * p.sp, y: p.baseY - p.r - k * p.sp * 0.87 });
  }
  return slots;
}

function figmaPile(n, p, popLast = false) {
  const slots = figmaSlots(p);
  const shown = Math.min(n, slots.length);
  let out = '';
  for (let i = 0; i < shown; i++) {
    out += `<g transform="translate(${slots[i].x - p.cx},${slots[i].y - p.cy})"><g class="pile-log ${popLast && i === shown - 1 ? 'pop' : ''}">${p.tpl}</g></g>`;
  }
  if (n > slots.length) {
    const top = slots[slots.length - 1];
    out += `<g transform="translate(${top.x},${top.y - p.r - 12})"><rect x="-17" y="-9" width="34" height="16" rx="8" fill="#3b2a1e" opacity=".85"/>
      <text text-anchor="middle" y="3" font-size="10" fill="#f4e9d0" font-family="system-ui">×${n}</text></g>`;
  }
  return out;
}

// ─────────────────────────── A breezy day ───────────────────────────
// Tags your layers so CSS can sway them, and groups the viking with his arm so they move together.
function addLife(svg) {
  byId(svg, 'sun')?.classList.add('amb-sun');
  const trees = byId(svg, 'trees');
  if (trees) [...trees.children].forEach((t, i) => {
    t.classList.add('amb-tree');
    t.style.setProperty('--d', `${3.4 + (i % 3) * 0.6}s`);
    t.style.setProperty('--delay', `${-i * 1.3}s`);
  });
  const v = byId(svg, 'vikingStanding') || byId(svg, 'vikingSitting') || byId(svg, 'viking');
  if (v) {
    const g = document.createElementNS(ns, 'g');
    const standing = v.id === 'vikingStanding' || (v.id === 'viking' && !v.classList.contains('sitting'));
    g.setAttribute('class', `amb-viking ${standing ? 'standing' : 'sitting'}`);
    v.parentNode.insertBefore(g, v);
    let next = v.nextElementSibling;
    g.appendChild(v);
    while (next && (next.id === 'axeArm' || next.id === 'arm')) { const n = next.nextElementSibling; g.appendChild(next); next = n; }
  }
}

// ── Cabin windows: a candle burning inside makes the glass flicker. ──
function lightWindows(svg) {
  const cabin = byId(svg, 'cabin');
  if (!cabin) return;
  const glass = cabin.querySelector('[id*="glass" i]');
  let fill = glass?.getAttribute('fill');
  if (!fill) { const w = cabin.querySelector('[id="window"]'); fill = w && [...w.querySelectorAll('[fill]')].pop()?.getAttribute('fill'); }
  if (!fill) return;
  // Each pane of glass gets its own slow timer, so they never waver in step.
  cabin.querySelectorAll(`[fill="${fill}"]`).forEach((el) => {
    el.classList.add('amb-window');
    el.style.setProperty('--d', `${rand(8, 13).toFixed(1)}s`);
    el.style.setProperty('--delay', `${-rand(0, 12).toFixed(1)}s`);
  });
}

// ── Inside: a shelf, a shield, a hide and candles. Skipped if your art has a "decor" layer. ──
function candle(x, y, h, lit) {
  return `<g class="candle" transform="translate(${x},${y})">
    ${lit ? `<circle class="candle-glow" cx="0" cy="${-h - 5}" r="16" fill="url(#candle-glow)"/>` : ''}
    <rect x="-1.8" y="${-h}" width="3.6" height="${h}" rx="1" fill="#efe2c4"/>
    <path d="M-1.8 ${-h + 1.5} q1 2.5 1.6 0 q.6 2 2 .2" fill="none" stroke="#d9c9a4" stroke-width=".8"/>
    <rect x="-4" y="-1.6" width="8" height="2" rx="1" fill="#6b5a45"/>
    <line x1="0" y1="${-h}" x2="0" y2="${-h - 1.8}" stroke="#2a1d14" stroke-width=".7"/>
    ${lit ? `<path class="candle-flame" d="M0 ${-h - 8.5} C2.4 ${-h - 5} 2 ${-h - 1.5} 0 ${-h - 1.2} C-2 ${-h - 1.5} -2.4 ${-h - 5} 0 ${-h - 8.5}Z" fill="#ffcf6b"/>
             <path class="candle-flame core" d="M0 ${-h - 5.5} C1 ${-h - 4} .8 ${-h - 2.2} 0 ${-h - 2} C-.8 ${-h - 2.2} -1 ${-h - 4} 0 ${-h - 5.5}Z" fill="#fff4c9"/>`
          : `<path class="smoke" d="M0 ${-h - 2} q-2 -4 0 -8 q2 -4 0 -8" stroke="#9aa3ad" stroke-width=".9" fill="none" opacity=".5"/>`}
  </g>`;
}

// A round shield: painted wedges over planks, an iron rim with rivets, and a domed boss.
function shield() {
  const R = 18, wedges = 8;
  let paint = '';
  for (let i = 0; i < wedges; i++) {
    const a0 = (i / wedges) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 1) / wedges) * Math.PI * 2 - Math.PI / 2;
    const p = (a) => `${(Math.cos(a) * R).toFixed(2)} ${(Math.sin(a) * R).toFixed(2)}`;
    paint += `<path d="M0 0 L${p(a0)} A${R} ${R} 0 0 1 ${p(a1)}Z" fill="${i % 2 ? '#e2cfa3' : '#8f3226'}"/>`;
  }
  let rivets = '';
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    rivets += `<circle cx="${(Math.cos(a) * 19.6).toFixed(2)}" cy="${(Math.sin(a) * 19.6).toFixed(2)}" r=".9" fill="#c9c2b4"/>`;
  }
  return `
    <ellipse cx="2" cy="3" rx="21" ry="20" fill="#000" opacity=".22"/>
    <circle r="21" fill="#3e3128"/>
    <g>${paint}</g>
    <g stroke="#2a1d14" stroke-width=".7" opacity=".35">
      <path d="M-12 -13.4 V13.4 M-6 -17 V17 M0 -18 V18 M6 -17 V17 M12 -13.4 V13.4"/>
    </g>
    <circle r="18" fill="none" stroke="#5a4636" stroke-width="1.2"/>
    ${rivets}
    <defs><radialGradient id="boss-grad" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#eef0f1"/><stop offset=".45" stop-color="#a3a9ae"/><stop offset="1" stop-color="#4f555a"/></radialGradient></defs>
    <circle r="6.2" fill="#3a3632"/>
    <circle r="5.2" fill="url(#boss-grad)"/>`;
}

// A drinking horn resting in a little wooden cradle, gold-banded at the rim and tip.
function horn() {
  return `
    <defs><linearGradient id="horn-grad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#6b5136"/><stop offset=".35" stop-color="#c9ae7e"/><stop offset="1" stop-color="#f1e6cc"/>
    </linearGradient></defs>
    <path d="M-7 0 L-5 -6 M7 0 L5 -8" stroke="#5a3a20" stroke-width="2" stroke-linecap="round"/>
    <rect x="-10" y="-1.6" width="20" height="2" rx="1" fill="#6b4423"/>
    <path d="M-13 -4.5 Q-3 -5 7 -16.5 L13.5 -11 Q0 -1.5 -13 -3.2 Z" fill="url(#horn-grad)" stroke="#8a744f" stroke-width=".6"/>
    <path d="M-3 -4.6 Q-2.2 -7.4 -1 -8.2" stroke="#c9a25a" stroke-width="1.3" fill="none"/>
    <path d="M6.6 -16.6 L13.7 -10.9" stroke="#d4ad55" stroke-width="2.4" stroke-linecap="round"/>
    <ellipse cx="10.15" cy="-13.75" rx="3.9" ry="1.1" transform="rotate(39 10.15 -13.75)" fill="#3a271b"/>
    <circle cx="-13.2" cy="-3.9" r="1.3" fill="#d4ad55"/>
    <path d="M-1 -6.5 Q4 -9 8 -14" stroke="#fff" stroke-width=".7" fill="none" opacity=".45"/>`;
}

// ── The dog: art/figma/dog.svg, a black tri Australian Shepherd lying down, facing left. ──
// Its layers become classes (the page shows several scenes, so ids would clash) and it is
// anchored at the bottom middle of its viewBox, 4 units up (the ground line).
// dog.svg units to scene units. The standing viking is ~103 units without his horns, so a 6'0" man
// is ~1.4 units an inch; an Aussie lying with his head up is ~22" tall and ~34" long at this scale.
const DOG_SCALE = 0.68;
function dogArt(text) {
  if (!text || !text.includes('<svg')) return null;
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
  const root = doc.querySelector('svg');
  if (!root || doc.querySelector('parsererror')) return null;
  const vb = (root.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
  if (vb.length !== 4 || vb.some(isNaN)) return null;
  root.querySelectorAll('[id]').forEach((el) => {
    if (/^dog-/.test(el.id)) el.classList.add(el.id);
    el.removeAttribute('id');
  });
  const scale = DOG_SCALE;
  const ax = vb[0] + vb[2] / 2, ay = vb[1] + vb[3] - 4; // feet sit 4 units above the bottom edge
  return { markup: root.innerHTML, scale, ax, ay };
}

// Places the dog: inside, on the floor in front of the chair under the hide; outside, just behind the viking.
function placeDog(svg, geo, inside, art) {
  if (byId(svg, 'dog') || !art) return; // you drew your own, or dog.svg is missing
  const v = geo?.viking;
  if (!v) return;
  const body = (x, y) => `<g transform="translate(${x},${y}) scale(${art.scale}) translate(${-art.ax},${-art.ay})">${art.markup}</g>`;
  const dog = document.createElementNS(ns, 'g');
  dog.id = 'dog';
  let x, y;
  const viking = byId(svg, 'vikingStanding') || byId(svg, 'vikingSitting');
  if (inside) {
    const c = geo.chair || { r: v.r, b: v.b };
    x = c.r + 24; y = c.b + 1;
    dog.innerHTML = body(x, y);
    // In front of the chair: drawn after the viking and his arm.
    let last = viking; while (last?.nextElementSibling && ['arm', 'axeArm'].includes(last.nextElementSibling.id)) last = last.nextElementSibling;
    (last || svg.querySelector('#fx'))?.after(dog);
  } else {
    // Behind the viking (he faces left, so his back is to the right).
    const blk = geo.blockBox;
    const right = geo.vikingKind === 'sitting' && blk ? Math.max(v.r, blk.r) : v.r;
    x = right + 26; y = blk ? blk.b - 3 : v.b + 1;
    dog.innerHTML = body(x, y);
    viking ? viking.before(dog) : svg.querySelector('#fx')?.before(dog);
  }
}

function decorate(svg, lit) {
  if (byId(svg, 'decor')) return;
  let defs = svg.querySelector('defs');
  if (!defs) { defs = document.createElementNS(ns, 'defs'); svg.prepend(defs); }
  if (!defs.querySelector('#candle-glow')) defs.insertAdjacentHTML('beforeend',
    `<radialGradient id="candle-glow"><stop offset="0" stop-color="#ffc861" stop-opacity=".55"/><stop offset="1" stop-color="#ff9a2e" stop-opacity="0"/></radialGradient>`);

  // On the walls: behind the fireplace, chair and viking.
  const wall = document.createElementNS(ns, 'g');
  wall.id = 'decor';
  wall.innerHTML = `
    <g class="shield" transform="translate(62,42)">${shield()}</g>
    <g class="shelf">
      <path d="M28 105 L33 105 L33 114Z M92 105 L97 105 L92 114Z" fill="#3a271b"/>
      <rect x="20" y="100" width="84" height="6" rx="1.5" fill="#6b4423" stroke="#3a271b" stroke-width="1"/>
      <g transform="translate(34,100)">
        <path d="M-6 0 Q-8 -9 -4 -12 L-3 -16 L3 -16 L4 -12 Q8 -9 6 0Z" fill="#a0583a" stroke="#5a2e1c" stroke-width=".8"/>
        <path d="M4 -12 q5 2 3 7" fill="none" stroke="#5a2e1c" stroke-width="1.2"/>
        <path d="M-5 -6 H5" stroke="#d6a274" stroke-width="1"/>
      </g>
      <g transform="translate(52,100)">
        <path d="M-7 0 L-6 -5 L6 -5 L7 0Z" fill="#7c6a55" stroke="#4a3d2e" stroke-width=".8"/>
        <ellipse cx="0" cy="-5" rx="6" ry="1.4" fill="#5a4c3c"/>
      </g>
      <g transform="translate(73,100)">${horn()}</g>
      ${candle(93, 100, 9, lit)}
    </g>
    <g class="hide" transform="translate(370,150)">
      <path d="M-22 -36 L22 -36 M-22 36 L22 36" stroke="#3a271b" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M0 -34 C10 -34 14 -38 18 -33 C20 -26 16 -22 18 -14 C22 -6 24 4 19 12 C16 20 20 28 16 33 C10 36 6 32 0 33 C-6 32 -10 36 -16 33 C-20 28 -16 20 -19 12 C-24 4 -22 -6 -18 -14 C-16 -22 -20 -26 -18 -33 C-14 -38 -10 -34 0 -34Z"
            fill="#a7845e" stroke="#6b5136" stroke-width="1.2"/>
      <path d="M0 -26 C7 -24 9 -12 8 0 C7 14 5 22 0 26 C-5 22 -7 14 -8 0 C-9 -12 -7 -24 0 -26Z" fill="#c4a27a" opacity=".7"/>
      <g stroke="#6b5136" stroke-width=".8" opacity=".6"><path d="M-12 -18 l3 2 M10 -10 l-3 2 M-13 6 l3 1 M12 16 l-3 1 M-6 24 l2 -2"/></g>
      <g stroke="#3a271b" stroke-width="1"><path d="M-18 -33 L-21 -36 M18 -33 L21 -36 M-16 33 L-21 36 M16 33 L21 36"/></g>
    </g>`;
  const after = byId(svg, 'window') || byId(svg, 'wall');
  after ? after.after(wall) : svg.prepend(wall);

  // On the mantel: in front of the fireplace.
  const mantel = document.createElementNS(ns, 'g');
  mantel.id = 'decor-mantel';
  mantel.innerHTML = candle(142, 78, 12, lit) + candle(151, 78, 7, lit) + candle(258, 78, 10, lit);
  const fp = byId(svg, 'fireplace');
  fp ? fp.after(mantel) : wall.after(mantel);
  // Stagger the flicker so the candles don't pulse together.
  svg.querySelectorAll('.candle-flame, .candle-glow').forEach((el, i) => { el.style.animationDelay = `${-(i * 0.37) % 1.7}s`; });
}

const rand = (a, b) => a + Math.random() * (b - a);

// ── Clouds: your drawn clouds drift off to the right, and new random ones keep arriving. ──
function cloudStyle(svg) {
  const layer = byId(svg, 'clouds');
  const sample = layer?.querySelector('path, ellipse, circle');
  return {
    layer,
    fill: sample?.getAttribute('fill') || '#fff',
    opacity: parseFloat(layer?.getAttribute('opacity') || '0.7'),
  };
}

function makeCloud(style) {
  const g = document.createElementNS(ns, 'g');
  const w = rand(20, 36), h = rand(5.5, 8.5);
  let puffs = `<ellipse cx="0" cy="0" rx="${w}" ry="${h}"/>`;
  const n = 1 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) {
    const px = rand(-w * 0.55, w * 0.55), pr = rand(h * 0.9, h * 1.5);
    puffs += `<ellipse cx="${px.toFixed(1)}" cy="${(-h * 0.55).toFixed(1)}" rx="${(pr * rand(1.4, 2)).toFixed(1)}" ry="${pr.toFixed(1)}"/>`;
  }
  g.innerHTML = `<g fill="${style.fill}" opacity="${(style.opacity * rand(0.75, 1.1)).toFixed(2)}">${puffs}</g>`;
  g.dataset.w = w;
  return g;
}

// Sends one cloud across the sky. startAt (0..1) lets a cloud begin mid-journey.
function driftCloud(svg, style, startAt = 0) {
  const g = makeCloud(style);
  const y = rand(16, 84);
  const scale = rand(0.75, 1.25);
  const w = +g.dataset.w * scale * 2.2;
  (style.layer ? style.layer.after(g) : svg.querySelector('#fx')?.before(g));
  // Higher, smaller clouds move slower, which gives a little depth.
  const speed = rand(5, 9) * (0.6 + (y / 84) * 0.5); // px per second
  const dist = 400 + w * 2;
  const a = g.animate([
    { transform: `translate(${-w}px, ${y}px) scale(${scale})` },
    { transform: `translate(${400 + w}px, ${y + rand(-4, 4)}px) scale(${scale})` },
  ], { duration: (dist / speed) * 1000, easing: 'linear' });
  a.currentTime = a.effect.getTiming().duration * startAt;
  a.onfinish = () => g.remove();
}

function startClouds(svg) {
  const style = cloudStyle(svg);
  // Your drawn clouds keep their places, then drift off to the right.
  if (style.layer) {
    const speed = rand(6, 8);
    const a = style.layer.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(440px)' }],
      { duration: (440 / speed) * 1000, easing: 'linear' });
    a.onfinish = () => { style.layer.style.visibility = 'hidden'; };
  }
  // A cloud or two already on their way, so the sky isn't empty later on.
  driftCloud(svg, style, rand(0.05, 0.3));
  if (Math.random() < 0.6) driftCloud(svg, style, rand(0.55, 0.8));
  return style;
}


function sendBirds(svg) {
  const after = byId(svg, 'clouds');
  if (!after) return;
  const ltr = Math.random() < 0.5;
  const y = rand(34, 90);
  const flock = document.createElementNS(ns, 'g');
  const count = Math.random() < 0.6 ? 2 : 3;
  for (let i = 0; i < count; i++) {
    flock.innerHTML += `<g transform="translate(${-i * 13},${i * 6 - (i === 2 ? 10 : 0)})"><g class="amb-bird" transform="scale(${ltr ? 1 : -1},1)">
      <path d="M-6 0 Q-3 -3.5 0 0 Q3 -3.5 6 0" stroke="#3b2a1e" stroke-width="1.4" fill="none" stroke-linecap="round" style="animation-delay:${-i * 0.11}s"/></g></g>`;
  }
  after.after(flock);
  const [x0, x1] = ltr ? [-30, 440] : [440, -30];
  const a = flock.animate([
    { transform: `translate(${x0}px, ${y}px)` },
    { transform: `translate(${(x0 + x1) / 2}px, ${y - rand(6, 16)}px)` },
    { transform: `translate(${x1}px, ${y + rand(-8, 8)}px)` },
  ], { duration: rand(15000, 21000), easing: 'linear' });
  a.onfinish = () => flock.remove();
}

function sendRabbit(svg) {
  const ground = byId(svg, 'ground');
  if (!ground) return;
  const ltr = Math.random() < 0.5;
  const y = rand(248, 254);
  const r = document.createElementNS(ns, 'g');
  r.innerHTML = `<g class="amb-rabbit" transform="scale(${ltr ? -0.9 : 0.9},0.9)"><g class="hop">
    <ellipse cx="7" cy="-1" rx="2" ry="1.5" fill="#000" opacity=".12"/>
    <circle cx="7.5" cy="-6" r="2.2" fill="#f3ece0"/>
    <ellipse cx="1" cy="-5.5" rx="7" ry="5" fill="#9a8571"/>
    <ellipse cx="-2" cy="-1.5" rx="3" ry="1.5" fill="#8a7461"/>
    <circle cx="-6" cy="-9" r="3.6" fill="#9a8571"/>
    <ellipse cx="-5" cy="-15.5" rx="1.4" ry="4.2" fill="#8a7461" transform="rotate(10 -5 -15.5)"/>
    <ellipse cx="-7" cy="-15.5" rx="1.4" ry="4.2" fill="#9a8571" transform="rotate(-8 -7 -15.5)"/>
    <circle cx="-7.6" cy="-9.6" r=".8" fill="#2a1d14"/>
    <circle cx="-9.4" cy="-8.4" r=".6" fill="#c48a86"/>
  </g></g>`;
  // Last in the scene's outermost group: in front of the block, pile, cabin, viking and dog.
  let top = ground;
  while (top.parentNode && top.parentNode !== svg) top = top.parentNode;
  if (top === ground) svg.insertBefore(r, byId(svg, 'fx')); else top.append(r);
  const [x0, x1] = ltr ? [-20, 420] : [420, -20];
  const mid = rand(0.35, 0.6);
  // Hops partway, stops for a nibble, then carries on.
  const a = r.animate([
    { transform: `translate(${x0}px, ${y}px)`, offset: 0 },
    { transform: `translate(${x0 + (x1 - x0) * mid}px, ${y}px)`, offset: 0.42 },
    { transform: `translate(${x0 + (x1 - x0) * mid}px, ${y}px)`, offset: 0.58 },
    { transform: `translate(${x1}px, ${y}px)`, offset: 1 },
  ], { duration: rand(20000, 26000), easing: 'linear' });
  const hop = r.querySelector('.hop');
  setTimeout(() => { hop.style.animationPlayState = 'paused'; }, a.effect.getTiming().duration * 0.42);
  setTimeout(() => { hop.style.animationPlayState = 'running'; }, a.effect.getTiming().duration * 0.58);
  a.onfinish = () => r.remove();
}

// ─────────────────────────── Controller ───────────────────────────
export function createScene(container, { onFireClick } = {}) {
  let state = null;
  let pileCount = 0;
  let art = {};
  let chopping = false;
  let visitorTimer = null;
  let cloudTimer = null;
  const ready = loadArt().then((a) => { art = a; });

  // New clouds keep drifting in from the left.
  function scheduleClouds(style) {
    clearTimeout(cloudTimer);
    if (reduceMotion || (state !== 'work' && state !== 'idle')) return;
    cloudTimer = setTimeout(() => {
      const svg = container.querySelector('svg');
      if (svg && !document.hidden) driftCloud(svg, style);
      scheduleClouds(style);
    }, rand(14000, 30000));
  }

  // Every so often, outside: birds overhead or a rabbit in the grass.
  function scheduleVisitors(first = false) {
    clearTimeout(visitorTimer);
    if (reduceMotion || (state !== 'work' && state !== 'idle')) return;
    visitorTimer = setTimeout(() => {
      const svg = container.querySelector('svg');
      if (svg && !chopping && !document.hidden) (Math.random() < 0.62 ? sendBirds : sendRabbit)(svg);
      scheduleVisitors();
    }, first ? rand(4000, 12000) : rand(16000, 38000));
  }

  // Geometry for the current scene: your art's measurements, or the built-in layout.
  function geo() {
    const a = art[state];
    return {
      figma: !!a,
      block: a?.geo.block || BLOCK,
      pile: a?.geo.pile || null,
      arm: a?.geo.arm || null,
    };
  }

  function renderPile(n, popLast) {
    const g = geo();
    if (g.pile) return figmaPile(n, g.pile, popLast);
    return state === 'fire' || state === 'rest'
      ? pile(n, PILE_IN.x0, PILE_IN.baseY, PILE_IN.r, popLast)
      : pile(n, PILE_OUT.x0, PILE_OUT.baseY, PILE_OUT.r, popLast);
  }

  function draw() {
    const a = art[state];
    if (!a) {
      container.innerHTML = state === 'fire' || state === 'rest' ? inside(state, pileCount) : outside(state, pileCount);
    } else {
      container.innerHTML = a.text;
      const svg = container.querySelector('svg');
      svg.removeAttribute('width'); svg.removeAttribute('height');
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', LABELS[state]);
      // Hook your layers up to the CSS animations.
      const flames = byId(svg, 'flames');
      if (flames) [...flames.children].forEach((el, i) => el.classList.add('flame', `f${(i % 3) + 1}`));
      for (const id of ['glow', 'embers', 'zzz', 'smoke', 'steam']) byId(svg, id)?.classList.add(id);
      const hint = byId(svg, 'tap the fire') || byId(svg, 'fire-hint');
      if (hint) { hint.classList.add('fire-hint'); hint.setAttribute('pointer-events', 'none'); }
      const pileEl = byId(svg, 'pile');
      if (pileEl && a.geo.pile) pileEl.innerHTML = renderPile(pileCount);
      const fx = document.createElementNS(ns, 'g');
      fx.id = 'fx';
      svg.appendChild(fx);
      const fire = byId(svg, 'fire');
      if (fire && state === 'fire') {
        fire.setAttribute('tabindex', '0');
        fire.setAttribute('role', 'button');
        fire.setAttribute('aria-label', 'See everything you did today');
        fire.style.cursor = 'pointer';
      } else if (fire) fire.removeAttribute('id');
    }
    const svgEl = container.querySelector('svg');
    if (svgEl && a) {
      if (state === 'work' || state === 'idle') lightWindows(svgEl);
      else decorate(svgEl, state === 'fire');
      placeDog(svgEl, a.geo, state === 'fire' || state === 'rest', art.dog);
    }
    if (svgEl && !reduceMotion) addLife(svgEl);
    scheduleVisitors(true);
    clearTimeout(cloudTimer);
    if (svgEl && !reduceMotion && (state === 'work' || state === 'idle')) scheduleClouds(startClouds(svgEl));
    const fire = state === 'fire' && container.querySelector('#fire');
    if (fire && onFireClick) {
      fire.addEventListener('click', onFireClick);
      fire.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onFireClick(); } });
    }
  }

  async function setState(next, count) {
    await ready;
    const changed = next !== state;
    const countChanged = count !== pileCount;
    if (!changed && !countChanged) return;
    if (changed && state !== null && !reduceMotion) {
      container.classList.add('fading');
      await wait(260);
    }
    state = next; pileCount = count;
    draw();
    container.classList.remove('fading');
  }

  // Chop a task: a log drops on the block, the axe falls, the halves fly to the pile.
  async function chop(title) {
    if (state !== 'work') return;
    chopping = true;
    try { await chopInner(title); } finally { chopping = false; }
  }

  async function chopInner(title) {
    const svg = container.querySelector('svg');
    const arm = svg.querySelector('#axeArm');
    const fx = svg.querySelector('#fx');
    const g0 = geo();
    const B = g0.block;
    // Built-in art: arm already sits in a shoulder-origin group. Your art: rotate around the measured shoulder.
    const A = g0.arm
      ? { rest: 0, raise: g0.arm.raise, strike: g0.arm.strike, rot: (a) => `rotate(${a} ${g0.arm.pivot.x} ${g0.arm.pivot.y})` }
      : { rest: 20, raise: 200, strike: 86, rot: (a) => `rotate(${a})` };
    const setArm = (a) => arm && arm.setAttribute('transform', A.rot(a));

    const label = title.length > 26 ? title.slice(0, 25) + '…' : title;
    const g = document.createElementNS(ns, 'g');
    g.innerHTML = `
      <text class="log-label" x="${B.x}" y="${B.y - 46}" text-anchor="middle">${esc(label)}</text>
      <g class="log" transform="translate(${B.x},${B.y})">
        <g class="half L"><rect x="-11" y="-28" width="11" height="28" fill="${C.bark}"/><rect x="-11" y="-28" width="11" height="4" fill="${C.wood}"/>
          <path d="M-8 -22v18M-4 -20v14" stroke="${C.barkD}" stroke-width="1.2"/></g>
        <g class="half R"><rect x="0" y="-28" width="11" height="28" fill="${C.bark}"/><rect x="0" y="-28" width="11" height="4" fill="${C.wood}"/>
          <path d="M4 -24v16M8 -18v14" stroke="${C.barkD}" stroke-width="1.2"/></g>
      </g>`;
    fx.appendChild(g);
    const logEl = g.querySelector('.log');
    const textEl = g.querySelector('.log-label');
    const L = g.querySelector('.half.L');
    const R = g.querySelector('.half.R');

    // 1. log drops onto the block
    await tween(260, (t) => logEl.setAttribute('transform', `translate(${B.x},${lerp(B.y - 60, B.y, t)})`), easeIn);
    // 2. raise the axe
    await tween(380, (t) => setArm(lerp(A.rest, A.raise, t)), easeOut);
    await wait(90);
    // 3. strike!
    await tween(130, (t) => setArm(lerp(A.raise, A.strike, t)), easeIn);
    container.classList.add('shake');
    setTimeout(() => container.classList.remove('shake'), 220);

    // chips
    const chips = [];
    for (let i = 0; i < 7; i++) {
      const c = document.createElementNS(ns, 'rect');
      c.setAttribute('width', '3'); c.setAttribute('height', '2'); c.setAttribute('fill', i % 2 ? C.wood : C.woodD);
      fx.appendChild(c); chips.push({ c, vx: (Math.random() - 0.5) * 70, vy: -30 - Math.random() * 40 });
    }
    const chipsDone = tween(450, (t) => chips.forEach(({ c, vx, vy }) => {
      c.setAttribute('x', B.x + vx * t); c.setAttribute('y', B.y - 26 + vy * t + 140 * t * t); c.setAttribute('opacity', 1 - t);
    }));

    // 4. halves split apart while the arm returns
    const armBack = tween(420, (t) => setArm(lerp(A.strike, A.rest, t)), easeInOut);
    await tween(220, (t) => {
      L.setAttribute('transform', `translate(${-10 * t},${2 * t}) rotate(${-28 * t} -5 0)`);
      R.setAttribute('transform', `translate(${10 * t},${2 * t}) rotate(${28 * t} 5 0)`);
    }, easeOut);

    // 5. halves fly onto the woodpile
    const slots = g0.pile ? figmaSlots(g0.pile) : pileSlots(PILE_OUT.x0, PILE_OUT.baseY, PILE_OUT.r);
    const target = slots[Math.min(pileCount, slots.length - 1)];
    const dx = target.x - B.x, dy = target.y - B.y + 14;
    await tween(560, (t) => {
      const arc = -70 * Math.sin(Math.PI * t);
      const s = lerp(1, 0.55, t);
      L.setAttribute('transform', `translate(${lerp(-10, dx, t)},${lerp(2, dy, t) + arc}) rotate(${lerp(-28, -200, t)} -5 -14) scale(${s})`);
      R.setAttribute('transform', `translate(${lerp(10, dx, t)},${lerp(2, dy, t) + arc}) rotate(${lerp(28, 220, t)} 5 -14) scale(${s})`);
      textEl.setAttribute('opacity', 1 - t);
    }, easeInOut);
    await Promise.all([armBack, chipsDone]);
    if (g0.arm) arm.removeAttribute('transform');

    // 6. the pile grows
    pileCount += 1;
    fx.innerHTML = '';
    svg.querySelector('#pile').innerHTML = renderPile(pileCount, true);
    await wait(320);
  }

  return { setState, chop, get state() { return state; } };
}
