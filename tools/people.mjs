// Builds people/*.glb (realistic people) and people/motion_[fm].glb (how they move) from Microsoft Rocketbox (MIT licence).
//   node tools/people.mjs        needs: git, npm i fbx2gltf @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions meshoptimizer sharp
import { execFileSync as run } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, resample, quantize, meshopt } from '@gltf-transform/functions'; import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'; import sharp from 'sharp';
const B = (m, tone) => ({ m, tone }), P = 'Professions/', A = 'Adults/';
// name: model, how much warmer and darker the skin gets (0 = as it is)
const CAST = { Lakshmi: B(P + 'Business_Female_01', 0), Geetha: B(P + 'Business_Female_03', .6), Ravi: B(A + 'Male_Adult_07', .5), Arjun: B(A + 'Male_Adult_02', .6), Isha: B(A + 'Female_Adult_08', .55), Kavya: B(A + 'Female_Adult_07', .55),
  Priya: B(A + 'Female_Adult_11', .35), Sanjay: B(P + 'Business_Male_05', .2), Divya: B(A + 'Female_Adult_02', .65), Karthik: B(A + 'Male_Adult_20', .6), Neel: B(A + 'Male_Adult_10', .4), Rahul: B(P + 'Business_Male_01', .6), Meera: B(A + 'Female_Adult_15', .5),
  Deepa: B(A + 'Female_Adult_14', .6), Suresh: B(P + 'Business_Male_06', .45), Arvind: B(A + 'Male_Adult_08', .5), Anu: B(A + 'Female_Party_02', .35), Tara: B(A + 'Female_Adult_05', .55), Vikram: B(A + 'Male_Adult_06', .6), Kiran: B('Professions/Wood_Male_01', .15),
  Nisha: B(A + 'Female_Adult_09', .6), Rohan: B(A + 'Male_Adult_17', .15), Sneha: B(P + 'Business_Female_04', .55), Varun: B(A + 'Male_Adult_01', .6), Pooja: B(A + 'Female_Adult_12', .6), Ajay: B(P + 'Business_Male_03', .6),
  // Trendwala newsroom
  Sathya: B(P + 'Business_Male_02', .6), Nandini: B(P + 'Medical_Female_01', .45), Imran: B(A + 'Male_Adult_15', .2), Swathi: B(A + 'Female_Adult_03', .5), Harish: B(A + 'Male_Adult_04', .35), Keerthi: B(P + 'Sports_Female_02', .5), Ayesha: B(A + 'Female_Adult_06', .45), Manoj: B(A + 'Male_Adult_14', .7), Ganesh: B(P + 'Business_Male_04', .7),
  // Datanayagan, KAPTN and PolicyPilot
  Dinesh: B(A + 'Male_Adult_05', .7), Surya: B(A + 'Male_Adult_12', .2), Mohan: B(P + 'Business_Male_07', .7), Fathima: B(A + 'Female_Adult_10', .4) };
const S = 'all_animations_max_motextr_static/', X = 'all_animations_max_motextr_xy/';
const CLIPS = { walk: X + '@_walk_neutral.max.fbx', desk: S + '@_sit_table_idle_neutral_01.max.fbx', desk2: S + '@_sit_table_idle_neutral_02.max.fbx', think: S + '@_sit_table_gestic_thoughtful.max.fbx', relax: S + '@_sit_chair_idle_relaxed_01.max.fbx',
  stand: S + '@_idle_neutral_01.max.fbx', stand2: S + '@_idle_neutral_03.max.fbx', talk: S + '@_gestic_talk_neutral_01.max.fbx', talk2: S + '@_gestic_talk_relaxed_01.max.fbx', listen: S + '@_gestic_listen_neutral_01.max.fbx', text: S + '@_cell_phone_textmessage.max.fbx', drink: S + '@_drink_idle.max.fbx', look: S + '@_sit_table_idle_look_around.max.fbx' };
const out = process.env.OUT || 'people', tmp = process.env.TMP_RB || '/tmp/rb', only = process.env.ONLY?.split(',');
fs.mkdirSync(out, { recursive: true });
if (!fs.existsSync(tmp)) run('git', ['clone', '--filter=blob:none', '--no-checkout', '--depth', '1', 'https://github.com/microsoft/Microsoft-Rocketbox.git', tmp], { stdio: 'inherit' });
const get = fs2 => run('git', ['-C', tmp, 'checkout', 'HEAD', '--', ...fs2], { stdio: 'ignore' });
const bin = createRequire(import.meta.url).resolve('fbx2gltf/package.json').replace('package.json', 'bin/Linux/'), exe = bin + 'FBX2glTF'; fs.chmodSync(exe, 0o755);
get(['LICENSE.md']); fs.copyFileSync(tmp + '/LICENSE.md', out + '/LICENSE.md');
await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const conv = f => { const o = '/tmp/c.glb'; fs.rmSync(o, { force: true }); run(exe, ['-b', '-i', f, '-o', o], { stdio: 'pipe', maxBuffer: 1e8 }); return io.read(o) };
function tga(file) { // plain or run-length 24/32 bit TGA to raw RGBA, top row first
  const b = fs.readFileSync(file), type = b[2], w = b.readUInt16LE(12), h = b.readUInt16LE(14), n = b[16] / 8, top = b[17] & 32; let p = 18 + b[0]; const px = Buffer.alloc(w * h * 4); let i = 0;
  const put = q => { const y = top ? Math.floor(i / w) : h - 1 - Math.floor(i / w), k = (y * w + i % w) * 4; px[k] = b[q + 2]; px[k + 1] = b[q + 1]; px[k + 2] = b[q]; px[k + 3] = n === 4 ? b[q + 3] : 255; i++ };
  if (type === 2) while (i < w * h) { put(p); p += n } else while (i < w * h) { const c = b[p++], r = (c & 127) + 1; if (c & 128) { for (let j = 0; j < r; j++) put(p); p += n } else for (let j = 0; j < r; j++) { put(p); p += n } }
  return { px, w, h } }
function warm(px, t) { // skin colours only: a soft mask on hue and saturation, then a multiply towards brown
  for (let i = 0; i < px.length; i += 4) { const r = px[i], g = px[i + 1], b = px[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (r < 70 || r !== mx || !d) continue; const hue = 60 * (g - b) / d, sat = d / mx;
    const m = Math.max(0, Math.min(1, (hue + 6) / 10)) * Math.max(0, Math.min(1, (42 - hue) / 10)) * Math.max(0, Math.min(1, (sat - .13) / .12)) * Math.max(0, Math.min(1, (r - 70) / 60)) * t; px[i] = r * (1 - .2 * m); px[i + 1] = g * (1 - .3 * m); px[i + 2] = b * (1 - .42 * m) } }
const mb = f => Math.round(fs.statSync(f).size / 1024) + ' KB';
for (const [name, c] of Object.entries(CAST)) { if (only && !only.includes(name)) continue;
  const dir = 'Assets/Avatars/' + c.m, id = path.basename(c.m); get([`${dir}/Export/${id}.fbx`, `${dir}/Textures`]);
  const doc = await conv(`${tmp}/${dir}/Export/${id}.fbx`), root = doc.getRoot(), tex = fs.readdirSync(`${tmp}/${dir}/Textures`).filter(f => /color/.test(f));
  root.listTextures().forEach(t => t.dispose()); root.listAnimations().forEach(a => a.dispose());
  for (const m of root.listMaterials()) { const part = /opacity/i.test(m.getName()) ? 'opacity' : /head/i.test(m.getName()) ? 'head' : 'body', file = tex.find(f => f.includes('_' + part)); if (!file) { console.log('no texture', name, m.getName(), tex); continue }
    const t = tga(`${tmp}/${dir}/Textures/${file}`); if (part !== 'opacity') warm(t.px, c.tone);
    if (part === 'head') for (let i = 0; i < t.px.length; i += 4) { const [r, g, b] = t.px.subarray(i, i + 3); if (b > r + 5 && b > 45 && b < 215) { const l = (r + g + b) / 3; t.px[i] = l * .8; t.px[i + 1] = l * .52; t.px[i + 2] = l * .34 } } // brown eyes
    let im = sharp(t.px, { raw: { width: t.w, height: t.h, channels: 4 } }).resize(part === 'opacity' ? 512 : 1024); if (part !== 'opacity') im = im.removeAlpha();
    m.setBaseColorTexture(doc.createTexture(part).setImage(await im.webp({ quality: part === 'head' ? 82 : 74, alphaQuality: 90 }).toBuffer()).setMimeType('image/webp')).setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(0).setRoughnessFactor(part === 'head' ? .55 : .8).setEmissiveFactor([0, 0, 0]).setAlphaMode(part === 'opacity' ? 'MASK' : 'OPAQUE').setAlphaCutoff(.4).setDoubleSided(part === 'opacity').setName(part);
    const nf = part !== 'opacity' && fs.readdirSync(`${tmp}/${dir}/Textures`).find(f => f.includes(`_${part}_normal`)); if (nf) { const q = tga(`${tmp}/${dir}/Textures/${nf}`); m.setNormalTexture(doc.createTexture(part + '_n').setImage(await sharp(q.px, { raw: { width: q.w, height: q.h, channels: 4 } }).resize(part === 'head' ? 768 : 512).removeAlpha().webp({ quality: 78 }).toBuffer()).setMimeType('image/webp')).setNormalScale(part === 'head' ? .8 : 1) } }
  const { EXTTextureWebP } = await import('@gltf-transform/extensions'); doc.createExtension(EXTTextureWebP).setRequired(true);
  await doc.transform(dedup(), prune({ keepLeaves: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await io.write(`${out}/${name}.glb`, doc); console.log(name, id, mb(`${out}/${name}.glb`)) }
if (!only || only.includes('motion')) for (const s of ['f', 'm']) { let all; for (const [k, f0] of Object.entries(CLIPS)) { const f = 'Assets/Animations/' + f0.replace('@', s); get([f]); const d = await conv(`${tmp}/${f}`), r = d.getRoot();
    r.listMeshes().forEach(m => m.dispose()); r.listSkins().forEach(m => m.dispose()); r.listMaterials().forEach(m => m.dispose()); r.listTextures().forEach(m => m.dispose());
    const an = r.listAnimations()[0]; r.listAnimations().slice(1).forEach(a => a.dispose()); an.setName(k);
    for (const ch of an.listChannels()) { const n = ch.getTargetNode()?.getName() || '', p = ch.getTargetPath(); if (p === 'scale' || !/^Bip01/.test(n) || (p === 'translation' && !/^Bip01( Pelvis)?$/.test(n)) || /Footsteps|Nub|Eye|Mouth|lip|Cheek|Masseter|Caninus|Tongue|Jaw|Nose|brow/i.test(n)) ch.dispose() }
    for (const sm of an.listSamplers()) { const i = sm.getInput(), o = sm.getOutput(), ts = [...i.getArray()], keep = ts.filter(x => x <= 12).length; if (keep < ts.length) { const n = o.getElementSize(); sm.setInput(d.createAccessor().setType('SCALAR').setArray(new Float32Array(ts.slice(0, keep)))).setOutput(d.createAccessor().setType(o.getType()).setArray(o.getArray().slice(0, keep * n))) } } // 12 seconds are enough: the page plays them forwards and backwards
    await d.transform(resample({ tolerance: 4e-4 }), prune({ keepLeaves: true }));
    if (!all) all = d; else { const { mergeDocuments } = await import('@gltf-transform/functions'); const map = mergeDocuments(all, d); const have = Object.fromEntries(all.getRoot().listScenes()[0].listChildren().flatMap(function w(n) { return [[n.getName(), n], ...n.listChildren().flatMap(w)] })); const a2 = map.get(an); for (const ch of a2.listChannels()) ch.setTargetNode(have[ch.getTargetNode().getName()]); all.getRoot().listScenes().slice(1).forEach(x => x.dispose()) } }
  const bufs = all.getRoot().listBuffers(); all.getRoot().listAccessors().forEach(a => a.setBuffer(bufs[0])); bufs.slice(1).forEach(b => b.dispose());
  await all.transform(prune({ keepLeaves: true }), dedup(), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await io.write(`${out}/motion_${s}.glb`, all); console.log('motion', s, mb(`${out}/motion_${s}.glb`), all.getRoot().listAnimations().map(a => a.getName() + ' ' + Math.max(...a.listSamplers().map(x => x.getInput().getMax([])[0])).toFixed(1)).join(', ')) }
