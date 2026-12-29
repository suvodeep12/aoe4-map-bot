// Draws the profile banners in art/banners/ from the code in art/drawings/, one file per civ. blank is for civs without their own.
// A civ can have a second banner: japanese_2. Describe it as banner_2 in civs.json, and /profile shows either one.
// avatar is Scout's own picture, in docs/avatar.png.
// Files that start with _ are shared tools. To redraw a few: node art/banners.js english rus
// Needs Chrome and ffmpeg on this computer. The bot itself needs neither.
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const CHROME = process.env.CHROME ?? [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find(existsSync);

const run = promisify(execFile);
const url = path => new URL(path, import.meta.url).href;
const out = fileURLToPath(new URL('banners/', import.meta.url));
const temp = mkdtempSync(join(tmpdir(), 'scout-banners-'));
const files = readdirSync(new URL('drawings/', import.meta.url)).filter(f => f.endsWith('.js')).map(f => f.slice(0, -3));
const names = process.argv.length > 2 ? process.argv.slice(2) : files.filter(f => !f.startsWith('_'));
const script = name => `<script src="${url(`drawings/${name}.js`)}"></script>`;

mkdirSync(out, { recursive: true });
const failed = [];
for (const name of names) { // one at a time, because every drawing uses a lot of memory
  const page = join(temp, `${name}.html`), shot = join(temp, `${name}.png`);
  const [width, height, file] = name === 'avatar' ? [1024, 1024, fileURLToPath(new URL('../docs/avatar.png', import.meta.url))] : [1200, 480, join(out, `${name}.webp`)];
  writeFileSync(page, `<!doctype html><meta charset="utf-8"><style>@font-face { font-family: Marcellus; src: url(${url('font/marcellus-400-latin.woff2')}) }
    * { margin: 0 } body { background: #000; overflow: hidden; font-family: Marcellus } canvas { display: block; width: ${width}px; height: ${height}px }</style>
    <script>window.size = [${width * 2}, ${height * 2}]</script>
    ${['_helmets', '_lib', '_elephant', '_calf', '_ink', '_horse', '_camel', name].map(script).join('')}
    <script>document.fonts.load('100px Marcellus').then(scene).then(c => document.body.append(c)).catch(e => { document.body.textContent = e.stack; document.body.style = 'background: #f0f' })</script>`);
  await run(CHROME, [
    '--headless=new', '--hide-scrollbars', '--allow-file-access-from-files', `--user-data-dir=${join(temp, 'chrome')}`,
    '--virtual-time-budget=30000', `--window-size=${width},${height}`, `--screenshot=${shot}`, pathToFileURL(page).href,
  ], { timeout: 170_000 });
  await run('ffmpeg', ['-loglevel', 'error', '-y', '-i', shot, '-quality', '88', file]);
  if (!existsSync(file)) failed.push(name);
  console.log(`Drew ${name}`);
}
rmSync(temp, { recursive: true, force: true, maxRetries: 5 });
if (failed.length) throw new Error(`Couldn't draw ${failed}`);
