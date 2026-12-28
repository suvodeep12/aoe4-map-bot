// The pictures Scout posts. They are drawn beforehand by art/bake.js, only the 3 vote cards are joined here.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync, inflateSync } from 'node:zlib';

const art = path => fileURLToPath(new URL(`art/${path}`, import.meta.url));
export const iconFile = name => art(`icons/${name}.png`);

function drawing(map, folder, type) {
  const path = art(`${folder}/${map.image?.replace(/\.\w+$/, '')}${type}`);
  return map.image && existsSync(path) ? path : art(`${folder}/blank${type}`);
}

export const resultPicture = map => drawing(map, 'results', '.webp');
export const bannerPicture = civ => [art(`banners/${civ}.webp`), art('banners/blank.webp')].find(existsSync);

function readPng(png) {
  const parts = {};
  for (let at = 8; at < png.length;) {
    const size = png.readUInt32BE(at);
    (parts[png.toString('latin1', at + 4, at + 8)] ??= []).push(png.subarray(at + 8, at + 8 + size));
    at += size + 12;
  }
  return { header: parts.IHDR[0], palette: parts.PLTE[0], pixels: inflateSync(Buffer.concat(parts.IDAT)) };
}

function part(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const size = Buffer.alloc(4), check = Buffer.alloc(4);
  size.writeUInt32BE(data.length);
  check.writeUInt32BE(crc32(body));
  return Buffer.concat([size, body, check]);
}

// Puts cards side by side in one PNG. This works because art/bake.js gives every card the same height and palette, and no row filter.
export function joinCards(files) {
  const cards = files.map(file => readPng(readFileSync(file)));
  const header = Buffer.from(cards[0].header);
  const height = header.readUInt32BE(4);
  header.writeUInt32BE(cards.reduce((sum, c) => sum + c.header.readUInt32BE(0), 0));
  const rows = [];
  for (let y = 0; y < height; y++) {
    rows.push(Buffer.of(0)); // this row has no filter
    for (const { pixels } of cards) {
      const row = pixels.length / height;
      rows.push(pixels.subarray(y * row + 1, (y + 1) * row));
    }
  }
  return Buffer.concat([
    Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'),
    part('IHDR', header), part('PLTE', cards[0].palette), part('IDAT', deflateSync(Buffer.concat(rows))), part('IEND', Buffer.alloc(0)),
  ]);
}

export const voteCards = maps => joinCards(maps.map(m => drawing(m, 'cards', '.png')));
