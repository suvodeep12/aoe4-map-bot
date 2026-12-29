// Scout's avatar: a steel helmet at night. The moon is only there as a reflection, and so is what Scout sees: a rider bringing home the sheep.
// The pattern in the steel is a map: the contour lines of hills.
Object.assign(E, { line: '#05060a' });
async function scene() {
  const S = 1.86, X = 1024, Y = 1020, at = body => svg(`<g transform="translate(${X} ${Y}) scale(${S})">${body}</g>`), mask = async d => { const p = px(layer(await at(`<path fill="#fff" d="${d}"/>`).then(i => g => g.drawImage(i, 0, 0)))), a = new Float32Array(N); for (let i = 0; i < N; i++) a[i] = p[i * 4 + 3] / 255; return a; };
  const outer = await mask('M0-440C-64-424-262-330-286-96C-298 40-282 160-256 250C-246 310-262 360-312 418C-226 452-130 456-40 440L0 446L40 440C130 456 226 452 312 418C262 360 246 310 256 250C282 160 298 40 286-96C262-330 64-424 0-440Z');
  const open = await mask('M-232-40C-164-40-84-22-34 14L-19 112Q0 128 19 112L34 14C84-22 164-40 232-40C212 24 142 58 64 60L46 104L60 480H-60L-46 104L-64 60C-142 58-212 24-232-40Z');
  const brow = await mask('M-330-128Q0-196 330-128V-84Q0-152-330-84Z'), hard = (a, v = 1) => Uint8Array.from(a, k => (k > .5 ? v : 1 - v));
  const dO = edt(hard(outer)), dI = edt(hard(open, 0)), dB = edt(hard(brow)), dA = edt(hard(brow, 0));
  // The form: every row is an arc as wide as the helmet there, with a keel down the middle.
  const half = new Float32Array(H); for (let y = 0; y < H; y++) { let n = 0; for (let x = 0; x < W; x++) n += outer[y * W + x]; half[y] = n / 2; }
  const wide = half.map((_, y) => { let s = 0, n = 0; for (let k = -26; k <= 26; k++) if (half[y + k] > 0) { s += half[y + k]; n++; } return n ? s / n : 0; });
  const foot = Math.round(Y + 404 * S); for (let y = foot; y < H; y++) wide[y] = wide[foot];
  let h = new Float32Array(N);
  for (let y = 0; y < H; y++) { const w = wide[y] + 9 * S, v = (y - Y) / S; if (!half[y]) continue; for (let x = 0; x < W; x++) { const i = y * W + x; if (!outer[i]) continue; const t = Math.min(.995, Math.abs(x - X) / w), keel = v < -120 ? .34 : .34 * smooth(60, -120, v);
    h[i] = w * .92 * Math.sqrt(1 - t * t) * (1 - keel * t * (1 - t)) + 16 * S * smooth(0, 9 * S, dB[i]) * (brow[i] > .5) - 5 * S * Math.exp(-dA[i] / (5 * S)) * (brow[i] <= .5);
    const r = dI[i] / (25 * S); if (r < 1 && open[i] < .5) h[i] += 19 * S * Math.sin(r * Math.PI) ** .8; const e = dO[i] / (13 * S); if (e < 1 && v > 60) h[i] += 9 * S * Math.sin(e * Math.PI); } }
  for (let k = -4; k <= 4; k++) { const u = k * 62, cx = Math.round(X + u * S), cy = Math.round(Y + (-140 + 34 * (u / 330) ** 2 * 1.9) * S), R = 12 * S; for (let y = -24; y <= 24; y++) for (let x = -24; x <= 24; x++) { const q = Math.hypot(x, y); if (q < R) h[(cy + y) * W + cx + x] += 13 * S * Math.sqrt(1 - (q / R) ** 2); else if (q < R + 5) h[(cy + y) * W + cx + x] -= 5; } }
  // A sword once landed across the left cheek.
  const cut = (x0, y0, x1, y1, w, deep) => { const L = Math.hypot(x1 - x0, y1 - y0); for (let y = Math.min(y0, y1) - 6; y < Math.max(y0, y1) + 6; y++) for (let x = Math.min(x0, x1) - 6; x < Math.max(x0, x1) + 6; x++) { const t = ((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / L / L; if (t < 0 || t > 1) continue; const q = Math.abs((x - x0) * (y1 - y0) - (y - y0) * (x1 - x0)) / L, ww = w * Math.sin(t * Math.PI) ** .6; if (q < ww) h[(Math.round(Y + y * S)) * W + Math.round(X + x * S)] -= deep * S * (1 - q / ww); } }; cut(-262, 196, -128, 300, 5, 7); cut(-236, 172, -150, 238, 3, 5);
  for (let pass = 0; pass < 2; pass++) for (const step of [1, W]) { const t = h.slice(); for (let i = 3 * W; i < N - 3 * W; i++) { if (!outer[i]) continue; let s = 0, n = 0; for (let k = -3; k <= 3; k++) if (outer[i + k * step] > .5) { s += h[i + k * step]; n++; } if (n) t[i] = s / n; } h = t; }
  const hills = new Float32Array(N); for (let i = 0; i < N; i++) if (outer[i]) { const x = i % W, y = i / W | 0; hills[i] = fbm(x / 330 + 3, y / 330 + 8, 3, 21) * 26; }
  // --- what the steel sees ---
  const wool = '#e9ecf4', night = '#06070c', sheep = (x, y, s, a = 0) => put(x, y, s, `${ln('M-30 0V-30M-10 4V-30M22 4V-30M40-2V-30', 11, night)}${flat(wool, 'M-52-40C-70-66-44-92-26-84C-14-104 18-104 28-86C52-94 70-66 56-46C60-24 34-14 20-24C6-10-20-12-28-24C-44-18-58-28-52-40Z')}${flat(night, 'M-50-70C-78-78-88-52-80-38C-66-30-50-40-46-52Z')}`, `rotate(${a})`);
  const rider = `${gallop(night, night, night, 0)}${flat(night, 'M176 108C166 60 176 24 200 14C232 10 246 40 250 74C300 60 330 84 384 60C366 96 372 116 400 132C340 150 270 140 232 116Z')}${dot(196, -6, 25, night)}${flat(night, 'M170-6C166-40 190-48 216-40C236-32 238-6 226 16Z')}${ln('M196 44L142 40', 20, night)}${ln('M150 96L104-116', 9, night)}${flat(night, 'M106-112C140-128 160-96 204-110C190-92 192-82 206-66C170-58 150-84 116-72Z')}`;
  const ridge = 'M-330-168C-250-206-170-214-92-212C-30-210 20-190 80-190C150-190 210-196 330-150V-60H-330Z', far = 'M-330-214C-262-262-226-232-190-250C-130-226-80-236-20-222C40-262 92-240 130-222C180-248 250-214 330-190V-60H-330Z';
  const moon = await at(dot(-92, -284, 72, '#fff')), seen = await at(`<g opacity=".55">${flat('#2a2d3a', far)}</g>${flat('#0b0c12', ridge)}${ln('M-330-168C-250-206-170-214-92-212C-30-210 20-190 80-190C150-190 210-196 330-150', 2.5, '#aeb4c6')}${put(-162, -302, .315, rider)}${sheep(26, -192, .36, 4)}${sheep(78, -190, .4, 0)}${sheep(134, -191, .38, 0)}${sheep(188, -186, .42, 6)}${sheep(240, -176, .38, 14)}`);
  const M = px(layer(g => g.drawImage(moon, 0, 0))), V = px(layer(g => g.drawImage(seen, 0, 0))), halo = px(blur(layer(g => g.drawImage(moon, 0, 0)), 70));
  const L = [[-.72, -.52, .5, [.9, .93, 1], 1.25], [.97, .02, .16, [.72, .72, .86], .62], [-.98, .1, .1, [.86, .9, 1], .5], [0, -.9, .5, [.9, .92, 1], .3]];
  const steel = paint((x, y, i, o) => {
    if (!outer[i]) { o[3] = 0; return; }
    const v = (y - Y) / S, u = (x - X) / S, nx = clamp((h[i - 2] - h[i + 2]) / 4, -6, 6), ny = clamp((h[i - 2 * W] - h[i + 2 * W]) / 4, -6, 6), dent = .1 * (fbm(x / 46, y / 46, 3, 8) - .5), gx = nx + .05 * (noise(x / 3, y / 90, 3) - .5) + dent, gy = ny + .1 * (fbm(x / 46, y / 46, 3, 18) - .5), nl = Math.hypot(gx, gy, 1);
    const f = hills[i], sl = Math.hypot(hills[i + 1] - hills[i - 1], (hills[i + W] ?? f) - (hills[i - W] ?? f)) / 2 + 1e-4, q = Math.abs(f - Math.round(f)) / sl, thick = Math.round(f) % 5 ? 1.5 : 2.7, line = 1 - smooth(thick - .8, thick + 1.2, q), sky = v < -128 - 34 * (1 - (u / 330) ** 2) && brow[i] < .5 ? 1 : 0;
    const grain = .88 + .2 * noise(x / 2.4, y / 130, 5) + .16 * (fbm(x / 80, y / 80, 4, 9) - .5); for (let j = 0; j < 3; j++) o[j] = .016 + .004 * j;
    for (const [a, b, c, col, pow] of L) { const l = Math.hypot(a, b, c), dif = clamp((gx * a + gy * b + c) / nl / l), hx = a / l, hy = b / l, hz = c / l + 1, sp = clamp((gx * hx + gy * hy + hz) / nl / Math.hypot(hx, hy, hz)); const k = (dif ** 1.9 * .6 + sp ** 34 * .75) * pow * grain; for (let j = 0; j < 3; j++) o[j] += k * col[j]; }
    const etch = 1 - line * .5 * (1 - sky) * (brow[i] > .5 ? 0 : 1) * smooth(26 * S, 34 * S, dI[i]); const land = 150 + 60 * Math.cos(u / 90) + 26 * (fbm(u / 60 + 9, v / 90, 3, 14) - .5) + 60 * Math.abs(u) / 300, dusk = mix(1, .2, smooth(land - 16, land + 50, v)) + .5 * smooth(330, 430, v), side = u > 0 ? .62 : 1; for (let j = 0; j < 3; j++) o[j] *= etch * (sky ? 1 : dusk * side);
    if (sky) { const m = M[i * 4 + 3] / 255, hl = halo[i * 4 + 3] / 255, a = V[i * 4 + 3] / 255, rim = smooth(0, 26, dO[i]) * smooth(0, 9, dA[i]), crater = .84 + .3 * (fbm(x / 34, y / 34, 4, 12) - .35); for (let j = 0; j < 3; j++) { let c = o[j] * .3 * (u > 0 ? 1.3 : 1) + hl * .4 * [.86, .92, 1][j]; c = mix(c, clamp(crater * [.97, .985, 1][j] + .08), m); c = mix(c, V[i * 4 + j] / 255 * (.75 + .5 * o[j]), a * .96); o[j] = mix(o[j] * .6, c, rim); } }
    const shade = mix(.45, 1, smooth(0, 7 * S, Math.min(dO[i], dI[i]))); for (let j = 0; j < 3; j++) o[j] = clamp(1.02 * (1 - Math.exp(-1.5 * o[j] * shade)) * 1.12);
    o[3] = outer[i] * (1 - open[i]);
  });
  const dark = layer(g => { const im = g.createImageData(W, H); for (let i = 0; i < N; i++) { im.data[i * 4] = 5; im.data[i * 4 + 1] = 6; im.data[i * 4 + 2] = 9; im.data[i * 4 + 3] = 255 * outer[i]; } g.putImageData(im, 0, 0); });
  // Two eyes in the dark, each a half moon.
  const eye = await at([-1, 1].map(m => `<path transform="translate(${m * 132 - 8} 6) scale(${m} 1) rotate(-17)" fill="#eef2fb" d="M-44-8C-16-14 20-12 46-2C38 20 18 30-4 28C-24 26-38 12-44-8Z"/><g transform="translate(${m * 132 - 8} 6)" fill="#b9c0d2">${[[-14, 4, 6], [6, 14, 4.500], [16, 1, 3.500], [-2, -4, 3]].map(([x, y, r]) => dot(x, y, r, "#b9c0d2")).join("")}</g>`).join('')), eyes = layer(g => g.drawImage(eye, 0, 0));
  return layer(g => {
    sky(g, [[0, '#0b0d15'], [.55, '#12141f'], [1, '#07080d']]); glowAt(g, 380, 760, 1100, 'rgba(120,130,165,.34)'); glowAt(g, 1760, 1300, 700, 'rgba(110,108,140,.16)');
    for (let k = 0; k < 90; k++) { g.fillStyle = `rgba(225,231,245,${.25 + .6 * hash(k, 4)})`; g.beginPath(); g.arc(hash(k, 1) * W, hash(k, 2) * 1300, 1.5 + 3.5 * hash(k, 3) ** 4, 0, 7); g.fill(); }
    g.drawImage(blur(dark, 34), 0, 26); g.drawImage(dark, 0, 0); add(g, blur(eyes, 26), .9); add(g, blur(eyes, 8), .7); g.drawImage(eyes, 0, 0);
    g.drawImage(steel, 0, 0); add(g, blur(steel, 30), .16);
  });
}
