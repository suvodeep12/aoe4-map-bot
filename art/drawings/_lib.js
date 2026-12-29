const [W, H] = window.size ?? [2400, 960], N = W * H;
const canvas = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
const layer = draw => { const c = canvas(), g = c.getContext('2d', { willReadFrequently: true }); draw(g); return c; };
const px = c => c.getContext('2d').getImageData(0, 0, W, H).data;
const svg = async (body, defs = '') => { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs>${body}</svg>`); await i.decode(); return i; };
const helmet = (k, x, y, s, fill = '#fff', cut = '#000', more = '') => svg(`<g transform="translate(${x} ${y}) scale(${s})" fill="${fill}" style="--cut:${cut};${more}">${helmets[k]}</g>`, mail);
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const hash = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y, s = 0) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return mix(mix(hash(i, j, s), hash(i + 1, j, s), u), mix(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v); };
const fbm = (x, y, o = 4, s = 0) => { let a = .5, r = 0, t = 0; for (let i = 0; i < o; i++) { r += a * noise(x, y, s + i); t += a; a *= .5; x *= 2.03; y *= 2.03; } return r / t; };
// Distance in pixels to the nearest pixel where on is 0.
const edt = on => {
  const INF = 1e12, f = new Float64Array(N), out = new Float32Array(N), m = Math.max(W, H), d = new Float64Array(m), v = new Int32Array(m), z = new Float64Array(m + 1);
  for (let i = 0; i < N; i++) f[i] = on[i] ? INF : 0;
  const run = (n, get, set) => { let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < n; q++) { let s; do { const r = v[k]; s = (get(q) + q * q - get(r) - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF; }
    k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + get(v[k]); } for (let q = 0; q < n; q++) set(q, d[q]); };
  for (let x = 0; x < W; x++) run(H, q => f[q * W + x], (q, e) => { f[q * W + x] = e; });
  for (let y = 0; y < H; y++) run(W, q => f[y * W + q], (q, e) => { f[y * W + q] = e; });
  for (let i = 0; i < N; i++) out[i] = Math.sqrt(f[i]); return out;
};
// Snaps a flat drawing to its palette, so every colour becomes a clean region.
const regions = (c, palette) => { const d = px(c), r = new Uint8Array(N), cols = palette.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))); let last = -1, li = 0;
  for (let i = 0; i < N; i++) { const a = d[i * 4], b = d[i * 4 + 1], e = d[i * 4 + 2], key = a << 16 | b << 8 | e; if (key !== last) { let best = 1e9; cols.forEach((q, k) => { const w = (q[0] - a) ** 2 + (q[1] - b) ** 2 + (q[2] - e) ** 2; if (w < best) { best = w; li = k; } }); last = key; } r[i] = li; } return r; };
const inside = r => { const on = new Uint8Array(N).fill(1); for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) { const i = y * W + x; if (r[i] !== r[i + 1] || r[i] !== r[i + W]) on[i] = 0; } return on; };
// Nearest and second nearest point of a jittered grid.
const cell = (x, y, size, jit = .8, s = 0) => { const gx = Math.floor(x / size), gy = Math.floor(y / size); let a = 1e9, b = 1e9, cx = 0, cy = 0, id = 0, bx = 0, by = 0;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const u = gx + i, v = gy + j, qx = (u + .5 + (hash(u, v, s) - .5) * jit) * size, qy = (v + .5 + (hash(u, v, s + 9) - .5) * jit) * size, e = (qx - x) ** 2 + (qy - y) ** 2; if (e < a) { b = a; bx = cx; by = cy; a = e; cx = qx; cy = qy; id = hash(u, v, s + 3); } else if (e < b) { b = e; bx = qx; by = qy; } }
  return { edge: (b - a) / (2 * Math.hypot(bx - cx, by - cy) || 1), cx, cy, id }; };
const paint = shade => layer(g => { const im = g.createImageData(W, H), d = im.data, o = [0, 0, 0, 1]; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; o[3] = 1; shade(x, y, i, o); d[i * 4] = o[0] * 255; d[i * 4 + 1] = o[1] * 255; d[i * 4 + 2] = o[2] * 255; d[i * 4 + 3] = o[3] * 255; } g.putImageData(im, 0, 0); });
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const blur = (c, r) => layer(g => { g.filter = `blur(${r}px)`; g.drawImage(c, 0, 0); });
const add = (g, c, alpha = 1, mode = 'lighter') => { g.save(); g.globalCompositeOperation = mode; g.globalAlpha = alpha; g.drawImage(c, 0, 0); g.restore(); };
// Light streaming out of a bright picture, away from one point.
const rays = (c, cx, cy, steps = 48, reach = 1.6) => { let out = c; for (let pass = 0; pass < 2; pass++) for (let k = 1; k < 8; k++) { const src = out, s = 1 + (reach - 1) * .55 / 2 ** k; out = layer(g => { g.drawImage(src, 0, 0); const t = layer(q => { q.setTransform(s, 0, 0, s, cx * (1 - s), cy * (1 - s)); q.drawImage(src, 0, 0); }); g.globalCompositeOperation = 'copy'; g.globalAlpha = .5; g.drawImage(src, 0, 0); g.globalCompositeOperation = 'lighter'; g.drawImage(t, 0, 0); }); } return out; };
const title = (g, lines, x, y, size, gap, max = 830) => { const set = z => { g.font = `${z}px Marcellus`; g.letterSpacing = `${z * .035}px`; }; set(size); const w = Math.max(...lines.map(t => g.measureText(t.toUpperCase()).width)), z = size * Math.min(1, max / w); set(z); g.textBaseline = 'alphabetic'; const k = z / size; lines.forEach((t, i) => g.fillText(t.toUpperCase(), x, 480 + z * .36 + (i - (lines.length - 1) / 2) * gap * k)); };
const poly = (g, pts) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); };
const star = (x, y, r, n, q, rot = 0) => [...Array(n * 2).keys()].map(i => { const a = rot + i * Math.PI / n, e = i % 2 ? r * q : r; return [x + e * Math.cos(a), y + e * Math.sin(a)]; });
// A fleur-de-lis around (0, 0), about 1.7 high for s = 1.
const fleur = (g, x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); for (const m of [1, -1]) { g.save(); g.scale(m, 1); g.beginPath(); g.moveTo(.13, .04); g.bezierCurveTo(.16, -.5, .52, -.72, .78, -.48); g.bezierCurveTo(.96, -.28, .84, .02, .58, .02); g.bezierCurveTo(.7, -.16, .58, -.32, .46, -.24); g.bezierCurveTo(.34, -.14, .32, -.06, .3, .04); g.closePath(); g.fill(); g.beginPath(); g.moveTo(.1, .2); g.bezierCurveTo(.16, .4, .3, .5, .46, .4); g.bezierCurveTo(.4, .3, .32, .28, .3, .2); g.closePath(); g.fill(); g.restore(); }
  g.beginPath(); g.moveTo(0, -1); g.bezierCurveTo(.3, -.62, .3, -.34, .1, .04); g.lineTo(-.1, .04); g.bezierCurveTo(-.3, -.34, -.3, -.62, 0, -1); g.fill(); g.fillRect(-.42, .05, .84, .13); g.beginPath(); g.moveTo(-.1, .2); g.lineTo(.1, .2); g.quadraticCurveTo(.12, .46, 0, .68); g.quadraticCurveTo(-.12, .46, -.1, .2); g.fill(); g.restore(); };
// One tile in rows: u runs along the row, v across it.
const tile = (u, v, w, hgt, s = 0) => { const j = Math.floor(v / hgt), o = u / w + hash(j, 5, s), i = Math.floor(o), a = o - i + .22 * (hash(i, j, s + 1) - .5), wob = 0; void wob; const l = .22 * 0, du = clamp(o - i, l, 1), dv = v / hgt - j; void a; return { edge: Math.min(du * w, (1 - du) * w, dv * hgt, (1 - dv) * hgt), du: du - .5, dv: dv - .5, id: hash(i, j, s + 3), i, j }; };
