// Geometry traced from the listing's floor plan image (photo 18 of 18).
// Coordinates are pixels in that 1536x1024 image; the room dimensions printed
// on the plan give 23 px per foot. x grows east, y grows south.

export const PX_PER_FT = 23;
export const ORIGIN = [498, 560]; // living room's south-west inside corner
export const fx = (px) => (px - ORIGIN[0]) / PX_PER_FT;
export const fz = (py) => (py - ORIGIN[1]) / PX_PER_FT;

export const CEILING = 7.6; // feet, estimated from the photos
export const WALL_T = 0.4;

const win = (at, extra = {}) => ({ kind: 'win', at, w: 2.6, sill: 2.7, head: 6.5, ...extra });
const door = (a, b, extra = {}) => ({ kind: 'door', at: (a + b) / 2, w: 2.7, sill: 0, head: 6.6, ...extra });

// [axis, centre line, from, to, finish on north/west face, finish on south/east face, openings]
// 'h' walls run east-west at a fixed y; 'v' walls run north-south at a fixed x.
// `ext` on an opening names its outdoor face: 'neg' (north/west) or 'pos' (south/east).
export const WALLS = [
  ['h', 564, 494, 805, 'liv', 'ext', [win(609, { ext: 'pos', shutters: true, curtain: 'linen' }), door(725, 800, { ext: 'pos', leaf: 'door', hinge: -1 })]],
  ['h', 564, 805, 1044, 'kit', 'ext', [win(913, { ext: 'pos', w: 2.2, curtain: 'linen' })]],
  ['h', 507, 1044, 1284, 'bed', 'ext', [win(1159, { ext: 'pos', shutters: true, curtain: 'linen' })]],
  ['h', 507, 254, 494, 'bed', 'ext', [win(375, { ext: 'pos', shutters: true, curtain: 'linen' })]],
  ['h', 197, 1044, 1284, 'ext', 'bed', []],
  ['h', 197, 838, 1044, 'ext', 'kit', [win(931, { ext: 'neg', curtain: 'shutter' })]],
  ['h', 281, 682, 838, 'ext', 'liv', [door(722, 800, { ext: 'neg', leaf: 'midWood', hinge: -1 })]],
  ['h', 281, 448, 494, 'bed', 'bed', []],
  ['h', 281, 494, 682, 'bed', 'liv', [door(610, 670)]],
  ['h', 209, 254, 448, 'ext', 'bed', []],
  ['h', -22, 448, 682, 'ext', 'bed', []],
  ['h', 435, 805, 1044, 'kit', 'kit', []],

  ['v', 254, 209, 507, 'ext', 'bed', [win(390, { ext: 'neg', curtain: 'linen' })]],
  ['v', 448, -22, 209, 'ext', 'bed', [win(50, { ext: 'neg', curtain: 'shutter' }), win(150, { ext: 'neg', curtain: 'shutter' })]],
  ['v', 448, 209, 281, 'bed', 'bed', []],
  ['v', 494, 281, 507, 'bed', 'liv', [door(290, 350)]],
  ['v', 494, 507, 564, 'ext', 'liv', []],
  ['v', 682, -22, 281, 'bed', 'ext', [win(130, { ext: 'pos', shutters: true, curtain: 'linen' })]],
  ['v', 838, 197, 281, 'ext', 'kit', []],
  ['v', 805, 281, 435, 'wood', 'kit', [door(300, 360)]],
  ['v', 805, 435, 564, 'wood', 'kit', [door(503, 553)]],
  ['v', 1044, 197, 435, 'kit', 'bed', [door(315, 375)]],
  ['v', 1044, 435, 507, 'kit', 'bed', [door(445, 502, { w: 2.5 })]],
  ['v', 1044, 507, 564, 'kit', 'ext', []],
  ['v', 1284, 197, 507, 'bed', 'ext', [win(390, { ext: 'pos', shutters: true, curtain: 'linen' })]],
];

// Outside corners that need a corner board.
export const CORNERS = [
  [254, 209], [254, 507], [494, 564], [1044, 564], [1284, 507], [1284, 197],
  [838, 197], [838, 281], [682, -22], [448, -22], [448, 281],
];

// Heated footprint, as rectangles [x0, x1, y0, y1].
export const BLOCKS = [
  [494, 1044, 281, 564],
  [838, 1044, 197, 281],
  [254, 494, 209, 507],
  [448, 682, -22, 281],
  [1044, 1284, 197, 507],
];

// Gable roofs: [rect, ridge axis, pitch, rake overhang at the low end, at the high end]
export const ROOFS = [
  [[494, 1044, 281, 564], 'x', 0.8, 0, 0],
  [[254, 494, 209, 507], 'x', 0.72, 0.6, 0],
  [[1044, 1284, 197, 507], 'x', 0.72, 0, 0.6],
  [[448, 682, -22, 422], 'z', 0.8, 0.6, 0],
  [[838, 1044, 197, 422], 'z', 0.78, 0.6, 0],
];

export const DECK = [688, 1056, -21, 190];
export const PORCH = [680, 1037, 568, 845];
export const SHOWER_PEN = [985, 1058, 35, 190];

export const ROOMS = [
  { name: 'Living room', dims: `13'2" × 11'11"`, r: [494, 805, 281, 564], label: [650, 420] },
  { name: 'Eat-in kitchen', dims: `9'9" × 9'10"`, r: [805, 1044, 197, 435], label: [925, 315] },
  { name: 'Bath', dims: `9'9" × 5'3"`, r: [805, 1044, 435, 564], label: [925, 500] },
  { name: 'Primary bedroom', dims: `10'0" × 13'1"`, r: [1044, 1284, 197, 507], label: [1164, 360] },
  { name: 'West bedroom', dims: `10'0" × 12'6"`, r: [254, 494, 209, 507], label: [372, 370] },
  { name: 'North bedroom', dims: `9'9" × 12'9"`, r: [448, 682, -22, 281], label: [565, 120] },
  { name: 'Deck', dims: `16'0" × 9'2"`, r: DECK, label: [860, 85], outdoor: true },
  { name: 'Entry nook', dims: `6'3" × 3'6"`, r: [682, 838, 190, 281], label: null, outdoor: true },
  { name: 'Stone patio', dims: `15'5" × 11'11"`, r: PORCH, label: [858, 705], outdoor: true },
];

const Z = 'https://photos.zillowstatic.com/fp/';
const SUFFIX = '-uncropped_scaled_within_1536_1152.jpg';
// `at` is where the photographer stood and `look` is what they aimed at, both
// estimated by eye from the photo against the plan. Photos without `at` are
// aerials or neighbourhood shots.
export const PHOTOS = [
  { n: 3, id: '2980da6d2343c3d11634274226756ea6', title: 'Living room, toward the patio door', at: [600, 305], look: [640, 560] },
  { n: 4, id: '15e2dddeeba8f17cc34c8e060611be2f', title: 'Living room, toward the fireplace', at: [515, 305], look: [790, 500] },
  { n: 10, id: '87254de38fd86995d3400d41cfc171c9', title: 'Kitchen', at: [1020, 225], look: [830, 420] },
  { n: 11, id: '1b1d9de1c8f42164eb39e2a65e6a5060', title: 'Kitchen table, primary bedroom beyond', at: [830, 345], look: [1044, 300] },
  { n: 8, id: '9bb529cf11b1e1332aa986a8a4ddd352', title: 'Bath, from the primary bedroom door', at: [1028, 474], look: [860, 548] },
  { n: 9, id: 'ed6dc75994a7b4a1425a83f29dc85825', title: 'Primary bedroom', at: [1065, 480], look: [1270, 300] },
  { n: 5, id: 'cb4b8d6823e07b520228b5a9f3f0892b', title: 'West bedroom', at: [470, 300], look: [290, 480] },
  { n: 6, id: 'db8673e7dbc689bdc0b601dcc0b848f1', title: 'West bedroom, living room beyond', at: [280, 485], look: [470, 290] },
  { n: 7, id: 'e5f0cc17dd87a4ab0d3deed718e5e525', title: 'North bedroom', at: [660, 250], look: [460, 60] },
  { n: 13, id: '552706e3824504dd481d3ffcf145ddd7', title: 'Deck and outdoor shower', at: [860, -190], look: [860, 190] },
  { n: 12, id: '1e6f1d2076a5ae2cafb5bd7c06863a59', title: 'Back of the cottage', at: [1010, -470], look: [900, 150] },
  { n: 2, id: 'dcd779ad513486de337c0e49d2c4c599', title: 'Stone patio', at: [700, 590], look: [1000, 800] },
  { n: 0, id: '0147605f79edbae436a6bf583bd46aac', title: 'Aerial of the lot' },
  { n: 1, id: 'e9d79e3c927d9ab29d386022ccdf7f6d', title: 'Aerial toward Nantucket Sound' },
  { n: 14, id: 'bf0f375e3dad23e09cdb51527c6b2edf', title: 'Path to the association beach' },
  { n: 15, id: '9ea2ee237ebb3185d5321470e0c82e54', title: 'Association beach' },
  { n: 16, id: '4221ecf8495df01005df1b22df66bb0b', title: 'Aerial of Dennis Port' },
  { n: 17, id: '2629e2f4340487446ce15df90474080b', title: 'Floor plan' },
].map((p) => ({ ...p, local: `photos/${String(p.n).padStart(2, '0')}.jpg`, remote: Z + p.id + SUFFIX }));
