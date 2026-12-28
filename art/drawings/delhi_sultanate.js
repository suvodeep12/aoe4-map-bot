// Delhi: a carved sandstone wall with a pierced screen, low sun behind it.
async function wallScene() {
  const ax = 1700, base = 960;
  const hel = layer(() => {});
  const arch = (g, w, top, spring) => { // cusped arch
    g.beginPath(); g.moveTo(ax - w, base + 20); g.lineTo(ax - w, spring); const n = 9, pts = []; for (let i = 0; i <= n; i++) { const t = i / n, a = Math.PI * (1 - t), k = 1 + .16 * Math.pow(Math.abs(Math.sin(a)), 7); pts.push([ax + Math.cos(a) * w, spring - Math.sin(a) * (spring - top) * k / 1.16]); }
    for (let i = 1; i <= n; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], r = Math.hypot(x1 - x0, y1 - y0) / 2 * 1.06; g.arcTo; g.arc((x0 + x1) / 2, (y0 + y1) / 2, r, Math.atan2(y0 - y1, x0 - x1), Math.atan2(y1 - y0, x1 - x0)); }
    g.lineTo(ax + w, base + 20); g.closePath(); };
  const niche = px(layer(g => { g.fillStyle = '#fff'; arch(g, 520, 70, 520); g.fill(); }));
  const rim = px(layer(g => { g.fillStyle = '#fff'; arch(g, 566, 22, 520); g.fill(); }));
  const s = 124;
  const screen = px(layer(g => { g.fillStyle = '#fff'; for (let j = -1; j < 10; j++) for (let i = 0; i < 22; i++) { const x = ax + (i - 11) * s, y = 60 + j * s; poly(g, star(x, y, s * .43, 8, .64, Math.PI / 8)); g.fill(); poly(g, star(x + s / 2, y + s / 2, s * .3, 4, .46)); g.fill(); g.fillStyle = '#000'; poly(g, star(x, y, s * .2, 8, .7, 0)); g.fill(); g.fillStyle = '#fff'; poly(g, star(x, y, s * .125, 8, .7, 0)); g.fill(); } }));
  const H1 = px(layer(g => g.drawImage(hel, 0, 0)));
  const sil = new Uint8Array(N), piece = new Uint8Array(N), hole = new Uint8Array(N), nic = new Uint8Array(N), rm = new Uint8Array(N), txt = new Uint8Array(N), rel = new Uint8Array(N);
  const T = px(layer(g => { g.fillStyle = '#fff'; title(g, ['Delhi', 'Sultanate'], 104, 440, 206, 236); }));
  // shallow carving on the wall
  const C = px(layer(g => { g.strokeStyle = '#fff'; g.lineWidth = 9; g.strokeRect(46, 46, 1010, H - 92); g.lineWidth = 4; g.strokeRect(68, 68, 966, H - 136); for (const [y, f] of [[150, 1]]) for (let i = 0; i < 13; i++) { const x = 130 + i * 70; g.save(); g.translate(x, y); g.scale(1, f); g.beginPath(); g.moveTo(-30, 40); g.bezierCurveTo(-40, 0, -10, -14, 0, -44); g.bezierCurveTo(10, -14, 40, 0, 30, 40); g.moveTo(0, 36); g.lineTo(0, -10); g.moveTo(0, 30); g.quadraticCurveTo(-20, 20, -18, 2); g.moveTo(0, 30); g.quadraticCurveTo(20, 20, 18, 2); g.lineWidth = 6; g.stroke(); g.restore(); } }));
  for (let i = 0; i < N; i++) { const a = H1[i * 4 + 3] > 128; sil[i] = a; piece[i] = a && H1[i * 4] > 110 ? (H1[i * 4 + 2] < 110 ? 2 : 1) : 0; nic[i] = niche[i * 4 + 3] > 128 ? 1 : 0; rm[i] = rim[i * 4 + 3] > 128 ? 1 : 0; hole[i] = nic[i] && !a && screen[i * 4 + 3] > 128 && screen[i * 4] > 128 ? 1 : 0; txt[i] = T[i * 4 + 3] > 128 ? 1 : 0; rel[i] = C[i * 4 + 3] > 128 ? 1 : 0; }
  window.nicheMask = nic; const no = a => a.map(v => v ? 0 : 1), dp = edt(piece), dh = edt(hole), dho = edt(no(hole)), dn = edt(nic), dr = edt(rm), dt = edt(txt), dc = edt(rel), dsil = edt(no(sil));
  const h = new Float32Array(N);
  for (let i = 0; i < N; i++) { let v = 0; if (!nic[i]) v = rm[i] ? 26 + 9 * Math.sin(clamp(dr[i] / 46) * Math.PI) : 14 + (rel[i] ? 6 * smooth(0, 5, dc[i]) : 0); else v = 2 + 9 * smooth(0, 12, dho[i]);
    if (hole[i]) v = -20; if (sil[i]) v = 12 + (piece[i] ? 40 * Math.sqrt(1 - (1 - clamp(dp[i] / 34)) ** 2) + 8 * clamp(dp[i] / 90) : 0); if (txt[i]) v = 14 + 13 * Math.sqrt(1 - (1 - clamp(dt[i] / 12)) ** 2); h[i] = v + (hole[i] ? 0 : 2.2 * fbm((i % W) / 9, (i / W | 0) / 9, 3, 4)); }
  const at = (x, y) => h[clamp(y | 0, 0, H - 1) * W + clamp(x | 0, 0, W - 1)];
  // the evening behind the screen
  const sky = layer(g => { const q = g.createRadialGradient(ax, 560, 20, ax, 560, 900); q.addColorStop(0, '#fff1e4'); q.addColorStop(.2, '#ffb48c'); q.addColorStop(.46, '#f2606a'); q.addColorStop(.78, '#8f2b78'); q.addColorStop(1, '#3a1a5c'); g.fillStyle = q; g.fillRect(0, 0, W, H); });
  const glow = layer(g => { g.drawImage(sky, 0, 0); const m = g.getImageData(0, 0, W, H); for (let i = 0; i < N; i++) m.data[i * 4 + 3] = hole[i] * 255; g.putImageData(m, 0, 0); });
  const near = px(blur(glow, 46)), stone = [.72, .36, .27], warm = [1, .74, .6], SK = px(sky);
  const wall = paint((x, y, i, o) => {
    if (hole[i]) { const e = smooth(0, 7, dh[i]); for (let j = 0; j < 3; j++) o[j] = SK[i * 4 + j] / 255 * mix(.5, 1.32, e); return; }
    const nx = (at(x - 2, y) - at(x + 2, y)) / 4, ny = (at(x, y - 2) - at(x, y + 2)) / 4, nl = Math.hypot(nx, ny, 1.15);
    const L = sil[i] ? [-.5, -.72, .62] : [.62, -.62, .5], dif = clamp((nx * L[0] + ny * L[1] + 1.15 * L[2]) / nl / Math.hypot(...L));
    let sh = 0; for (let k = 1; k < 16; k++) { const q = at(x + L[0] * k * 6, y + L[1] * k * 6); sh = Math.max(sh, q - h[i] - k * 3.1); } const lit = 1 - .72 * smooth(0, 9, sh);
    const marble = (sil[i] && piece[i]) || txt[i]; let q;
    if (marble) { const v = fbm(x / 130 + 1.6 * fbm(x / 90, y / 90, 3, 8), y / 60, 5, 12), vein = smooth(.035, 0, Math.abs(v - .5)); q = piece[i] === 2 ? [.05 + .2 * vein, .5 + .25 * v + .2 * vein, .4 + .16 * v + .2 * vein] : [.97 - .16 * vein, .95 - .15 * vein, .945 - .08 * vein]; }
    else if (sil[i]) q = [.1, .035, .06];
    else { const m = fbm(x / 150, y / 70, 5, 2), gr = hash(x, y) * .1 + noise(x / 2.6, y / 2.6) * .14, bed = .05 * Math.sin(y / 24 + 5 * fbm(x / 260, y / 120, 3, 6)); q = stone.map(c => c * (.68 + .56 * m + gr + bed)); }
    const amb = .13 + .1 * (sil[i] ? 1 : 0), fall = clamp(1.12 - Math.hypot(x - 1500, (y - 480) * .8) / 1900, .22, 1), ao = nic[i] && !sil[i] ? .34 * mix(.42, 1, smooth(0, 120, dn[i])) * mix(.4, 1, smooth(0, 70, dsil[i])) : 1;
    const g3 = [near[i * 4], near[i * 4 + 1], near[i * 4 + 2]].map(v => v / 255 * smooth(.02, .2, near[i * 4 + 3] / 255)), back = smooth(16, 0, dp[i]) * (sil[i] ? .9 : 0);
    for (let j = 0; j < 3; j++) o[j] = clamp(q[j] * (amb + (sil[i] ? .86 : 1.1) * dif * lit * fall * warm[j] ** .5) * ao * (marble ? 1 : .95) + q[j] * g3[j] * (sil[i] ? (piece[i] ? .1 + back * .5 : 0) : nic[i] ? .13 : .3));
    if (txt[i]) for (let j = 0; j < 3; j++) o[j] = clamp(q[j] * (.8 + .34 * dif));
  });
  const beam = rays(glow, ax, 560, 56, 2.5);
  return layer(g => { g.drawImage(wall, 0, 0); add(g, blur(glow, 10), .3); add(g, blur(glow, 60), .2); add(g, blur(beam, 5), .42);
    const q = g.createLinearGradient(0, 0, 900, 0); q.addColorStop(0, 'rgba(26,8,26,.62)'); q.addColorStop(1, 'rgba(26,8,26,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); const w2 = layer(z => { z.drawImage(wall, 0, 0); const m = z.getImageData(0, 0, W, H); for (let i = 0; i < N; i++) m.data[i * 4 + 3] = txt[i] * 255; z.putImageData(m, 0, 0); }); g.drawImage(w2, 0, 0);
    for (let i = 0; i < 420; i++) { const x = hash(i, 1) * W, y = hash(i, 2) * H, r = 1 + 3.4 * hash(i, 3) ** 3; g.globalAlpha = .1 + .4 * hash(i, 4); g.fillStyle = '#ffd9c4'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } });
}

// Rolling dust, drawn like the painted clouds in old Indian and Persian pictures.
const dust = (g, puffs, light, shade) => { for (const [pass, grow] of [[0, 9], [1, 0]]) for (const [x, y, r] of puffs) { g.beginPath(); g.arc(x, y, r + grow, 0, 7); g.fillStyle = pass ? light : '#130c1f'; g.fill(); }
  for (const [x, y, r] of puffs) { g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.fillStyle = shade; g.beginPath(); g.arc(x - r * .12, y - r * .2, r * 1.02, 0, 7); g.rect(x + r * 2, y - r * 2, -r * 4, r * 5); g.fill('evenodd'); g.restore(); if (r < 44) continue; g.strokeStyle = '#130c1f'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); for (let k = 0; k < 15; k++) { const a = -2.9 + k * .22, q = r * (.62 - .024 * k); g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } g.stroke(); } };

// Delhi: a scholar opens a book, and the Ghazi Raiders ride out of it.
const limb = pts => { const sd = sides(spline(pts)); return D([...sd.map(s => s[0]), ...sd.map(s => s[1]).reverse()]) + 'Z'; };
const io = (w = 7) => `stroke="${E.line}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`, ln = (d, w = 5, c = E.line) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const raider = (horse, shade, mane, robe, robe2, pose) => {
  const F = pose ? [[[132, 160, 46], [84, 176, 30], [44, 160, 20], [16, 186, 15], [2, 204, 17]], [[150, 168, 42], [104, 204, 28], [82, 240, 18], [112, 262, 15], [128, 262, 17]]] : [[[132, 162, 46], [88, 196, 30], [50, 214, 20], [18, 236, 15], [2, 250, 17]], [[150, 166, 42], [98, 182, 28], [66, 206, 18], [88, 236, 15], [104, 242, 17]]];
  const B = pose ? [[[306, 140, 66], [340, 184, 38], [386, 204, 22], [404, 240, 16], [424, 256, 18]], [[286, 150, 58], [300, 200, 34], [342, 226, 20], [350, 262, 15], [366, 276, 18]]] : [[[306, 140, 66], [326, 190, 38], [370, 220, 22], [376, 256, 16], [392, 272, 18]], [[286, 150, 58], [282, 200, 34], [312, 238, 20], [296, 266, 15], [284, 274, 18]]];
  const hoof = p => { const [x, y] = p[4], [u, v] = p[3], a = Math.atan2(y - v, x - u) * 180 / Math.PI; return `<path transform="translate(${x} ${y}) rotate(${a})" fill="${E.line}" d="M-8-9L10-13V13L-8 9Z"/>`; }, leg = (p, c) => `<path fill="${c}" ${io()} d="${limb(p)}"/>${hoof(p)}`;
  return `<g><path fill="${mane}" ${io()} d="M318 104C352 78 392 96 440 78C424 106 440 122 462 126C420 150 372 142 334 138Z"/>${leg(F[1], shade)}${leg(B[1], shade)}
  <path fill="${robe2}" ${io()} d="M196 34C238 22 262 48 300 34C330 24 350 34 372 22C362 52 372 66 388 78C346 96 300 84 262 104L206 96Z"/>
  ${leg(B[0], horse)}${leg(F[0], horse)}
  <path fill="${horse}" ${io()} d="M112 152C104 128 112 104 104 84C94 92 80 94 68 92C56 102 42 112 30 110C16 110 8 98 14 86C26 66 40 46 58 34L62 14L78 26C108 26 140 56 164 86C200 100 250 88 292 88C326 90 342 112 336 144C326 172 300 178 270 176C230 190 190 196 156 190C132 184 118 172 112 152Z"/>
  <path fill="${shade}" d="M118 160C150 178 240 172 268 160C300 168 326 150 332 130C336 160 318 176 270 173C230 187 190 193 156 187C138 182 124 174 118 160ZM104 84C116 100 112 124 118 146C124 120 122 100 112 78Z"/>
  <path fill="${mane}" ${io(5)} d="M70 16C102 8 146 40 172 84C158 84 150 78 144 82C142 72 130 70 124 72C122 60 110 56 104 58C102 46 92 42 84 42C84 32 78 24 70 16Z"/>
  <circle cx="58" cy="56" r="5.500" fill="${E.line}"/>${ln('M20 92q8 4 12 0', 4)}${ln('M36 74L66 88M66 88C70 70 72 50 68 30M40 82C90 118 140 110 172 92', 5, E.crim)}
  <path fill="${E.crim}" ${io()} d="M168 88C200 100 246 92 268 88L276 140L254 152L236 138L216 154L196 140L176 150Z"/>${ln('M178 134L196 124L216 138L236 122L254 136L270 128', 5, E.bone)}
  <path fill="${robe}" ${io()} d="M186 92C160 104 142 128 140 150L166 158C176 140 204 130 226 112L240 80Z"/><path fill="${E.line}" d="M140 148L168 156L160 188L128 190C126 182 134 178 140 176Z"/>
  ${ln('M196 40C232 34 246 8 244-20', 32)}${ln('M196 40C232 34 246 8 244-20', 20, robe)}
  <path fill="${E.steel}" ${io()} d="M250-36C214-62 190-108 122-118C160-74 196-44 238-26Z"/>${ln('M226-18L262-34', 9)}<circle cx="246" cy="-22" r="11" fill="${E.skin}" ${io(5)}/>
  <path fill="${robe}" ${io()} d="M160 26C176 8 214 10 224 34C236 60 240 84 236 104C212 114 188 106 176 96C166 74 156 48 160 26Z"/>${ln('M176 78C196 90 220 90 238 82', 11, E.line)}${ln('M182 24C186 44 184 60 178 76', 7, robe2)}
  <path fill="${E.skin}" ${io(6)} d="M150-14L184-16C190 4 186 22 170 26C156 24 144 14 142 2Z"/><path fill="${E.line}" d="M144 4C156 8 170 4 184-4C190 16 182 32 162 38C148 30 142 16 144 4Z"/><path d="M147-8l12 4" stroke="#fff" stroke-width="5"/>
  <path fill="${E.steel}" ${io(6)} d="M142-16C144-44 158-52 168-78C178-54 194-46 194-18Z"/><path fill="${robe2}" ${io(6)} d="M136-8C134-26 150-30 168-30S202-30 200-10C184-18 156-18 136-8Z"/>
  <circle cx="142" cy="64" r="34" fill="${robe2}" ${io()}/><circle cx="142" cy="64" r="20" fill="none" stroke="${E.bone}" stroke-width="6"/><circle cx="142" cy="64" r="7" fill="${E.bone}"/></g>`; };
const scholar = () => { const G = '#118163', GD = '#0a5a49', GL = '#25ab82', W1 = '#fdf1e4', W2 = '#e6bdb0', W3 = '#c98f8c', SK = '#9a5a3e', SD = '#6f3a30';
  const wrap = [[-196, -120, 196, -150, 74], [-210, -168, 206, -186, 78], [-196, -216, 190, -226, 72], [-160, -258, 156, -262, 60]];
  return `<path fill="${G}" ${io(9)} d="M-96 130C-200 170-330 200-384 330C-420 440-430 520-436 640H436C430 520 420 440 384 330C330 200 200 170 96 130Z"/><path fill="${GD}" d="M60 150C190 180 310 210 366 330C400 440 410 520 416 640H250C260 470 210 300 60 150Z"/>
  ${ln('M-300 300C-320 380-326 450-320 520M-236 250C-262 340-262 420-250 500M300 300C320 380 326 450 320 520M236 250C262 340 262 420 250 500', 7, GD)}
  <path fill="${E.line}" d="M-150 152L-110 136C-80 260-50 360-30 470H-86C-100 360-120 250-150 152ZM150 152L110 136C80 260 50 360 30 470H86C100 360 120 250 150 152Z"/>
  <path fill="${W2}" ${io(8)} d="M176-120C230-60 236 40 210 150C200 196 220 230 236 260C200 262 166 236 160 196C168 100 160 0 136-80Z"/>${ln('M196-60C212 10 204 90 190 160M186 190q4 26 18 44', 5, W3)}
  <path fill="${SK}" ${io(9)} d="M-132-110H132C150-20 140 80 92 140H-92C-140 80-150-20-132-110Z"/><path fill="${SD}" d="M40-110H128C146-20 136 80 88 136H20C70 70 80-20 40-110Z"/>
  <path fill="${W1}" ${io(9)} d="M-140 6C-128 40-110 56-84 56C-60 44-30 38 0 50C30 38 60 44 84 56C110 56 128 40 140 6C162 110 140 210 92 290C64 336 30 372-6 410C-20 366-56 330-88 286C-138 210-162 110-140 6Z"/><path fill="${W2}" d="M136 30C154 120 134 204 88 284C60 330 28 364-2 398C-4 340 40 280 60 210C76 150 80 100 84 60C108 58 126 48 136 30Z"/>
  ${ln('M-96 96C-92 170-70 240-40 296M-52 110C-46 180-34 240-14 320M54 112C50 180 38 240 18 306M98 96C94 160 82 210 62 250', 6, W3)}
  <path fill="${W1}" ${io(7)} d="M0 58C-26 30-72 36-112 78C-76 92-30 92 0 74C30 92 76 92 112 78C72 36 26 30 0 58Z"/><path fill="${SD}" d="M-26 86C-8 96 16 96 34 82C26 108-14 112-26 86Z"/>
  <path fill="${SK}" ${io(7)} d="M-22-52C-26-10-44 16-40 36C-26 52 20 52 36 36C40 14 24-10 20-52"/><path fill="${SD}" d="M10-52C14-10 30 14 32 34C24 44 8 46 0 44C14 24 6-10-2-52Z"/>
  ${[[-76, 0], [76, 1]].map(([x, d]) => `<path fill="#fff" ${io(7)} d="M${x - 42}-28C${x - 20}-56 ${x + 22}-56 ${x + 42}-26C${x + 18}-8 ${x - 20}-8 ${x - 42}-28Z"/><circle cx="${x - 14}" cy="-31" r="17" fill="${GD}"/><circle cx="${x - 16}" cy="-31" r="9" fill="${E.line}"/><circle cx="${x - 21}" cy="-37" r="4" fill="#fff"/><path d="M${x - 44}-28C${x - 20}-58 ${x + 22}-58 ${x + 44}-26" fill="none" ${io(10)}/>${ln(`M${x - 26} 2Q${x} 12 ${x + 26} 2`, 5, SD)}`).join('')}
  <path fill="${W1}" ${io(6)} d="M-24-64C-52-86-96-84-132-58C-124-90-60-116-20-86Z"/><path fill="${W1}" ${io(6)} d="M24-78C50-116 102-122 134-88C104-100 60-92 30-62Z"/>
  <path fill="${E.crim}" ${io(8)} d="M-60-262C-40-330 40-330 60-262Z"/>${wrap.map(([x0, y0, x1, y1, h], i) => `<path fill="${W1}" ${io(8)} d="M${x0} ${y0}C${x0 - 26} ${y0 - h * .7} ${x0 + 40} ${y0 - h} ${x0 + 90} ${y0 - h * .8}C-20 ${y0 - h * .3} 60 ${y1 - h * .5} ${x1 - 50} ${y1 - h * .7}C${x1 + 24} ${y1 - h * .8} ${x1 + 26} ${y1 - h * .1} ${x1} ${y1 + 10}C${x1 - 90} ${y1 + 50} ${x0 + 110} ${y0 + 46} ${x0} ${y0}Z"/><path fill="${W2}" d="M${x1 - 50} ${y1 - h * .55}C${x1 + 14} ${y1 - h * .66} ${x1 + 18} ${y1 - h * .1} ${x1 - 4} ${y1 + 6}C${x1 - 60} ${y1 + 30} ${x1 - 130} ${y1 + 34} ${x1 - 200} ${y1 + 34}C${x1 - 100} ${y1 + 10} ${x1 - 70} ${y1 - 20} ${x1 - 50} ${y1 - h * .55}Z"/>${ln(`M${x0 + 40} ${y0 - 14}C${x0 + 130} ${y0 + 14} ${x0 + 200} ${y0 + 12} ${x0 + 260} ${y0 + 6}`, 5, W3)}`).join('')}
  <path fill="${E.crim}" ${io(9)} d="M-452 398C-300 340-120 350 0 402C120 350 300 340 452 398L500 590C320 540 130 548 0 600C-130 548-320 540-500 590Z"/>
  <path fill="${W1}" ${io(8)} d="M-432 380C-290 322-120 330 0 386C120 330 290 322 432 380L474 558C310 510 126 518 0 572C-126 518-310 510-474 558Z"/><path fill="${W2}" d="M4 390C60 366 110 356 160 352C100 400 60 470 40 552L4 568ZM-4 390C-30 376-60 366-90 362C-60 400-40 470-30 552L-4 568Z"/>${ln('M0 386V572', 7)}
  ${[0, 1, 2, 3, 4, 5].map(i => ln(`M${196 + i * 3} ${376 + i * 25}C${270 + i * 3} ${368 + i * 25} ${350 + i * 4} ${380 + i * 25} ${408 + i * 6} ${394 + i * 25}`, 6, i % 2 ? E.crim : '#4a2a44')).join('')}<g transform="translate(120 456) skewX(-6) scale(1 .72)"><circle r="62" fill="none" stroke="${G}" stroke-width="8"/><path fill="${E.crim}" d="${D(star(0, 0, 44, 8, .62))}Z"/><circle r="12" fill="${W1}"/></g>
  ${[-1, 1].map(k => `<g transform="translate(${k * 452} 474) scale(${k} 1)"><path fill="${G}" ${io(9)} d="M-30-128C40-124 88-70 88 0C86 62 62 106 26 134L4 76C20 34 14-36-46-76Z"/><path fill="${W1}" ${io(7)} d="M-48-78L-30-122L30-10L26 82L2 96C14 30 8-30-48-78Z"/><path fill="${SK}" ${io(7)} d="M14-26C-10-40-44-40-74-22C-92-10-88 12-66 12C-48 12-30 8-14 14C-6 34 0 50 12 62C20 34 22 0 14-26Z"/><path fill="${W2}" d="M-78-18C-84-8-80 4-68 5C-60 0-60-14-66-22Z"/></g>`).join("")}`; };
async function scene() {
  const wall = await wallScene(), sky = await svg('<g transform="translate(3010 640) scale(-1.33 1.33)">' + city() + '</g>'), man = await svg('<g transform="translate(1700 352)">' + scholar() + '</g>');
  const P = E.line, looks = [['#fdf1e4', '#e2b9ad', E.crim, '#118163', '#25ab82', 0], ['#3c3358', '#241d3a', '#fdf1e4', '#fdf1e4', '#118163', 1], ['#d9d3e2', '#a59cbd', '#3c3358', E.crim, '#fdf1e4', 0], ['#fdf1e4', '#e2b9ad', '#3c3358', '#118163', '#fdf1e4', 1]];
  const kits = await Promise.all(looks.map(a => svg('<g transform="translate(60 260) scale(2)">' + raider(...a) + '</g>'))), ride = (g, k, x, y, z, r = 0) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(z / 2, z / 2); g.drawImage(kits[k], -60, -260 - 560); g.restore(); };
  const niche = layer(g => { g.drawImage(sky, 0, 0); const m = g.getImageData(0, 0, W, H); for (let i = 0; i < N; i++) if (!nicheMask[i]) m.data[i * 4 + 3] = 0; g.putImageData(m, 0, 0); });
  const trail = [[1452, 806, 40], [1396, 838, 58], [1318, 868, 74], [1228, 906, 88], [1120, 934, 104], [1010, 960, 96]], back = [[1500, 772, 24], [1360, 792, 40], [1264, 826, 54], [1140, 868, 66], [1030, 900, 70]];
  const low = []; for (let x = -40; x < 1120; x += 74) low.push([x, 968 + 10 * hash(x, 1), 46 + 34 * hash(x, 2)]);
  const pic = layer(g => { g.drawImage(niche, 0, 0); g.drawImage(man, 0, 0); dust(g, back, '#d98a80', '#b9645f'); dust(g, trail, '#f6cdb8', '#d98a80');
    ride(g, 1, 1420, 778, .26, .3); ride(g, 3, 1238, 838, .44, .26); ride(g, 2, 982, 906, .62, .1); ride(g, 0, 690, 930, .7); ride(g, 1, 372, 926, .72); ride(g, 3, 60, 932, .74); ride(g, 2, -230, 930, .74); dust(g, low, '#fde6d6', '#efb7a2'); });
  const shadow = layer(g => { g.filter = 'blur(16px)'; g.drawImage(pic, 20, 28); g.filter = 'none'; g.globalCompositeOperation = 'source-in'; g.fillStyle = '#1b0714'; g.fillRect(0, 0, W, H); });
  const Q = px(pic), painted = paint((x, y, i, o) => { o[3] = Q[i * 4 + 3] / 255; const k = 1 - .16 * (fbm(x / 70, y / 70, 4, 5) - .5) - .1 * (noise(x / 3, y / 3) * .5 + hash(x, y) * .5 - .5); for (let j = 0; j < 3; j++) o[j] = clamp(Q[i * 4 + j] / 255 * k); });
  return layer(g => { g.drawImage(wall, 0, 0); g.globalAlpha = .5; g.drawImage(shadow, 0, 0); g.globalAlpha = 1; g.drawImage(painted, 0, 0); });
}