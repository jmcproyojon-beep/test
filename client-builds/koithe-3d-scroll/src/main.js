import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import markUrl from './assets/koi-mark-black.png';
import logoBlackUrl from './assets/koi-logo-black.png';
import { isHome, nameParts } from './site.js';

/* ---------- helpers ---------- */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutBack = (t) => { const c1 = 1.3, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const rand = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
const loadImg = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src; });
const YELLOW = '#FDDA36', INK = '#111111';

/* ---------- drinks shown in the scroll story (tints multiply a light→dark ramp) ---------- */
const DRINKS = [
  { slug: 'brown-sugar-boba-latte', name: 'Brown Sugar Boba Latte', cat: 'Lattes', zh: '黑糖珍珠拿鐵', note: 'The classic. Double espresso, cold milk and brown sugar, with a generous scoop of chewy Golden Bubbles.', tint: '#d39a62', foam: 0, pearls: 1 },
  { slug: 'salted-cream-cold-brew', name: 'Salted Cream Cold Brew', cat: 'Cream Cold Brew', zh: '海鹽奶蓋冷萃', note: '18-hour cold brew crowned with a thick layer of lightly salted cream.', tint: '#a8592a', foam: 1, pearls: 0 },
  { slug: 'dirty-matcha-cream', name: 'Dirty Matcha Cream', cat: 'Cream Cold Brew', zh: '抹茶濃縮奶蓋', note: 'Earthy matcha, a shot of espresso and a velvety cream cap. Sip through the layers.', tint: '#a6c75c', foam: 1, pearls: 0 },
  { slug: 'passion-fruit-espresso-tonic', name: 'Passion Fruit Espresso Tonic', cat: 'Fruit Coffee', zh: '百香果咖啡通寧', note: 'Espresso floated over sparkling tonic and passion fruit. Bright, tangy and ice-cold.', tint: '#ffc23a', foam: 0, pearls: 0 },
  { slug: 'caramel-boba-frappe', name: 'Caramel Boba Frappé', cat: 'Frappé', zh: '焦糖珍珠冰沙咖啡', note: 'Coffee, caramel and ice blended smooth, with Golden Bubbles at the bottom.', tint: '#ffd9a8', foam: 0, pearls: 1 },
];

/* ---------- renderer / scene ---------- */
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const maxAniso = renderer.capabilities.getMaxAnisotropy();

const scene = new THREE.Scene();
scene.background = makeBackground();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.9;

const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
const key = new THREE.DirectionalLight(0xfff3e0, 2.6); key.position.set(4, 6, 6); scene.add(key);
const rim = new THREE.DirectionalLight(0xffd36a, 4.2); rim.position.set(-6, 3, -5); scene.add(rim);
const rim2 = new THREE.DirectionalLight(0xffe6b8, 1.8); rim2.position.set(6, 1, -4); scene.add(rim2);
scene.add(new THREE.HemisphereLight(0xfff8ec, 0x1c1610, 0.55));

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; return t;
}
function makeBackground() {
  return canvasTex(1024, 1024, (g) => {
    const grd = g.createRadialGradient(620, 470, 30, 560, 520, 780);
    grd.addColorStop(0, '#3a2c1c'); grd.addColorStop(0.32, '#1f1813'); grd.addColorStop(1, '#0c0b0a');
    g.fillStyle = grd; g.fillRect(0, 0, 1024, 1024);
    const img = g.getImageData(0, 0, 1024, 1024);
    for (let i = 0; i < img.data.length; i += 4) { const n = (Math.random() - 0.5) * 7; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
    g.putImageData(img, 0, 0);
  });
}

/* ---------- cup dimensions ---------- */
const H = 3.0, RB = 0.82, RT = 1.12, WALL = 0.035;
const rOut = (y) => RB + (RT - RB) * (y / H);
const rIn = (y) => rOut(y) - WALL - 0.03;
const H_MAX = 2.25, FOAM_H = 0.3;

const cupGroup = new THREE.Group(); scene.add(cupGroup);
const part = {};
['cup', 'pearls', 'tea', 'ice', 'foam', 'lid', 'straw'].forEach((k) => { part[k] = new THREE.Group(); cupGroup.add(part[k]); });
const EXPLODE = { cup: -3.9, pearls: -0.75, tea: 0.35, ice: 1.3, foam: 2.0, lid: 2.55, straw: 3.6 };
const beansGroup = new THREE.Group(); cupGroup.add(beansGroup);

/* cup body (clear PET) */
const latheBand = (y0, y1, off, n = 16) => { const a = []; for (let i = 0; i <= n; i++) { const y = lerp(y0, y1, i / n); a.push(new THREE.Vector2(rOut(y) + off, y)); } return a; };
{
  const pts = [
    new THREE.Vector2(0.001, 0), new THREE.Vector2(RB - 0.06, 0), new THREE.Vector2(RB, 0.06),
    new THREE.Vector2(RT, H), new THREE.Vector2(RT + 0.03, H + 0.02), new THREE.Vector2(RT - WALL, H + 0.02),
    new THREE.Vector2(RB - WALL, 0.08), new THREE.Vector2(0.001, 0.08),
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 96), new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: 0.05, transmission: 1, thickness: 0.12, ior: 1.42,
    transparent: true, side: THREE.DoubleSide, clearcoat: 1, clearcoatRoughness: 0.04,
  }));
  body.renderOrder = 2; part.cup.add(body);
  // fine ribs near the base (moulded PET detail)
  for (let i = 0; i < 3; i++) {
    const y = 0.22 + i * 0.07;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(rOut(y) + 0.004, 0.009, 6, 96), body.material);
    rib.rotation.x = Math.PI / 2; rib.position.y = y; part.cup.add(rib);
  }
}

/* KOI label: yellow sticker with the cup mark + wordmark, printed on the wall */
const labelTex = canvasTex(1024, 1024, () => {});
const label = new THREE.Mesh(new THREE.LatheGeometry(latheBand(0.95, 2.05, 0.005), 48, -0.62, 1.24),
  new THREE.MeshStandardMaterial({ map: labelTex, transparent: true, roughness: 0.35, depthWrite: false, toneMapped: false, envMapIntensity: 0.15 }));
label.renderOrder = 3; part.cup.add(label);

/* condensation droplets */
const dropTex = canvasTex(1024, 1024, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * w, y = Math.random() * h, r = Math.random() < 0.85 ? 1.5 + Math.random() * 4 : 5 + Math.random() * 9;
    const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.05, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.18)'); gr.addColorStop(0.8, 'rgba(255,255,255,0.05)'); gr.addColorStop(1, 'rgba(255,255,255,0.35)');
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r, r * 1.12, 0, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 18; i++) { // a few run-down trails
    const x = Math.random() * w, y0 = Math.random() * h * 0.6, len = 80 + Math.random() * 260;
    const gr = g.createLinearGradient(0, y0, 0, y0 + len); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0.35)');
    g.strokeStyle = gr; g.lineWidth = 3 + Math.random() * 3; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + (Math.random() - 0.5) * 8, y0 + len); g.stroke();
  }
});
dropTex.wrapS = dropTex.wrapT = THREE.RepeatWrapping; dropTex.repeat.set(3, 1.4);
const dropMat = new THREE.MeshPhysicalMaterial({ map: dropTex, transparent: true, opacity: 0, roughness: 0.05, clearcoat: 1, depthWrite: false, color: '#ffffff' });
const drops = new THREE.Mesh(new THREE.LatheGeometry(latheBand(0.12, H - 0.08, 0.01, 24), 96), dropMat);
drops.renderOrder = 4; part.cup.add(drops);

/* contact shadow */
{
  const t = canvasTex(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = -0.02; part.cup.add(sh);
}

/* ---------- liquid: layered espresso → milk ramp, crema top ---------- */
const rampTex = canvasTex(256, 1024, (g, w, h) => {
  const gr = g.createLinearGradient(0, h, 0, 0); // bottom → top
  gr.addColorStop(0, '#24170f'); gr.addColorStop(0.3, '#4a3324'); gr.addColorStop(0.55, '#9a7656'); gr.addColorStop(0.75, '#e9dccd'); gr.addColorStop(1, '#ffffff');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  // milk swirling into the dark base
  for (let i = 0; i < 26; i++) {
    const y = h * (0.22 + Math.random() * 0.5), a = 10 + Math.random() * 40, ph = Math.random() * 6;
    g.strokeStyle = `rgba(255,248,236,${0.05 + Math.random() * 0.12})`; g.lineWidth = 6 + Math.random() * 26; g.beginPath();
    for (let x = -10; x <= w + 10; x += 8) g.lineTo(x, y + Math.sin(x / w * Math.PI * 2 + ph) * a);
    g.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const y = h * (0.55 + Math.random() * 0.4), ph = Math.random() * 6;
    g.strokeStyle = `rgba(60,40,28,${0.05 + Math.random() * 0.08})`; g.lineWidth = 4 + Math.random() * 12; g.beginPath();
    for (let x = -10; x <= w + 10; x += 8) g.lineTo(x, y + Math.sin(x / w * Math.PI * 4 + ph) * 18);
    g.stroke();
  }
});
rampTex.wrapS = THREE.RepeatWrapping;
const cremaTex = canvasTex(512, 512, (g, w) => {
  const gr = g.createRadialGradient(w / 2, w / 2, 10, w / 2, w / 2, w / 2);
  gr.addColorStop(0, '#fff7ea'); gr.addColorStop(0.7, '#f1dcc0'); gr.addColorStop(1, '#c9a27d');
  g.fillStyle = gr; g.fillRect(0, 0, w, w);
  for (let i = 0; i < 900; i++) { const r = Math.random() * 3 + 0.5; g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '150,105,70'},${Math.random() * 0.25})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * w, r, 0, 7); g.fill(); }
});
const teaMat = new THREE.MeshPhysicalMaterial({ map: rampTex, color: DRINKS[0].tint, roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.2, sheen: 0.3, sheenColor: new THREE.Color('#fff1d6') });
const topMat = new THREE.MeshPhysicalMaterial({ map: cremaTex, color: DRINKS[0].tint, roughness: 0.55, sheen: 0.6, sheenColor: new THREE.Color('#ffffff') });
const tea = new THREE.Mesh(new THREE.BufferGeometry(), [teaMat, topMat, teaMat]); part.tea.add(tea);
const foamMat = new THREE.MeshPhysicalMaterial({ color: '#f7eedd', roughness: 0.8, sheen: 1, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.6 });
const foam = new THREE.Mesh(new THREE.BufferGeometry(), foamMat); part.foam.add(foam);
let lastH = -1, lastF = -1;
function rebuildLiquid(h, f) {
  if (Math.abs(h - lastH) > 0.002) {
    lastH = h; tea.geometry.dispose();
    const b = 0.09, hh = Math.max(0.001, h - b);
    const g = new THREE.CylinderGeometry(rIn(h), rIn(b), hh, 72, 1, false); g.translate(0, b + hh / 2, 0);
    tea.geometry = g; tea.visible = h > b + 0.01;
  }
  const fh = FOAM_H * f;
  if (Math.abs(fh - lastF) > 0.002 || lastF < 0) {
    lastF = fh; foam.geometry.dispose();
    const g = new THREE.CylinderGeometry(rIn(h + fh), rIn(h), Math.max(0.001, fh), 72, 1, false); g.translate(0, h + fh / 2, 0);
    foam.geometry = g; foam.visible = fh > 0.01;
  }
}

/* pour stream (espresso-dark at the source, milky at the bottom) */
const streamMat = new THREE.MeshPhysicalMaterial({ color: '#8a5a36', roughness: 0.15, clearcoat: 1, emissive: '#2a1508', emissiveIntensity: 0.3 });
const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.1, 1, 24, 1, true).translate(0, -0.5, 0), streamMat);
part.tea.add(stream);
const STREAM_TOP = 9;

/* ---------- golden bubbles ---------- */
const N_PEARL = 72;
const pearlMat = new THREE.MeshPhysicalMaterial({ color: '#a8641a', roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04, sheen: 0.6, sheenColor: new THREE.Color('#ffcf6a'), emissive: '#3a1c02', emissiveIntensity: 0.35 });
const pearls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 20, 14), pearlMat, N_PEARL);
pearls.instanceMatrix.setUsage(THREE.DynamicDrawUsage); part.pearls.add(pearls);
const pearlData = [];
for (let i = 0; i < N_PEARL; i++) {
  const layer = i % 3, y = 0.2 + layer * 0.17 + rand() * 0.04, wall = i % 4 !== 0;
  const r = wall ? rIn(y) - 0.045 : Math.sqrt(rand()) * (rIn(y) - 0.25), a = wall ? (i / N_PEARL) * Math.PI * 6.06 + rand() * 0.2 : rand() * Math.PI * 2;
  pearlData.push({ rest: new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), orbitR: 1.75 + rand() * 0.9, orbitA: rand() * Math.PI * 2, orbitY: -0.2 + rand() * 3.6, spd: 0.12 + rand() * 0.18, delay: rand(), s: 0.85 + rand() * 0.3 });
}

/* ---------- roasted coffee beans (hero only) ---------- */
const N_BEAN = 26;
const beanGeo = (() => {
  const g = new THREE.SphereGeometry(1, 48, 36); const p = g.attributes.position;
  const col = new Float32Array(p.count * 3), base = new THREE.Color('#3b2213'), cut = new THREE.Color('#a8774a'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y > 0) y *= 0.42; // flat face
    const cx = x - Math.sin(z * 3.0) * 0.1; // S-shaped centre cut
    const k = Math.exp(-Math.pow(cx / 0.13, 2)) * (1 - Math.pow(Math.abs(z), 4)) * (y > 0 ? 1 : 0);
    y -= 0.36 * k;
    c.copy(base).lerp(cut, k * 0.85); col.set([c.r, c.g, c.b], i * 3);
    p.setXYZ(i, x * 0.125, y * 0.1, z * 0.15);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals(); return g;
})();
const beans = new THREE.InstancedMesh(beanGeo, new THREE.MeshPhysicalMaterial({ vertexColors: true, color: '#ffffff', roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.35, sheen: 0.3, sheenColor: new THREE.Color('#a0683c') }), N_BEAN);
beans.instanceMatrix.setUsage(THREE.DynamicDrawUsage); beansGroup.add(beans);
const beanData = Array.from({ length: N_BEAN }, (_, i) => ({ r: 2.0 + rand() * 1.3, a: (i / N_BEAN) * Math.PI * 2 + rand() * 0.3, y: -0.4 + rand() * 4, spd: 0.08 + rand() * 0.12, rot: new THREE.Vector3(-0.9 + rand() * 0.9, rand() * 6, rand() * 0.8), spin: new THREE.Vector3((rand() - 0.5) * 0.4, rand() - 0.5, (rand() - 0.5) * 0.3), s: 1.1 + rand() * 0.6 }));

/* ---------- ice ---------- */
const iceMat = new THREE.MeshPhysicalMaterial({ color: '#f1f9ff', roughness: 0.04, transparent: true, opacity: 0.55, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.2, emissive: '#9fc6dd', emissiveIntensity: 0.12, depthWrite: false });
const ices = [];
for (let i = 0; i < 6; i++) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.34, 0.34, 3, 0.07), iceMat);
  const a = (i / 6) * Math.PI * 2 + 0.4, r = i === 5 ? 0.05 : 0.5;
  m.userData = { rest: new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r), restRot: new THREE.Euler(rand() * 0.6, rand() * 3, rand() * 0.6), orbitR: 2.4 + rand() * 0.6, orbitA: rand() * Math.PI * 2, orbitY: 0.8 + rand() * 2.6, delay: rand() * 0.5, spin: new THREE.Vector3(rand(), rand(), rand()) };
  part.ice.add(m); ices.push(m);
}

/* ---------- KOI sealing film + straw ---------- */
const filmTex = canvasTex(1024, 1024, () => {});
{
  const film = new THREE.Mesh(new THREE.CircleGeometry(RT + 0.035, 96), new THREE.MeshStandardMaterial({ map: filmTex, roughness: 0.3, side: THREE.DoubleSide, toneMapped: false, envMapIntensity: 0.2 }));
  film.rotation.x = -Math.PI / 2; film.position.y = H + 0.03; part.lid.add(film);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(RT + 0.035, 0.03, 12, 96), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.1, transmission: 1, thickness: 0.05, transparent: true }));
  ring.rotation.x = Math.PI / 2; ring.position.y = H + 0.02; part.lid.add(ring);
  const strawMat = new THREE.MeshPhysicalMaterial({ color: INK, roughness: 0.32, clearcoat: 0.8, side: THREE.DoubleSide });
  const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4.4, 32, 1, true), strawMat);
  straw.position.set(0.3, 2.55, 0.05); straw.rotation.z = -0.13; part.straw.add(straw);
}

/* draw brand artwork once the logo images are decoded */
Promise.all([loadImg(markUrl), loadImg(logoBlackUrl)]).then(([mark, word]) => {
  // label: yellow sticker, mark + wordmark, thin black keyline
  const lc = labelTex.image, g = lc.getContext('2d'); const W = 1024;
  g.clearRect(0, 0, W, W);
  g.fillStyle = YELLOW; roundRect(g, 70, 40, W - 140, W - 80, 70); g.fill();
  g.strokeStyle = INK; g.lineWidth = 8; roundRect(g, 100, 70, W - 200, W - 140, 50); g.stroke();
  g.drawImage(mark, W / 2 - 230, 120, 460, 460);
  const ww = 620, wh = ww * (word.height / word.width); g.drawImage(word, W / 2 - ww / 2, 640, ww, wh);
  g.fillStyle = INK; g.font = '600 46px Roboto, Arial, sans-serif'; g.textAlign = 'center'; g.fillText('B A N G L A D E S H', W / 2, 900);
  labelTex.needsUpdate = true;
  // film: yellow seal, printed mark + repeating wordmark ring
  const fc = filmTex.image, f = fc.getContext('2d');
  f.fillStyle = YELLOW; f.fillRect(0, 0, W, W);
  f.save(); f.translate(W / 2, W / 2);
  for (let i = 0; i < 6; i++) { f.save(); f.rotate((i / 6) * Math.PI * 2); f.globalAlpha = 0.9; f.drawImage(word, -120, -470, 240, 240 * (word.height / word.width)); f.restore(); }
  f.restore();
  f.drawImage(mark, W / 2 - 220, W / 2 - 220, 440, 440);
  f.strokeStyle = 'rgba(17,17,17,.85)'; f.lineWidth = 10; f.beginPath(); f.arc(W / 2, W / 2, 485, 0, Math.PI * 2); f.stroke();
  filmTex.needsUpdate = true;
});
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

/* ---------- exploded-view callouts ---------- */
const CALLOUTS = [
  { k: 'straw', y: 4.3, t: 'Wide straw', s: 'Sized for Golden Bubbles' },
  { k: 'lid', y: 3.05, t: 'Sealed KOI film', s: 'Spill-proof, shake-ready' },
  { k: 'foam', y: 2.4, t: 'Signature cream', s: 'The salted cream cap' },
  { k: 'ice', y: 2.15, t: 'Crystal ice', s: 'Choose your level' },
  { k: 'tea', y: 1.2, t: 'Fresh-brewed base', s: 'Layered dark to creamy' },
  { k: 'pearls', y: 0.32, t: 'Golden Bubble', s: '黃金珍珠 · made in-house' },
  { k: 'cup', y: 1.5, t: 'The KOI cup', s: 'Halal certified ingredients' },
];
const labelsEl = document.getElementById('labels');
CALLOUTS.forEach((c) => {
  const el = document.createElement('div'); el.className = 'cl';
  el.innerHTML = `<span class="dot"></span><span class="ln"></span><span class="tx"><b>${c.t}</b><small>${c.s}</small></span>`;
  labelsEl.appendChild(el); c.el = el;
});

/* ---------- menu DOM ---------- */
const stage = document.getElementById('stage'), idx = document.getElementById('idx');
DRINKS.forEach((d, i) => {
  const el = document.createElement('div'); el.className = 'drink';
  const [na, nb] = nameParts(d.name); let k = 0; const ch = (t) => [...t].map((c) => (c === ' ' ? ' ' : `<i style="--k:${k++}">${c}</i>`)).join('');
  el.dataset.n = String(i + 1).padStart(2, '0');
  el.innerHTML = `<span class="cat">${d.cat}</span><h3 class="dname" aria-label="${d.name}">${na ? `<span class="nm-a">${ch(na)}</span>` : ''}<span class="nm-b" data-t="${nb}">${ch(nb)}</span></h3><div class="zh">${d.zh}</div><p>${d.note}</p><a class="pill" href="#/product/${d.slug}">Customize &amp; order</a>`;
  stage.appendChild(el); d.el = el;
  const s = document.createElement('span'); s.textContent = d.name; idx.appendChild(s); d.idxEl = s;
});
document.getElementById('ctot').textContent = String(DRINKS.length).padStart(2, '0');

/* ---------- scroll ---------- */
const $ = (id) => document.getElementById(id);
const ov = { hero: $('hero'), fill: $('fill'), anatomy: $('anatomy'), menu: $('menuov'), outro: $('outro') };
const steps = [...document.querySelectorAll('.steps li')];
let target = 0, prog = 0;
const maxScroll = () => document.documentElement.scrollHeight - window.innerHeight;
const readScroll = () => { if (isHome()) target = clamp(window.scrollY / Math.max(1, maxScroll())); };
window.addEventListener('scroll', readScroll, { passive: true });
document.querySelectorAll('[data-go]').forEach((a) => a.addEventListener('click', (e) => {
  if (!isHome()) return;
  e.preventDefault(); window.scrollTo({ top: parseFloat(a.dataset.go) * maxScroll(), behavior: 'smooth' });
}));
window.__jump = (p) => { window.scrollTo(0, p * maxScroll()); target = prog = p; };

/* ---------- resize ---------- */
let W = 1, Hh = 1, aspect = 1, mobile = false;
function resize() { W = window.innerWidth; Hh = window.innerHeight; aspect = W / Hh; mobile = W < 820; renderer.setSize(W, Hh, false); camera.aspect = aspect; camera.updateProjectionMatrix(); }
window.addEventListener('resize', resize); resize();

/* ---------- frame ---------- */
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3(), tmpE = new THREE.Euler();
const tint = new THREE.Color(), v = new THREE.Vector3();
let foamVis = 0, pearlVis = 1, last = performance.now(), clock = 0;
const setO = (el, o) => { el.style.opacity = o.toFixed(3); el.style.visibility = o < 0.01 ? 'hidden' : 'visible'; };

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!isHome()) return;
  clock += dt;
  prog = lerp(prog, target, 1 - Math.exp(-dt * 7));
  if (Math.abs(prog - target) < 1e-4) prog = target;
  const p = prog;

  /* timeline */
  const heroO = 1 - ss(0.025, 0.07, p);
  const beanOut = ss(0.03, 0.12, p);
  const pearlT = ss(0.05, 0.17, p);
  const fillT = ss(0.10, 0.28, p);
  const iceT = ss(0.245, 0.31, p);
  const foamFill = ss(0.30, 0.34, p);
  const lidT = ss(0.33, 0.38, p);
  const strawT = ss(0.37, 0.42, p);
  const ex = ss(0.45, 0.53, p) * (1 - ss(0.60, 0.665, p));
  const side = ss(0.66, 0.72, p);
  const di = clamp(Math.floor((p - 0.72) / 0.04), 0, DRINKS.length - 1);
  const drink = DRINKS[p < 0.7 ? 0 : di];

  /* liquid */
  const h = lerp(0.09, H_MAX, easeInOut(fillT));
  const k = 1 - Math.exp(-dt * 5);
  tint.set(drink.tint); teaMat.color.lerp(tint, k); topMat.color.lerp(tint, k); topMat.color.lerp(tint.set('#ffffff'), 0.02);
  rampTex.offset.x = clock * 0.01; // slow swirl
  foamVis = lerp(foamVis, p < 0.69 ? foamFill : drink.foam, p < 0.69 ? 1 : k);
  pearlVis = lerp(pearlVis, p < 0.69 ? 1 : drink.pearls, p < 0.69 ? 1 : k);
  rebuildLiquid(h, foamVis);
  dropMat.opacity = 0.85 * ss(0.15, 0.32, p);

  const pouring = p > 0.095 && p < 0.285;
  stream.visible = pouring;
  if (pouring) { const thin = ss(0.095, 0.11, p) * (1 - ss(0.265, 0.285, p)); stream.position.set(0, STREAM_TOP, 0); stream.scale.set(thin, STREAM_TOP - h, thin); }

  // beans orbit, then scatter outward as the pour begins
  beans.visible = beanOut < 1;
  if (beans.visible) {
    for (let i = 0; i < N_BEAN; i++) {
      const b = beanData[i], a = b.a + clock * b.spd, r = b.r + beanOut * 4;
      tmpP.set(Math.cos(a) * r, b.y + Math.sin(clock * 0.7 + i) * 0.12 + beanOut * 2, Math.sin(a) * r);
      tmpE.set(b.rot.x + clock * b.spin.x, b.rot.y + clock * b.spin.y, b.rot.z + clock * b.spin.z); tmpQ.setFromEuler(tmpE);
      const sc = b.s * (1 - beanOut); tmpS.set(sc, sc, sc);
      tmpM.compose(tmpP, tmpQ, tmpS); beans.setMatrixAt(i, tmpM);
    }
    beans.instanceMatrix.needsUpdate = true;
  }

  for (let i = 0; i < N_PEARL; i++) {
    const d = pearlData[i], a = d.orbitA + clock * d.spd;
    const hero = v.set(Math.cos(a) * d.orbitR, d.orbitY + Math.sin(clock * 0.8 + i) * 0.12, Math.sin(a) * d.orbitR);
    const t = clamp((pearlT - d.delay * 0.55) / 0.45), e = easeInOut(t);
    tmpP.lerpVectors(hero, d.rest, e); tmpP.y += Math.sin(Math.PI * e) * 1.6;
    if (t >= 1) tmpP.y += Math.sin(clock * 1.3 + i) * 0.012 * ss(0.1, 0.2, h);
    // in the hero, beans lead: only every third pearl floats; the rest appear as scrolling starts
    const s2 = d.s * pearlVis * (i % 3 === 0 ? 1 : ss(0.01, 0.06, p));
    tmpS.setScalar(s2); tmpQ.identity(); tmpM.compose(tmpP, tmpQ, tmpS); pearls.setMatrixAt(i, tmpM);
  }
  pearls.instanceMatrix.needsUpdate = true;

  ices.forEach((m, i) => {
    const u = m.userData, a = u.orbitA + clock * 0.15;
    const hero = v.set(Math.cos(a) * u.orbitR, u.orbitY + Math.sin(clock * 0.7 + i) * 0.15, Math.sin(a) * u.orbitR);
    const t = clamp((iceT - u.delay) / 0.5), e = easeInOut(t);
    const rest = tmpP.copy(u.rest); rest.y = h - 0.1 + Math.sin(clock * 1.1 + i * 2) * 0.03;
    m.position.lerpVectors(hero, rest, e); m.position.y += Math.sin(Math.PI * e) * 1.2;
    m.rotation.set(lerp(clock * u.spin.x, u.restRot.x, e), lerp(clock * u.spin.y, u.restRot.y, e) + clock * 0.1 * e, lerp(clock * u.spin.z, u.restRot.z, e));
  });

  part.lid.visible = lidT > 0.001; part.straw.visible = strawT > 0.001;
  const lidY = (1 - easeOutBack(lidT)) * 2.6, strawY = (1 - easeOutBack(strawT)) * 5.5;
  const exE = easeInOut(ex);
  for (const kk in part) part[kk].position.y = EXPLODE[kk] * exE;
  part.lid.position.y += lidY; part.straw.position.y += strawY;

  /* group transform */
  const sideX = mobile ? 0 : Math.min(2.6, 1.25 * aspect), sideY = mobile ? 1.35 : 0;
  cupGroup.scale.setScalar(lerp(1, 0.6, exE) * lerp(1, mobile ? 0.62 : 0.84, side) * (mobile ? lerp(0.78, 1, ss(0, 0.07, p)) : 1));
  cupGroup.position.set(
    lerp(0, sideX, easeInOut(side)) + (mobile ? 0 : (lerp(1.7, 0.35, ss(0, 0.07, p)) + exE * 1.0) * (1 - side)),
    lerp(-1.45, -1.45 + sideY - (mobile ? 0 : 0.3), side) + Math.sin(clock * 0.9) * 0.05 * (1 - exE) - exE * 0.12, 0);
  if (mobile) cupGroup.position.y += lerp(1.55, 0, ss(0, 0.07, p)) * (1 - side) + 0.2 * (1 - ex) * (1 - side) * ss(0.07, 0.1, p);
  cupGroup.rotation.y = -0.25 + Math.sin(clock * 0.45) * 0.18 + p * Math.PI * 2;
  cupGroup.rotation.x = lerp(0.04, 0.2, exE) + lidT * (1 - exE) * (1 - side) * 0.12;
  cupGroup.rotation.z = lerp(0, -0.12, easeInOut(side)) * (1 - ss(0.93, 0.98, p));

  const fit = mobile ? Math.max(1, 0.95 / aspect) : 1;
  camera.position.set(0, lerp(1.1, 0.6, exE), lerp(9.6, 15.2, exE) * fit);
  camera.lookAt(0, lerp(0.25, 0.1, exE), 0);
  renderer.render(scene, camera);

  /* overlays */
  setO(ov.hero, heroO);
  setO(ov.fill, ss(0.055, 0.085, p) * (1 - ss(0.415, 0.445, p)));
  const st = p < 0.17 ? 0 : p < 0.295 ? 1 : 2;
  steps.forEach((li, i) => li.classList.toggle('on', i === st));
  $('pct').textContent = Math.round(clamp((h - 0.09) / (H_MAX - 0.09)) * 100);

  setO(ov.anatomy, ss(0.47, 0.52, p) * (1 - ss(0.59, 0.62, p)));
  const labO = ss(0.5, 0.54, p) * (1 - ss(0.585, 0.61, p));
  setO(labelsEl, labO);
  if (labO > 0.01) {
    cupGroup.updateMatrixWorld(true);
    CALLOUTS.forEach((c) => {
      v.set(0, c.y, 0); part[c.k].localToWorld(v);
      v.x += (rOut(Math.min(c.y, H)) + 0.15) * cupGroup.scale.x;
      v.project(camera);
      c.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * W}px, ${(-v.y * 0.5 + 0.5) * Hh - 14}px)`;
    });
  }

  const menuO = ss(0.70, 0.73, p) * (1 - ss(0.925, 0.945, p));
  setO(ov.menu, menuO);
  if (menuO > 0.01) {
    DRINKS.forEach((d, i) => {
      d.el.classList.toggle('on', i === di); d.el.classList.toggle('past', i < di);
      d.idxEl.classList.toggle('on', i === di);
    });
    $('cnum').textContent = String(di + 1).padStart(2, '0');
  }
  const outO = ss(0.935, 0.965, p);
  setO(ov.outro, outO);
  ov.outro.style.pointerEvents = outO > 0.5 ? 'auto' : 'none';
  $('bar').style.width = (p * 100).toFixed(2) + '%';
}

readScroll(); prog = target;
requestAnimationFrame((t) => { last = t; frame(t); setTimeout(() => $('loader').classList.add('done'), 300); });
