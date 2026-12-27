// Draws the cards, result pictures and icons Scout posts, from maps.json, maps/ and art/icons/.
// Only needed after changing one of those.
// Needs Chrome and ffmpeg on this computer. The bot itself needs neither.
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const CHROME = process.env.CHROME ?? [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find(existsSync);

const run = promisify(execFile);
const url = path => new URL(path, import.meta.url).href;
const out = path => fileURLToPath(new URL(path, import.meta.url));
const temp = mkdtempSync(join(tmpdir(), 'scout-art-'));
const maps = JSON.parse(readFileSync(new URL('../maps.json', import.meta.url), 'utf8')).filter(m => m.image);

// The map pictures stay exactly as they are. Only the frame around them is drawn here.
const INK = '#0B0B0E';
const STYLE = `
@font-face { font-family: Marcellus; src: url(${url('font/marcellus-400-latin-ext.woff2')}); unicode-range: U+0100-02BA, U+1E00-1E9F; }
@font-face { font-family: Marcellus; src: url(${url('font/marcellus-400-latin.woff2')}); unicode-range: U+0000-00FF, U+2000-206F; }
* { box-sizing: border-box; margin: 0 }
body { display: grid; font: 40px/1 Marcellus; color: #fff; background: ${INK}; overflow: hidden }
.map { display: block; object-fit: cover }
b { font-weight: 400; white-space: nowrap; text-transform: uppercase }
.card { width: 400px; height: 472px; text-align: center }
.card .map { width: 394px; height: 394px; margin: 0 3px 18px }
.card b { letter-spacing: .03em }
.result { position: relative; width: 1200px; height: 640px; background: linear-gradient(90deg, #1A4BE8, #0B0B0E00 40%, #0B0B0E00 60%, #D0131F) }
.result > * { position: absolute }
.result .map { left: 340px; width: 520px; height: 520px }
.result b { inset: auto 0 22px; text-align: center; font-size: 84px; letter-spacing: .045em }`;

// For maps without a picture. The message itself says the name.
const swords = `<svg class="map" viewBox="-1 -1 3 3"><image href="${url('icons/next_game.svg')}" width="1" height="1"/></svg>`;

const picture = image => image ? `<img class="map" src="${url(`../maps/${image}`)}">` : swords;

const card = ({ image, name = '' }) => `<div class="card">${picture(image)}<b>${name}</b></div>`;

const shield = (x, bars) => `<path transform="translate(${x} 162) scale(1.5)" d="M14 10h100v52c0 32-24 48-50 60C38 110 14 94 14 62zM${bars}"/>`;

const result = ({ image, name = '' }) => `<div class="result">${picture(image)}
  <svg viewBox="0 0 1200 640" fill="none" stroke="#fff" stroke-width="6.500">${shield(74, '64 36v52')}${shield(934, '48 36v50M80 36v50')}</svg>
  <b>${name}</b></div>`;

// Long names get smaller letters until they fit.
const FIT = `<script>document.fonts.ready.then(() => {
  const fit = (names, px, width) => names.forEach(b => {
    b.innerHTML = '<span>' + b.innerHTML + '</span>';
    for (let size = px; b.firstChild.offsetWidth > width; size--) b.style.fontSize = size + 'px';
  });
  fit(document.querySelectorAll('.card b'), 40, 380);
  fit(document.querySelectorAll('.result b'), 84, 1100);
})</script>`;

// One big sheet per kind of picture, cut up by one ffmpeg, because starting a program for every picture is slow.
async function draw(name, items, columns, width, height, paths, { filter = '', input = [], options = [], background }) {
  const page = join(temp, `${name}.html`), png = join(temp, `${name}.png`);
  writeFileSync(page, `<!doctype html><meta charset="utf-8"><style>${STYLE} body { grid-template-columns: repeat(${columns}, ${width}px); ${background ? 'background: none' : ''} }</style>${items.join('')}${FIT}`);
  await run(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--force-device-scale-factor=1',
    `--user-data-dir=${join(temp, name)}`, '--virtual-time-budget=5000', `--default-background-color=${background ?? 'FFFFFFFF'}`,
    `--window-size=${columns * width},${Math.ceil(items.length / columns) * height}`, `--screenshot=${png}`, `file:///${page}`]);
  const cut = paths.map((_, i) => `[0]crop=${width}:${height}:${i % columns * width}:${Math.floor(i / columns) * height}${filter.replaceAll('#', i)}[out${i}]`);
  await run('ffmpeg', ['-loglevel', 'error', '-y', '-i', png, '-filter_complex', [...input, ...cut].join(';'),
    ...paths.flatMap((path, i) => ['-map', `[out${i}]`, ...options, out(path)])]);
}

for (const folder of ['cards', 'results']) {
  rmSync(out(folder), { recursive: true, force: true });
  mkdirSync(out(folder));
}

const all = [...maps, {}];
const names = all.map(m => m.image?.replace(/\.\w+$/, '') ?? 'blank');
const icons = readdirSync(out('icons')).filter(f => f.endsWith('.svg')).map(f => f.replace('.svg', ''));
await Promise.all([
  // The cards share one palette and use no PNG row filter, so pictures.js can join them without an image library.
  draw('cards', all.map(card), 10, 400, 472, names.map(n => `cards/${n}.png`), {
    input: [`[0]palettegen=reserve_transparent=0,split=${names.length}${names.map((_, i) => `[p${i}]`).join('')}`],
    filter: '[c#];[c#][p#]paletteuse=dither=none',
    options: ['-pred', 'none', '-compression_level', '9'],
  }),
  draw('results', all.map(result), 4, 1200, 640, names.map(n => `results/${n}.webp`), { options: ['-lossless', '1'] }),
  draw('icons', icons.map(i => readFileSync(out(`icons/${i}.svg`), 'utf8')), icons.length, 128, 128, icons.map(i => `icons/${i}.png`), { background: '00000000' }),
]);
rmSync(temp, { recursive: true, force: true, maxRetries: 5 });
console.log(`Drew ${names.length} maps and ${icons.length} icons`);
