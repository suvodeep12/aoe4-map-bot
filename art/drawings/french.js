// French: a Gothic rose window. Every lead line belongs to the design.
async function scene() {
  const P = ['#0c1550', '#1a36b8', '#2f66e6', '#8dbaf4', '#a80f2c', '#e22f4c', '#f1ecf0', '#46289a', '#6a6470', '#000000', '#ffffff', '#e98aa6', '#0f6e58', '#3f9a82', '#7f8cbf', '#5a66a0'];
  const [DEEP, COB, ROYAL, SKY, RUBY, CRIM, PALE, VIO, STONE, LEAD, WHITE, ROSE, GREEN, MINT, DUSK, DIM] = P, cx = 1690, cy = 480, SK = 8, LK = 9;
  const kx = 1690, ky = 214, ks = 1.42, st = `stroke="${LEAD}" stroke-width="6.500" stroke-linejoin="round"`;
  const lily = (x, y, s, c = PALE) => `<path transform="translate(${x} ${y}) scale(${s})" fill="${c}" d="M0-30C10-18 10-9 4 2L18 2C14-4 16-14 24-14C32-14 32-2 23 0L22 6H-22L-23 0C-32-2-32-14-24-14C-16-14-14-4-18 2L-4 2C-10-9-10-18 0-30ZM-5 9H5L0 24Z"/>`;
  const knight = await svg(`<g transform="translate(${kx} ${ky}) scale(${ks})">
    <path fill="${LEAD}" d="M-262-140h9v700h-9Z"/><path fill="${SKY}" ${st} d="M-264-128L-257-168L-250-128Z"/><path fill="${CRIM}" ${st} d="M-262-112C-300-132-340-92-392-108C-376-84-372-62-398-44C-346-30-306-66-262-44Z"/>${lily(-318, -76, .95)}
    <path fill="${COB}" ${st} d="M-120 350C-190 368-226 400-232 540H232C226 400 190 368 120 350Z"/><path d="M-120 350L-96 540M120 350L96 540M-196 380L-172 540M196 380L172 540" fill="none" ${st}/>${lily(-150, 440, 1.2)}${lily(150, 440, 1.2)}${lily(0, 468, 1.5)}${lily(-60, 500, .9)}${lily(60, 500, .9)}
    ${both(`<path fill="${PALE}" ${st} d="M-140 356C-210 344-272 386-280 462L-214 474C-196 424-172 396-130 392Z"/><path fill="none" ${st} d="M-236 366C-214 396-206 430-206 470M-190 356C-172 372-164 384-160 396"/>`)}
    <path fill="${SKY}" ${st} d="M-286 462C-300 440-226 430-222 462L-226 512H-282Z"/><path fill="none" ${st} d="M-284 478H-224M-284 494H-224"/></g>`);
  const hel = await helmet('french3', kx, ky, ks, PALE, DEEP, `--f1:${CRIM};--f2:${PALE};--f3:${ROYAL}`);
  const flat = layer(g => {
    const disc = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); }, dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    const wedge = (n, r0, r1, cols, off = 0) => { for (let i = 0; i < n; i++) { const a = (i + off) * 2 * Math.PI / n, b = a + 2 * Math.PI / n; g.fillStyle = cols[i % cols.length]; g.beginPath(); g.arc(cx, cy, r1, a, b); g.arc(cx, cy, r0, b, a, true); g.fill(); } };
    const each = (n, off, f) => { for (let i = 0; i < n; i++) { g.save(); g.translate(cx, cy); g.rotate((i + off) * 2 * Math.PI / n); f(i); g.restore(); } };
    const foil = (x, y, n, r, q, c, rot = 0) => { for (let k = 0; k < n; k++) dot(x + r * Math.cos(rot + k * 2 * Math.PI / n), y + r * Math.sin(rot + k * 2 * Math.PI / n), q, c); dot(x, y, r * .9, c); };
    g.save(); g.beginPath(); g.rect(1046, 0, W, H); g.clip();
    // sky: long bands of glass bending in the wind
    const sky = [DEEP, VIO, DEEP, COB, VIO, COB, ROYAL, COB, ROYAL, SKY, ROYAL, SKY, PALE, ROSE, PALE], top = (k, x) => -150 + k * 72 + 92 * Math.sin(x / 330 + k * .36 + .4) + 34 * Math.sin(x / 140 + k * 1.1) + (x - 1700) * .13;
    sky.forEach((c, k) => { g.beginPath(); g.moveTo(1000, H); for (let x = 1000; x <= W + 20; x += 6) g.lineTo(x, top(k, x)); g.lineTo(W + 20, H); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = LEAD; g.lineWidth = 9; g.stroke(); });
    for (let k = 0; k < sky.length; k++) for (let x = 1090 + 130 * hash(k, 3); x < W; x += 170 + 150 * hash(k, x | 0)) { const y0 = top(k, x), y1 = top(k + 1, x + 26); if (y1 - y0 < 14) continue; g.beginPath(); g.moveTo(x, y0); g.quadraticCurveTo(x + 4, (y0 + y1) / 2, x + 26, y1); g.lineWidth = 8; g.stroke(); }
    const shape = (c, pts, lw = 9) => { g.fillStyle = c; poly(g, pts); g.fill(); g.strokeStyle = LEAD; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); };
    const hill = (c, fn, step) => { g.beginPath(); g.moveTo(1000, H + 20); for (let x = 1000; x <= W + 20; x += 8) g.lineTo(x, fn(x)); g.lineTo(W + 20, H + 20); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = LEAD; g.lineWidth = 9; g.stroke(); for (let x = 1050 + step * .4; x < W; x += step) { g.beginPath(); g.moveTo(x, fn(x)); g.quadraticCurveTo(x + 30, fn(x) + 80, x - 20, H + 20); g.stroke(); } };
    // a castle on each side
    const tower = (x, w, y, roof, c, r) => { shape(c, [[x - w / 2, y], [x + w / 2, y], [x + w / 2, H], [x - w / 2, H]]); shape(c, [[x - w * .62, y - 34], [x + w * .62, y - 34], [x + w * .62, y], [x - w * .62, y]]); shape(r, [[x - w * .7, y - 34], [x, y - 34 - roof], [x + w * .7, y - 34]]); g.beginPath(); g.moveTo(x, y - 34 - roof); g.lineTo(x, y - 34); g.stroke(); for (let q = y + 118; q < H; q += 118) { g.beginPath(); g.moveTo(x - w / 2, q); g.lineTo(x + w / 2, q); g.stroke(); } g.fillStyle = DEEP; g.beginPath(); g.moveTo(x - 13, y + 88); g.lineTo(x - 13, y + 46); g.quadraticCurveTo(x - 12, y + 28, x, y + 18); g.quadraticCurveTo(x + 12, y + 28, x + 13, y + 46); g.lineTo(x + 13, y + 88); g.fill(); g.lineWidth = 6; g.stroke(); shape(CRIM, [[x, y - 34 - roof], [x, y - 88 - roof], [x + 62, y - 74 - roof], [x + 4, y - 56 - roof]], 7); };
    const wall = (x0, x1, y, c) => { const p = [[x0, H], [x0, y]]; const n = Math.round((x1 - x0) / 34); for (let i = 0; i < n; i++) { const u = x0 + i * (x1 - x0) / n, v = x0 + (i + 1) * (x1 - x0) / n, q = i % 2 ? y + 26 : y; p.push([u, q], [v, q]); } p.push([x1, H]); shape(c, p); };
    hill(MINT, x => 690 + 60 * Math.sin(x / 260 + 1.1), 190);
    wall(2010, 2380, 600, DIM); tower(2060, 92, 500, 150, DUSK, RUBY); tower(2340, 100, 520, 160, DUSK, RUBY); tower(2204, 128, 372, 214, DUSK, RUBY);
    wall(1080, 1330, 700, DIM); tower(1140, 96, 560, 170, DUSK, RUBY); tower(1290, 78, 640, 130, DUSK, RUBY);
    hill(GREEN, x => 800 + 46 * Math.sin(x / 210 + 3.1), 150);
    g.restore();
    g.drawImage(knight, 0, 0);
    g.drawImage(hel, 0, 0);
    // frame around the picture
    g.fillStyle = STONE; g.fillRect(1046, 0, W, 14); g.fillRect(1046, H - 14, W, 14); g.fillRect(W - 14, 0, 14, H);
    // the name's window: blue panes with a lily in each
    g.fillStyle = STONE; g.fillRect(0, 0, 1046, H); const w = 157, h = 214;
    g.save(); g.beginPath(); g.rect(52, 52, 942, H - 104); g.clip(); g.fillStyle = DEEP; g.fillRect(0, 0, 1046, H);
    for (let j = -1; j < 10; j++) for (let i = -1; i < 9; i++) { const x = 52 + i * w + (j & 1 ? w / 2 : 0), y = 52 + j * h / 2; g.fillStyle = LEAD; poly(g, [[x, y - h / 2 - 5], [x + w / 2 + 5, y], [x, y + h / 2 + 5], [x - w / 2 - 5, y]]); g.fill(); g.fillStyle = DEEP; poly(g, [[x, y - h / 2 + 5], [x + w / 2 - 4, y], [x, y + h / 2 - 5], [x - w / 2 + 4, y]]); g.fill(); g.fillStyle = ROYAL; fleur(g, x, y + 7, 50); } g.restore();
    const bead = (x, y, a, b, k) => { g.fillStyle = [RUBY, PALE, COB, PALE][k % 4]; g.fillRect(x, y, a, b); };
    for (let k = 0; k < 24; k++) { bead(16 + k * 42.250, 14, 42.250, 26, k); bead(16 + k * 42.250, H - 40, 42.250, 26, k); } for (let k = 0; k < 22; k++) { bead(14, 40 + k * 40, 26, 40, k + 1); bead(1006, 40 + k * 40, 26, 40, k + 1); }
  });
  const sil = px(layer(g => g.drawImage(hel, 0, 0))), r = regions(flat, P), hs = new Uint8Array(N); for (let i = 0; i < N; i++) hs[i] = sil[i * 4 + 3] > 128 ? 0 : 1; const out = edt(hs);
  const txt = px(layer(g => { g.fillStyle = '#fff'; title(g, ['French'], 108, 0, 262, 270, 800); })), T = new Uint8Array(N); for (let i = 0; i < N; i++) if (txt[i * 4 + 3] > 128) { r[i] = 10; T[i] = 0; } else T[i] = 1; const td = edt(T);
  const d = edt(inside(r)), cols = P.map(rgb), lead = new Float32Array(N), glass = new Uint8Array(N);
  const pane = new Float32Array(N); { const seen = new Uint8Array(N), q = new Int32Array(N); let id = 0; for (let s = 0; s < N; s++) { if (seen[s] || r[s] === LK || r[s] === SK || d[s] < 3.8) continue; id++; let a = 0, b = 0; q[b++] = s; seen[s] = 1; const v = hash(id, 77); while (a < b) { const i = q[a++], x = i % W; pane[i] = v; for (const k of [x ? i - 1 : i, x < W - 1 ? i + 1 : i, i - W, i + W]) if (k >= 0 && k < N && !seen[k] && r[k] === r[i] && d[k] >= 3.8) { seen[k] = 1; q[b++] = k; } } } }
  const col = paint((x, y, i, o) => {
    const k = r[i], hm = sil[i * 4 + 3] > 128, crack = hm && k === 6 ? cell(x + 20 * noise(x / 80, y / 80, 1), y, 88, .95, k) : { edge: 99, id: pane[i] };
    const stone = k === SK || k === LK || (out[i] > 0 && out[i] < 11), m = Math.min(d[i] - (k === 10 ? 2 : 3.800), crack.edge - 2); if (stone || m < 0) { lead[i] = k === SK ? 100 + d[i] : clamp(-m, 0, 6); o[0] = o[1] = o[2] = 0; return; } glass[i] = 1;
    const run = fbm(x / 210 + .5 * noise(x / 40, y / 40), y / 46, 4, k), seed = noise(x / 5, y / 5, 9) > .93 ? .85 : 1, far = Math.hypot(x - cx, (y - 420) * 1.05), light = 1.15 * Math.exp(-((far / 820) ** 2)) + (x < 1046 ? .62 : .34), rim = smooth(0, 14, m);
    const lum = (hm && k === 6 ? .82 : k === 6 ? .74 : 1) * light * (.55 + .8 * run) * (.66 + .56 * crack.id) * seed * (.55 + .45 * rim) * (x < 1000 && td[i] < 40 ? .3 + .7 * td[i] / 40 : 1), q = cols[k];
    for (let j = 0; j < 3; j++) o[j] = clamp(k === 10 ? 1.03 * (.92 + .16 * run) * (.88 + .12 * rim) : q[j] * lum * 1.12 + .2 * lum * lum * q[j] ** .5);
  });
  const beam = rays(col, cx, cy, 56, 2), D = d;
  const came = paint((x, y, i, o) => { if (glass[i]) { o[3] = 0; return; } const n = noise(x / 7, y / 7); let v;
    if (lead[i] >= 100) { const e = D[i], up = y > 1 && y < H - 2 ? D[i + W] - D[i - W] : 0, lf = D[i + 1] - D[i - 1]; v = .11 + .05 * n + .1 * hash(x, y) * .4 + clamp((up * .9 + lf * .5) * .12, -.07, .2) * smooth(9, 0, e) + .03 * smooth(0, 7, e); } else v = .03 + .07 * clamp(lead[i] / 5) * (.5 + n);
    o[0] = v; o[1] = v * .95; o[2] = v * 1.2; });
  return layer(g => { g.drawImage(col, 0, 0); g.drawImage(came, 0, 0); add(g, blur(col, 7), .17); add(g, blur(col, 44), .2); add(g, blur(beam, 6), .22);
    for (let i = 0; i < 200; i++) { const x = hash(i, 1) * W, y = hash(i, 2) * H; g.globalAlpha = .06 + .28 * hash(i, 4); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 1 + 3 * hash(i, 3) ** 3, 0, 7); g.fill(); } });
}
