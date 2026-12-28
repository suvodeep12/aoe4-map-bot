// Golden Horde: a tile mosaic of a winter raid. White and red, like their flag in the game.
async function scene() {
  const P = ['#3a0a12', '#6b0f1b', '#a5161f', '#d4352a', '#f0765a', '#f4efe6', '#c3cfdb', '#7d8fa3', '#46566a', '#14090e', '#ffffff', '#e2e8ee'];
  const [OX, MAR, CRI, VER, COR, BONE, ICE, SLATE, STEEL, INK, WHITE, SNOW] = P, hx = 1700, sx = 1700, sy = 420;
  const hel = await helmet('horde2', hx, 176, 1.62);
  const rider = (g, x, y, s, dir, pen) => { g.save(); g.translate(x, y); g.scale(s * dir, s); g.fillStyle = g.strokeStyle = INK; g.lineCap = g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-28, -40); g.bezierCurveTo(-14, -50, 10, -46, 20, -48); g.bezierCurveTo(26, -58, 32, -68, 40, -70); g.lineTo(43, -76); g.lineTo(46, -69); g.bezierCurveTo(52, -64, 58, -58, 61, -52); g.lineTo(56, -47); g.lineTo(44, -54); g.bezierCurveTo(38, -46, 34, -34, 26, -28); g.bezierCurveTo(8, -20, -14, -24, -24, -22); g.bezierCurveTo(-32, -26, -34, -34, -28, -40); g.fill();
    const leg = (w, ...p) => { g.lineWidth = w; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); }; leg(7, [20, -30], [40, -24], [48, -8]); leg(6, [16, -28], [28, -12], [20, -2]); leg(8, [-22, -30], [-36, -18], [-50, -14]); leg(6, [-18, -26], [-20, -10], [-34, -1]);
    g.lineWidth = 8; g.beginPath(); g.moveTo(-28, -38); g.quadraticCurveTo(-46, -44, -56, -26); g.stroke(); g.beginPath(); g.ellipse(-2, -62, 9, 17, .12, 0, 7); g.fill(); leg(7, [0, -66], [16, -58]); leg(7, [-2, -48], [8, -30]); g.beginPath(); g.arc(2, -84, 7.500, 0, 7); g.fill(); g.beginPath(); g.moveTo(-7, -87); g.lineTo(11, -87); g.lineTo(3, -106); g.fill();
    leg(3.600, [6, -30], [22, -150]); g.fillStyle = pen; g.beginPath(); g.moveTo(21, -148); g.lineTo(-16, -140); g.lineTo(-4, -130); g.lineTo(-20, -120); g.lineTo(18, -122); g.fill(); g.restore(); };
  const flag = (g, x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = INK; g.fillRect(-13, -36, 20, 900); const shape = k => { g.beginPath(); g.moveTo(0, -k); g.bezierCurveTo(80, -34 - k, 160, 34 - k, 262 + k * 2, -12 - k); g.lineTo(214 + k, 74); g.lineTo(262 + k * 2, 158 + k); g.bezierCurveTo(160, 196 + k, 80, 130 + k, 0, 166 + k); g.closePath(); }; shape(9); g.fill(); shape(0); g.fillStyle = BONE; g.fill();
    g.strokeStyle = CRI; g.lineWidth = 15; g.lineCap = 'round'; g.beginPath(); g.moveTo(106, 44); g.lineTo(106, 112); g.stroke(); g.beginPath(); g.arc(80, 108, 27, .1, Math.PI * 1.05); g.stroke(); g.beginPath(); g.moveTo(106, 80); g.quadraticCurveTo(150, 70, 152, 124); g.stroke(); g.beginPath(); g.fillStyle = CRI; g.moveTo(106, 20); g.lineTo(124, 46); g.lineTo(88, 46); g.fill();
    g.fillStyle = VER; g.beginPath(); g.arc(-3, -46, 17, 0, 7); g.fill(); g.restore(); };
  const flat = layer(g => {
    g.fillStyle = OX; g.fillRect(0, 0, W, H); for (const [q, c] of [[1290, MAR], [900, CRI], [640, VER], [470, COR], [372, BONE]]) { g.fillStyle = c; g.beginPath(); g.arc(sx, sy, q, 0, 7); g.fill(); }
    flag(g, 1106, 230, .92); flag(g, 2186, 190, .92);
    const hill = (c, f) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, f(x)); g.lineTo(W, H); g.fill(); };
    const far = x => 800 + 30 * Math.sin(x / 330 + .6) + 12 * Math.sin(x / 120), mid = x => 866 + 26 * Math.sin(x / 260 + 2.4), near = x => 916 + 20 * Math.sin(x / 300 + 4.4);
    hill(CRI, x => far(x) - 96 - 34 * Math.sin(x / 210 + 1) - 16 * Math.sin(x / 83)); hill(SLATE, x => far(x) - 9); hill(ICE, far);
    [[150, .74], [290, .7], [440, .76], [600, .7], [770, .76], [930, .72], [2110, .76], [2320, .72]].forEach(([x, s], i) => rider(g, x, far(x) + 6, s, x > hx ? -1 : 1, BONE));
    g.drawImage(hel, 0, 0); hill(SLATE, x => mid(x) - 8); hill(SNOW, mid); [[1130, 1.12], [2230, 1.16]].forEach(([x, s]) => rider(g, x, mid(x) + 10, s, x > hx ? -1 : 1, VER)); hill(ICE, x => near(x) - 8); hill(BONE, near);
  });
  const sil = px(layer(g => g.drawImage(hel, 0, 0))), r = regions(flat, P);
  const txt = px(layer(g => { g.fillStyle = '#fff'; title(g, ['Golden', 'Horde'], 104, 440, 226, 250, 800); })), TT = new Uint8Array(N); for (let i = 0; i < N; i++) if (txt[i * 4 + 3] > 128) r[i] = 10; else TT[i] = 1; const td = edt(TT);
  const d = edt(inside(r)), cols = P.map(rgb);
  const base = paint((x, y, i, o) => {
    const k = r[i], hm = sil[i * 4 + 3] > 128 && y < 850; let c, ex = 1, ey = 0;
    if (k === 10) c = { edge: 99, du: 0, dv: 0, id: .5 };
    else if (k === 9) c = { edge: 99, du: 0, dv: 0, id: .4 };
    else if (hm) { const u = x - hx, v = y + u * u / 900; c = tile(u + 4 * noise(x / 30, y / 30), v, 30, 27, k); }
    else if (k <= 4 || (k === 5 && Math.hypot(x - sx, y - sy) < 374)) { const R = Math.hypot(x - sx, y - sy) + 5 * noise(x / 60, y / 60, 3), a = Math.atan2(y - sy, x - sx), j = Math.floor(R / 36), n = Math.max(6, Math.round((j + .5) * 36 * 2 * Math.PI / 42)); c = tile((a / (2 * Math.PI) + .5) * n * 42, R, 42, 36, 1); ex = -Math.sin(a); ey = Math.cos(a); }
    else c = tile(x + 5 * noise(x / 40, y / 40), y - (y > 770 ? 26 * Math.sin(x / 290 + 1.500) : 18 * Math.sin(x / 90)), 40, 30, k);
    const m = Math.min(d[i] - .5, c.edge); if (m < 1.700 || (k !== 10 && td[i] < 5)) { const q = .045 + .05 * noise(x / 3, y / 3); o[0] = q * 1.2; o[1] = q * .8; o[2] = q * .85; return; }
    const id = c.id, bev = 1 - smooth(1.500, 9, m), a = c.du * 2 * bev, b = c.dv * 2 * bev, nx = (id - .5) * .5 + (a * ex - b * ey) * .8 + (noise(x / 40, y / 40, 2) - .5) * .2, ny = (hash(id * 9999, 3) - .5) * .5 + (a * ey + b * ex) * .8 + (noise(x / 40, y / 40, 7) - .5) * .2;
    const lx = (1300 - x) / 1500, ly = (-300 - y) / 1100, dif = clamp((nx * lx + ny * ly + .8) / Math.hypot(lx, ly, .8) / Math.hypot(nx, ny, 1)), hz = Math.hypot(lx, ly, .8) + .8, sp = clamp((nx * lx + ny * ly + hz) / Math.hypot(lx, ly, hz) / Math.hypot(nx, ny, 1)), spec = sp ** 260 * .6 + sp ** 40 * .07;
    const lum = (.4 + .84 * dif) * (.8 + .36 * id) * (.92 + .14 * noise(x / 90, y / 90, 4)) * (1 - .3 * bev) * clamp(1.12 - Math.hypot(x - 1600, (y - 440) * 1.1) / 4200, .6, 1.1), q = cols[k];
    for (let j = 0; j < 3; j++) o[j] = k === 10 ? clamp(1 - .12 * bev) : clamp(q[j] * lum * (1 + (j ? -.05 : .05) * (id - .5) * 2) + spec * (k > 4 ? .5 : 1));
  });
  return layer(g => { g.drawImage(base, 0, 0); add(g, blur(base, 30), .16); for (let i = 0; i < 520; i++) { const x = hash(i, 1) * W, y = hash(i, 2) * H, q = 1.500 + 5 * hash(i, 3) ** 4; g.globalAlpha = .25 + .6 * hash(i, 4); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y, q * 1.300, q, .5, 0, 7); g.fill(); } });
}
