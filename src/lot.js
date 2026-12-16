// The lot and its surroundings, laid out by eye from the listing's aerial photo.
// Unlike the house, nothing here is measured: positions are estimates in feet,
// in the same frame as the house (x east, z south, origin at the living room's
// south-west inside corner).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const G = -0.6; // ground level

export function buildLot(scene, M, colliders) {
  const put = (mesh, cast = true) => { mesh.castShadow = cast; mesh.receiveShadow = true; scene.add(mesh); return mesh; };
  const flat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.95, ...o });
  const box = (w, h, d, m, x, y, z, ry = 0, parent) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z); b.rotation.y = ry;
    b.castShadow = b.receiveShadow = true;
    (parent || scene).add(b);
    return b;
  };
  const solid = (x0, x1, z0, z1) => colliders.push({ x0, x1, z0, z1 });

  // speckled ground surfaces
  function speckled(base, dark, light, seed) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    let s = seed;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 5000; i++) { g.fillStyle = r() > 0.5 ? dark : light; g.fillRect(r() * 256, r() * 256, 1 + r() * 2.5, 1 + r() * 2.5); }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }
  const asphaltT = speckled('#5c6066', 'rgba(30,30,34,0.35)', 'rgba(200,200,205,0.18)', 7);
  const gravelT = speckled('#b5aa97', 'rgba(90,80,65,0.4)', 'rgba(240,235,225,0.4)', 11);
  const mulchT = speckled('#2a211c', 'rgba(0,0,0,0.5)', 'rgba(110,80,60,0.35)', 13);
  const meadowT = speckled('#63853a', 'rgba(40,70,25,0.5)', 'rgba(190,200,110,0.35)', 17);
  function patch(x0, x1, z0, z1, tex, y = 0.03, tile = 7, bump = 1.5) {
    const t = tex.clone(); t.needsUpdate = true; t.repeat.set((x1 - x0) / tile, (z1 - z0) / tile);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: bump, roughness: 1 }));
    m.rotation.x = -Math.PI / 2;
    m.position.set((x0 + x1) / 2, G + y, (z0 + z1) / 2);
    return put(m, false);
  }

  // ---------- roads, parking, meadow corner ----------
  patch(-150, 150, 62, 86, asphaltT, 0.04);                       // road along the front
  box(300, 0.02, 0.5, flat('#e9e9e4'), 0, G + 0.06, 63.5);         // its painted edge line
  patch(-60, -43, -150, 62, asphaltT, 0.045);                      // side street
  patch(-43, -12, -52, -16, gravelT, 0.03, 5, 2.5);                // parking
  {
    const t = meadowT.clone(); t.needsUpdate = true; t.repeat.set(5, 7);
    const m = new THREE.Mesh(new THREE.BoxGeometry(24, 1.5, 36), new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 4, roughness: 1 }));
    m.position.set(-27, G + 0.7, 39);
    put(m);
  }

  // ---------- split-rail fence ----------
  const rail = flat('#9a917f');
  function fence(x0, z0, x1, z1) {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 8)), ry = -Math.atan2(z1 - z0, x1 - x0);
    for (let i = 0; i <= n; i++) box(0.42, 3.3, 0.42, rail, x0 + ((x1 - x0) * i) / n, G + 1.65, z0 + ((z1 - z0) * i) / n);
    for (const h of [1.3, 2.6]) box(len, 0.26, 0.2, rail, (x0 + x1) / 2, G + h, (z0 + z1) / 2, ry);
    colliders.push({ x0: Math.min(x0, x1) - 0.2, x1: Math.max(x0, x1) + 0.2, z0: Math.min(z0, z1) - 0.2, z1: Math.max(z0, z1) + 0.2 });
  }
  fence(-40, 58, -4, 58); fence(6, 58, 46, 58); fence(-40, 58, -40, 22);

  // ---------- stepping stones, lawn chairs ----------
  const slate = flat('#8f8c84');
  const stones = [[6, 15], [3, 20], [0, 25], [-3, 30], [-5, 35], [-7, 40], [24, 9], [28, 11], [26, 15], [31, 14], [29, 19], [33, 18]];
  stones.forEach(([x, z], i) => {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(1.1 + (i % 3) * 0.2, 1.1, 0.1, 6), slate);
    s.position.set(x, G + 0.05, z); s.rotation.y = i * 0.9; s.scale.z = 0.75;
    put(s, false);
  });
  function lawnChair(x, z, ry) {
    const g = new THREE.Group(); g.position.set(x, G, z); g.rotation.y = ry; scene.add(g);
    box(2.1, 0.14, 1.9, M.plastic, 0, 1.15, 0.2, 0, g).rotation.x = 0.18;
    box(2.1, 3.0, 0.14, M.plastic, 0, 2.5, -0.95, 0, g).rotation.x = -0.32;
    for (const k of [-1, 1]) { box(0.5, 0.12, 2.4, M.plastic, k * 1.25, 1.95, 0.1, 0, g); box(0.16, 1.95, 0.16, M.plastic, k * 1.25, 0.97, 1.1, 0, g); }
  }
  lawnChair(20, 25, Math.PI + 0.35); lawnChair(25, 27, Math.PI - 0.3);

  // ---------- planting ----------
  function clump(x, z, r, m, squash = 0.8) {
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4, d = i ? r * 0.45 : 0, rr = r * (i ? 0.5 + ((i * 37) % 10) / 40 : 0.75);
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(rr, 2), m);
      b.position.set(x + Math.cos(a) * d, G + rr * 0.7 + (i % 3) * 0.2, z + Math.sin(a) * d);
      b.scale.y = squash;
      put(b);
    }
  }
  const pink = flat('#d99ab0', { flatShading: true }), gold = flat('#c9c754', { flatShading: true }), sage = flat('#8fae5a', { flatShading: true });
  [[-12, 55, 2.6, pink], [10, 55, 2.4, pink], [16, 55, 1.8, M.leaf], [30, 54, 2.4, gold], [40, 55, 2.0, M.leaf], [-36, 54, 2.2, M.leaf]]
    .forEach(([x, z, r, m]) => clump(x, z, r, m));
  function tree(x, z, h, r, lean = 0) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.95, h, 8), M.bark);
    trunk.position.set(x + lean * h * 0.25, G + h / 2, z); trunk.rotation.z = -lean * 0.5;
    put(trunk);
    const cx = x + lean * h * 0.5;
    for (let i = 0; i < 9; i++) {
      const a = i * 2.3, d = i ? r * (0.35 + (i % 3) * 0.2) : 0;
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r * (0.45 + ((i * 53) % 10) / 30), 1), i % 2 ? M.pineLeaf : M.leaf);
      b.position.set(cx + Math.cos(a) * d, G + h - r * 0.15 + ((i * 7) % 5) * r * 0.12, z + Math.sin(a) * d);
      b.scale.y = 0.6;
      put(b);
    }
    solid(x - 0.9, x + 0.9, z - 0.9, z + 0.9);
  }
  tree(-24, 10, 27, 9); tree(9, -50, 32, 13); tree(47, -20, 24, 9, 0.35); tree(-70, -70, 30, 13);
  tree(30, -100, 34, 15); tree(96, -32, 26, 10);

  // ---------- more that the top-down aerial shows ----------
  {
    // bare patch in the back lawn (also in the photo of the back of the cottage)
    const dirt = new THREE.Mesh(new THREE.CircleGeometry(2.6, 20), flat('#8a7355'));
    dirt.rotation.x = -Math.PI / 2; dirt.position.set(20, G + 0.04, -44); dirt.scale.y = 0.75; put(dirt, false);
    patch(96, 150, -44, -30, gravelT, 0.03, 5, 2.5);                 // gravel drive to the cottages on the east
    for (let i = 0; i < 5; i++) {                                    // clipped evergreens beside that cottage
      const c = new THREE.Mesh(new THREE.ConeGeometry(2.4, 6.5, 9), M.pineLeaf);
      c.position.set(100 + i * 5.2, G + 3.25, 8); put(c);
    }
    for (let i = 0; i < 6; i++) clump(-72, -42 + i * 7.5, 2.1, i % 2 ? M.leaf : flat('#7a4a3f', { flatShading: true })); // shrubs along the white house
    patch(-104, -80, 8, 26, mulchT, 0.04, 6, 1);                     // its patio
    const pole = flat('#6b5a48');                                    // utility pole on the side street
    box(0.7, 30, 0.7, pole, -47, G + 15, -72); box(7, 0.4, 0.4, pole, -47, G + 28, -72);
    const lat = flat('#b9b2a2');                                     // pergola beside the windmill
    for (const [px, pz] of [[70, -36], [80, -36], [70, -24], [80, -24]]) box(0.4, 8, 0.4, lat, px, G + 4, pz);
    for (let i = 0; i < 7; i++) box(11.5, 0.25, 0.3, lat, 75, G + 8.1, -36 + i * 2);
  }

  // ---------- cars ----------
  const glassDark = flat('#1c2228', { roughness: 0.15, metalness: 0.4 }), tyre = flat('#17181a');
  function car(x, z, ry, color, kind) {
    const g = new THREE.Group(); g.position.set(x, G, z); g.rotation.y = ry; scene.add(g);
    const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.55 });
    const rb = (w, h, d, m, px, py, pz, r = 0.5) => { const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), m); b.position.set(px, py, pz); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
    const L = kind === 'truck' ? 18.5 : kind === 'suv' ? 15.5 : 15.8, tall = kind === 'sedan' ? 0 : 0.7;
    rb(L, 2.3 + tall * 0.6, 6.1, paint, 0, 2.0 + tall * 0.3, 0, 0.7);
    if (kind === 'truck') { rb(6.5, 2.3, 5.6, glassDark, 1.6, 4.4, 0, 0.6); rb(6.9, 0.5, 5.9, paint, 1.6, 5.6, 0, 0.25); rb(7, 0.9, 5.2, flat('#22262b'), -5.4, 3.3, 0, 0.2); }
    else { rb(kind === 'suv' ? 10 : 8.2, 2.0, 5.5, glassDark, kind === 'suv' ? -1.2 : -0.6, 3.9 + tall, 0, 0.8); rb(kind === 'suv' ? 9.4 : 6.2, 0.45, 5.7, paint, kind === 'suv' ? -1.3 : -0.6, 4.95 + tall, 0, 0.22); }
    for (const kx of [-1, 1]) for (const kz of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.8, 18), tyre);
      w.rotation.x = Math.PI / 2; w.position.set(kx * (L / 2 - 3), 1.2, kz * 2.85); w.castShadow = true; g.add(w);
    }
    const hx = Math.abs(Math.cos(ry)) * L / 2 + Math.abs(Math.sin(ry)) * 3.1, hz = Math.abs(Math.sin(ry)) * L / 2 + Math.abs(Math.cos(ry)) * 3.1;
    solid(x - hx, x + hx, z - hz, z + hz);
  }
  car(-27, -44, 0.06, '#eef0f1', 'sedan'); car(-27, -34, -0.05, '#2a2e35', 'suv'); car(-26, -23, 0.04, '#5d6873', 'truck');
  car(-76, -52, 0.5, '#70757b', 'suv'); car(-86, -58, 0.5, '#1f2226', 'suv');

  // ---------- neighbouring buildings ----------
  const clap = flat('#e6e6e1', { roughness: 0.8 }), pane = flat('#2a3540', { roughness: 0.2, metalness: 0.3 });
  function building(x, z, w, d, h, axis, wall, pitch = 0.75, shutters = true) {
    box(w, h, d, wall, x, G + h / 2, z);
    const [a, c] = axis === 'x' ? [w, d] : [d, w], half = c / 2 + 0.7, rise = half * pitch, la = a / 2 + 0.7;
    const P = (u, v, y) => (axis === 'x' ? [x + u, G + h + y, z + v] : [x + v, G + h + y, z + u]);
    const pos = [];
    for (const s of [-1, 1]) for (const q of [[-la, s * half, -0.5], [la, s * half, -0.5], [la, 0, rise - 0.5], [-la, s * half, -0.5], [la, 0, rise - 0.5], [-la, 0, rise - 0.5]]) pos.push(...P(...q));
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const uv = []; for (let i = 0; i < pos.length; i += 3) uv.push((pos[i] + pos[i + 2]) / 6, pos[i + 1] / 4);
    rg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); rg.computeVertexNormals();
    put(new THREE.Mesh(rg, M.roof));
    const ep = [];
    for (const u of [-a / 2, a / 2]) ep.push(...P(u, -c / 2, 0), ...P(u, c / 2, 0), ...P(u, 0, (c / 2) * pitch));
    const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(ep, 3)); eg.computeVertexNormals();
    put(new THREE.Mesh(eg, new THREE.MeshStandardMaterial({ color: wall.color.clone().multiplyScalar(wall.map ? 0.55 : 1), roughness: 0.9, side: THREE.DoubleSide })));
    // a row of windows on each long side, per storey
    const n = Math.max(2, Math.round(a / 9));
    for (let lvl = 0; lvl * 9 + 6.8 < h; lvl++) for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
      const u = -a / 2 + ((i + 0.5) * a) / n, v = s * (c / 2 + 0.06), y = 4.4 + lvl * 9 - h;
      const [px, py, pz] = P(u, v, y), ry = axis === 'x' ? 0 : Math.PI / 2;
      box(3.0, 4.2, 0.12, M.trim, px, py, pz, ry);
      box(2.5, 3.7, 0.16, pane, px, py, pz, ry);
      if (shutters) for (const k of [-1, 1]) { const o = k * 2.1; box(1.0, 4.2, 0.1, M.shutter, px + (axis === 'x' ? o : 0), py, pz + (axis === 'x' ? 0 : o), ry); }
    }
    solid(x - w / 2 - 0.3, x + w / 2 + 0.3, z - d / 2 - 0.3, z + d / 2 + 0.3);
  }
  building(-6, -78, 17, 30, 8.5, 'z', M.ext);              // cottage across the lawn
  building(-2, -108, 22, 16, 8.5, 'x', M.ext);
  building(72, -98, 30, 18, 9, 'x', M.ext);
  building(100, -70, 22, 34, 8.5, 'z', M.ext);
  building(94, -8, 20, 16, 8.5, 'x', M.ext);
  building(-92, -18, 30, 44, 19, 'z', clap, 0.7, false);   // the large white house across the side street
  building(-78, -120, 22, 40, 9, 'z', M.ext);
  box(15, 0.5, 9, M.deck, 6.5, G + 0.5, -70);              // the near cottage's deck

  // the neighbour's ornamental windmill and garden
  {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 5.2, 14, 8), M.ext);
    tower.position.set(64, G + 7, -12); put(tower);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(3.4, 3.2, 8), M.roof);
    cap.position.set(64, G + 15.6, -12); put(cap);
    const hub = new THREE.Group(); hub.position.set(64, G + 12.6, -8.6); hub.rotation.z = 0.5; scene.add(hub);
    const lattice = flat('#b9b2a2');
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group(); arm.rotation.z = (i * Math.PI) / 2; hub.add(arm);
      box(0.3, 9, 0.2, lattice, 0, 4.5, 0, 0, arm);
      for (let k = 0; k < 6; k++) box(1.8, 0.14, 0.14, lattice, 0.9, 2.6 + k * 1.15, 0, 0, arm);
      box(0.14, 6.4, 0.14, lattice, 1.8, 5.5, 0, 0, arm);
    }
    building(60, -30, 14, 20, 8, 'z', M.ext);
    solid(59, 69, -17, -7);
    patch(56, 92, 6, 60, mulchT, 0.05, 6, 2);
    const brickT = M.brick.map.clone(); brickT.needsUpdate = true; brickT.repeat.set(1.4, 20);
    const path = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 62), new THREE.MeshStandardMaterial({ map: brickT, roughness: 0.9 }));
    path.rotation.x = -Math.PI / 2; path.position.set(73, G + 0.08, 30); put(path, false);
    [[60, 12, gold], [66, 20, sage], [61, 30, M.leaf], [66, 40, gold], [62, 50, sage], [80, 12, gold], [86, 22, sage], [80, 32, M.leaf], [86, 42, gold], [81, 52, sage], [88, 8, M.leaf]]
      .forEach(([x, z, m], i) => clump(x, z, 2 + (i % 3) * 0.5, m, 0.9));
  }

  // ---------- across the front road, down to Nantucket Sound ----------
  // From the listing's second aerial, which looks over the cottage to the water.
  {
    const land = new THREE.Mesh(new THREE.PlaneGeometry(3200, 1900), flat('#5f9a3c'));
    land.rotation.x = -Math.PI / 2; land.position.set(0, G - 0.03, -748); put(land, false);
    const sand = new THREE.Mesh(new THREE.PlaneGeometry(3200, 22), flat('#dccfa8'));
    sand.rotation.x = -Math.PI / 2; sand.position.set(0, G + 0.02, 209); put(sand, false);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(3200, 1500), new THREE.MeshStandardMaterial({ color: '#2c6a8e', roughness: 0.22, metalness: 0.15 }));
    sea.rotation.x = -Math.PI / 2; sea.position.set(0, G - 0.4, 966); put(sea, false);
    colliders.push({ x0: -400, x1: 400, z0: 214, z1: 230 }); // the waterline

    for (let x = -146; x < 150; x += 14) box(8, 0.02, 0.4, flat('#e2b93b'), x, G + 0.065, 74); // centre line
    patch(-22, 16, 90, 126, gravelT, 0.03, 5, 2.5);      // gravel lot with a white fence
    patch(20, 62, 87, 97, gravelT, 0.03, 5, 2.5);        // shoulder where the red cars park
    patch(-200, -96, 92, 140, asphaltT, 0.04);           // the inn's car park
    const picket = flat('#f1f0ea');
    for (const [x0, z0, x1, z1] of [[-22, 90, 16, 90], [-22, 90, -22, 126]]) {
      const len = Math.hypot(x1 - x0, z1 - z0);
      box(x1 === x0 ? 0.25 : len, 3.2, z1 === z0 ? 0.25 : len, picket, (x0 + x1) / 2, G + 1.6, (z0 + z1) / 2);
    }
    car(-8, 100, 0.3, '#f2f3f3', 'suv'); car(8, 96, 0.2, '#f2f3f3', 'sedan');
    car(30, 92, 0.25, '#a8232b', 'suv'); car(50, 91, 0.2, '#a8232b', 'suv');
    const lot = ['#d9dadb', '#2a2e35', '#a8232b', '#5d6873', '#f2f3f3', '#30415a', '#8d9196'];
    for (let i = 0; i < 12; i++) for (const row of [0, 1]) if ((i * 3 + row) % 5) car(-192 + i * 8, 102 + row * 28, Math.PI / 2, lot[(i + row * 3) % lot.length], i % 3 ? 'sedan' : 'suv');

    building(88, 122, 24, 17, 8.5, 'x', clap);            // small white cottage east
    building(58, 152, 20, 30, 8.5, 'z', M.ext);           // grey cottage by the water
    building(26, 152, 22, 30, 17, 'z', M.ext, 0.7);       // pair of two-storey houses
    building(4, 162, 18, 24, 17, 'z', clap, 0.7);
    building(-52, 168, 78, 24, 17, 'x', clap, 0.55);      // long condominium block
    building(-84, 146, 22, 30, 17, 'z', clap, 0.55);
    building(-150, 172, 92, 22, 17, 'x', M.ext, 0.5, false); // the inn
    building(-236, 150, 22, 70, 17, 'z', M.ext, 0.5, false);
    box(0.35, 26, 0.35, picket, 112, G + 13, 172);        // flagpole
    box(4.2, 2.6, 0.08, flat('#b23a48'), 114.3, G + 24.4, 172);
    tree(-2, 132, 20, 8); tree(40, 118, 18, 7); tree(-70, 112, 22, 9);
  }
}
