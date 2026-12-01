// Keyframes for every exercise demonstration (see figure.js for the rig).
// Side view faces right. Coordinates: ground at y=113, limb contact points at y=C.
const C = 110.5;
const TOTAL = 72.5;     // ankle to shoulder, straight body
const TOTAL_K = 52.5;   // knee to shoulder, straight body
const TOR = 32;
const deg = (r) => (r * 180) / Math.PI;

/** Hip and torso angle for a straight line from a base point (ankle/knee) to the shoulder. */
function line(base, S) {
  const dx = S[0] - base[0], dy = S[1] - base[1];
  const d = Math.hypot(dx, dy);
  const u = [dx / d, dy / d];
  return { hip: [S[0] - u[0] * TOR, S[1] - u[1] * TOR], t: deg(Math.atan2(u[1], u[0])) };
}
const shoulderAt = (base, sy, total = TOTAL) => [base[0] + Math.sqrt(Math.max(0, total * total - (base[1] - sy) ** 2)), sy];

const box = (x, w, top) => ({ t: 'box', x, w, top });
const wall = (x) => ({ t: 'wall', x });

// ---------- shared poses ----------
function pushup({ ankle = [46, C - 5], handY = C, top = 30, bot = 9, handDX = 0 } = {}) {
  const St = shoulderAt(ankle, handY - top), Sb = shoulderAt(ankle, handY - bot);
  const hx = (St[0] + Sb[0]) / 2 + handDX;
  const pose = (S) => ({
    ...line(ankle, S), a: [[hx, handY], [hx - 1.5, handY]], l: [ankle, [ankle[0] - 1.5, ankle[1]]],
    eh: [[-1, -0.4], [-1, -0.4]], f: [100, 100],
  });
  const frames = [pose(St), pose(Sb)];
  frames.hx = hx;
  return frames;
}

function kneePush({ knee = [72, C], top = 29, bot = 9 } = {}) {
  const pose = (sy) => {
    const S = shoulderAt(knee, sy, TOTAL_K);
    const hx = shoulderAt(knee, C - top, TOTAL_K)[0] + 2;
    return { ...line(knee, S), a: [[hx, C], [hx - 1.5, C]], l: [[knee[0] - 19, C - 2.5], [knee[0] - 20, C - 2.5]], eh: [[-1, -0.4], [-1, -0.4]], kh: [[0, 1], [0, 1]], f: [185, 185] };
  };
  return [pose(C - top), pose(C - bot)];
}

function forearmPlank({ ankle = [44, C - 5], lift = 0, reach = 15 } = {}) {
  const S = shoulderAt(ankle, C - 16.5 - lift);
  return { ...line(ankle, S), a: [[S[0] + reach, C], [S[0] + reach - 1.5, C]], eh: [[0, 1], [0, 1]], l: [ankle, [ankle[0] - 1.5, ankle[1]]], f: [100, 100] };
}

function highPlank(ankle = [46, C - 5]) {
  const S = shoulderAt(ankle, C - 30);
  return { ...line(ankle, S), a: [[S[0] + 1, C], [S[0] - 0.5, C]], eh: [[-1, -0.4], [-1, -0.4]], l: [ankle, [ankle[0] - 1.5, ankle[1]]], f: [100, 100] };
}

const stand = (x = 100, dy = 0) => ({
  hip: [x, 70 + dy], t: -90, a: [[x + 3, 69 + dy], [x, 69 + dy]], l: [[x + 1, C + dy], [x - 1, C + dy]],
  eh: [[-1, 0.3], [-1, 0.3]], kh: [[1, 0], [1, 0]], f: [0, 0],
});

const standF = (x = 100) => ({
  hip: [x, 70], t: -90, a: [[x + 13, 68], [x - 13, 68]], l: [[x + 7, C], [x - 7, C]],
  eh: [[1, 0], [-1, 0]], kh: [[1, 0], [-1, 0]], f: [12, 168],
});

const squatBottom = (x = 100) => ({
  hip: [x - 14, 92], t: -55, h: -72, a: [[x + 34, 64], [x + 32, 65]], l: [[x + 1, C], [x - 1, C]],
  eh: [[0, 1], [0, 1]], kh: [[1, -0.3], [1, -0.3]], f: [0, 0],
});

const supine = (hipX = 96, o = {}) => ({
  hip: [hipX, C - 1], t: 180, h: 180, a: [[hipX - 6, C], [hipX - 7.5, C]], l: [[hipX + 40, C - 1.5], [hipX + 38.5, C - 1.5]],
  eh: [[0, -1], [0, -1]], kh: [[0, -1], [0, -1]], f: [-75, -75], ...o,
});

const prone = (hipX = 78, o = {}) => ({
  hip: [hipX, C - 1], t: 0, h: 0, a: [[hipX + 63, C - 1], [hipX + 61.5, C - 1]], l: [[hipX - 40, C - 1.5], [hipX - 38.5, C - 1.5]],
  eh: [[0, -1], [0, -1]], kh: [[0, 1], [0, 1]], f: [180, 180], ...o,
});

const quad = (o = {}) => ({
  hip: [99, 86], t: -10.6, h: -10, a: [[131, C], [129.5, C]], l: [[79, C - 1], [80.5, C - 1]],
  eh: [[-1, 0], [-1, 0]], kh: [[0, 1], [0, 1]], f: [180, 180], ...o,
});

const crouch = (x = 100) => ({
  hip: [x - 8, 95], t: -14, h: -5, a: [[x + 28, C], [x + 26.5, C]], l: [[x + 1, C], [x - 0.5, C]],
  eh: [[-1, 0], [-1, 0]], kh: [[1, -0.4], [1, -0.4]], f: [0, 0],
});

function plankToHands(hx, ankleY = C - 5) {
  const ax = hx - Math.sqrt(TOTAL * TOTAL - (ankleY - (C - 30)) ** 2);
  const ankle = [ax, ankleY];
  return { ...line(ankle, [hx, C - 30]), a: [[hx, C], [hx - 1.5, C]], l: [ankle, [ax - 1.5, ankleY]], eh: [[-1, -0.4], [-1, -0.4]], f: [100, 100] };
}

const jump = (x = 100) => ({
  hip: [x, 58], t: -90, a: [[x + 8, -2], [x + 4, -2]], l: [[x + 1, C - 12], [x - 0.5, C - 12]],
  eh: [[1, 0], [1, 0]], kh: [[1, 0], [1, 0]], f: [70, 70],
});

const shift = (p, dx, dy = 0) => ({
  ...p, hip: [p.hip[0] + dx, p.hip[1] + dy],
  a: p.a.map((q) => [q[0] + dx, q[1] + dy]), l: p.l.map((q) => [q[0] + dx, q[1] + dy]),
});

// ---------- pushing ----------
const incline = pushup({ ankle: [36, C - 5], handY: 84, top: 30, bot: 11 });
const decline = pushup({ ankle: [36, 80], top: 30, bot: 9 });
const fp = forearmPlank();
const fpS = shoulderAt([44, C - 5], C - 25);

function wallPush() {
  const ankle = [96, C], wx = 150;
  const S = (sx) => [sx, ankle[1] - Math.sqrt(TOTAL * TOTAL - (sx - ankle[0]) ** 2)];
  const St = S(wx - 30), Sb = S(wx - 13);
  const hy = (St[1] + Sb[1]) / 2;
  const pose = (Sh) => ({ ...line(ankle, Sh), a: [[wx - 2.5, hy], [wx - 2.5, hy + 1.5]], l: [ankle, [ankle[0] - 1.5, ankle[1]]], eh: [[0, 1], [0, 1]], f: [-10, -10] });
  return [pose(St), pose(Sb)];
}

const pikeTop = { hip: [88, 67.7], t: 42.9, h: 62, a: [[134, C], [132.5, C]], l: [[74, C - 4.5], [72.5, C - 4.5]], eh: [[-1, 0], [-1, 0]], kh: [[1, 0], [1, 0]], f: [60, 60] };
const pikeBot = { ...pikeTop, hip: [97.4, 72.6], t: 42, h: 35 };
const ePikeTop = { hip: [104, 50], t: 75.2, h: 88, a: [[120, C], [118.5, C]], l: [[70.5, 73.5], [69, 73.5]], eh: [[-1, 0], [-1, 0]], kh: [[-0.4, 1], [-0.4, 1]], f: [60, 60] };
const ePikeBot = { ...ePikeTop, hip: [108, 58], t: 78, h: 92 };

const hp = highPlank();

// ---------- lying top view (prone, seen from above) ----------
const top = (hands, eh = [[0, 1], [0, -1]]) => ({ hip: [70, 60], t: 0, h: 0, a: hands, l: [[30, 66], [30, 54]], eh, kh: [[0, 1], [0, -1]], f: [180, 180] });

export const DEMOS = {
  pushup: { frames: pushup(), grip: 'standard' },
  wide_pushup: { frames: pushup(), grip: 'wide' },
  close_pushup: { frames: pushup(), grip: 'close' },
  diamond_pushup: { frames: pushup(), grip: 'diamond' },
  archer_pushup: { frames: pushup({ bot: 12 }), grip: 'archer' },
  knee_pushup: { frames: kneePush() },
  incline_pushup: { frames: incline, props: [box(incline.hx - 16, 44, 86.5)] },
  wall_pushup: { frames: wallPush(), props: [wall(150)] },
  decline_pushup: { frames: decline, props: [box(14, 34, 86)] },
  pseudo_planche_pushup: { frames: pushup({ handDX: -13, top: 26, bot: 10 }), grip: 'pseudo' },
  sphinx_pushup: {
    frames: [
      fp,
      { ...line([44, C - 5], fpS), a: fp.a, eh: [[-1, 0.4], [-1, 0.4]], l: fp.l, f: fp.f },
    ],
  },
  floor_dip: {
    frames: [
      { hip: [98.5, 100], t: -145.8, h: -60, a: [[72, C], [70.5, C]], l: [[128, C], [126.5, C]], eh: [[-1, 0], [-1, 0]], kh: [[0.3, -1], [0.3, -1]], f: [0, 0] },
      { hip: [102.8, 108], t: -154, h: -55, a: [[72, C], [70.5, C]], l: [[128, C], [126.5, C]], eh: [[-1, 0], [-1, 0]], kh: [[0.3, -1], [0.3, -1]], f: [0, 0] },
    ],
  },
  chair_dip: {
    props: [box(26, 38, 82)],
    frames: [
      { hip: [66.3, 80.8], t: -96, h: -80, a: [[62, 79.5], [60.5, 79.5]], l: [[118, C], [116.5, C]], eh: [[-1, -0.2], [-1, -0.2]], kh: [[0.3, -1], [0.3, -1]], f: [0, 0] },
      { hip: [70.6, 95.5], t: -100, h: -80, a: [[62, 79.5], [60.5, 79.5]], l: [[118, C], [116.5, C]], eh: [[-1, -0.2], [-1, -0.2]], kh: [[0.3, -1], [0.3, -1]], f: [0, 0] },
    ],
  },

  pike_pushup: { frames: [pikeTop, pikeBot] },
  elevated_pike_pushup: { frames: [ePikeTop, ePikeBot], props: [box(46, 38, 78)] },
  shoulder_taps: {
    frames: [hp, { ...hp, a: [[hp.hip[0] + 30, hp.hip[1] - 10], hp.a[1]], eh: [[-1, 0.8], hp.eh[1]] }, hp, { ...hp, a: [hp.a[0], [hp.hip[0] + 29, hp.hip[1] - 9]], eh: [hp.eh[0], [-1, 0.8]] }],
    dur: 650, hold: 200,
  },
  prone_ytw: {
    view: 'top', props: [{ t: 'mat', x: 14, y: 14, w: 172, h: 92 }],
    frames: [top([[128, 84], [128, 36]]), top([[104, 96], [104, 24]]), top([[108, 83], [108, 37]], [[-1, 0.4], [-1, -0.4]])],
    dur: 900, hold: 700,
  },
  arm_circles: {
    view: 'front', dur: 260, hold: 0,
    frames: [[0, -5], [4, 0], [0, 5], [-4, 0]].map(([dx, dy]) => ({ ...standF(), a: [[139 + dx, 38 + dy], [61 - dx, 38 + dy]], eh: [[0, -1], [0, -1]] })),
  },
  plank_to_dog: {
    frames: [
      highPlank([52, C - 5]),
      { hip: [76, 71], t: 40.5, h: 75, a: [[121, C], [119.5, C]], l: [[53, C - 4], [51.5, C - 4]], eh: [[-1, 0], [-1, 0]], kh: [[1, 0], [1, 0]], f: [40, 40] },
    ],
    dur: 1300,
  },

  // ---------- back ----------
  reverse_snow_angel: {
    view: 'top', props: [{ t: 'mat', x: 14, y: 14, w: 172, h: 92 }],
    frames: [top([[78, 76], [78, 44]]), top([[104, 98], [104, 22]]), top([[128, 86], [128, 34]]), top([[104, 98], [104, 22]])],
    pingpong: false, dur: 1000, hold: 250,
  },
  superman: {
    frames: [prone(78), prone(78, { t: -9, h: -12, a: [[140, 99], [138.5, 99]], l: [[39, 101], [40.5, 101]] })],
    dur: 1000, hold: 600,
  },
  swimmers: {
    frames: [
      prone(78, { t: -6, h: -8, a: [[140, 97], [139.5, 106]], l: [[39, 107], [40.5, 99]] }),
      prone(78, { t: -6, h: -8, a: [[140, 106], [139.5, 97]], l: [[39, 99], [40.5, 107]] }),
    ],
    dur: 420, hold: 60,
  },
  prone_cobra: {
    frames: [prone(78, { a: [[80, C], [78.5, C]] }), prone(78, { t: -10, h: -10, a: [[81, 99], [79.5, 100]], eh: [[0, -1], [0, -1]] })],
    dur: 1100, hold: 1600,
  },
  bird_dog: {
    frames: [quad(), quad({ a: [[161, 76], [129.5, C]], l: [[79, C - 1], [58, 84]] }), quad(), quad({ a: [[131, C], [160, 77]], l: [[58, 84], [80.5, C - 1]] })],
    dur: 1000, hold: 500,
  },
  reverse_plank: {
    frames: [
      { hip: [94, C - 1], t: -152.6, h: -120, a: [[63, C], [61.5, C]], l: [[134, C - 4], [132.5, C - 4]], eh: [[-1, 0], [-1, 0]], kh: [[0, -1], [0, -1]], f: [-60, -60] },
      { ...line([134, 106], [64, 82]), h: -140, a: [[63, C], [61.5, C]], l: [[134, 106], [132.5, 106]], eh: [[-1, 0], [-1, 0]], kh: [[0, -1], [0, -1]], f: [-60, -60] },
    ],
    dur: 1100, hold: 1400,
  },
  good_morning: {
    frames: [
      { ...stand(), a: [[104, 52], [103, 53]], eh: [[0.5, 1], [0.5, 1]] },
      { ...stand(), hip: [87, 72], t: -12, h: -20, a: [[120, 77], [119, 78]], eh: [[0.5, 1], [0.5, 1]] },
    ],
    dur: 1300,
  },
  self_resisted_curl: {
    frames: [
      { ...stand(), a: [[103, 69], [104, 66]], eh: [[-0.4, 1], [1, 0.6]] },
      { ...stand(), a: [[109, 44], [110, 41]], eh: [[-0.4, 1], [1, 0.6]] },
    ],
    dur: 1500,
  },
  leg_resisted_curl: {
    props: [box(58, 38, 82)],
    frames: [
      { hip: [84, 79], t: -75, h: -85, a: [[97, 78], [95.5, 79]], l: [[108, C], [106, C]], eh: [[0, 1], [0, 1]], kh: [[1, -0.5], [1, -0.5]], f: [0, 0] },
      { hip: [84, 79], t: -75, h: -85, a: [[97, 65], [95.5, 66]], l: [[112, 86], [106, C]], eh: [[0, 1], [0, 1]], kh: [[0.2, -1], [1, -0.5]], f: [20, 0] },
    ],
    dur: 1400,
  },

  // ---------- legs ----------
  squat: { frames: [stand(), squatBottom()], dur: 1200 },
  reverse_lunge: {
    frames: [
      stand(),
      { ...stand(), hip: [99, 76], l: [[101, C], [86, C - 12]], kh: [[1, 0], [0.2, 1]], f: [0, 40] },
      { hip: [98, 89], t: -88, a: [[101, 88], [98, 88]], l: [[118, C], [74, C - 4]], eh: [[-1, 0.3], [-1, 0.3]], kh: [[1, -0.6], [0, 1]], f: [0, 60] },
      { ...stand(), hip: [99, 76], l: [[101, C], [86, C - 12]], kh: [[1, 0], [0.2, 1]], f: [0, 40] },
    ],
    pingpong: false, dur: 650, hold: 150,
  },
  split_squat: {
    frames: [
      { hip: [97, 74], t: -88, a: [[100, 73], [97, 73]], l: [[116, C], [74, C - 4]], kh: [[1, -0.6], [0, 1]], f: [0, 60] },
      { hip: [97, 90], t: -88, a: [[100, 89], [97, 89]], l: [[116, C], [74, C - 4]], kh: [[1, -0.6], [0, 1]], f: [0, 60] },
    ],
    dur: 1200,
  },
  bulgarian_split_squat: {
    props: [box(52, 34, 94)],
    frames: [
      { hip: [98, 76], t: -84, a: [[102, 75], [99, 75]], l: [[116, C], [79, 90]], kh: [[1, -0.6], [0.2, 1]], f: [0, 175] },
      { hip: [96, 91], t: -84, a: [[100, 90], [97, 90]], l: [[116, C], [79, 90]], kh: [[1, -0.6], [0.2, 1]], f: [0, 175] },
    ],
    dur: 1300,
  },
  glute_bridge: {
    frames: [
      supine(86, { a: [[82, C], [80.5, C]], l: [[114, C], [112.5, C]], f: [0, 0] }),
      supine(88, { hip: [88, 92], t: 154.9, a: [[84, C], [82.5, C]], l: [[114, C], [112.5, C]], f: [0, 0] }),
    ],
    dur: 1000, hold: 500,
  },
  single_leg_bridge: {
    frames: [
      supine(86, { a: [[82, C], [80.5, C]], l: [[114, C], [122, 96]], kh: [[0, -1], [0, -1]], f: [0, -30] }),
      supine(88, { hip: [88, 92], t: 154.9, a: [[84, C], [82.5, C]], l: [[114, C], [126, 78]], f: [0, -30] }),
    ],
    dur: 1000, hold: 500,
  },
  hamstring_walkout: {
    frames: [
      supine(88, { hip: [88, 92], t: 154.9, a: [[84, C], [82.5, C]], l: [[114, C], [112.5, C]], f: [0, 0] }),
      supine(92, { hip: [92, 98], t: 164.3, a: [[88, C], [86.5, C]], l: [[130, C], [128.5, C]], f: [-20, -20] }),
    ],
    dur: 1400, hold: 300,
  },
  calf_raise: {
    frames: [stand(), { ...stand(100, -6), f: [55, 55] }],
    dur: 800, hold: 400,
  },
  single_leg_calf_raise: {
    frames: [
      { ...stand(), l: [[101, C], [88, 92]], kh: [[1, 0], [0.3, 1]] },
      { ...stand(100, -6), l: [[101, C - 6], [88, 86]], kh: [[1, 0], [0.3, 1]], f: [55, 0] },
    ],
    dur: 800, hold: 400,
  },
  wall_sit: {
    props: [wall(58)],
    frames: [{ hip: [68, 89], t: -90, a: [[80, 84], [78.5, 85]], l: [[90, C], [88.5, C]], eh: [[-0.5, 1], [-0.5, 1]], kh: [[0.5, -1], [0.5, -1]], f: [0, 0] }],
  },
  jump_squat: { frames: [squatBottom(), { ...jump(), a: [[92, 56], [90, 57]], eh: [[-1, 0], [-1, 0]] }], dur: 450, hold: 120 },
  cossack_squat: {
    view: 'front',
    frames: [
      { hip: [100, 76], t: -90, a: [[104, 54], [96, 54]], l: [[126, C], [74, C]], eh: [[1, 0.5], [-1, 0.5]], kh: [[1, 0], [-1, 0]], f: [12, 168] },
      { hip: [116, 94], t: -80, a: [[124, 74], [118, 74]], l: [[126, C], [74, C]], eh: [[1, 0.5], [-1, 0.5]], kh: [[1, -0.6], [-1, 0]], f: [12, 200] },
      { hip: [100, 76], t: -90, a: [[104, 54], [96, 54]], l: [[126, C], [74, C]], eh: [[1, 0.5], [-1, 0.5]], kh: [[1, 0], [-1, 0]], f: [12, 168] },
      { hip: [84, 94], t: -100, a: [[82, 74], [76, 74]], l: [[126, C], [74, C]], eh: [[1, 0.5], [-1, 0.5]], kh: [[1, 0], [-1, -0.6]], f: [-20, 168] },
    ],
    pingpong: false, dur: 1100, hold: 350,
  },
  skater_squat: {
    frames: [
      { ...stand(), a: [[128, 42], [126, 43]], eh: [[0, 1], [0, 1]], l: [[101, C], [86, 92]], kh: [[1, 0], [0.5, 1]], f: [0, 30] },
      { hip: [88, 93], t: -50, h: -70, a: [[138, 64], [136, 65]], eh: [[0, 1], [0, 1]], l: [[101, C], [66, 104]], kh: [[1, -0.3], [0.2, 1]], f: [0, 170] },
    ],
    dur: 1300,
  },

  // ---------- core ----------
  plank: { frames: [fp] },
  long_lever_plank: { frames: [{ ...forearmPlank({ reach: 28, lift: -1 }), eh: [[0.4, 1], [0.4, 1]] }] },
  side_plank: (() => {
    const ankle = [44, C - 3];
    const S = [115, C - 19];
    const up = { ...line(ankle, S), a: [[S[0] + 7, C], [S[0] + 1, S[1] - 30]], l: [ankle, [ankle[0] - 1, ankle[1] - 1]], eh: [[0, 1], [1, 0]], f: [90, 90] };
    const down = { hip: [85, C - 2], t: -18, a: [[122, C], [116, 64]], l: [ankle, [ankle[0] - 1, ankle[1] - 1]], eh: [[0, 1], [1, 0]], f: [90, 90] };
    return { frames: [down, up], dur: 1000, hold: 1400 };
  })(),
  reverse_crunch: {
    frames: [
      supine(96, { a: [[90, C], [88.5, C]], l: [[117, 88], [115.5, 88]], kh: [[0.2, -1], [0.2, -1]], f: [0, 0] }),
      supine(93, { hip: [93, 100], t: 170, a: [[88, C], [86.5, C]], l: [[96, 68], [94.5, 68]], kh: [[-0.5, -1], [-0.5, -1]], f: [-30, -30] }),
    ],
    dur: 1000,
  },
  leg_raise: {
    frames: [
      supine(96, { a: [[90, C], [88.5, C]], l: [[136, C - 3], [134.5, C - 3]] }),
      supine(96, { a: [[90, C], [88.5, C]], l: [[100, 69], [98.5, 69]], f: [-5, -5] }),
    ],
    dur: 1400,
  },
  dead_bug: (() => {
    const base = supine(96, { a: [[65, 79], [63.5, 79]], l: [[117, 88], [115.5, 88]], kh: [[0.2, -1], [0.2, -1]], eh: [[0, -1], [0, -1]], f: [0, 0] });
    return {
      frames: [
        base,
        { ...base, a: [[34, 104], base.a[1]], l: [base.l[0], [136, 101]], f: [0, -40] },
        base,
        { ...base, a: [base.a[0], [35, 104]], l: [[136, 101], base.l[1]], f: [-40, 0] },
      ],
      pingpong: false, dur: 1100, hold: 300,
    };
  })(),
  hollow_hold: {
    frames: [
      supine(100, { a: [[33, C], [31.5, C]], l: [[139, C - 1.5], [137.5, C - 1.5]] }),
      supine(100, { t: 193, sp: 3, h: 200, a: [[39, 96], [37.5, 96]], l: [[139, 101], [137.5, 101]], f: [-40, -40] }),
    ],
    dur: 1100, hold: 1600,
  },
  v_up: {
    frames: [
      supine(100, { t: 193, sp: 3, h: 200, a: [[39, 96], [37.5, 96]], l: [[139, 101], [137.5, 101]], f: [-40, -40] }),
      supine(100, { t: -135, h: -120, a: [[104, 70], [102.5, 70]], l: [[122, 75], [120.5, 75]], eh: [[0, 1], [0, 1]], f: [-20, -20] }),
    ],
    dur: 900, hold: 250,
  },
  flutter_kicks: {
    frames: [
      supine(96, { h: 195, a: [[94, C], [92.5, C]], l: [[136, 97], [136, 104]], f: [-60, -60] }),
      supine(96, { h: 195, a: [[94, C], [92.5, C]], l: [[136, 104], [136, 97]], f: [-60, -60] }),
    ],
    dur: 330, hold: 40,
  },
  mountain_climber: {
    frames: [
      { ...hp, l: [[96, C - 9], hp.l[1]], kh: [[0.3, 1], [1, 0]] },
      { ...hp, l: [hp.l[0], [95, C - 9]], kh: [[1, 0], [0.3, 1]] },
    ],
    dur: 360, hold: 60,
  },

  // ---------- conditioning ----------
  burpee: {
    frames: [stand(), crouch(), plankToHands(128), crouch(), jump()],
    pingpong: false, dur: 480, hold: 120,
  },
  squat_thrust: { frames: [stand(), crouch(), plankToHands(128), crouch()], pingpong: false, dur: 520, hold: 150 },
  sprawl: {
    frames: [
      stand(), crouch(),
      { hip: [84, C - 2], t: -38, h: -45, a: [[128, C], [126.5, C]], l: [[44, C - 1], [45.5, C - 1]], eh: [[-1, 0], [-1, 0]], kh: [[0, 1], [0, 1]], f: [180, 180] },
      crouch(),
    ],
    pingpong: false, dur: 480, hold: 150,
  },
  bear_crawl: (() => {
    const base = { hip: [92, 88], t: -12, h: -8, a: [[126, C], [124.5, C]], l: [[74, C - 4], [75.5, C - 4]], eh: [[-1, 0], [-1, 0]], kh: [[0.2, 1], [0.2, 1]], f: [100, 100] };
    const stepA = (o) => ({ ...shift(base, o + 4), a: [[126 + o + 9, C], [124.5 + o, C]], l: [[74 + o, C - 4], [75.5 + o + 9, C - 4]] });
    const stepB = (o) => ({ ...shift(base, o + 4), a: [[126 + o, C], [124.5 + o + 9, C]], l: [[74 + o + 9, C - 4], [75.5 + o, C - 4]] });
    return { frames: [shift(base, 0), stepA(0), shift(base, 9), stepB(9), shift(base, 18), stepB(9), shift(base, 9), stepA(0)], pingpong: false, dur: 420, hold: 60 };
  })(),
  commando_plank: (() => {
    const low = forearmPlank({ ankle: [46, C - 5] });
    const high = highPlank([46, C - 5]);
    const mid1 = { ...line([46, C - 5], shoulderAt([46, C - 5], C - 23)), a: [[high.a[0][0], C], low.a[1]], l: low.l, eh: [[-1, -0.4], [0, 1]], f: low.f };
    const mid2 = { ...mid1, a: [low.a[0], [high.a[1][0], C]], eh: [[0, 1], [-1, -0.4]] };
    return { frames: [low, mid1, high, mid2], pingpong: false, dur: 600, hold: 150 };
  })(),
  jumping_jack: {
    view: 'front',
    frames: [standF(), { hip: [100, 68], t: -90, a: [[114, 6], [86, 6]], l: [[120, C - 2], [80, C - 2]], eh: [[1, 0], [-1, 0]], kh: [[1, 0], [-1, 0]], f: [30, 150] }],
    dur: 380, hold: 60,
  },
  high_knees: {
    frames: [
      { hip: [100, 68], t: -88, a: [[92, 62], [112, 52]], l: [[106, 90], [99, C - 2]], eh: [[-0.3, 1], [-1, 0.6]], kh: [[1, -0.2], [1, 0]], f: [30, 50] },
      { hip: [100, 68], t: -88, a: [[112, 52], [92, 62]], l: [[99, C - 2], [106, 90]], eh: [[-1, 0.6], [-0.3, 1]], kh: [[1, 0], [1, -0.2]], f: [50, 30] },
    ],
    dur: 300, hold: 40,
  },
  march: {
    frames: [
      { hip: [100, 70], t: -90, a: [[95, 66], [108, 60]], l: [[104, 98], [99, C]], eh: [[-0.3, 1], [-1, 0.6]], kh: [[1, -0.2], [1, 0]], f: [20, 0] },
      { hip: [100, 70], t: -90, a: [[108, 60], [95, 66]], l: [[99, C], [104, 98]], eh: [[-1, 0.6], [-0.3, 1]], kh: [[1, 0], [1, -0.2]], f: [0, 20] },
    ],
    dur: 560, hold: 60,
  },
  inchworm: (() => {
    const fold = { hip: [62, 70], t: 78, h: 100, a: [[90, C], [88.5, C]], l: [[61, C], [59.5, C]], eh: [[-1, 0], [-1, 0]], kh: [[1, 0], [1, 0]], f: [0, 0] };
    return { frames: [stand(60), fold, highPlank([56, C - 5]), fold], pingpong: false, dur: 1000, hold: 250 };
  })(),

  // ---------- mobility ----------
  cat_cow: { frames: [quad({ sp: 7, h: 100 }), quad({ sp: -5, h: -40 })], dur: 1500, hold: 300 },
  worlds_greatest_stretch: {
    frames: [
      { hip: [98, 90], t: -15, h: 30, a: [[120, C], [124, C]], l: [[122, C], [60, C - 4]], eh: [[-1, 0], [-1, 0]], kh: [[1, -1], [0, 1]], f: [0, 60] },
      { hip: [98, 90], t: -15, h: -95, a: [[120, C], [131, 51]], l: [[122, C], [60, C - 4]], eh: [[-1, 0], [1, 0]], kh: [[1, -1], [0, 1]], f: [0, 60] },
    ],
    dur: 1300, hold: 700,
  },
  hip_flexor_stretch: {
    frames: [
      { hip: [90, 89], t: -92, a: [[92, 82], [90, 83]], l: [[122, C], [66, C - 1]], eh: [[-1, 0], [-1, 0]], kh: [[0.6, -1], [0, 1]], f: [0, 180] },
      { hip: [97, 91], t: -92, a: [[99, 84], [97, 85]], l: [[122, C], [66, C - 1]], eh: [[-1, 0], [-1, 0]], kh: [[0.6, -1], [0, 1]], f: [0, 180] },
    ],
    dur: 1600, hold: 1200,
  },
  hamstring_stretch: {
    frames: [
      { hip: [70, C - 1], t: -80, h: -80, a: [[86, 98], [84.5, 98]], l: [[110, C - 2], [108.5, C - 2]], eh: [[0, 1], [0, 1]], kh: [[0, -1], [0, -1]], f: [-80, -80] },
      { hip: [70, C - 1], t: -35, h: -10, a: [[118, 100], [116.5, 100]], l: [[110, C - 2], [108.5, C - 2]], eh: [[0, 1], [0, 1]], kh: [[0, -1], [0, -1]], f: [-80, -80] },
    ],
    dur: 1700, hold: 1200,
  },
  quad_stretch: {
    frames: [{ ...stand(), a: [[128, 44], [94, 68]], l: [[101, C], [94, 68]], eh: [[0, 1], [-1, 0.3]], kh: [[1, 0], [0, 1]], f: [0, 200] }],
  },
  figure_four_stretch: {
    frames: [
      supine(96, { a: [[92, 100], [90.5, 100]], l: [[118, C], [107, 89]], kh: [[0, -1], [1, -0.4]], eh: [[0, -1], [0, -1]], f: [0, 0] }),
      supine(96, { a: [[94, 92], [92.5, 92]], l: [[112, 94], [104, 80]], kh: [[0, -1], [1, -0.4]], eh: [[0, -1], [0, -1]], f: [0, 0] }),
    ],
    dur: 1600, hold: 1200,
  },
  childs_pose: {
    frames: [
      { hip: [82, 99], t: -90, h: -90, a: [[90, 96], [88.5, 96]], l: [[78, C], [79.5, C]], eh: [[-1, 0], [-1, 0]], kh: [[1, 0.3], [1, 0.3]], f: [180, 180] },
      { hip: [81, 99], t: 8, h: 25, a: [[142, C], [140.5, C]], l: [[78, C], [79.5, C]], eh: [[0, -1], [0, -1]], kh: [[1, 0.3], [1, 0.3]], f: [180, 180] },
    ],
    dur: 2000, hold: 1500,
  },
  open_book: (() => {
    const base = { hip: [78, C - 4], t: 0, h: 0, l: [[44, C - 1], [45.5, C - 2]], kh: [[0, -1], [0, -1]], f: [180, 180], eh: [[0, -1], [0, 1]] };
    return {
      frames: [
        { ...base, a: [[140, 104], [140, C]] },
        { ...base, h: -20, a: [[112, 76], [140, C]] },
        { ...base, h: -60, a: [[82, 104], [140, C]] },
        { ...base, h: -20, a: [[112, 76], [140, C]] },
      ],
      pingpong: false, dur: 1000, hold: 350,
    };
  })(),
  deep_squat_hold: {
    frames: [{ hip: [92, 99], t: -68, h: -80, a: [[116, 82], [114.5, 82]], l: [[101, C], [99.5, C]], eh: [[0, 1], [0, 1]], kh: [[1, -0.5], [1, -0.5]], f: [0, 0] }],
  },
  wall_chest_stretch: {
    props: [wall(62)],
    frames: [{ ...stand(), a: [[69, 40], [100, 69]], eh: [[0, -1], [-1, 0.3]] }],
  },
  calf_stretch: {
    props: [wall(146)],
    frames: [{ hip: [102, 78], t: -66, h: -60, a: [[144, 47], [142.5, 48]], l: [[120, C], [76, C]], eh: [[0, 1], [0, 1]], kh: [[1, -0.5], [1, 0]], f: [0, 0] }],
  },
  cobra_stretch: {
    frames: [prone(86, { a: [[122, C], [120.5, C]], eh: [[-1, -1], [-1, -1]], l: [[46, C - 1], [47.5, C - 1]] }), prone(86, { t: -32, h: -45, a: [[118, C], [116.5, C]], eh: [[-1, -0.5], [-1, -0.5]], l: [[46, C - 1], [47.5, C - 1]] })],
    dur: 1500, hold: 1400,
  },
  hip_circles: {
    view: 'front', pingpong: false, dur: 420, hold: 0,
    frames: [[5, 0], [0, 2], [-5, 0], [0, -2]].map(([dx, dy]) => {
      const hip = [100 + dx, 70 + dy];
      return { ...standF(), hip, t: deg(Math.atan2(38 - hip[1], 100 - hip[0])), a: [[hip[0] + 12, hip[1] - 4], [hip[0] - 12, hip[1] - 4]], eh: [[1, -0.2], [-1, -0.2]] };
    }),
  },
  leg_swings: {
    frames: [
      { ...stand(), a: [[110, 62], [96, 66]], l: [[126, 98], [99, C]], kh: [[1, 0], [1, 0]], f: [-20, 0] },
      { ...stand(), a: [[110, 62], [96, 66]], l: [[82, 104], [99, C]], kh: [[1, 0], [1, 0]], f: [40, 0] },
    ],
    dur: 700, hold: 80,
  },
  triceps_stretch: {
    frames: [
      { ...stand(), a: [[96, 30], [104, 24]], eh: [[0.3, -1], [1, 0]] },
      { ...stand(), a: [[95, 34], [103, 23]], eh: [[0.3, -1], [1, 0]] },
    ],
    dur: 1400, hold: 1000,
  },

  // ---------- equipment ----------
  negative_pullup: {
    props: [{ t: 'bar', x1: 80, x2: 140, y: 4 }],
    frames: [
      { hip: [110, 46], t: -90, a: [[112, 4], [110.5, 4]], l: [[98, 79], [99.5, 79]], eh: [[0.6, 1], [0.6, 1]], kh: [[1, 0.4], [1, 0.4]], f: [60, 60] },
      { hip: [110, 67], t: -90, a: [[112, 4], [110.5, 4]], l: [[98, 100], [99.5, 100]], eh: [[0.6, 1], [0.6, 1]], kh: [[1, 0.4], [1, 0.4]], f: [60, 60] },
    ],
    durs: [3200, 700], hold: 500,
  },
  chinup: {
    props: [{ t: 'bar', x1: 80, x2: 140, y: 4 }],
    frames: [
      { hip: [110, 67], t: -90, a: [[112, 4], [110.5, 4]], l: [[98, 100], [99.5, 100]], eh: [[0.6, 1], [0.6, 1]], kh: [[1, 0.4], [1, 0.4]], f: [60, 60] },
      { hip: [110, 46], t: -90, a: [[112, 4], [110.5, 4]], l: [[98, 79], [99.5, 79]], eh: [[0.6, 1], [0.6, 1]], kh: [[1, 0.4], [1, 0.4]], f: [60, 60] },
    ],
    dur: 1100,
  },
  pullup: {
    props: [{ t: 'bar', x1: 80, x2: 140, y: 4 }],
    frames: [
      { hip: [110, 67], t: -90, a: [[112, 4], [110.5, 4]], l: [[98, 100], [99.5, 100]], eh: [[0.6, 1], [0.6, 1]], kh: [[1, 0.4], [1, 0.4]], f: [60, 60] },
      { hip: [110, 46], t: -90, a: [[112, 4], [110.5, 4]], l: [[98, 79], [99.5, 79]], eh: [[0.6, 1], [0.6, 1]], kh: [[1, 0.4], [1, 0.4]], f: [60, 60] },
    ],
    dur: 1100,
  },
  hanging_knee_raise: {
    props: [{ t: 'bar', x1: 80, x2: 140, y: 4 }],
    frames: [
      { hip: [110, 67], t: -90, a: [[112, 4], [110.5, 4]], l: [[112, 104], [110.5, 104]], eh: [[0.6, 1], [0.6, 1]], kh: [[1, 0], [1, 0]], f: [80, 80] },
      { hip: [110, 67], t: -90, a: [[112, 4], [110.5, 4]], l: [[124, 74], [122.5, 74]], eh: [[0.6, 1], [0.6, 1]], kh: [[1, -0.5], [1, -0.5]], f: [80, 80] },
    ],
    dur: 1000,
  },
  band_row: {
    props: [{ t: 'band', from: [113, 103], hands: [0] }],
    frames: [
      { hip: [70, C - 1], t: -86, h: -86, a: [[102, 82], [100.5, 82]], l: [[110, C - 2], [108.5, C - 2]], eh: [[-1, 0], [-1, 0]], kh: [[0, -1], [0, -1]], f: [-80, -80] },
      { hip: [70, C - 1], t: -86, h: -86, a: [[82, 86], [80.5, 86]], l: [[110, C - 2], [108.5, C - 2]], eh: [[-1, 0], [-1, 0]], kh: [[0, -1], [0, -1]], f: [-80, -80] },
    ],
    dur: 1200,
  },
  band_pull_apart: {
    view: 'front', props: [{ t: 'band', between: true }],
    frames: [
      { ...standF(), a: [[106, 42], [94, 42]], eh: [[1, 0.6], [-1, 0.6]] },
      { ...standF(), a: [[140, 40], [60, 40]], eh: [[0, -1], [0, -1]] },
    ],
    dur: 1100,
  },
  band_curl: {
    props: [{ t: 'band', from: [101, C], hands: [0] }],
    frames: [
      { ...stand(), a: [[103, 69], [100, 69]], eh: [[-0.4, 1], [-0.4, 1]] },
      { ...stand(), a: [[109, 44], [106, 45]], eh: [[-0.4, 1], [-0.4, 1]] },
    ],
    dur: 1300,
  },
  db_row: {
    props: [box(112, 38, 82), { t: 'db', hands: [0] }],
    frames: [
      { hip: [92, 70], t: -8, h: 10, a: [[126, 96], [140, 79.5]], l: [[100, C], [84, C]], eh: [[-0.5, -1], [-1, 0]], kh: [[1, 0], [1, 0]], f: [0, 0] },
      { hip: [92, 70], t: -8, h: 10, a: [[112, 78], [140, 79.5]], l: [[100, C], [84, C]], eh: [[-0.5, -1], [-1, 0]], kh: [[1, 0], [1, 0]], f: [0, 0] },
    ],
    dur: 1100,
  },
  db_curl: {
    props: [{ t: 'db', hands: [0, 1] }],
    frames: [
      { ...stand(), a: [[103, 69], [100, 69]], eh: [[-0.4, 1], [-0.4, 1]] },
      { ...stand(), a: [[109, 44], [106, 45]], eh: [[-0.4, 1], [-0.4, 1]] },
    ],
    dur: 1300,
  },
};

// ---------- gym ----------
const bench = (x, w, top) => ({ t: 'bench', x, w, top });
const plate = (r, hands = [0]) => ({ t: 'plate', r, hands });
const cable = (from, hands = [0]) => ({ t: 'band', from, hands, cls: 'cable' });
const pulley = (x, y) => ({ t: 'pulley', x, y });
const shape = (d, cls) => ({ t: 'shape', d, cls });
const pad = (at, i, ang, len) => ({ t: 'pad', at, i, ang, len });

// Lying on a flat bench, head to the left.
const onBench = (a, eh = [[0.2, 1], [0.2, 1]]) => ({ hip: [98, 88.5], t: 180, h: 180, a, l: [[128, C], [126.5, C]], eh, kh: [[0.3, -1], [0.3, -1]], f: [0, 0] });
const pressTop = [[66, 58], [64.5, 58]];
const pressBot = [[69, 80], [67.5, 80]];
const curlDown = [[103, 69], [100, 69]];
const curlUp = [[110, 44], [107, 45]];
const curlHint = [[-0.4, 1], [-0.4, 1]];
const seated = (x, o = {}) => ({ hip: [x, 82], t: -90, h: -88, l: [[x + 24, C], [x + 22.5, C]], kh: [[0.4, -1], [0.4, -1]], f: [0, 0], ...o });

Object.assign(DEMOS, {
  bench_press: { props: [bench(40, 72, 92), plate(9)], frames: [onBench(pressTop), onBench(pressBot)], dur: 1200, grip: 'standard' },
  db_bench_press: { props: [bench(40, 72, 92), plate(5.5)], frames: [onBench(pressTop), onBench(pressBot)], dur: 1200 },
  close_grip_bench: { props: [bench(40, 72, 92), plate(9)], frames: [onBench(pressTop), onBench(pressBot)], dur: 1200, grip: 'close' },
  skull_crusher: { props: [bench(40, 72, 92), plate(7)], frames: [onBench(pressTop), onBench([[50, 72], [48.5, 72]], [[0.3, -1], [0.3, -1]])], dur: 1300 },
  incline_db_press: {
    props: [shape('M64 84L104 101L104 106L62 89Z'), shape('M100 101L120 101L120 106L100 106Z'), shape('M110 106L110 113M70 91L70 113', 'prop-line'), plate(5.5)],
    frames: [
      { hip: [100, 94], t: 205, h: 205, a: [[71, 50], [69.5, 50]], l: [[130, C], [128.5, C]], eh: [[0.2, 1], [0.2, 1]], kh: [[0.3, -1], [0.3, -1]], f: [0, 0] },
      { hip: [100, 94], t: 205, h: 205, a: [[74, 72], [72.5, 72]], l: [[130, C], [128.5, C]], eh: [[0.2, 1], [0.2, 1]], kh: [[0.3, -1], [0.3, -1]], f: [0, 0] },
    ],
    dur: 1200,
  },
  chest_dip: {
    props: [shape('M104 52L104 113M132 52L132 113', 'prop-line'), shape('M98 48L138 48L138 52L98 52Z')],
    frames: [
      { hip: [106, 50], t: -80, h: -80, a: [[104, 47], [102.5, 47]], l: [[90, 82], [91.5, 82]], eh: [[-1, -0.3], [-1, -0.3]], kh: [[0.5, 1], [0.5, 1]], f: [60, 60] },
      { hip: [108, 66], t: -72, h: -75, a: [[104, 47], [102.5, 47]], l: [[94, 92], [95.5, 92]], eh: [[-1, -0.3], [-1, -0.3]], kh: [[0.5, 1], [0.5, 1]], f: [60, 60] },
    ],
    dur: 1200,
  },
  lat_pulldown: {
    props: [box(78, 30, 86), shape('M104 72L116 72L116 76L104 76Z'), shape('M70 -8L70 113M70 -8L96 -8', 'prop-line'), cable([93, -8]), plate(2.5)],
    frames: [seated(92, { t: -96, a: [[91, 20], [89.5, 20]], eh: [[-0.3, 1], [-0.3, 1]] }), seated(92, { t: -100, a: [[96, 48], [94.5, 48]], eh: [[-0.3, 1], [-0.3, 1]] })],
    dur: 1200,
  },
  close_grip_pulldown: {
    props: [box(78, 30, 86), shape('M104 72L116 72L116 76L104 76Z'), shape('M70 -8L70 113M70 -8L96 -8', 'prop-line'), cable([93, -8]), plate(2.5)],
    frames: [seated(92, { t: -96, a: [[91, 20], [89.5, 20]], eh: [[-0.3, 1], [-0.3, 1]] }), seated(92, { t: -100, a: [[94, 54], [92.5, 54]], eh: [[-0.5, 1], [-0.5, 1]] })],
    dur: 1200, grip: 'close',
  },
  seated_cable_row: {
    props: [box(60, 36, 98), shape('M122 90L127 111', 'pad'), pulley(132, 70), cable([132, 70]), plate(2.5)],
    frames: [
      { hip: [80, 94], t: -78, h: -80, a: [[116, 67], [114.5, 67]], l: [[118, 100], [116.5, 100]], eh: [[-1, 0.2], [-1, 0.2]], kh: [[0.3, -1], [0.3, -1]], f: [-60, -60] },
      { hip: [80, 94], t: -92, h: -92, a: [[92, 75], [90.5, 75]], l: [[118, 100], [116.5, 100]], eh: [[-1, 0.2], [-1, 0.2]], kh: [[0.3, -1], [0.3, -1]], f: [-60, -60] },
    ],
    dur: 1200,
  },
  barbell_row: {
    props: [plate(9)],
    frames: [
      { hip: [88, 72], t: -20, h: -5, a: [[118, 91], [116.5, 91]], l: [[100, C], [98.5, C]], eh: [[-1, -1], [-1, -1]], kh: [[1, -0.2], [1, -0.2]], f: [0, 0] },
      { hip: [88, 72], t: -20, h: -5, a: [[106, 77], [104.5, 77]], l: [[100, C], [98.5, C]], eh: [[-1, -1], [-1, -1]], kh: [[1, -0.2], [1, -0.2]], f: [0, 0] },
    ],
    dur: 1100,
  },
  straight_arm_pulldown: {
    props: [pulley(148, -6), cable([148, -6]), plate(2.5)],
    frames: [
      { ...stand(96), hip: [96, 71], t: -78, h: -80, a: [[127, 22], [125.5, 22]], eh: [[0, 1], [0, 1]] },
      { ...stand(96), hip: [96, 71], t: -78, h: -80, a: [[110, 69], [108.5, 69]], eh: [[0, 1], [0, 1]] },
    ],
    dur: 1300,
  },
  face_pull: {
    props: [pulley(160, 34), cable([160, 34]), plate(2.5)],
    frames: [
      { ...stand(96), a: [[127, 40], [125.5, 40]], eh: [[0, -1], [0, -1]] },
      { ...stand(96), a: [[104, 29], [102.5, 29]], eh: [[0, -1], [0, -1]] },
    ],
    dur: 1100,
  },
  overhead_press: {
    props: [plate(9)],
    frames: [{ ...stand(), a: [[106, 40], [104.5, 40]], eh: [[0.5, 1], [0.5, 1]] }, { ...stand(), h: -95, a: [[101, 7], [99.5, 7]], eh: [[0.5, 1], [0.5, 1]] }],
    dur: 1200,
  },
  db_shoulder_press: {
    props: [box(82, 30, 86), shape('M84 86L84 44L88 44L88 86Z'), plate(5.5)],
    frames: [seated(96, { a: [[100, 50], [98.5, 50]], eh: [[0.4, 1], [0.4, 1]] }), seated(96, { a: [[98, 19], [96.5, 19]], eh: [[0.4, 1], [0.4, 1]] })],
    dur: 1200,
  },
  arnold_press: {
    props: [box(82, 30, 86), shape('M84 86L84 44L88 44L88 86Z'), plate(5.5)],
    frames: [seated(96, { a: [[108, 44], [106.5, 44]], eh: [[0.4, 1], [0.4, 1]] }), seated(96, { a: [[98, 19], [96.5, 19]], eh: [[0.4, 1], [0.4, 1]] })],
    dur: 1400,
  },
  lateral_raise: {
    view: 'front', props: [plate(4, [0, 1])],
    frames: [{ ...standF(), a: [[113, 68], [87, 68]] }, { ...standF(), a: [[139, 41], [61, 41]], eh: [[0, 1], [0, 1]] }],
    dur: 1200,
  },
  barbell_curl: { props: [plate(9)], frames: [{ ...stand(), a: curlDown, eh: curlHint }, { ...stand(), a: curlUp, eh: curlHint }], dur: 1300 },
  hammer_curl: { props: [plate(5.5)], frames: [{ ...stand(), a: curlDown, eh: curlHint }, { ...stand(), a: curlUp, eh: curlHint }], dur: 1300 },
  cable_curl: {
    props: [pulley(130, 108), cable([130, 108]), plate(2.5)],
    frames: [{ ...stand(96), a: [[99, 69], [96.5, 69]], eh: curlHint }, { ...stand(96), a: [[106, 44], [103.5, 44]], eh: curlHint }],
    dur: 1300,
  },
  incline_db_curl: {
    props: [shape('M70 62L104 99L104 104L67 66Z'), shape('M100 99L118 99L118 104L100 104Z'), shape('M110 104L110 113', 'prop-line'), plate(5.5)],
    frames: [
      { hip: [98, 94], t: 240, h: 235, a: [[79, 97], [77.5, 97]], l: [[128, C], [126.5, C]], eh: [[-0.3, 1], [-0.3, 1]], kh: [[0.3, -1], [0.3, -1]], f: [0, 0] },
      { hip: [98, 94], t: 240, h: 235, a: [[90, 74], [88.5, 74]], l: [[128, C], [126.5, C]], eh: [[-0.3, 1], [-0.3, 1]], kh: [[0.3, -1], [0.3, -1]], f: [0, 0] },
    ],
    dur: 1300,
  },
  preacher_curl: {
    props: [box(62, 26, 90), shape('M88 57L106 76', 'pad'), shape('M100 74L100 113', 'prop-line'), plate(7)],
    frames: [
      { hip: [80, 86], t: -80, h: -85, a: [[104, 79], [102.5, 79]], l: [[104, C], [102.5, C]], eh: [[1, 0.5], [1, 0.5]], kh: [[0.4, -1], [0.4, -1]], f: [0, 0] },
      { hip: [80, 86], t: -80, h: -85, a: [[102, 52], [100.5, 52]], l: [[104, C], [102.5, C]], eh: [[1, 0.5], [1, 0.5]], kh: [[0.4, -1], [0.4, -1]], f: [0, 0] },
    ],
    dur: 1300,
  },
  triceps_pushdown: {
    props: [pulley(128, -6), cable([128, -6]), plate(2.5)],
    frames: [
      { ...stand(94), t: -84, h: -84, a: [[112, 50], [110.5, 50]], eh: [[-0.3, 1], [-0.3, 1]] },
      { ...stand(94), t: -84, h: -84, a: [[100, 68], [98.5, 68]], eh: [[-0.3, 1], [-0.3, 1]] },
    ],
    dur: 1100,
  },
  overhead_triceps_extension: {
    props: [plate(6)],
    frames: [{ ...stand(), h: -95, a: [[101, 7], [99.5, 7]], eh: [[0.3, -1], [0.3, -1]] }, { ...stand(), a: [[92, 26], [90.5, 26]], eh: [[0.3, -1], [0.3, -1]] }],
    dur: 1300,
  },
  back_squat: {
    props: [plate(9)],
    frames: [
      { ...stand(), a: [[97, 40], [95.5, 40]], eh: [[-1, 0.3], [-1, 0.3]] },
      { ...squatBottom(), a: [[102, 67], [100.5, 67]], eh: [[-1, 0.3], [-1, 0.3]] },
    ],
    dur: 1300,
  },
  goblet_squat: {
    props: [plate(6)],
    frames: [{ ...stand(), a: [[106, 48], [104.5, 48]], eh: [[0, 1], [0, 1]] }, { ...squatBottom(), a: [[112, 74], [110.5, 74]], eh: [[0, 1], [0, 1]] }],
    dur: 1300,
  },
  romanian_deadlift: {
    props: [plate(9)],
    frames: [
      { ...stand(), a: [[103, 69], [101.5, 69]] },
      { ...stand(), hip: [86, 73], t: -15, h: -5, a: [[117, 95], [115.5, 95]], eh: [[0, 1], [0, 1]], kh: [[1, -0.2], [1, -0.2]] },
    ],
    dur: 1400,
  },
  leg_press: {
    props: [shape('M40 66L80 90L80 95L38 71Z'), shape('M78 95L78 113M46 74L46 113', 'prop-line'), shape('M92 86L134 44', 'prop-line'), pad('ankle', 0, 45, 26)],
    frames: [
      { hip: [76, 92], t: -150, h: -150, a: [[70, 94], [68.5, 94]], l: [[104, 64], [102.5, 65]], eh: [[0, 1], [0, 1]], kh: [[-0.5, -1], [-0.5, -1]], f: [-45, -45] },
      { hip: [76, 92], t: -150, h: -150, a: [[70, 94], [68.5, 94]], l: [[93, 75], [91.5, 76]], eh: [[0, 1], [0, 1]], kh: [[-0.5, -1], [-0.5, -1]], f: [-45, -45] },
    ],
    dur: 1300,
  },
  leg_curl: {
    props: [bench(56, 68, 92), pad('ankle', 0, 90, 10)],
    frames: [
      { hip: [76, 88.5], t: 0, h: 0, a: [[122, 96], [120.5, 96]], l: [[36, 90], [37.5, 90]], eh: [[0, -1], [0, -1]], kh: [[0, 1], [0, 1]], f: [180, 180] },
      { hip: [76, 88.5], t: 0, h: 0, a: [[122, 96], [120.5, 96]], l: [[54, 62], [55.5, 62]], eh: [[0, -1], [0, -1]], kh: [[0, 1], [0, 1]], f: [120, 120] },
    ],
    dur: 1200,
  },
  leg_extension: {
    props: [box(70, 30, 88), shape('M80 88L80 50L84 50L84 88Z'), pad('ankle', 0, 0, 10)],
    frames: [
      { hip: [88, 84], t: -92, h: -90, a: [[96, 88], [94.5, 88]], l: [[103, 104], [101.5, 104]], eh: [[0, 1], [0, 1]], kh: [[1, -0.3], [1, -0.3]], f: [60, 60] },
      { hip: [88, 84], t: -92, h: -90, a: [[96, 88], [94.5, 88]], l: [[128, 82], [126.5, 82]], eh: [[0, 1], [0, 1]], kh: [[1, -0.3], [1, -0.3]], f: [-20, -20] },
    ],
    dur: 1200,
  },
  standing_calf_raise: { props: [plate(5.5)], frames: [stand(), { ...stand(100, -6), f: [55, 55] }], dur: 800, hold: 400 },
  hip_thrust: {
    props: [box(30, 32, 84), plate(9)],
    frames: [
      { hip: [86, 100], t: -153.4, h: 180, a: [[86, 94], [84.5, 94]], l: [[112, C], [110.5, C]], eh: [[0, -1], [0, -1]], kh: [[0.3, -1], [0.3, -1]], f: [0, 0] },
      { hip: [88, 82], t: 180, h: 180, a: [[88, 75], [86.5, 75]], l: [[112, C], [110.5, C]], eh: [[0, -1], [0, -1]], kh: [[0.3, -1], [0.3, -1]], f: [0, 0] },
    ],
    dur: 1100, hold: 500,
  },
  walking_lunge: {
    props: [plate(5.5)],
    frames: [
      stand(),
      { hip: [98, 89], t: -88, a: [[101, 88], [98, 88]], l: [[118, C], [74, C - 4]], eh: [[-1, 0.3], [-1, 0.3]], kh: [[1, -0.6], [0, 1]], f: [0, 60] },
    ],
    dur: 900,
  },
  hanging_leg_raise: {
    props: [{ t: 'bar', x1: 80, x2: 140, y: 4 }],
    frames: [
      { hip: [110, 67], t: -90, a: [[112, 4], [110.5, 4]], l: [[112, 104], [110.5, 104]], eh: [[0.6, 1], [0.6, 1]], kh: [[1, 0], [1, 0]], f: [80, 80] },
      { hip: [110, 67], t: -90, a: [[112, 4], [110.5, 4]], l: [[150, 66], [148.5, 66]], eh: [[0.6, 1], [0.6, 1]], kh: [[0, -1], [0, -1]], f: [-10, -10] },
    ],
    dur: 1100,
  },
  cable_crunch: {
    props: [pulley(104, -6), cable([104, -6]), plate(2.5)],
    frames: [
      { hip: [90, 88], t: -90, h: -90, a: [[96, 48], [94.5, 48]], l: [[70, C - 1], [71.5, C - 1]], eh: [[1, 0.3], [1, 0.3]], kh: [[0.3, 1], [0.3, 1]], f: [180, 180] },
      { hip: [90, 86], t: -15, sp: 8, h: 50, a: [[124, 80], [122.5, 80]], l: [[70, C - 1], [71.5, C - 1]], eh: [[1, 0.6], [1, 0.6]], kh: [[0.3, 1], [0.3, 1]], f: [180, 180] },
    ],
    dur: 1200,
  },
});
