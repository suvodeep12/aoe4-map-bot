// Scout in the dark: a steel helmet, with blue light from the left and red from the right.
async function scene() {
  const X = 1200, Y = 474, shape = async (body, blurR = 0) => px(blurR ? blur(await svg(`<g transform="translate(${X} ${Y}) scale(.84)" fill="#fff">${body}</g>`), blurR) : layer(await svg(`<g transform="translate(${X} ${Y}) scale(.84)" fill="#fff">${body}</g>`).then(i => g => g.drawImage(i, 0, 0))));
  const on = d => { const a = new Uint8Array(N); for (let i = 0; i < N; i++) a[i] = d[i * 4 + 3] > 128 ? 1 : 0; return a; };
  const outer = on(await shape('<path d="M0-440C-64-424-262-330-286-96C-298 40-282 160-256 250C-246 310-262 360-312 418C-226 452-130 456-40 440L0 446L40 440C130 456 226 452 312 418C262 360 246 310 256 250C282 160 298 40 286-96C262-330 64-424 0-440Z"/>'));
  const open = on(await shape('<path d="M-232-40C-164-40-84-22-34 14L-19 112Q0 128 19 112L34 14C84-22 164-40 232-40C212 24 142 58 64 60L46 104L60 480H-60L-46 104L-64 60C-142 58-212 24-232-40Z"/>'));
  const brow = on(await shape('<path d="M-330-128Q0-196 330-128V-84Q0-152-330-84Z"/>'));
  const dO = edt(outer), dP = edt(open), dI = edt(open.map(v => 1 - v)), dB = edt(brow);
  let h = new Float32Array(N); const R = 194;
  for (let i = 0; i < N; i++) { const x = i % W - X, y = (i / W | 0) - Y; if (!outer[i]) continue; h[i] = R * Math.sqrt(1 - (1 - clamp(dO[i] / R)) ** 2) * 1.05 + 26 * Math.exp(-Math.abs(x) / 16) * smooth(-40, -160, y); }
  for (let pass = 0; pass < 2; pass++) for (const step of [1, W]) { const q = 9, t = new Float32Array(N); for (let i = q * W; i < N - q * W; i++) { if (!outer[i]) continue; let s = 0, n = 0; for (let k = -q; k <= q; k += 3) if (outer[i + k * step]) { s += h[i + k * step]; n++; } t[i] = s / n; } h = t; }
  for (let i = 0; i < N; i++) if (outer[i]) { if (brow[i]) h[i] += 13 * smooth(0, 7, dB[i]); if (!open[i]) h[i] += 15 * Math.sin(clamp(dI[i] / 26) * Math.PI) * (dI[i] < 26 ? 1 : 0); }
  const rivets = []; for (let k = -4; k <= 4; k++) { const x = k * 62, u = x / 330; rivets.push([X + x * .84, Y + (-140 + 34 * u * u * 1.900) * .84]); }
  for (const [a, b] of rivets) for (let y = -13; y <= 13; y++) for (let x = -13; x <= 13; x++) { const q = Math.hypot(x, y); if (q < 12) { const i = ((b | 0) + y) * W + (a | 0) + x; if (outer[i]) h[i] += 11 * Math.sqrt(1 - (q / 12) ** 2); } }
  const L = [[-.8, -.5, .42, [.86, .88, 1], 1.35], [.95, .1, .22, [.62, .56, .78], .7], [0, -.86, .62, [.9, .9, 1], .35]];
  const steel = paint((x, y, i, o) => {
    const fx = (x - X) / 480, fy = (y - Y) / 480; if (!outer[i] || open[i]) { const b = .2 * Math.exp(-((fx + 1.050) ** 2 * 2.600 + fy * fy * 1.600)), r = .2 * Math.exp(-((fx - 1.050) ** 2 * 2.600 + fy * fy * 1.600)); const sh = open[i] ? 0 : 1; const m = b * 1.1 * sh; o[0] = .03 * sh + .012 + m * .8; o[1] = .028 * sh + .012 + m * .78; o[2] = .042 * sh + .016 + m; return; }
    const nx = (h[i - 2] - h[i + 2]) / 4, ny = (h[i - 2 * W] - h[i + 2 * W]) / 4, gx = nx + .05 * (noise(x / 3, y / 60, 3) - .5) + .12 * (fbm(x / 26, y / 26, 3, 8) - .5), gy = ny + .12 * (fbm(x / 26, y / 26, 3, 18) - .5), nl = Math.hypot(gx, gy, 1);
    const grain = .86 + .2 * noise(x / 2, y / 90, 5) + .14 * (fbm(x / 50, y / 50, 4, 9) - .5), scr = Math.abs(noise(x / 90 + y / 40, y / 210, 31) - .5) < .004 ? 1.250 : 1; for (let j = 0; j < 3; j++) o[j] = .012;
    for (const [a, b, c, col, pow] of L) { const l = Math.hypot(a, b, c), dif = clamp((gx * a + gy * b + c) / nl / l), hx = a / l, hy = b / l, hz = c / l + 1, sp = clamp((gx * hx + gy * hy + hz) / nl / Math.hypot(hx, hy, hz)); const v = (dif ** 1.700 * .62 + sp ** 38 * .8) * pow * grain * scr, w = sp ** 38 * .42 * pow; for (let j = 0; j < 3; j++) o[j] += v * col[j] + w; }
    const edge = smooth(0, 9, Math.min(dO[i], dI[i])); for (let j = 0; j < 3; j++) o[j] = clamp(o[j] * mix(.5, 1, edge));
  });
  return layer(g => { g.drawImage(steel, 0, 0); add(g, blur(steel, 16), .22); });
}
