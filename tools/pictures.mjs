// The Blender pictures in the sizes the website and the Reels use
import fs from 'node:fs'; import sharp from 'sharp'; const src = process.argv[2] || 'out'; fs.mkdirSync('people', { recursive: true }); fs.mkdirSync('set', { recursive: true });
for (const f of fs.readdirSync(src + '/photos')) { const n = f.slice(0, -4), p = `${src}/photos/${f}`; await sharp(p).resize(560).webp({ quality: 82 }).toFile(`people/${n}.webp`); await sharp(p).extract({ left: 185, top: 75, width: 270, height: 270 }).resize(160).webp({ quality: 84 }).toFile(`people/${n}.face.webp`) }
if (fs.existsSync(src + '/backs')) for (const f of fs.readdirSync(src + '/backs')) { const k = f.slice(0, -4); await sharp(`${src}/backs/${f}`).webp({ quality: 74 }).toFile(k === 'meet' ? 'people/room.webp' : `set/${k}.webp`) }
