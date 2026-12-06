// "Soldier": the app's small mascot. One SVG drawn in code, with moods for what is happening and a
// uniform that follows your rank: a helmet with chevrons for enlisted ranks, a beret for officers
// and a peaked cap for General. Earned medals show as ribbons on his chest.

const C = {
  skin: '#EFC39E', skinShade: '#DDA47C', cheek: '#F3927B', ink: '#1B2233', mouth: '#5A2328', tongue: '#E46D72',
  coat: '#6E7D3F', coatShade: '#56632F', coatLight: '#86964F', trousers: '#4E5A2A', boot: '#1A1E27',
  helmet: '#5E6E33', helmetRim: '#4A5726', strap: '#38431D', brass: '#E3AC3E', brassDeep: '#A8761C',
  beret: '#7C2434', beretRim: '#5B1826', cap: '#1D2B4D', visor: '#0E1422', star: '#FFF3D6', sweat: '#7CC8FF', apple: '#E0453F',
};

export const MOODS = ['ready', 'salute', 'cheer', 'flex', 'think', 'eat', 'sleep', 'worried'];

const arm = (d) => `<path d="${d}" fill="none" stroke="${C.coat}" stroke-width="11.5" stroke-linecap="round" stroke-linejoin="round"/>`;
const hand = (x, y, r = 5.8) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.skin}"/>`;

const ARMS = {
  ready: () => arm('M40 94 Q31 105 33 120') + hand(33, 121) + arm('M80 94 Q89 105 87 120') + hand(87, 121),
  salute: () => arm('M40 94 Q31 105 33 120') + hand(33, 121) + arm('M80 94 L96 79 L85 54')
    + `<ellipse cx="83" cy="51" rx="7.5" ry="4.6" transform="rotate(-32 83 51)" fill="${C.skin}"/>`,
  cheer: () => arm('M40 94 L27 79 L22 59') + hand(22, 56, 6.2) + arm('M80 94 L93 79 L98 59') + hand(98, 56, 6.2),
  // Double biceps: both arms flexed.
  flex: () => arm('M40 94 L20 97 L23 75') + arm('M80 94 L100 97 L97 75')
    + `<ellipse cx="30" cy="91" rx="8.5" ry="6.8" fill="${C.coat}"/><ellipse cx="32" cy="88.5" rx="4" ry="2.2" fill="${C.coatLight}" opacity=".7"/>`
    + `<ellipse cx="90" cy="91" rx="8.5" ry="6.8" fill="${C.coat}"/><ellipse cx="88" cy="88.5" rx="4" ry="2.2" fill="${C.coatLight}" opacity=".7"/>`
    + hand(23, 72, 6.2) + hand(97, 72, 6.2),
  think: () => arm('M40 94 Q31 105 33 120') + hand(33, 121) + arm('M80 94 L89 109 L69 89') + hand(67, 87),
  eat: () => arm('M40 94 Q31 105 33 120') + hand(33, 121) + arm('M80 94 L93 104 L81 86')
    + `<g><circle cx="79" cy="80" r="8" fill="${C.apple}"/><circle cx="76" cy="77" r="2.4" fill="#fff" opacity=".45"/><path d="M79 72 q1 -4 4 -5" stroke="#5A3A1E" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M80 71 q5 -5 9 -2 q-4 4 -9 2z" fill="#4FBF7A"/></g>` + hand(82, 87, 5.4),
  sleep: () => arm('M40 94 Q33 106 37 119') + hand(37, 120) + arm('M80 94 Q87 106 83 119') + hand(83, 120),
  worried: () => arm('M40 94 Q35 108 49 116') + hand(51, 116) + arm('M80 94 Q85 108 71 116') + hand(69, 116),
};

const EYES = {
  open: (dx = 0, dy = 0) => `<g class="m-eyes"><ellipse cx="49" cy="62" rx="6.6" ry="7.8" fill="#fff"/><ellipse cx="71" cy="62" rx="6.6" ry="7.8" fill="#fff"/>
    <ellipse cx="${50 + dx}" cy="${63 + dy}" rx="3.7" ry="4.5" fill="${C.ink}"/><ellipse cx="${70 + dx}" cy="${63 + dy}" rx="3.7" ry="4.5" fill="${C.ink}"/>
    <circle cx="${51.4 + dx}" cy="${61 + dy}" r="1.5" fill="#fff"/><circle cx="${71.4 + dx}" cy="${61 + dy}" r="1.5" fill="#fff"/></g>`,
  happy: () => `<path d="M43 64 Q49 56 55 64 M65 64 Q71 56 77 64" fill="none" stroke="${C.ink}" stroke-width="3.2" stroke-linecap="round"/>`,
  closed: () => `<path d="M43 61 Q49 66 55 61 M65 61 Q71 66 77 61" fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>`,
};

const BROWS = {
  neutral: 'M43 52 Q49 49.5 55 52 M65 52 Q71 49.5 77 52',
  firm: 'M43 50.5 L55 53.5 M65 53.5 L77 50.5',
  worried: 'M43 53.5 L55 50 M65 50 L77 53.5',
  happy: 'M43 51 Q49 47.5 55 51 M65 51 Q71 47.5 77 51',
  think: 'M43 51 Q49 49 55 52 M65 49 Q71 46.5 77 49.5',
};

const MOUTHS = {
  smile: `<path d="M52 72 Q60 79.5 68 72" fill="none" stroke="${C.mouth}" stroke-width="2.6" stroke-linecap="round"/>`,
  grin: `<path d="M49.5 70.5 Q60 85 70.5 70.5 Z" fill="${C.mouth}"/><path d="M52 71.2 L68 71.2 L67 73.4 L53 73.4 Z" fill="#fff"/><ellipse cx="60" cy="79" rx="4.6" ry="2.6" fill="${C.tongue}"/>`,
  firm: `<path d="M53 74 Q60 77.5 67 74" fill="none" stroke="${C.mouth}" stroke-width="2.6" stroke-linecap="round"/>`,
  wavy: `<path d="M51.5 76 Q55.5 72.5 60 76 Q64.5 79.5 68.5 76" fill="none" stroke="${C.mouth}" stroke-width="2.4" stroke-linecap="round"/>`,
  o: `<ellipse cx="60" cy="75.5" rx="3.3" ry="4.2" fill="${C.mouth}"/>`,
  flat: `<path d="M54 75 Q60 73.5 66 74.5" fill="none" stroke="${C.mouth}" stroke-width="2.4" stroke-linecap="round"/>`,
};

const FACE = {
  ready: [EYES.open(), BROWS.firm, MOUTHS.smile],
  salute: [EYES.open(), BROWS.firm, MOUTHS.firm],
  cheer: [EYES.happy(), BROWS.happy, MOUTHS.grin],
  flex: [EYES.happy(), BROWS.firm, MOUTHS.grin],
  think: [EYES.open(1.6, -2.2), BROWS.think, MOUTHS.flat],
  eat: [EYES.happy(), BROWS.happy, MOUTHS.o],
  sleep: [EYES.closed(), BROWS.neutral, MOUTHS.o],
  worried: [EYES.open(0, 0.8), BROWS.worried, MOUTHS.wavy],
};

const chevrons = (n, y = 27) => [...Array(n)].map((_, i) => `<path d="M53 ${y + i * 4.2} L60 ${y + 4.5 + i * 4.2} L67 ${y + i * 4.2}" fill="none" stroke="${C.brass}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
const star = (cx, cy, r, fill = C.star) => {
  const p = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.45 : r; p.push(`${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`); }
  return `<polygon points="${p.join(' ')}" fill="${fill}"/>`;
};

function headgear(rank) {
  if (rank >= 10) {
    // General: peaked cap with brass braid and three stars.
    return `<path d="M21 40 C19 22 38 11 60 11 C83 11 101 21 99 40 C80 35 40 35 21 40 Z" fill="${C.cap}"/>
      <path d="M33 21 C42 15 51 14 60 14" stroke="#fff" stroke-opacity=".16" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M25 39 C44 35 76 35 95 39 L95 46 C76 42 44 42 25 46 Z" fill="${C.brass}"/><path d="M25 42.4 C44 38.6 76 38.6 95 42.4" stroke="${C.brassDeep}" stroke-width="1.2" fill="none"/>
      <path d="M28 45 Q60 59 92 45 Q88 53.5 60 55.5 Q32 53.5 28 45 Z" fill="${C.visor}"/><path d="M31 48 Q60 58.5 89 48" stroke="${C.brass}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      ${star(50, 27, 3.8)}${star(60, 25.5, 3.8)}${star(70, 27, 3.8)}`;
  }
  if (rank >= 6) {
    // Officers: beret with a brass badge carrying bars (Lieutenant, Captain) or stars (Major, Colonel).
    const marks = rank === 6 ? '<rect x="40.5" y="34.4" width="7" height="2" rx=".6" fill="#FFF3D6"/>'
      : rank === 7 ? '<rect x="40.5" y="32.8" width="7" height="1.8" rx=".6" fill="#FFF3D6"/><rect x="40.5" y="36" width="7" height="1.8" rx=".6" fill="#FFF3D6"/>'
        : rank === 8 ? star(44, 35.2, 3) : star(41.6, 35.2, 2.4) + star(46.4, 35.2, 2.4);
    return `<path d="M25 44 C26 22 44 13 63 13 C84 14 97 24 96 36 C95 44 86 44 80 43 C64 39 44 42 31 47 C26 49 24 47 25 44 Z" fill="${C.beret}"/>
      <path d="M40 21 C48 16 56 15 64 15" stroke="#fff" stroke-opacity=".14" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M27 45 C44 39 70 37 92 42 L92 47 C70 42 45 44 28 50 Z" fill="${C.beretRim}"/>
      <path d="M44 28 L50 31 L50 38 Q44 42 38 38 L38 31 Z" fill="${C.brass}" stroke="${C.brassDeep}" stroke-width="1"/>${marks}`;
  }
  // Enlisted: steel helmet with chevrons; Staff Sergeant adds a rocker.
  const n = rank <= 1 ? 0 : Math.min(3, rank - 1);
  const rocker = rank === 5 ? `<path d="M53 40.5 Q60 44.5 67 40.5" fill="none" stroke="${C.brass}" stroke-width="2.4" stroke-linecap="round"/>` : '';
  const stud = rank <= 1 ? `<circle cx="60" cy="31" r="2.6" fill="${C.brass}"/>` : '';
  return `<path d="M28 45 C28 24 42 12 60 12 C78 12 92 24 92 45 Z" fill="${C.helmet}"/>
    <path d="M37 25 C43 18 51 15 59 15" stroke="#fff" stroke-opacity=".2" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <path d="M24 45 C40 39 80 39 96 45 C97 50 94 51 92 51 C76 46 44 46 28 51 C26 51 23 50 24 45 Z" fill="${C.helmetRim}"/>
    ${stud}${chevrons(n, rank === 5 ? 24 : 26)}${rocker}`;
}

function ribbons(list = []) {
  if (!list.length) return '';
  const rows = list.slice(0, 2);
  return rows.map((stripes, r) => {
    const w = 13 / stripes.length;
    return stripes.map((c, i) => `<rect x="${(43.5 + i * w).toFixed(2)}" y="${100 + r * 4.6}" width="${(w + 0.2).toFixed(2)}" height="4.2" fill="${c}"/>`).join('')
      + `<rect x="43.5" y="${100 + r * 4.6}" width="13" height="4.2" fill="none" stroke="#000" stroke-opacity=".35" stroke-width=".6"/>`;
  }).join('');
}

/**
 * The mascot as an SVG string.
 * mood: ready | salute | cheer | flex | think | eat | sleep | worried
 * rank: 1..10 (sets the headgear and insignia); ribbons: up to two arrays of ribbon colours.
 */
export function soldier({ mood = 'ready', rank = 1, ribbons: rb = [], size = 120, label = 'Soldier', idle = true } = {}) {
  const m = FACE[mood] ? mood : 'ready';
  const [eyes, brows, mouth] = FACE[m];
  const officer = rank >= 6;
  const extra = m === 'sleep'
    ? '<g class="m-z"><text x="90" y="30" font-size="13" font-weight="800" fill="#A3B0C6">z</text><text x="99" y="19" font-size="10" font-weight="800" fill="#74839D">z</text></g>'
    : m === 'worried' ? `<path d="M93 34 C96 40 98 43 95.5 45.6 C93.4 47.8 89.8 46.6 89.6 43.6 C89.5 41 91.6 38 93 34 Z" fill="${C.sweat}"/>`
      : m === 'think' ? '<g class="m-q"><circle cx="99" cy="26" r="2.2" fill="#A3B0C6"/><circle cx="104" cy="17" r="3.2" fill="#A3B0C6"/></g>' : '';
  return `<svg class="mascot mood-${m}${idle ? ' idle' : ''}" viewBox="0 0 120 156" width="${size}" height="${Math.round(size * 1.3)}" role="img" aria-label="${label}">
    <ellipse cx="60" cy="150" rx="30" ry="4.5" fill="#000" opacity=".32"/>
    <g class="m-bob">
      <rect x="39" y="139" width="19" height="9.5" rx="4.2" fill="${C.boot}"/><rect x="62" y="139" width="19" height="9.5" rx="4.2" fill="${C.boot}"/>
      <rect x="42" y="126" width="15" height="16" rx="4" fill="${C.trousers}"/><rect x="63" y="126" width="15" height="16" rx="4" fill="${C.trousers}"/>
      <path d="M38 98 C38 90 44 86 52 86 L68 86 C76 86 82 90 82 98 L83 124 C83 128 80 131 76 131 L44 131 C40 131 37 128 37 124 Z" fill="${C.coat}"/>
      <path d="M70 87 C77 88 82 92 82 99 L83 124 C83 128 80 131 76 131 L70 131 Z" fill="${C.coatShade}" opacity=".55"/>
      <path d="M52 86 L60 97 L68 86 Z" fill="#3E4921"/>
      <path d="M50 86 L59 98 L54.5 99.5 L46.5 88.5 Z M70 86 L61 98 L65.5 99.5 L73.5 88.5 Z" fill="${C.coatLight}"/>
      ${officer ? `<rect x="38" y="88" width="11" height="4.5" rx="2" fill="${C.brass}"/><rect x="71" y="88" width="11" height="4.5" rx="2" fill="${C.brass}"/>` : ''}
      <circle cx="60" cy="104.5" r="1.8" fill="${C.brass}"/><circle cx="60" cy="112" r="1.8" fill="${C.brass}"/>
      ${ribbons(rb)}
      <rect x="37" y="117.5" width="46" height="6.5" rx="1.2" fill="#2E2A1E"/><rect x="55.5" y="116.5" width="9" height="8.5" rx="2" fill="${C.brass}"/><rect x="58" y="119" width="4" height="3.5" rx="1" fill="${C.brassDeep}"/>
      <rect x="53" y="79" width="14" height="10" rx="3" fill="${C.skinShade}"/>
      <circle cx="33" cy="60" r="6" fill="${C.skinShade}"/><circle cx="87" cy="60" r="6" fill="${C.skin}"/>
      <circle cx="60" cy="56" r="28" fill="${C.skin}"/>
      <path d="M74 32 C84 38 89 48 88 60 C87 72 79 81 68 83.5 C78 76 83 66 82 55 C81 45 78 38 74 32 Z" fill="${C.skinShade}" opacity=".55"/>
      <ellipse cx="40.5" cy="70" rx="5.2" ry="3.1" fill="${C.cheek}" opacity=".5"/><ellipse cx="79.5" cy="70" rx="5.2" ry="3.1" fill="${C.cheek}" opacity=".5"/>
      ${eyes}
      <path d="${brows}" fill="none" stroke="#3A2A1E" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M57.5 68.5 Q60 70.6 62.5 68.5" fill="none" stroke="#C98A62" stroke-width="1.8" stroke-linecap="round"/>
      ${mouth}
      ${rank < 6 ? `<path d="M30 47 C32 75 46 86 60 86 C74 86 88 75 90 47" fill="none" stroke="${C.strap}" stroke-width="2.4" stroke-linecap="round"/>` : ''}
      ${headgear(rank)}
      ${ARMS[m]()}
      ${extra}
    </g></svg>`;
}

/** Mascot with a speech bubble, laid out for the screens. */
export function soldierSays(text, opts = {}) {
  return `<div class="coach${opts.compact ? ' compact' : ''}">${soldier({ size: opts.size || 84, ...opts })}<p class="coach-say">${text}</p></div>`;
}
