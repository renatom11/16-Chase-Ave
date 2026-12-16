// Procedural canvas textures, so the model ships with no image assets of its own.
import * as THREE from 'three';

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function tex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function speckle(g, w, h, n, r, alpha = 0.06, size = 2) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
    g.fillRect(r() * w, r() * h, 1 + r() * size, 1 + r() * size);
  }
}

// tile = [feet per repeat in u, feet per repeat in v]
// `bump` reuses the colour canvas as a height map: grooves and joints are
// drawn dark, so they read as recessed.
function mat(texture, tile, { bump = 0, ...opts } = {}) {
  const m = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9, metalness: 0, ...opts });
  if (bump) { m.bumpMap = texture; m.bumpScale = bump; }
  m.userData.tile = tile;
  return m;
}
export const flat = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...opts });

function planks(base, vary, seed, rows = 16, grain = 900) {
  return tex(512, 512, (g, w, h) => {
    const r = rng(seed), ph = h / rows;
    for (let i = 0; i < rows; i++) {
      const [H, S, L] = base, l = L + (r() - 0.5) * vary;
      g.fillStyle = `hsl(${H + (r() - 0.5) * 6},${S}%,${l}%)`;
      g.fillRect(0, i * ph, w, ph);
      g.fillStyle = 'rgba(0,0,0,0.28)';
      g.fillRect(0, i * ph, w, 1.5);
      const joint = r() * w;
      g.fillRect(joint, i * ph, 1.5, ph);
      for (let k = 0; k < grain / rows; k++) {
        g.fillStyle = `rgba(${r() > 0.5 ? '90,45,10' : '255,225,170'},${0.05 + r() * 0.06})`;
        g.fillRect(r() * w, i * ph + r() * ph, 20 + r() * 90, 1);
      }
      if (r() > 0.6) {
        g.fillStyle = 'rgba(80,40,10,0.5)';
        g.beginPath(); g.ellipse(r() * w, i * ph + ph / 2, 5, 3, 0, 0, 7); g.fill();
      }
    }
  });
}

function wallFinish(seed, { upper, lower, lowerFrac = 0, rail, crown, boards = 0, boardLine = 'rgba(0,0,0,0.13)', base = '#f4f1ea', weave = false }) {
  return tex(256, 512, (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = upper; g.fillRect(0, 0, w, h);
    if (weave) {
      for (let y = 0; y < h; y += 2) {
        g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '90,70,40'},${0.04 + r() * 0.05})`;
        g.fillRect(0, y, w, 1);
      }
    }
    speckle(g, w, h, 2500, r, 0.035);
    const ly = h * (1 - lowerFrac);
    if (lowerFrac) {
      g.fillStyle = lower; g.fillRect(0, ly, w, h - ly);
      if (boards) for (let i = 0; i < boards; i++) { g.fillStyle = boardLine; g.fillRect((i * w) / boards, ly, 2, h - ly); }
      g.fillStyle = rail || lower; g.fillRect(0, ly - 7, w, 9);
      g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(0, ly + 2, w, 1.5);
    } else if (boards) {
      for (let i = 0; i < boards; i++) { g.fillStyle = boardLine; g.fillRect((i * w) / boards, 0, 2, h); }
    }
    if (crown) { g.fillStyle = crown; g.fillRect(0, 0, w, 16); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 16, w, 1.5); }
    g.fillStyle = base; g.fillRect(0, h - 20, w, 20);
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, h - 21, w, 1.5);
  });
}

function shingles(seed, rows, hue, sat, light, vary, moss = 0) {
  return tex(512, 512, (g, w, h) => {
    const r = rng(seed), rh = h / rows;
    for (let i = 0; i < rows; i++) {
      let x = -r() * 30;
      while (x < w) {
        const sw = 16 + r() * 26;
        g.fillStyle = `hsl(${hue + (r() - 0.5) * 10},${sat + (r() - 0.5) * 6}%,${light + (r() - 0.5) * vary}%)`;
        g.fillRect(x, i * rh, sw, rh);
        g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x, i * rh, 1.2, rh);
        x += sw;
      }
      const grad = g.createLinearGradient(0, i * rh, 0, i * rh + rh);
      grad.addColorStop(0, 'rgba(0,0,0,0.32)'); grad.addColorStop(0.25, 'rgba(0,0,0,0)');
      g.fillStyle = grad; g.fillRect(0, i * rh, w, rh);
    }
    for (let i = 0; i < moss; i++) {
      g.fillStyle = `rgba(150,140,40,${0.04 + r() * 0.05})`;
      g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 40, 6 + r() * 20, 0, 0, 7); g.fill();
    }
    speckle(g, w, h, 5000, r, 0.05);
  });
}

export function makeMaterials() {
  const M = {};
  M.pine = mat(planks([30, 66, 50], 9, 11), [8, 8], { roughness: 0.36, bump: 0.6 });
  M.kitFloor = mat(planks([40, 14, 80], 6, 12, 12, 300), [6, 6], { roughness: 0.42, bump: 0.5 });
  M.bathFloor = mat(planks([28, 18, 46], 8, 13, 12, 500), [6, 6], { roughness: 0.42, bump: 0.5 });
  M.deck = mat(planks([35, 10, 74], 5, 14, 10, 300), [5, 5], { bump: 1.2 });

  M.wood = mat(wallFinish(21, { upper: '#a3682f', boards: 5, boardLine: 'rgba(40,15,0,0.35)', crown: '#8a5424', base: '#8a5424' }), [4, 7.6], { roughness: 0.5, bump: 1 });
  M.liv = mat(wallFinish(22, { upper: '#efe8d8', lower: '#a3682f', lowerFrac: 0.36, rail: '#8a5424', boards: 5, boardLine: 'rgba(40,15,0,0.3)', crown: '#8a5424', base: '#8a5424' }), [4, 7.6], { bump: 0.7 });
  M.bed = mat(wallFinish(23, { upper: '#d9cfba', weave: true }), [4, 7.6], { bump: 0.5 });
  M.kit = mat(wallFinish(24, { upper: '#c9d8e6', lower: '#f6f5f1', lowerFrac: 0.42, rail: '#ffffff', boards: 8 }), [2.4, 7.6], { bump: 0.7 });
  M.boards = mat(wallFinish(25, { upper: '#f1efe9', boards: 4, boardLine: 'rgba(0,0,0,0.16)' }), [2.6, 7.6], { bump: 0.9 });

  M.ext = mat(shingles(31, 12, 32, 12, 58, 12), [5, 5], { bump: 3 });
  M.roof = mat(shingles(32, 10, 70, 7, 50, 9, 60), [6, 6], { side: THREE.DoubleSide, bump: 3 });
  M.extGable = mat(M.ext.map, [5, 5], { side: THREE.DoubleSide, bump: 3 });

  M.grass = mat(tex(512, 512, (g, w, h) => {
    const r = rng(41);
    g.fillStyle = '#5f9a3c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(255,255,160,${i % 2 ? 0.05 : 0})`; g.fillRect(0, (i * h) / 16, w, h / 16); }
    for (let i = 0; i < 14000; i++) {
      g.fillStyle = `hsla(${85 + r() * 30},${45 + r() * 25}%,${28 + r() * 28}%,0.5)`;
      g.fillRect(r() * w, r() * h, 1.5, 2 + r() * 4);
    }
  }), [24, 24], { roughness: 1, bump: 2 });

  M.stone = mat(tex(512, 512, (g, w, h) => {
    const r = rng(42);
    g.fillStyle = '#6f6a60'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) {
      const x = r() * w, y = r() * h, n = 5 + Math.floor(r() * 3), rad = 34 + r() * 40;
      g.fillStyle = `hsl(${28 + r() * 18},${8 + r() * 10}%,${50 + r() * 16}%)`;
      g.beginPath();
      for (let k = 0; k < n; k++) {
        const a = (k / n) * 6.283 + r() * 0.5, d = rad * (0.7 + r() * 0.4);
        g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d);
      }
      g.closePath(); g.fill();
      g.strokeStyle = 'rgba(40,40,35,0.6)'; g.lineWidth = 3; g.stroke();
    }
    speckle(g, w, h, 6000, r, 0.06);
  }), [9, 9], { bump: 2.5, roughness: 0.8 });

  M.brick = mat(tex(256, 256, (g, w, h) => {
    const r = rng(43);
    g.fillStyle = '#b9b0a4'; g.fillRect(0, 0, w, h);
    for (let row = 0; row < 8; row++) for (let c = -1; c < 4; c++) {
      g.fillStyle = `hsl(${8 + r() * 10},${48 + r() * 14}%,${34 + r() * 12}%)`;
      g.fillRect(c * 64 + (row % 2 ? 32 : 0) + 2, row * 32 + 2, 60, 28);
    }
    speckle(g, w, h, 1500, r, 0.07);
  }), [2.6, 2.6], { bump: 2.5 });

  M.plaid = mat(tex(128, 128, (g, w, h) => {
    g.fillStyle = '#c0564e'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = 'rgba(245,225,200,0.55)'; g.fillRect(i * 32 + 14, 0, 3, h); g.fillRect(0, i * 32 + 14, w, 3);
      g.fillStyle = 'rgba(120,25,25,0.35)'; g.fillRect(i * 32, 0, 8, h); g.fillRect(0, i * 32, w, 8);
    }
  }), [1.4, 1.4], { roughness: 1, bump: 0.8 });

  M.quilt = (hue, sat = 35) => mat(tex(128, 128, (g, w, h) => {
    const r = rng(hue + 5);
    g.fillStyle = '#f2f1ec'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = `hsla(${hue + (r() - 0.5) * 30},${sat}%,${55 + r() * 20}%,0.55)`;
      g.beginPath(); g.ellipse(r() * w, r() * h, 4 + r() * 7, 3 + r() * 5, r() * 3, 0, 7); g.fill();
    }
  }), [1.6, 1.6], { roughness: 1 });

  M.white = flat('#f3f1ec', { roughness: 0.6 });
  M.trim = flat('#fbfaf6', { roughness: 0.5 });
  M.ceiling = flat('#f4f2ee', { roughness: 1 });
  M.shutter = flat('#3f67a6', { roughness: 0.7 });
  M.door = flat('#5b8fb4', { roughness: 0.6 });
  M.darkWood = flat('#6a3a1c', { roughness: 0.5 });
  M.midWood = flat('#94592a', { roughness: 0.5 });
  M.leather = flat('#23262b', { roughness: 0.32 });
  M.black = flat('#15161a', { roughness: 0.6 });
  M.slate = flat('#3b3f45', { roughness: 0.7 });
  M.linen = flat('#f6f4ee', { roughness: 1 });
  M.blueTop = flat('#3d5f86', { roughness: 0.5 });
  M.metal = flat('#c9cdd2', { roughness: 0.3, metalness: 0.7 });
  M.plastic = flat('#f7f7f4', { roughness: 0.35 });
  M.fence = flat('#e9e2d2', { roughness: 0.85 });
  M.umbrella = flat('#2d4a86', { roughness: 0.9 });
  M.leaf = flat('#3f7a35', { roughness: 1, flatShading: true });
  M.pineLeaf = flat('#2c5a33', { roughness: 1, flatShading: true });
  M.bloom = flat('#7d9fd6', { roughness: 1, flatShading: true });
  M.bark = flat('#5b4633', { roughness: 1 });
  M.lampshade = new THREE.MeshStandardMaterial({ color: '#f3e3b5', emissive: '#f0c060', emissiveIntensity: 0.7, roughness: 1 });
  M.fixture = new THREE.MeshStandardMaterial({ color: '#fff6e0', emissive: '#fff0c8', emissiveIntensity: 0.9 });
  M.glass = new THREE.MeshStandardMaterial({ color: '#d5ecf7', transparent: true, opacity: 0.16, roughness: 0.02, metalness: 0, envMapIntensity: 2.5, depthWrite: false });
  M.shower = new THREE.MeshStandardMaterial({ color: '#e8f4f8', transparent: true, opacity: 0.35, roughness: 0.1, depthWrite: false });

  M.sign = new THREE.MeshStandardMaterial({
    map: tex(512, 96, (g, w, h) => {
      g.fillStyle = '#3f6fb5'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#f3f1ec'; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10);
      g.fillStyle = '#f3f1ec'; g.font = 'italic 600 58px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('Sea Song', w / 2, h / 2 + 3);
    }),
    roughness: 0.7,
  });
  M.sign.map.wrapS = M.sign.map.wrapT = THREE.ClampToEdgeWrapping;

  M.art = (hue) => new THREE.MeshStandardMaterial({
    map: tex(128, 96, (g, w, h) => {
      const r = rng(hue);
      const sky = g.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, `hsl(${hue},45%,80%)`); sky.addColorStop(0.55, `hsl(${hue},40%,90%)`);
      sky.addColorStop(0.56, `hsl(${hue + 10},45%,55%)`); sky.addColorStop(0.8, `hsl(${hue + 10},40%,65%)`);
      sky.addColorStop(0.81, '#e2d3ad'); sky.addColorStop(1, '#d4c193');
      g.fillStyle = sky; g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(60 + r() * 20, 50); g.lineTo(72 + r() * 20, 22); g.lineTo(84 + r() * 20, 50); g.fill();
    }),
    roughness: 0.8,
  });
  return M;
}

export function skyTexture() {
  const t = tex(16, 512, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h);
    s.addColorStop(0, '#3f86cf'); s.addColorStop(0.5, '#9cc7ea'); s.addColorStop(0.62, '#dcecf5'); s.addColorStop(1, '#dcecf5');
    g.fillStyle = s; g.fillRect(0, 0, w, h);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

export function markerTexture() {
  const t = tex(128, 128, (g) => {
    g.fillStyle = 'rgba(20,40,70,0.75)'; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.stroke();
    g.fillStyle = '#ffffff'; g.fillRect(34, 46, 60, 42); g.fillRect(50, 36, 28, 12);
    g.fillStyle = 'rgba(20,40,70,1)'; g.beginPath(); g.arc(64, 67, 14, 0, 7); g.fill();
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}
