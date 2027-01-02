// The 3D office for Query & Why. create(ROOMS, {night, hour}) returns {el, people, update, board, pick, onpick, destroy}.
// People are placed by their job's real state: working = at the desk, failed = head in hands, idle = a break, night = gone home.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js';

const C = { floor: 0xe9dfca, wall: 0xf7f3ea, wood: 0xc99f6e, dark: 0x1d2640, lime: 0xddf76a, cobalt: 0x345cff, red: 0xff4d3d, green: 0x3f8f2a, white: 0xffffff, steel: 0x8a94b8 };
// [x, z, turn]: the desk; its owner sits on the -z side and faces +z before the turn
const DESK = { Ravi: [-12, -3.6, 0], Isha: [-9.5, -3.6, 0], Arjun: [-7, -3.6, 0], Divya: [-4.5, -3.6, 0],
  Karthik: [-12, -2.7, Math.PI], Priya: [-9.5, -2.7, Math.PI], Neel: [-7, -2.7, Math.PI], Sanjay: [-4.5, -2.7, Math.PI],
  Kavya: [-2, -3.6, 0], Deepa: [4.2, 2.9, 0], Suresh: [6.9, 2.9, 0], Arvind: [9.6, 2.9, 0],
  Vikram: [1.6, -6.6, 0], Meera: [4, -6.6, 0], Anu: [7.8, -6.6, 0], Tara: [11.4, -6.6, 0],
  Rahul: [1.6, -.8, 0], Kiran: [5.2, -.8, 0], Nisha: [9, -.8, 0], Lakshmi: [14.4, -.8, 0], Geetha: [14.8, -6.6, 0] };
const SPARE = [[-2, -2.7, Math.PI], [-14.5, -3.6, 0]]; // desks for the specialists HR hires
const ZONES = [['Studio', -7.9, -3.15, 15.6, 6.6, 0xcfd9ff], ['Insights', 6.9, 2.55, 8.2, 3.2, 0xffe9a8], ['Publishing', 2.8, -6.9, 5.2, 3.6, 0xffd7e2], ['Community', 7.8, -6.9, 3, 3.6, 0xc9f0e6],
  ['Telegram desk', 11.4, -6.9, 3, 3.6, 0xcfe8ff], ['HR', 14.8, -6.9, 3, 3.6, 0xffd9c7], ['Strategy', 1.6, -1.1, 3, 3.6, 0xded9fb], ['IT', 5.2, -1.1, 3, 3.6, 0xe1e4ea], ['Security', 9, -1.1, 3, 3.6, 0xfbe3c4],
  ['Manager', 14.4, -1.1, 4.2, 4.4, 0xe9f7b0], ['Break area', -9.6, 6.9, 12, 6.4, 0xf3e3cf]];
// id, x, z, facing, pose, what the person says they are doing
const SPOT = [['coffee', -14.5, 4.7, -Math.PI / 2, 'cup', 'Making coffee'], ['coffee2', -14.5, 6.1, -Math.PI / 2, 'cup', 'Getting tea'],
  ['sofa', -10.7, 5.75, 0, 'sofa', 'On a break'], ['sofa2', -9.3, 5.75, 0, 'sofa', 'Scrolling the phone'],
  ['talk', -5.5, 6.2, Math.PI / 2, 'talk', 'Chatting'], ['talk2', -3.9, 6.2, -Math.PI / 2, 'talk', 'Chatting'],
  ['board', 1.4, 7.2, Math.PI * .86, 'think', 'Reading the numbers'], ['pp', 6.9, 7, Math.PI / 2, 'play', 'Playing table tennis'],
  ['pp2', 11.5, 7, -Math.PI / 2, 'play', 'Playing table tennis'], ['win', -7, -9.9, Math.PI, 'think', 'Looking out of the window'],
  ['plant', 15.3, 5.2, .6, 'stretch', 'Stretching']];
const DOOR = [-16.2, 9.4];
const X = 17, Z = 11, CELL = .5, NX = X * 2 / CELL, NZ = Z * 2 / CELL;

const geo = {}, mats = {};
const G = (k, f) => geo[k] ??= f();
const M = (c, o = {}) => mats[c + JSON.stringify(o)] ??= new T.MeshStandardMaterial({ color: c, roughness: .8, ...o });
function mesh(parent, g, m, x = 0, y = 0, z = 0, shadow = true) { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; parent.add(o); return o }
const box = (p, w, h, d, c, x, y, z, o) => mesh(p, G(`b${w},${h},${d}`, () => new T.BoxGeometry(w, h, d)), M(c, o), x, y, z);
const cyl = (p, r, h, c, x, y, z, r2 = r) => mesh(p, G(`c${r},${h},${r2}`, () => new T.CylinderGeometry(r2, r, h, 20)), M(c), x, y, z);
const ball = (p, r, c, x, y, z) => mesh(p, G(`s${r}`, () => new T.SphereGeometry(r, 20, 14)), M(c), x, y, z);
const pill = (p, r, l, c, x, y, z) => mesh(p, G(`p${r},${l}`, () => new T.CapsuleGeometry(r, l, 5, 12)), M(c), x, y, z);
const grp = (p, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g };
function textPlane(w, h, px, draw) { const c = document.createElement('canvas'); c.width = w * px; c.height = h * px; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true })); m.paint = d => { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); draw(g, c.width, c.height, d); t.needsUpdate = true }; return m }

// ---------- people ----------
const REST = { y: .86, lean: 0, hx: 0, hy: 0, aL: 0, aR: 0, zL: .08, zR: .08, eL: -.15, eR: -.15, lL: 0, lR: 0, kL: 0, kR: 0 };
const SIT = { ...REST, y: .5, lL: -1.5, lR: -1.5, kL: 1.5, kR: 1.5 };
function human(name, [shirt, hair, skin], look = {}) {
  const num = s => parseInt(s.slice(1), 16), S = num(shirt), H = num(hair), K = num(skin), root = new T.Group(), hips = grp(root, 0, .86, 0), chest = grp(hips);
  pill(chest, .155, .26, S, 0, .3, 0).scale.set(1.12, 1, .82); box(hips, .3, .14, .2, 0x2b3350, 0, .04, 0);
  cyl(chest, .05, .1, K, 0, .56, 0);
  const head = grp(chest, 0, .6, 0); ball(head, .15, K, 0, .13, 0).scale.set(.95, 1.08, .95);
  const cap = mesh(head, G('cap', () => new T.SphereGeometry(.165, 20, 12, 0, Math.PI * 2, 0, Math.PI * .52)), M(H), 0, .155, -.012); cap.rotation.x = -.28;
  if (look.h === 'long') { const b = pill(head, .1, .2, H, 0, .02, -.09); b.scale.set(1.35, 1, .6) }
  if (look.h === 'bun') ball(head, .07, H, 0, .25, -.13);
  if (look.h === 'curly') for (let i = 0; i < 9; i++) ball(head, .062, H, Math.cos(i * .7) * .11, .25 + Math.sin(i * 2) * .02, -.02 + Math.sin(i * .7) * .1);
  if (look.h === 'quiff') { const b = pill(head, .05, .12, H, .02, .29, .07); b.rotation.z = Math.PI / 2 }
  if (look.b === 'full') { const b = ball(head, .125, H, 0, .065, .03); b.scale.set(.95, .62, .95) }
  if (look.b) box(head, .085, .022, .02, H, 0, .1, .142);
  if (look.g) { for (const s of [-1, 1]) { const g = mesh(head, G('lens', () => new T.TorusGeometry(.036, .006, 6, 18)), M(0x14181f), .052 * s, .135, .15, false); g.rotation.y = .12 * s } box(head, .034, .008, .008, 0x14181f, 0, .138, .152) }
  for (const s of [-1, 1]) { ball(head, .017, 0x1b1416, .052 * s, .135, .138); ball(head, .028, K, .145 * s, .12, 0) }
  const lips = mesh(head, G('lips', () => new T.TorusGeometry(.035, .007, 6, 12, Math.PI)), M(0x7a3328), 0, .085, .135, false); lips.rotation.z = Math.PI;
  const arm = s => { const sh = grp(chest, .2 * s, .46, 0); pill(sh, .048, .2, S, 0, -.13, 0); const el = grp(sh, 0, -.27, 0); pill(el, .04, .16, K, 0, -.1, 0); ball(el, .05, K, 0, -.23, 0); return [sh, el] };
  const leg = s => { const h = grp(hips, .085 * s, 0, 0); pill(h, .07, .28, 0x2b3350, 0, -.2, 0); const k = grp(h, 0, -.42, 0); pill(k, .058, .26, 0x2b3350, 0, -.18, 0); box(k, .11, .07, .22, 0xf4f4f4, 0, -.4, .04); return [h, k] };
  const [aL, eL] = arm(-1), [aR, eR] = arm(1), [lL, kL] = leg(-1), [lR, kR] = leg(1);
  const cup = cyl(eR, .04, .09, C.white, 0, -.25, .05); const phone = box(eR, .05, .11, .015, 0x111522, 0, -.27, .04); const bat = grp(eR, 0, -.3, .03); const disc = cyl(bat, .09, .015, C.red, 0, -.06, 0); disc.rotation.x = Math.PI / 2;
  cup.visible = phone.visible = bat.visible = false;
  const hit = new T.Mesh(G('hit', () => new T.CylinderGeometry(.38, .38, 1.8, 8)), new T.MeshBasicMaterial({ visible: false })); hit.position.y = .9; root.add(hit);
  const p = { ...REST };
  return { root, hit, cup, phone, bat, pose(t, dt) { const k = 1 - Math.exp(-dt * 9); for (const q in p) p[q] += ((t[q] ?? REST[q]) - p[q]) * k;
    hips.position.y = p.y; chest.rotation.x = p.lean; head.rotation.set(p.hx, p.hy, 0); aL.rotation.set(p.aL, 0, -p.zL); aR.rotation.set(p.aR, 0, p.zR); eL.rotation.x = p.eL; eR.rotation.x = p.eR;
    lL.rotation.x = p.lL; lR.rotation.x = p.lR; kL.rotation.x = p.kL; kR.rotation.x = p.kR } };
}

// ---------- furniture ----------
function screenTexture() { const c = document.createElement('canvas'); c.width = 128; c.height = 80; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return { t, c } }
function makeDesk(scene, name, room, block) {
  const [x, z, r] = DESK[name], g = grp(scene, x, 0, z); g.rotation.y = r;
  box(g, 1.7, .06, .8, C.wood, 0, .74, 0); for (const a of [-.78, .78]) box(g, .06, .72, .7, 0x3a4462, a, .36, 0);
  box(g, .36, .5, .6, 0xe9e4d8, .55, .42, .02);
  const face = new T.MeshStandardMaterial({ color: 0x28324f, roughness: .5 }); box(g, .78, .47, .035, C.dark, 0, 1.08, .2); cyl(g, .03, .18, C.dark, 0, .84, .22); box(g, .26, .015, .16, C.dark, 0, .778, .2);
  const scr = mesh(g, G('scr', () => new T.PlaneGeometry(.72, .41)), face, 0, 1.08, .18, false); scr.rotation.y = Math.PI;
  box(g, .46, .02, .15, 0xf4f1ea, 0, .782, -.18); box(g, .07, .025, .1, 0xf4f1ea, .34, .782, -.18); const mug = cyl(g, .038, .09, [C.cobalt, C.lime, C.red, C.white][name.length % 4], -.62, .815, -.1);
  if (name.length % 2) { cyl(g, .05, .08, 0xb45309, .7, .81, .22); ball(g, .09, C.green, .7, .92, .22) } else box(g, .2, .05, .26, C.cobalt, .62, .795, .05);
  const chair = grp(g, 0, 0, -.78); box(chair, .46, .07, .44, 0x39415f, 0, .47, 0); const back = box(chair, .44, .5, .06, 0x39415f, 0, .8, -.23); back.rotation.x = -.1; cyl(chair, .03, .4, C.steel, 0, .26, 0); cyl(chair, .24, .04, C.steel, 0, .06, 0, .1);
  const at = (lx, lz) => [x + Math.cos(r) * lx + Math.sin(r) * lz, z - Math.sin(r) * lx + Math.cos(r) * lz];
  const [cx, cz] = at(0, -.35); block(cx, cz, 1.9, 1.35);
  return { face, chair, mug, seat: at(0, -.74), side: at(0, -1.45), guest: at(1.1, -1.35), r, room };
}

export function create(ROOMS, { night, hour, look = {} }) {
  const el = document.createElement('div'); el.className = 'o3';
  const canvas = document.createElement('canvas'); canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', '3D office: agents at their desks or on a break'); el.append(canvas);
  const tags = document.createElement('div'); tags.className = 'o3tags'; el.append(tags);
  const gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05;
  const scene = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 200), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hemi = new T.HemisphereLight(0xffffff, 0xcabfa8, 1.5), sun = new T.DirectionalLight(0xfff0d8, 2.2); sun.position.set(-8, 20, 12); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -21, right: 21, top: 18, bottom: -18, near: 1, far: 50 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; scene.add(hemi, sun);
  const lamps = [[-8.2, -3.1], [6.5, -5], [8, -1]].map(([x, z]) => { const l = new T.PointLight(0xffd9a0, 0, 13, 1.4); l.position.set(x, 4, z); scene.add(l); return l });

  // room shell
  const grid = new Uint8Array(NX * NZ), cell = (x, z) => [Math.floor((x + X) / CELL), Math.floor((z + Z) / CELL)];
  const block = (x, z, w, d) => { const [a, b] = cell(x - w / 2, z - d / 2), [c, e] = cell(x + w / 2 - .01, z + d / 2 - .01); for (let i = Math.max(0, a); i <= Math.min(NX - 1, c); i++)for (let j = Math.max(0, b); j <= Math.min(NZ - 1, e); j++)grid[j * NX + i] = 1 };
  box(scene, X * 2 + .6, .4, Z * 2 + .6, 0xcbb994, 0, -.22, 0); { const c = document.createElement('canvas'); c.width = 1360; c.height = 880; const g = c.getContext('2d'); g.fillStyle = '#cdb994'; g.fillRect(0, 0, 1360, 880); let n = 7; const R = () => (n = n * 16807 % 2147483647) / 2147483647;
    for (let y = 0; y < 880; y += 20) for (let x = -R() * 160; x < 1360; x += 160) { const l = 79 + R() * 6; g.fillStyle = `hsl(${34 + R() * 5} ${38 + R() * 8}% ${l}%)`; g.fillRect(x, y, 159, 19.2); g.fillStyle = `hsl(33 34% ${l - 4}%)`; for (let i = 0; i < 2; i++) g.fillRect(x + R() * 60, y + 3 + R() * 13, 40 + R() * 60, .8) }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const f = new T.Mesh(new T.BoxGeometry(X * 2, .04, Z * 2), new T.MeshStandardMaterial({ map: t, roughness: .75 })); f.receiveShadow = true; scene.add(f) }
  box(scene, X * 2 + .3, 3.4, .25, C.wall, 0, 1.7, -Z - .1); box(scene, .25, 3.4, Z * 2, C.wall, -X - .1, 1.7, 0);
  const glass = new T.MeshStandardMaterial({ color: 0xbfe3ff, emissive: 0xbfe3ff, emissiveIntensity: .5, roughness: .2 });
  for (const x of [-13.5, -9, -4.5, 0, 4.5]) { box(scene, 3.5, 1.8, .1, 0xffffff, x, 1.95, -Z + .05); mesh(scene, G('win', () => new T.PlaneGeometry(3.3, 1.6)), glass, x, 1.95, -Z + .11, false); box(scene, .06, 1.6, .04, 0xffffff, x, 1.95, -Z + .13) }
  for (const z of [-7, -2.5]) { box(scene, .1, 1.8, 3.5, 0xffffff, -X + .05, 1.95, z); const w = mesh(scene, G('win', () => 0), glass, -X + .11, 1.95, z, false); w.rotation.y = Math.PI / 2 }
  box(scene, .12, 2.5, 1.4, 0x8a6238, -X + .08, 1.25, DOOR[1]); ball(scene, .06, 0xffd36b, -X + .18, 1.15, DOOR[1] + .5);
  const sign = textPlane(5.6, 1.3, 90, (g, w, h) => { g.fillStyle = '#101828'; g.beginPath(); g.roundRect(0, 0, w, h, 22); g.fill(); g.font = '800 62px Manrope, sans-serif'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; const a = 'Query ', b = '& ', c = 'Why', W = g.measureText(a + b + c).width; let x = (w - W) / 2; for (const [t, f] of [[a, '#fff'], [b, '#DDF76A'], [c, '#fff']]) { g.fillStyle = f; g.fillText(t, x, h / 2 + 4); x += g.measureText(t).width } }); sign.position.set(10.6, 2.1, -Z + .08); sign.paint(); scene.add(sign);
  document.fonts?.load('800 62px Manrope').then(() => sign.paint(), () => { });
  for (const [n, x, z, w, d, c] of ZONES) { const col = '#' + c.toString(16).padStart(6, '0'), cv = document.createElement('canvas'); cv.width = w * 64; cv.height = d * 64; const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    const paint = () => { const g = cv.getContext('2d'), W = cv.width, H = cv.height; g.clearRect(0, 0, W, H); g.fillStyle = col; g.beginPath(); g.roundRect(2, 2, W - 4, H - 4, 30); g.fill(); g.strokeStyle = '#ffffffb0'; g.lineWidth = 4; g.beginPath(); g.roundRect(13, 13, W - 26, H - 26, 22); g.stroke(); g.fillStyle = '#36405f'; g.font = `800 ${n.length * 14 > W - 50 ? 19 : 25}px Manrope, sans-serif`; g.textBaseline = 'alphabetic'; g.fillText(n, 26, H - 26); t.needsUpdate = true }; paint(); document.fonts?.load('800 25px Manrope').then(paint, () => { });
    const r = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ map: t, transparent: true, roughness: .95, polygonOffset: true, polygonOffsetFactor: -2 })); r.rotation.x = -Math.PI / 2; r.position.set(x, .035, z); r.receiveShadow = true; scene.add(r) }
  // wall clock with the real time, pictures, a bookshelf and a printer
  const clock = grp(scene, 15, 2.1, -Z + .06), rim = cyl(clock, .62, .07, 0x101828, 0, 0, 0); rim.rotation.x = Math.PI / 2; const dialF = cyl(clock, .54, .08, 0xffffff, 0, 0, .012); dialF.rotation.x = Math.PI / 2; for (let i = 0; i < 12; i++) box(clock, .03, .07, .01, 0x101828, Math.sin(i * Math.PI / 6) * .46, Math.cos(i * Math.PI / 6) * .46, .06).rotation.z = -i * Math.PI / 6;
  const hands = [[.3, .05, 0x101828], [.43, .032, C.cobalt]].map(([l, w, c]) => { const g = grp(clock, 0, 0, .07); box(g, w, l, .01, c, 0, l / 2 - .04, 0); return g });
  for (const [x, c, d] of [[-11.25, 0x345cff, 0xddf76a], [-6.75, 0xddf76a, 0x101828], [-2.25, 0xff8a3d, 0xffffff], [2.25, 0x167375, 0xffc24a]]) { box(scene, .62, .84, .05, 0x2b3350, x, 2, -Z + .06); box(scene, .52, .74, .02, c, x, 2, -Z + .09); box(scene, .3, .06, .02, d, x - .06, 2.14, -Z + .1); box(scene, .36, .06, .02, d, x - .03, 2, -Z + .1); box(scene, .2, .06, .02, d, x - .11, 1.86, -Z + .1) }
  box(scene, .5, 2.1, 1.9, 0xa87b4b, -16.55, 1.05, -.05); for (let r = 0; r < 4; r++) { box(scene, .06, .44, 1.74, 0x6e4c2b, -16.29, .38 + r * .5, -.05); for (let i = 0; i < 9; i++) box(scene, .1, .28 + (i * 7 + r * 3) % 4 * .03, .12 + (i + r) % 3 * .02, [C.cobalt, 0xffc24a, 0xff6b57, 0x167375, C.white, C.lime][(i * 5 + r) % 6], -16.24, .33 + r * .5, -.82 + i * .19) } block(-16.55, -.05, .8, 2);
  box(scene, 1, .7, .7, 0xdfe4ef, 11.6, .35, 2.4); box(scene, .9, .3, .6, 0x3b4668, 11.6, .85, 2.4); box(scene, .5, .02, .4, C.white, 11.6, 1.02, 2.45); block(11.6, 2.4, 1.1, .9);
  const plant = (x, z, s = 1) => { const g = grp(scene, x, 0, z); g.scale.setScalar(s); cyl(g, .2, .42, 0xb45309, 0, .21, 0, .27); for (const [a, b, c, r] of [[0, .85, 0, .34], [.2, .68, .12, .24], [-.2, .72, -.08, .25], [.02, 1.12, -.04, .22]]) ball(g, r, r > .24 ? C.green : 0x55a83a, a, b, c); block(x, z, .6, .6) };
  plant(-16.2, -10.2, 1.2); plant(-1.2, -9.9); plant(16.1, -10.1, 1.3); plant(-1.1, .6); plant(16.2, 4.2, 1.2); plant(-16.2, 1.9); plant(3.9, 9.9); plant(13.3, 2.4, .9);
  // manager's glass room
  const pane = new T.MeshStandardMaterial({ color: 0xbfe3ff, transparent: true, opacity: .28, roughness: .1 }); for (const [x, z, w, d] of [[12.25, -1.1, .06, 4.4], [14.4, -3.3, 4.3, .06]]) { const p = mesh(scene, new T.BoxGeometry(w, 1.7, d), pane, x, .87, z, false); p.receiveShadow = false; block(x, z, Math.max(w, .3), Math.max(d, .3)) }
  // servers, safe, coffee bar, sofa, high table, cooler, tennis table
  const lights = []; for (const x of [6.95]) for (const z of [-1.7, -.9]) { box(scene, .7, 1.7, .7, 0x1d2640, x, .87, z); block(x, z, .8, .8); for (let i = 0; i < 5; i++) { const l = mesh(scene, G('led', () => new T.BoxGeometry(.4, .03, .02)), new T.MeshBasicMaterial({ color: C.lime }), x, .45 + i * .27, z + .36, false); lights.push(l) } }
  box(scene, .8, 1, .7, 0x6b7280, 10.75, .5, -1.5); const dial = cyl(scene, .13, .05, 0xffd36b, 10.75, .55, -1.13); dial.rotation.x = Math.PI / 2; block(10.75, -1.5, .9, .8);
  box(scene, .9, 1, 3.4, 0x8a6238, -16, .5, 5.4); box(scene, 1, .06, 3.5, 0xf4efe4, -16, 1.02, 5.4); box(scene, .5, .55, .5, 0x2b3350, -16.1, 1.32, 4.7); box(scene, .02, .12, .3, C.lime, -15.84, 1.45, 4.7); cyl(scene, .12, .3, 0xd9dde8, -16.1, 1.2, 6.1); for (const z of [5.2, 5.4, 5.6]) cyl(scene, .045, .1, C.white, -15.9, 1.1, z); block(-16, 5.4, 1.2, 3.6);
  box(scene, 3, .35, .95, C.cobalt, -10, .28, 5.6); box(scene, 3, .6, .25, 0x2a4ad6, -10, .65, 5.15); for (const x of [-11.6, -8.4]) box(scene, .25, .5, .95, 0x2a4ad6, x, .42, 5.6); box(scene, 1.5, .06, .7, C.wood, -10, .4, 7.5); for (const a of [-.65, .65]) box(scene, .06, .38, .6, 0x3a4462, -10 + a, .2, 7.5); block(-10, 5.35, 3.6, .9); block(-10, 7.5, 1.6, .8);
  cyl(scene, .45, .05, C.wood, -4.7, 1.02, 6.2); cyl(scene, .05, 1, C.steel, -4.7, .5, 6.2); cyl(scene, .3, .04, C.steel, -4.7, .03, 6.2); block(-4.7, 6.2, .8, .8);
  box(scene, .4, .95, .4, 0xe9eef8, -6.6, .48, 9.9); const jar = cyl(scene, .17, .42, 0x9fd6ff, -6.6, 1.17, 9.9); jar.material = new T.MeshStandardMaterial({ color: 0x9fd6ff, transparent: true, opacity: .7 }); block(-6.6, 9.9, .5, .5);
  box(scene, 2.9, .06, 1.6, 0x1f7a5a, 9.2, .76, 7); box(scene, .03, .17, 1.7, C.white, 9.2, .87, 7); box(scene, 2.9, .065, .03, C.white, 9.2, .762, 7); for (const a of [-1.2, 1.2]) box(scene, .08, .74, 1.3, 0x3a4462, 9.2 + a, .37, 7); block(9.2, 7, 3, 1.7); const pong = ball(scene, .05, 0xfff3c4, 9.2, 1, 7);
  // big screen with live numbers
  const wb = grp(scene, 2.3, 0, 5.2); wb.rotation.y = .5; box(wb, 3.5, 2, .1, C.dark, 0, 1.75, 0); for (const a of [-1.3, 1.3]) { box(wb, .08, .9, .08, C.steel, a, .4, 0); box(wb, .1, .05, .9, C.steel, a, .03, 0) } block(2.3, 5.2, 3.3, 1.5);
  const nums = textPlane(3.3, 1.8, 150, (g, w, h, d = {}) => { g.fillStyle = '#101828'; g.fillRect(0, 0, w, h); g.fillStyle = '#DDF76A'; g.font = '800 34px Manrope, sans-serif'; g.fillText(d.title || 'Production board', 24, 48); const rows = d.rows || []; rows.forEach(([k, v], i) => { const x = 24 + (i % 2) * (w / 2), y = 130 + Math.floor(i / 2) * 92; g.fillStyle = '#fff'; g.font = '800 52px Manrope, sans-serif'; g.fillText(v, x, y); g.fillStyle = '#aab3d6'; g.font = '600 20px Inter, sans-serif'; g.fillText(k, x, y + 27) }) }); nums.position.set(0, 1.75, .06); nums.paint(); wb.add(nums);

  // ---------- team ----------
  const code = screenTexture(), idleScr = { emissive: 0x000000 }, people = [], desks = {}, spare = [...SPARE];
  for (const [file, R] of Object.entries(ROOMS)) for (const p of R.people) {
    if (p.hired) { if (!spare.length) continue; DESK[p.n] = spare.shift() }
    if (!DESK[p.n]) continue;
    const d = desks[p.n] = makeDesk(scene, p.n, R.room, block), b = human(p.n, p.c, look[p.n]); b.root.scale.setScalar(1.12); scene.add(b.root); b.root.traverse(o => o.userData.who = p.n);
    const tag = document.createElement('button'); tag.type = 'button'; tag.className = 'o3tag'; const bub = document.createElement('span'), nm = document.createElement('b'); nm.textContent = p.n + (p.lead ? ' ★' : ''); tag.append(bub, nm); tags.append(tag);
    const a = { p, file, room: R.room, d, b, tag, bub, state: 'idle', line: '', act: '', here: !night(), pos: [...d.side], path: [], goal: null, ang: d.r, mode: 'stand', wait: Math.random() * 3, ph: Math.random() * 9, work: 'type', next: 0, detail: {} };
    tag.onclick = () => api.pick(a); people.push(a);
  }
  const by = n => people.find(a => a.p.n === n);

  // ---------- walking: shortest free path on the floor grid ----------
  function free(x, z) { let [i, j] = cell(x, z); i = Math.max(0, Math.min(NX - 1, i)); j = Math.max(0, Math.min(NZ - 1, j)); if (!grid[j * NX + i]) return [i, j]; for (let r = 1; r < 8; r++)for (let a = -r; a <= r; a++)for (let b = -r; b <= r; b++) { const u = i + a, v = j + b; if (u >= 0 && v >= 0 && u < NX && v < NZ && !grid[v * NX + u]) return [u, v] } return [i, j] }
  function route(from, to) {
    const [si, sj] = free(...from), [ti, tj] = free(...to), S = sj * NX + si, E = tj * NX + ti, cost = new Float32Array(NX * NZ).fill(1e9), prev = new Int32Array(NX * NZ).fill(-1), open = [[0, S]]; cost[S] = 0;
    while (open.length) { let m = 0; for (let k = 1; k < open.length; k++)if (open[k][0] < open[m][0]) m = k; const [, n] = open.splice(m, 1)[0]; if (n === E) break; const i = n % NX, j = (n - i) / NX;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= NX || v >= NZ || grid[v * NX + u]) continue; if (a && b && (grid[j * NX + u] || grid[v * NX + i])) continue; const q = v * NX + u, c = cost[n] + (a && b ? 1.41 : 1); if (c < cost[q]) { cost[q] = c; prev[q] = n; open.push([c + Math.hypot(u - ti, v - tj), q]) } } }
    const out = []; for (let n = E; n !== -1 && n !== S; n = prev[n]) out.unshift([(n % NX + .5) * CELL - X, (Math.floor(n / NX) + .5) * CELL - Z]); return out }
  function go(a, goal, to, end) { const from = a.mode === 'sit' && a.goal === 'desk' ? [a.d.side] : []; a.path = [...from, ...route(from[0] || a.pos, to), to, ...(end ? [end] : [])]; a.goal = goal; a.mode = 'walk' }
  const taken = id => people.some(a => a.goal === id);

  // ---------- what each person does next ----------
  let picked = null, follow = false, tick = 0, visit = 12, pending = 0;
  function decide(a, t, dt) {
    const want = a.state === 'work' || a.state === 'fail', wave = !want && a.p.r === 'Approver' && false;
    if (want || wave) { a.act = ''; if (!a.here) { a.here = true; a.pos = [...DOOR] }
      if (a.visit) { if (a.mode === 'walk') return; a.visit.left -= dt; if (a.visit.left > 0 && want) return; a.visit = null }
      if (a.goal !== 'desk') go(a, 'desk', a.d.side, a.d.seat); return }
    a.visit = null;
    if (night()) { if (a.here && a.goal !== 'door') go(a, 'door', DOOR); return }
    if (!a.here) { a.here = true; a.pos = [...DOOR]; a.goal = null; a.wait = Math.random() * 6 }
    if (a.mode === 'walk') return; a.wait -= dt; if (a.wait > 0) return;
    if (Math.random() < .3 && a.goal !== 'desk') { go(a, 'desk', a.d.side, a.d.seat); a.act = 'Reading at the desk' }
    else { const s = SPOT.filter(s => !taken(s[0])); if (!s.length) return; const q = s[Math.floor(Math.random() * s.length)]; a.spot = q; a.act = q[5]; const sofa = q[4] === 'sofa'; go(a, q[0], sofa ? [q[1], 6.75] : [q[1], q[2]], sofa ? [q[1], q[2]] : null) }
    a.wait = 12 + Math.random() * 20 }
  function visits(t, dt) { // now and then someone working walks over to a colleague with a question
    visit -= dt; if (visit > 0) return; visit = 14 + Math.random() * 16; const s = people.filter(a => a.file === 'make.yml' && a.state === 'work' && a.goal === 'desk' && a.mode === 'sit'); if (s.length < 3) return;
    const a = s[Math.floor(Math.random() * s.length)], h = s.filter(b => b !== a)[Math.floor(Math.random() * (s.length - 1))]; a.visit = { to: h, left: 7 + Math.random() * 4 }; go(a, 'visit', h.d.guest) }

  const turn = (a, to, k) => { let d = to - a.ang; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; a.ang += d * k };
  function act(a, t, dt) {
    const s = Math.sin, u = t + a.ph, b = a.b; let p = { ...REST }; b.cup.visible = b.phone.visible = b.bat.visible = false; a.d.mug.visible = true;
    if (a.path.length) { const [x, z] = a.path[0], dx = x - a.pos[0], dz = z - a.pos[1], L = Math.hypot(dx, dz), v = (a.state === 'work' ? 2 : 1.35) * dt;
      if (L <= v || L < .001) { a.pos = [x, z]; a.path.shift(); if (!a.path.length) { a.mode = a.goal === 'desk' || /^sofa/.test(a.goal) ? 'sit' : 'stand'; if (a.goal === 'door') { a.here = false; a.mode = 'stand' } } }
      else { a.pos = [a.pos[0] + dx / L * v, a.pos[1] + dz / L * v]; turn(a, Math.atan2(dx, dz), 1 - Math.exp(-dt * 9)) }
      const q = s(u * (a.state === 'work' ? 9 : 7)); p = { ...REST, y: .86 + Math.abs(q) * .02, aL: q * .5, aR: -q * .5, lL: -q * .55, lR: q * .55, kL: Math.max(0, q) * .7, kR: Math.max(0, -q) * .7, eL: -.35, eR: -.35, lean: .05 } }
    else if (a.mode === 'sit' && a.goal === 'desk') {
      turn(a, a.d.r, 1 - Math.exp(-dt * 7)); p = { ...SIT, aL: -.55, aR: -.55, eL: -1.02, eR: -1.02, lean: .06 };
      if (a.state === 'fail') Object.assign(p, { lean: .3, hx: .45, aL: -1.25, aR: -1.25, eL: -1.75, eR: -1.75, hy: s(u) * .1 });
      else if (a.state !== 'work' && a.p.r === 'Approver' && pending) Object.assign(p, { aR: -2.9, zR: .25 + s(u * 7) * .3, eR: -.2, hx: -.1 });
      else { if (t > a.next) { a.next = t + 4 + Math.random() * 6; const r = Math.random(); a.work = a.state === 'work' ? (r < .55 ? 'type' : r < .7 ? 'read' : r < .8 ? 'sip' : r < .9 ? 'call' : 'turn') : (r < .6 ? 'read' : 'sip') }
        if (a.work === 'type') Object.assign(p, { eL: -1.02 + s(u * 17) * .07, eR: -1.02 + s(u * 14 + 1) * .07, hx: .1, hy: s(u * .7) * .1 });
        if (a.work === 'read') Object.assign(p, { lean: -.1, aL: -.2, aR: -1, eL: -.9, eR: -2, hx: .08, hy: s(u * .5) * .12 });
        if (a.work === 'sip') { b.cup.visible = true; a.d.mug.visible = false; const q = (s(u * 1.6) + 1) / 2; Object.assign(p, { aR: -.7 - q * .45, eR: -1.2 - q * .95, hx: -.12 * q }) }
        if (a.work === 'call') { b.phone.visible = true; Object.assign(p, { lean: -.05, aR: -.75, zR: .35, eR: -2.35, aL: -.5 + s(u * 2) * .2, hy: .25 + s(u) * .15 }) }
        if (a.work === 'turn') Object.assign(p, { lean: -.08, hy: s(u * .9) * .7, aL: -.3, aR: -.3, eL: -.7, eR: -.7 }) } }
    else if (a.visit && a.goal === 'visit') { const [x, z] = a.visit.to.d.seat; turn(a, Math.atan2(x - a.pos[0], z - a.pos[1]), 1 - Math.exp(-dt * 6)); p = { ...REST, hx: .18, aR: -.5 + s(u * 3) * .25, eR: -1.3 + s(u * 2.3) * .3, aL: -.15 } }
    else if (a.spot && a.goal === a.spot[0]) { const k = a.spot[4]; turn(a, a.spot[3], 1 - Math.exp(-dt * 6));
      if (k === 'sofa') { p = { ...SIT, y: .5, lean: -.14, aL: -.3, eL: -.8, aR: -.5, eR: -1.5, hx: .3 }; b.phone.visible = true }
      if (k === 'cup') { b.cup.visible = true; const q = (s(u * 1.2) + 1) / 2; p = { ...REST, aR: -.5 - q * .5, eR: -1.2 - q * .9 } }
      if (k === 'talk') { const q = s(t * .8 + (a.goal === 'talk' ? 0 : Math.PI)) > 0; p = { ...REST, aR: q ? -.6 + s(u * 3.3) * .3 : -.3, eR: -1.3, aL: q ? -.3 : 0, hx: q ? 0 : s(u * 4) * .08 } }
      if (k === 'think') p = { ...REST, aR: -.95, zR: -.15, eR: -2.1, aL: -.4, eL: -1.5, zL: -.2, hx: -.12 };
      if (k === 'stretch') p = { ...REST, aL: -2.9 + s(u * 1.4) * .15, aR: -2.9 - s(u * 1.4) * .15, zL: .3, zR: .3, lean: s(u * .9) * .12 };
      if (k === 'play') { b.bat.visible = true; const both = people.some(o => o !== a && /^pp/.test(o.goal) && o.mode === 'stand' && !o.path.length), q = both ? s(t * 4.2 + (a.goal === 'pp' ? 0 : Math.PI)) : 0; p = { ...REST, y: .82, lean: .15, aR: -.7 - q * .4, eR: -1.1 + q * .3, zR: .2, lL: -.15, lR: -.15, kL: .3, kR: .3 }; a.act = both ? 'Playing table tennis' : 'Waiting for a partner' } }
    else p = { ...REST, hy: s(u * .6) * .3 };
    b.root.visible = a.here; b.root.position.set(a.pos[0], 0, a.pos[1]); b.root.rotation.y = a.ang; b.pose(p, dt) }

  // ---------- camera ----------
  const H = new T.Vector3(0, .6, 0), AZ = .5, TILT = Math.atan(31 / 40), view = { az: AZ, zoom: 1, at: H.clone() }, aim = { az: AZ, zoom: 1, at: H.clone() }; let w = 1, h = 1, fit = 16;
  const EDGE = [[-X, 0, -Z], [-X, 3.6, -Z], [X, 0, -Z], [X, 3.6, -Z], [-X, 0, Z], [-X, 3.6, Z], [X, -.4, Z]];
  function frameAll() { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, y, z] of EDGE) { const r = x * Math.cos(view.az) - z * Math.sin(view.az), f = x * Math.sin(view.az) + z * Math.cos(view.az), u = (y - H.y) * Math.cos(TILT) - f * Math.sin(TILT); a = Math.min(a, r); b = Math.max(b, r); c = Math.min(c, u); d = Math.max(d, u) } fit = Math.max((d - c) / 2, (b - a) / 2 / (w / h)) * 1.03; return [(a + b) / 2, (c + d) / 2] }
  function size() { w = el.clientWidth || 800; h = el.clientHeight || 480; gl.setSize(w, h, false); }
  const ro = new ResizeObserver(size); ro.observe(el);
  function camera(dt) { const k = 1 - Math.exp(-dt * 5); view.az += (aim.az - view.az) * k; view.zoom += (aim.zoom - view.zoom) * k; view.at.lerp(aim.at, k); const r = w / h, [mx, my] = frameAll(), q = Math.max(0, Math.min(1, 2.2 - 1.2 * view.zoom)), sx = mx * q, sy = my * q; cam.left = -fit * r + sx; cam.right = fit * r + sx; cam.top = fit + sy; cam.bottom = -fit + sy; cam.zoom = view.zoom; cam.position.set(view.at.x + Math.sin(view.az) * 40, view.at.y + 31, view.at.z + Math.cos(view.az) * 40); cam.lookAt(view.at); cam.updateProjectionMatrix() }
  const home = () => { aim.zoom = 1; aim.at.copy(H); aim.az = AZ };
  let drag = null; const ray = new T.Raycaster(), v2 = new T.Vector2();
  canvas.onpointerdown = e => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; if (e.pointerType === 'mouse') canvas.setPointerCapture(e.pointerId) };
  canvas.onpointermove = e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); if (drag.moved > 8) follow = false; drag.x = e.clientX; drag.y = e.clientY; if (aim.zoom <= 1.02) { aim.az = Math.max(.1, Math.min(1.47, aim.az - dx * .004)); return } const s = 2 * fit / h / view.zoom, sx = Math.cos(view.az), cz = Math.sin(view.az); aim.at.x = Math.max(-X, Math.min(X, aim.at.x - dx * s * sx - dy * s * 1.6 * cz)); aim.at.z = Math.max(-Z, Math.min(Z, aim.at.z + dx * s * cz - dy * s * 1.6 * sx)) };
  canvas.onpointerup = e => { const d = drag; drag = null; if (!d || d.moved > 8) return; const r = canvas.getBoundingClientRect(); v2.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(v2, cam); const q = ray.intersectObjects(people.filter(a => a.here).map(a => a.b.hit))[0]; if (q) api.pick(by(q.object.userData.who)) };
  canvas.onpointercancel = () => drag = null;

  // ---------- loop ----------
  const P = new T.Vector3(); let last = 0, scrAt = 0, lit = -1, visible = true, raf = 0;
  const io = new IntersectionObserver(([e]) => visible = e.isIntersecting); io.observe(el);
  function light() { const H = hour(), k = H >= 23 || H < 7 ? 3 : H >= 19 ? 2 : H >= 16 ? 1 : 0; const some = people.some(a => a.here && a.state !== 'idle'); const key = k * 2 + some; if (key === lit) return; lit = key;
    const S = [[0xbfe3ff, .55, 1.5, 2.2, 0xfff0d8, 0xdfeaf2], [0xffb27a, .6, 1.35, 1.9, 0xffc890, 0xf3d9bf], [0x3a4590, .5, 1.05, .9, 0xb9c4ff, 0x2a3358], [0x18214a, .5, .62, .55, 0x9fb0ff, 0x0e1530]][k]; glass.color.set(S[0]); glass.emissive.set(S[0]); glass.emissiveIntensity = S[1]; hemi.intensity = S[2]; sun.intensity = S[3]; sun.color.set(S[4]); lamps.forEach(l => l.intensity = k >= 2 && some ? 42 : 0) }
  function screens(t) { if (t - scrAt < .14) return; scrAt = t; const g = code.c.getContext('2d'); g.fillStyle = '#eef9b4'; g.fillRect(0, 0, 128, 80); const o = Math.floor(t * 4); for (let i = 0; i < 8; i++) { const r = (i + o) * 7919 % 97; g.fillStyle = i === 7 ? '#ff4d3d' : r % 3 ? '#345cff' : '#101828'; g.fillRect(8 + (r % 3) * 9, 6 + i * 9, i === 7 ? (t * 60) % 70 : 24 + r % 60, 4) } code.t.needsUpdate = true;
    for (const a of people) { const f = a.d.face, s = a.state === 'fail' ? 'f' : a.state === 'work' ? 'w' : 'i'; if (f.was !== s) { f.was = s; f.map = s === 'w' ? code.t : null; f.emissiveMap = f.map; f.color.set(s === 'w' ? 0xffffff : s === 'f' ? C.red : 0x28324f); f.emissive.set(s === 'w' ? 0xffffff : s === 'f' ? C.red : 0); f.emissiveIntensity = .55; f.needsUpdate = true } }
    lights.forEach((l, i) => l.material.color.set((Math.floor(t * 3) + i * 5) % 7 < 2 ? 0x3b4668 : C.lime)) }
  function labels() { const small = w < 620 && view.zoom < 1.7, studio = people.filter(a => a.file === 'make.yml' && a.state === 'work' && a.goal === 'desk' && a.mode === 'sit'), focus = studio[Math.floor(tick / 5) % (studio.length || 1)];
    for (const a of people) { let line = ''; if (a.here) { if (a.state === 'fail') line = 'Something broke. Check the log'; else if (a.visit && a.goal === 'visit' && a.mode !== 'walk') line = `Quick question, ${a.visit.to.p.n}`; else if (a.state === 'work' && a.mode === 'sit') line = a.file === 'make.yml' ? (a === (studio.includes(picked) ? picked : focus) ? a.line : '') : a.line; else if (a === picked) line = a.mode === 'walk' ? (a.goal === 'door' ? 'Going home' : 'Walking') : a.act }
      if (a.bub.textContent !== line) a.bub.textContent = line; a.bub.hidden = !line; a.tag.classList.toggle('on', a === picked); a.tag.classList.toggle('busy', a.state === 'work'); a.tag.classList.toggle('fail', a.state === 'fail'); a.show = a.here && (!small || line || a === picked); a.tag.hidden = !a.show; if (!a.show) continue;
      P.set(a.pos[0], a.mode === 'sit' ? 1.62 : 1.98, a.pos[1]).project(cam); a.tx = (P.x + 1) / 2 * w; a.ty = (1 - P.y) / 2 * h; a.line2 = line }
    // names never cover each other: a name that would sit on another moves up, or hides while somebody is talking there
    const put = [], tw = a => a.tw ??= (a.p.n.length + (a.p.lead ? 2 : 0)) * 7.4 + 18; for (const a of people.filter(a => a.show).sort((p, q) => (q === picked) - (p === picked) || !!q.line2 - !!p.line2 || q.ty - p.ty)) { const bw = a.line2 ? Math.min(224, a.line2.length * 7 + 24) : tw(a), bh = a.line2 ? 24 + (a.line2.length * 7 > 200 ? 52 : 34) : 22; let y = a.ty, k = 0;
      const hit = () => put.find(o => Math.abs(o.x - a.tx) < (o.w + bw) / 2 + 2 && y > o.y - o.h - 1 && y - bh < o.y + 1); let o; while ((o = hit()) && k++ < 5) y = o.y - o.h - 2; a.up = (a.up ?? 0) + ((a.ty - y) - (a.up ?? 0)) * .18; if (k >= 5 || a.ty - y > 62 && !a.line2) { a.tag.hidden = true; continue } put.push({ x: a.tx, y, w: bw, h: bh });
      const x = Math.max(bw / 2 + 4, Math.min(w - bw / 2 - 4, a.tx)); a.tag.style.transform = `translate(-50%,-100%) translate(${(a.line2 ? x : a.tx).toFixed(1)}px,${(a.ty - a.up).toFixed(1)}px)`; a.tag.style.zIndex = a.line2 ? 900 : 100 } }
  function frame(now) { raf = requestAnimationFrame(frame); if (!visible || document.hidden || !el.isConnected) { last = now; return } const t = now / 1000, dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now; tick = t; light(); visits(t, dt); for (const a of people) { decide(a, t, dt); act(a, calm ? 0 : t, dt) }
    const ps = people.filter(a => /^pp/.test(a.goal) && a.mode === 'stand' && !a.path.length); pong.visible = ps.length === 2; if (pong.visible) { const q = Math.sin(t * 4.2); pong.position.set(9.2 + q * 1.9, .95 + Math.abs(Math.cos(t * 4.2)) * .45, 7 + Math.sin(t * 1.3) * .35) }
    const now2 = new Date(Date.now() + 198e5), mm = now2.getUTCMinutes(), hh = now2.getUTCHours() + mm / 60; hands[0].rotation.z = -hh * Math.PI / 6; hands[1].rotation.z = -mm * Math.PI / 30; if (follow && picked?.here) { aim.at.x = picked.pos[0]; aim.at.z = picked.pos[1] } screens(t); camera(dt); gl.render(scene, cam); labels() }

  const api = { el, people, pick(a) { picked = a; follow = true; aim.zoom = Math.max(aim.zoom, w < 620 ? 4.2 : 2.6); aim.at.set(a.pos[0], w < 620 ? -1.7 : .5, a.pos[1]); api.onpick?.(a) },
    update(st) { for (const a of people) { const s = st[a.p.n] || {}; a.state = s.state || 'idle'; a.line = s.line || ''; a.detail = s } if (!api.ready) { api.ready = true; for (const a of people) if (a.state !== 'idle') { a.here = true; a.pos = [...a.d.seat]; a.ang = a.d.r; a.goal = 'desk'; a.mode = 'sit' } } },
    board(d) { pending = d.pending; nums.paint(d); document.fonts?.ready.then(() => nums.paint(d)) },
    drop() { picked = null; follow = false }, zoom(k) { aim.zoom = Math.max(1, Math.min(5, aim.zoom * k)); if (aim.zoom === 1) aim.at.copy(H) }, turn(d) { aim.az = Math.max(.1, Math.min(1.47, aim.az + d * .35)) },
    room(n) { picked = null; follow = false; const r = ZONES.find(z => z[0] === n); if (!r) return home(); aim.at.set(r[1], .6, r[2]); aim.zoom = Math.max(1.9, Math.min(w < 620 ? 4.6 : 3.6, 36 / (r[3] + 4))) },
    jump(x, z, zoom) { aim.at.set(x, .6, z); aim.zoom = zoom; view.at.copy(aim.at); view.zoom = zoom }, destroy() { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); gl.dispose(); el.remove() } };
  size(); if (innerWidth < 620) { aim.zoom = 2.1; aim.at.set(-5.5, .6, -1.6); view.zoom = aim.zoom; view.at.copy(aim.at) } // a phone opens on the studio
  raf = requestAnimationFrame(frame); return api;
}
