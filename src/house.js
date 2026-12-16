// Builds the cottage from the traced plan. One scene unit is one foot.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { fx, fz, CEILING as H, WALL_T as T, WALLS, CORNERS, BLOCKS, ROOFS, DECK, PORCH, SHOWER_PEN } from './plan.js';

const GROUND = -0.6;

export function buildHouse(scene, M) {
  const house = new THREE.Group();
  const roof = new THREE.Group();
  scene.add(house, roof);
  const colliders = [];

  // Box centred at (x, y, z). Tiled materials get world-space UVs so
  // neighbouring pieces of the same wall line up.
  function box(w, h, d, m, x, y, z, parent = house) {
    const g = new THREE.BoxGeometry(w, h, d);
    const tile = m.userData.tile;
    if (tile) {
      const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const X = p.getX(i) + x, Y = p.getY(i) + y, Z = p.getZ(i) + z;
        if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, X / tile[0], -Z / tile[1]);
        else if (Math.abs(n.getX(i)) > 0.5) uv.setXY(i, Z / tile[0], Y / tile[1]);
        else uv.setXY(i, X / tile[0], Y / tile[1]);
      }
    }
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  // Soft-edged box for upholstery and bedding.
  function rbox(w, h, d, m, x, y, z, parent, r = 0.18) {
    const g = new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
    const tile = m.userData.tile;
    if (tile) {
      const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i);
        const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
        if (ay >= ax && ay >= az) uv.setXY(i, X / tile[0], Z / tile[1]);
        else if (ax >= az) uv.setXY(i, Z / tile[0], Y / tile[1]);
        else uv.setXY(i, X / tile[0], Y / tile[1]);
      }
    }
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function cyl(rTop, rBot, h, m, x, y, z, parent = house, seg = 20) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), m);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  // Turned shape from a profile of [radius, height] points.
  function lathe(profile, m, x, z, parent = house, seg = 36) {
    const mesh = new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), seg), m);
    mesh.position.set(x, 0, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function group(x, z, rot = 0, parent = house) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    parent.add(g);
    return g;
  }
  // rect in plan pixels -> box
  function slab(r, y0, y1, m, parent = house) {
    const x0 = fx(r[0]), x1 = fx(r[1]), z0 = fz(r[2]), z1 = fz(r[3]);
    return box(x1 - x0, y1 - y0, z1 - z0, m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, parent);
  }
  const solid = (r) => colliders.push({ x0: fx(r[0]), x1: fx(r[1]), z0: fz(r[2]), z1: fz(r[3]) });

  // ---------- ground, floors, deck, patio ----------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), M.grass);
  ground.geometry.attributes.uv.array.forEach((v, i, a) => (a[i] = v * 400 / 24));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = GROUND;
  ground.receiveShadow = true;
  scene.add(ground);

  for (const r of BLOCKS) {
    slab(r, GROUND, -0.02, M.ext);
    const x0 = fx(r[0]), x1 = fx(r[1]), z0 = fz(r[2]), z1 = fz(r[3]);
    box(x1 - x0, 0.02, z1 - z0, M.pine, (x0 + x1) / 2, -0.01, (z0 + z1) / 2);
    box(x1 - x0, 0.04, z1 - z0, M.ceiling, (x0 + x1) / 2, H + 0.02, (z0 + z1) / 2, roof).castShadow = false;
  }
  slab([807, 1042, 199, 433], 0, 0.012, M.kitFloor);
  slab([807, 1042, 437, 562], 0, 0.012, M.bathFloor);
  slab(DECK, GROUND, -0.12, M.deck);
  slab(PORCH, GROUND, GROUND + 0.14, M.stone);
  slab([682, 838, 190, 281], GROUND, -0.12, M.stone);

  // ---------- walls ----------
  function opening(axis, c, o, neg, pos) {
    const g = new THREE.Group();
    if (axis === 'h') g.position.set(o.c, 0, c);
    else { g.position.set(c, 0, o.c); g.rotation.y = Math.PI / 2; }
    house.add(g);
    // Local frame: x runs along the wall, +z is the south/east face.
    const out = o.ext === 'pos' ? 1 : o.ext === 'neg' ? -1 : 0;
    const d = T + 0.12, hh = o.head - o.sill, cy = (o.head + o.sill) / 2;
    // Trim follows the room it faces: stained in the living room, white elsewhere.
    const stained = (name) => o.kind === 'door' && (name === 'liv' || name === 'wood');
    for (const [name, zc] of [[neg, -d / 4], [pos, d / 4]]) {
      const casing = stained(name) ? M.midWood : M.trim;
      box(0.3, hh + 0.3, d / 2, casing, -o.w / 2, cy, zc, g);
      box(0.3, hh + 0.3, d / 2, casing, o.w / 2, cy, zc, g);
      box(o.w + 0.3, 0.3, d / 2, casing, 0, o.head, zc, g);
    }
    if (o.kind === 'win') {
      box(o.w + 0.5, 0.14, d + 0.25, M.trim, 0, o.sill, 0, g);
      const glass = box(o.w, hh, 0.03, M.glass, 0, cy, 0, g);
      glass.castShadow = false;
      box(o.w, 0.12, 0.1, M.trim, 0, cy, 0, g);
      for (const k of [-1, 1]) {
        box(0.05, hh, 0.06, M.trim, (k * o.w) / 6, cy, 0, g);
        box(o.w, 0.05, 0.06, M.trim, 0, cy + (k * hh) / 4, 0, g);
      }
      if (o.shutters) for (const k of [-1, 1])
        box(o.w * 0.42, hh + 0.2, 0.09, M.shutter, k * (o.w / 2 + 0.2 + o.w * 0.21), cy, out * (T / 2 + 0.05), g);
      if (o.curtain) {
        const v = box(o.w + 0.5, 0.95, 0.07, M[o.curtain], 0, o.head - 0.3, -out * (T / 2 + 0.14), g);
        v.castShadow = false;
      }
    } else if (o.leaf) {
      // Outside doors stand open into the room.
      const pivot = new THREE.Group();
      pivot.position.set((o.hinge * (o.w - 0.3)) / 2, 0, -out * (T / 2));
      pivot.rotation.y = -o.hinge * out * 1.75;
      g.add(pivot);
      const lw = o.w - 0.34;
      box(lw, o.head - 0.2, 0.13, M[o.leaf], (-o.hinge * lw) / 2, (o.head - 0.2) / 2 + 0.02, 0, pivot);
      const pane = box(lw * 0.62, 1.7, 0.15, M.glass, (-o.hinge * lw) / 2, o.head - 1.5, 0, pivot);
      pane.castShadow = false;
    }
  }

  const wallLines = [];
  for (const [axis, cPx, aPx, bPx, neg, pos, ops] of WALLS) {
    const conv = axis === 'h' ? fx : fz;
    const c = axis === 'h' ? fz(cPx) : fx(cPx);
    const a = conv(aPx), b = conv(bPx);
    const O = ops.map((o) => ({ ...o, c: conv(o.at) })).sort((p, q) => p.c - q.c);
    wallLines.push({ axis, c, a, b, gaps: O.filter((o) => o.kind === 'door').map((o) => [o.c - o.w / 2, o.c + o.w / 2]) });
    const piece = (u0, u1, y0, y1, blocks) => {
      if (u1 - u0 < 0.01 || y1 - y0 < 0.01) return;
      const len = u1 - u0, mid = (u0 + u1) / 2, h = y1 - y0, cy = (y0 + y1) / 2;
      for (const [name, off] of [[neg, -T / 4], [pos, T / 4]]) {
        if (axis === 'h') box(len, h, T / 2, M[name], mid, cy, c + off);
        else box(T / 2, h, len, M[name], c + off, cy, mid);
      }
      if (blocks) colliders.push(axis === 'h' ? { x0: u0, x1: u1, z0: c - T / 2, z1: c + T / 2 } : { x0: c - T / 2, x1: c + T / 2, z0: u0, z1: u1 });
    };
    let cur = a;
    for (const o of O) {
      const u0 = o.c - o.w / 2, u1 = o.c + o.w / 2;
      piece(cur, u0, 0, H, true);
      piece(u0, u1, o.head, H, false);
      piece(u0, u1, 0, o.sill, true);
      opening(axis, c, o, neg, pos);
      cur = u1;
    }
    piece(cur, b, 0, H, true);
  }
  for (const [px, py] of CORNERS) box(T + 0.1, H - GROUND, T + 0.1, M.trim, fx(px), (H + GROUND) / 2, fz(py));

  // ---------- roofs ----------
  function gable(r, axis, pitch, rake0, rake1) {
    const X0 = fx(r[0]), X1 = fx(r[1]), Z0 = fz(r[2]), Z1 = fz(r[3]);
    const [a0, a1, c0, c1] = axis === 'x' ? [X0, X1, Z0, Z1] : [Z0, Z1, X0, X1];
    const mid = (c0 + c1) / 2, half = (c1 - c0) / 2, rise = half * pitch, top = H + rise + 0.05;
    const P = (a, c, y) => (axis === 'x' ? [a, y, c] : [c, y, a]);
    const pos = [], uv = [];
    // No eave overhang: where wings meet it would dip through the ceilings.
    const slopeLen = Math.hypot(half, rise), len = a1 - a0 + rake0 + rake1;
    for (const s of [-1, 1]) {
      const ce = mid + s * half, ye = H + 0.05;
      const q = [P(a0 - rake0, ce, ye), P(a1 + rake1, ce, ye), P(a1 + rake1, mid, top), P(a0 - rake0, mid, top)];
      const t = [[0, 0], [len / 6, 0], [len / 6, slopeLen / 6], [0, slopeLen / 6]];
      for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...q[i]); uv.push(...t[i]); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, M.roof);
    m.castShadow = m.receiveShadow = true;
    roof.add(m);
    const ep = [], euv = [];
    for (const a of [a0, a1]) {
      ep.push(...P(a, c0, H), ...P(a, c1, H), ...P(a, mid, H + rise));
      euv.push(c0 / 5, H / 5, c1 / 5, H / 5, mid / 5, (H + rise) / 5);
    }
    const eg = new THREE.BufferGeometry();
    eg.setAttribute('position', new THREE.Float32BufferAttribute(ep, 3));
    eg.setAttribute('uv', new THREE.Float32BufferAttribute(euv, 2));
    eg.computeVertexNormals();
    const em = new THREE.Mesh(eg, M.extGable);
    em.castShadow = true;
    roof.add(em);
  }
  for (const [r, axis, pitch, rake0, rake1] of ROOFS) gable(r, axis, pitch, rake0, rake1);

  // chimney and the "Sea Song" sign over the kitchen gable
  slab([812, 852, 392, 440], H + 0.06, H + 7.2, M.brick, roof);
  slab([808, 856, 388, 444], H + 7.2, H + 7.5, M.brick, roof);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.8), M.sign);
  sign.position.set(fx(941), H + 0.55, fz(197) - T / 2 - 0.04);
  sign.rotation.y = Math.PI;
  roof.add(sign);

  // ---------- fireplace ----------
  {
    const x = fx(805) - T / 2, z = (fz(378) + fz(455)) / 2, w = fz(455) - fz(378);
    box(0.7, H, w + 0.6, M.wood, x - 0.35, H / 2, z);
    box(0.12, 3.3, 3.4, M.slate, x - 0.72, 1.65, z);
    box(0.14, 2.4, 2.4, M.black, x - 0.74, 1.2, z);
    box(1.0, 0.16, w + 1.0, M.darkWood, x - 0.5, 3.75, z);
    box(1.6, 0.06, 4.2, M.slate, x - 1.2, 0.03, z);
    solid([775, 805, 372, 461]);
    box(2.6, 1.7, 0.08, M.art(205), x - 0.72, 5.2, z).rotation.y = Math.PI / 2;
  }

  // ---------- furniture ----------
  function sofa(x, z, rot, len) {
    const g = group(x, z, rot);
    rbox(len, 0.9, 2.8, M.plaid, 0, 0.75, 0, g, 0.15);
    rbox(len, 1.6, 0.8, M.plaid, 0, 1.8, -1.0, g, 0.3).rotation.x = -0.12;
    for (const k of [-1, 1]) rbox(0.7, 1.1, 2.8, M.plaid, k * (len / 2 - 0.35), 1.5, 0, g, 0.3);
    const n = Math.round((len - 1.2) / 2.2), cw = (len - 1.45) / n;
    for (let i = 0; i < n; i++) {
      rbox(cw - 0.04, 0.5, 2.0, M.plaid, -(len - 1.45) / 2 + (i + 0.5) * cw, 1.4, 0.35, g, 0.2);
      rbox(cw - 0.1, 1.2, 0.5, M.plaid, -(len - 1.45) / 2 + (i + 0.5) * cw, 2.2, -0.55, g, 0.22).rotation.x = -0.2;
    }
    for (const k of [-1, 1]) for (const j of [-1, 1]) box(0.2, 0.3, 0.2, M.darkWood, k * (len / 2 - 0.2), 0.15, j * 1.2, g);
  }
  function bed(x, z, rot, w, quilt) {
    // Headboard at local -z.
    const g = group(x, z, rot), L = 6.4;
    for (const k of [-1, 1]) box(0.12, 0.55, L, M.polished, k * (w / 2 + 0.02), 0.95, 0, g);
    rbox(w - 0.05, 0.6, L - 0.1, M.linen, 0, 1.0, 0, g, 0.12);
    rbox(w + 0.1, 0.8, L - 0.05, quilt, 0, 1.62, 0.02, g, 0.24);
    rbox(w + 0.12, 0.82, 0.9, M.linen, 0, 1.62, -L / 2 + 1.85, g, 0.24); // turned-down sheet
    for (const [zz, ph, panel] of [[-L / 2 - 0.1, 3.9, 2.0], [L / 2 + 0.1, 2.5, 1.1]]) {
      for (const k of [-1, 1]) {
        cyl(0.13, 0.13, ph, M.polished, k * (w / 2), ph / 2, zz, g, 14);
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 10), M.polished);
        ball.position.set(k * (w / 2), ph + 0.12, zz); ball.castShadow = true; g.add(ball);
      }
      rbox(w - 0.2, panel, 0.14, M.polished, 0, ph - 0.35 - panel / 2, zz, g, 0.06);
    }
    const pillows = w > 4 ? [-1, 1] : [0];
    for (const k of pillows) rbox(w > 4 ? w / 2 - 0.3 : w - 0.7, 0.5, 1.3, M.linen, (k * w) / 4, 2.22, -L / 2 + 0.9, g, 0.22).rotation.x = -0.12;
  }
  function nightstand(x, z, lamp = true) {
    const g = group(x, z);
    rbox(1.4, 1.85, 1.3, M.polished, 0, 1.17, 0, g, 0.05);
    for (const k of [-1, 1]) for (const j of [-1, 1]) cyl(0.06, 0.045, 0.3, M.polished, k * 0.58, 0.15, j * 0.53, g, 8);
    for (const y of [1.0, 1.7]) { box(1.2, 0.02, 0.02, M.black, 0, y - 0.32, 0.66, g); cyl(0.045, 0.045, 0.06, M.metal, 0, y, 0.68, g, 10).rotation.x = Math.PI / 2; }
    if (lamp) {
      lathe([[0, 2.1], [0.3, 2.1], [0.32, 2.17], [0.12, 2.3], [0.24, 2.6], [0.22, 2.78], [0.07, 2.95], [0.05, 3.2], [0, 3.2]], M.ceramic, 0, 0, g, 24);
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.58, 0.72, 24, 1, true), M.lampshade);
      shade.position.set(0, 3.45, 0); g.add(shade);
    }
  }
  function chair(x, z, rot, m, parent = house) {
    const g = group(x, z, rot, parent);
    rbox(1.45, 0.16, 1.4, m, 0, 1.47, 0, g, 0.07);
    for (const k of [-1, 1]) for (const j of [-1, 1]) {
      const leg = cyl(0.055, 0.04, 1.45, m, k * 0.6, 0.72, j * 0.56, g, 10);
      leg.rotation.set(j * 0.09, 0, -k * 0.09);
    }
    const back = new THREE.Group(); back.position.set(0, 1.5, -0.6); back.rotation.x = -0.14; g.add(back);
    for (let i = -2; i <= 2; i++) cyl(0.03, 0.03, 1.45, m, i * 0.27, 0.72, 0, back, 8);
    for (const k of [-1, 1]) cyl(0.045, 0.045, 1.6, m, k * 0.68, 0.8, 0, back, 10);
    rbox(1.55, 0.3, 0.1, m, 0, 1.6, 0, back, 0.045);
    return g;
  }
  function picture(x, y, z, rotY, w, h, hue) {
    const g = new THREE.Group();
    g.position.set(x, y, z); g.rotation.y = rotY;
    house.add(g);
    box(w + 0.28, h + 0.28, 0.1, M.polished, 0, 0, 0, g);
    box(w + 0.12, h + 0.12, 0.12, M.linen, 0, 0, 0, g);
    box(w - 0.25, h - 0.25, 0.13, M.art(hue), 0, 0, 0, g);
  }
  function ceilingLight(px, py, fan) {
    const x = fx(px), z = fz(py);
    if (fan) cyl(0.95, 0.95, 0.4, M.black, x, H - 0.25, z, house, 24).castShadow = false;
    cyl(fan ? 0.7 : 0.55, fan ? 0.7 : 0.35, 0.3, M.fixture, x, H - (fan ? 0.5 : 0.2), z, house, 20).castShadow = false;
    const l = new THREE.PointLight('#ffe2b8', 34, 22, 1.8);
    l.position.set(x, H - 1.1, z);
    scene.add(l);
  }

  // living room
  sofa(fx(498) + 1.7, fz(425), Math.PI / 2, 6.4);
  sofa(fx(642), fz(560) - 1.7, Math.PI, 5);
  {
    const g = group(fx(735), fz(455), -Math.PI / 2 - 0.5);
    rbox(2.5, 1.0, 2.4, M.leather, 0, 0.75, 0, g, 0.25);
    rbox(2.5, 1.7, 0.6, M.leather, 0, 1.8, -0.9, g, 0.28).rotation.x = -0.12;
    for (const k of [-1, 1]) rbox(0.5, 1.1, 2.4, M.leather, k * 1.0, 1.5, 0, g, 0.24);
    rbox(1.4, 0.9, 0.4, M.linen, 0, 1.75, -0.45, g, 0.18).rotation.x = -0.25;
  }
  {
    const tx = fx(655), tz = fz(425);
    lathe([[0, 1.4], [1.55, 1.4], [1.68, 1.44], [1.72, 1.5], [1.68, 1.56], [1.55, 1.6], [0, 1.6]], M.polished, tx, tz);
    lathe([[0, 0.5], [1.15, 0.5], [1.2, 0.54], [1.15, 0.58], [0, 0.58]], M.polished, tx, tz);
    for (const a of [0.8, 2.4, 3.9, 5.5]) lathe([[0, 0], [0.07, 0], [0.09, 0.3], [0.06, 0.5], [0.11, 0.75], [0.07, 1.0], [0.1, 1.25], [0.08, 1.4], [0, 1.4]], M.polished, tx + Math.cos(a) * 1.25, tz + Math.sin(a) * 1.25, house, 12);
  }
  {
    const g = group(fx(498) + 1.05, fz(560) - 1.05, Math.PI / 4); // corner cabinet
    box(2.4, 6.9, 1.1, M.midWood, 0, 3.45, 0, g);
    box(1.7, 3.0, 0.1, M.glass, 0, 5.0, 0.56, g).castShadow = false;
  }
  box(2.6, 2.4, 1.2, flatRed(), fx(545), 1.2, fz(281) + 0.85);
  box(2.4, 1.4, 0.12, M.black, fx(545), 4.6, fz(281) + 0.3);
  picture(fx(494) + T / 2 + 0.05, 4.9, fz(425), Math.PI / 2, 3.0, 2.0, 200);
  picture(fx(690), 4.6, fz(564) - T / 2 - 0.05, Math.PI, 1.6, 1.1, 30);
  ceilingLight(650, 422, false);

  // kitchen
  box(2.5, 5.6, 2.4, M.plastic, fx(952), 2.8, fz(435) - T / 2 - 1.2);
  box(2.3, 0.04, 0.05, M.metal, fx(952), 3.9, fz(435) - T / 2 - 2.42);
  box(2.4, 3.0, 2.2, M.plastic, fx(886), 1.5, fz(435) - T / 2 - 1.1);
  box(2.4, 0.06, 2.2, M.black, fx(886), 3.03, fz(435) - T / 2 - 1.1);
  box(2.4, 0.7, 0.2, M.plastic, fx(886), 3.4, fz(435) - T / 2 - 0.12);
  slab([985, 1042, 385, 433], 0, H, M.boards);
  solid([985, 1042, 385, 433]);
  solid([858, 985, 385, 433]);
  {
    const x0 = fx(838) + T / 2, z0 = fz(197) + T / 2, len = fz(281) - fz(197) - T / 2;
    box(2.0, 2.9, len, M.white, x0 + 1.0, 1.45, z0 + len / 2);
    box(2.1, 0.12, len, M.blueTop, x0 + 1.05, 2.96, z0 + len / 2);
    box(1.5, 0.05, 1.3, M.metal, x0 + 1.05, 3.03, z0 + len / 2);
    box(1.1, 2.3, len, M.white, x0 + 0.55, 5.8, z0 + len / 2);
    solid([838, 890, 197, 281]);
  }
  {
    const cx = fx(965), cz = fz(258);
    lathe([[0, 2.36], [1.6, 2.36], [1.73, 2.4], [1.77, 2.47], [1.73, 2.54], [1.6, 2.58], [0, 2.58]], M.polished, cx, cz);
    lathe([[0.2, 2.36], [0.22, 2.1], [0.36, 1.8], [0.2, 1.45], [0.3, 1.1], [0.42, 0.75], [0.26, 0.55], [0.3, 0.42], [0, 0.42]], M.polished, cx, cz, house, 20);
    for (let i = 0; i < 4; i++) {
      const foot = new THREE.Group(); foot.position.set(cx, 0, cz); foot.rotation.y = i * Math.PI / 2 + 0.6; house.add(foot);
      rbox(1.3, 0.2, 0.24, M.polished, 0.75, 0.33, 0, foot, 0.08).rotation.z = -0.32;
    }
    // striped pitcher on the table, as in the kitchen photo
    lathe([[0, 2.59], [0.27, 2.59], [0.36, 2.78], [0.37, 3.0], [0.3, 3.22], [0.24, 3.36], [0.3, 3.5], [0.27, 3.5], [0.21, 3.36], [0, 3.34]], M.ceramic, cx, cz, house, 28);
    for (const y of [2.84, 2.96]) cyl(0.378, 0.378, 0.05, M.blueTop, cx, y, cz, house, 28).castShadow = false;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 8, 18, Math.PI), M.ceramic);
    handle.position.set(cx + 0.33, 3.05, cz); handle.rotation.z = -Math.PI / 2; house.add(handle);
    for (const a of [0.9, 2.4, 3.9, 5.6]) chair(cx + Math.cos(a) * 2.35, cz + Math.sin(a) * 2.35, Math.atan2(-Math.cos(a), -Math.sin(a)), M.polished);
  }
  picture(fx(1044) - T / 2 - 0.05, 5.0, fz(255), -Math.PI / 2, 2.4, 0.9, 210);
  ceilingLight(925, 315, false);

  // bath
  slab([858, 935, 437, 500], 0, 6.6, M.shower).castShadow = false;
  slab([858, 935, 437, 500], 6.6, 6.75, M.trim);
  slab([927, 935, 437, 508], 0, H, M.boards); // beadboard partition between shower and toilet
  solid([858, 935, 437, 500]);
  slab([808, 856, 461, 500], 0, H, M.boards);
  solid([808, 856, 461, 500]);
  {
    const x = fx(957), z = fz(437) + 0.2;
    box(1.4, 1.3, 0.6, M.plastic, x, 2.0, z + 0.3);
    cyl(0.65, 0.5, 1.3, M.plastic, x, 0.65, z + 1.25, house, 16);
    cyl(0.4, 0.3, 2.5, M.plastic, fx(1003), 1.25, fz(540), house, 12);
    box(1.8, 0.5, 1.5, M.plastic, fx(1003), 2.7, fz(540));
    box(1.6, 2.2, 0.1, M.glass, fx(1003), 5.0, fz(564) - T / 2 - 0.08);
  }
  ceilingLight(925, 525, false);

  // primary bedroom (east)
  bed(fx(1284) - T / 2 - 3.4, fz(322), -Math.PI / 2, 3.2, M.quilt(215, 55));
  bed(fx(1284) - T / 2 - 3.4, fz(462), -Math.PI / 2, 3.2, M.quilt(215, 55));
  nightstand(fx(1284) - T / 2 - 0.9, fz(392));
  slab([1100, 1282, 199, 262], 0, H, M.boards);
  solid([1100, 1282, 199, 262]);
  box(2.2, 3.0, 1.5, M.white, fx(1072), 1.5, fz(197) + T / 2 + 0.75);
  box(1.6, 2.0, 0.1, M.glass, fx(1072), 4.6, fz(197) + T / 2 + 0.06);
  picture(fx(1215), 5.0, fz(507) - T / 2 - 0.05, Math.PI, 2.2, 1.4, 195);
  ceilingLight(1164, 380, true);

  // west bedroom
  bed(fx(312), fz(507) - T / 2 - 3.4, Math.PI, 4.5, M.quilt(210, 12));
  nightstand(fx(385), fz(507) - T / 2 - 0.9);
  box(3.0, 1.8, 1.7, M.darkWood, fx(312), 0.9, fz(507) - 8.6);
  slab([256, 375, 211, 260], 0, H, M.boards);
  solid([256, 375, 211, 260]);
  box(2.4, 3.0, 1.5, M.white, fx(410), 1.5, fz(209) + T / 2 + 0.75);
  box(1.6, 2.0, 0.1, M.glass, fx(410), 4.6, fz(209) + T / 2 + 0.06);
  picture(fx(312), 5.3, fz(507) - T / 2 - 0.05, Math.PI, 2.2, 1.5, 220);
  picture(fx(254) + T / 2 + 0.05, 4.8, fz(300), Math.PI / 2, 1.8, 1.3, 40);
  ceilingLight(372, 370, true);

  // north bedroom
  bed(fx(448) + T / 2 + 3.4, fz(45), Math.PI / 2, 3.2, M.quilt(50, 14));
  bed(fx(448) + T / 2 + 3.4, fz(155), Math.PI / 2, 3.2, M.quilt(50, 14));
  nightstand(fx(448) + T / 2 + 0.9, fz(100));
  box(1.6, 4.2, 1.4, M.white, fx(448) + T / 2 + 0.9, 2.1, fz(215));
  for (const r of [[450, 497, 247, 279], [557, 603, 247, 279]]) { slab(r, 0, H, M.boards); solid(r); } // two small closets
  picture(fx(448) + T / 2 + 0.05, 5.6, fz(100), Math.PI / 2, 1.6, 1.1, 200);
  picture(fx(565), 5.0, fz(-22) + T / 2 + 0.05, 0, 2.4, 1.6, 190);
  ceilingLight(565, 120, true);

  // ---------- outdoors ----------
  function patioSet(px, py, y, tableM, withLounge) {
    const g = group(fx(px), fz(py));
    g.position.y = y;
    box(6, 0.15, 3, tableM, 0, 2.4, 0, g);
    for (const k of [-1, 1]) for (const j of [-1, 1]) box(0.25, 2.35, 0.25, tableM, k * 2.6, 1.18, j * 1.2, g);
    for (const i of [-1, 0, 1]) { chair(i * 1.9, -2.2, 0, M.plastic, g); chair(i * 1.9, 2.2, Math.PI, M.plastic, g); }
    cyl(0.06, 0.06, 7.5, M.metal, 0, 3.75, 0, g, 8);
    cyl(0.12, 0.45, 4.2, M.umbrella, 0, 5.4, 0, g, 12);
    if (withLounge) for (const k of [0, 1]) {
      const c = chair(-5.2 + k * 0.4, 0.3 + k * 2.4, Math.PI / 2 - 0.25 + k * 0.5, M.plastic, g);
      c.scale.set(1.25, 0.85, 1.25);
    }
  }
  patioSet(870, 75, -0.12, M.plastic, true);
  patioSet(855, 700, GROUND + 0.14, M.fence, false);
  {
    const [x0, x1, y0, y1] = SHOWER_PEN;
    for (const r of [[x0, x1, y0, y0 + 4], [x0, x1, y1 - 4, y1], [x0, x0 + 4, y0, y1], [x1 - 4, x1, y0, y1]]) { slab(r, -0.12, 6.2, M.fence); solid(r); }
  }
  function bush(px, py, r, bloom) {
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4, d = i ? r * 0.45 : 0, rr = r * (i ? 0.5 + ((i * 37) % 10) / 40 : 0.75);
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(rr, 2), bloom && i % 2 ? M.bloom : M.leaf);
      m.position.set(fx(px) + Math.cos(a) * d, GROUND + rr * 0.7 + (i % 3) * 0.25, fz(py) + Math.sin(a) * d);
      m.scale.y = 0.8; m.castShadow = m.receiveShadow = true;
      scene.add(m);
    }
  }
  bush(1130, 660, 3.6); bush(1200, 590, 2.2, true); bush(400, 595, 2.2); bush(1355, 420, 2.2, true); bush(1350, 300, 2.0, true);
  function pine(px, py, h) {
    cyl(0.5, 0.8, h, M.bark, fx(px), GROUND + h / 2, fz(py), scene, 8);
    for (let i = 0; i < 4; i++) {
      for (let k = 0; k < 3; k++) {
        const m = new THREE.Mesh(new THREE.IcosahedronGeometry(4.2 - i * 0.6, 1), M.pineLeaf);
        const a = i * 1.7 + k * 2.1;
        m.position.set(fx(px) + Math.cos(a) * (3.2 - i * 0.5), GROUND + h - 3 + i * 2.4, fz(py) + Math.sin(a) * (3.2 - i * 0.5));
        m.scale.y = 0.5; m.castShadow = true;
        scene.add(m);
      }
    }
  }

  function flatRed() { return M.red || (M.red = new THREE.MeshStandardMaterial({ color: '#8e2f2f', roughness: 0.5 })); }

  return { house, roof, colliders, wallLines };
}
