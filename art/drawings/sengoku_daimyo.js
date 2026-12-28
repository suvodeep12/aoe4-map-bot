// Sengoku Daimyo: a woodblock print. Big sun without rays, waves, black lacquer.
async function scene() {
  const INK = '#15122a', cx = 1700, cy = 430;
  const lace = `<pattern id="lace" width="15" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(8)"><rect width="15" height="22" fill="#241c3f"/><path d="M3 0V22M10.500 0V22" stroke="#9b5fd0" stroke-width="4.500"/><path d="M0 20H15" stroke="${INK}" stroke-width="3"/></pattern><linearGradient id="horn" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#fff9ef"/><stop offset="1" stop-color="#cdb9d8"/></linearGradient><linearGradient id="bowl" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#4b3b78"/><stop offset=".55" stop-color="#1d1833"/></linearGradient>`;
  const guard = both(`<g fill="url(#lace)" stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M100 312L218 342Q228 368 230 396L92 346Z"/><path d="M106 272L208 290Q220 316 222 342L100 306Z"/><path d="M112 232L194 238Q206 264 208 288L108 266Z"/><path fill="#2b2148" d="M112 196L180 168Q198 196 192 234L116 226Z"/></g><path d="M126 204L176 184Q184 204 180 222L130 216Z" fill="none" stroke="#c99be6" stroke-width="3"/>`);
  const kabuto = await svg(`<g transform="translate(${cx} 118) scale(1.92)">${guard}
    <path d="M-94 236H94V320Q56 392 0 404Q-56 392-94 320Z" fill="${INK}"/>
    <path d="M-88 270L-32 298L-13 262H13L32 298L88 270L84 324Q56 390 0 402Q-56 390-84 324Z" fill="#5c1740" stroke="${INK}" stroke-width="4"/>
    <path d="M-88 270L-32 298L-13 262H13L32 298L88 270L87 286L30 312L10 282H-10L-30 312L-87 286Z" fill="#8a2b5c"/>
    ${both(`<path d="M34 262L74 250L70 262L38 272Z" fill="#fff4e6"/><path d="M8 322Q40 306 74 338Q44 326 30 342Q18 330 8 334Z" fill="#fff4e6" stroke="${INK}" stroke-width="2"/><path d="M52 300Q72 306 74 322" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`)}
    <path d="M-34 356Q0 332 34 356L26 368Q0 350-26 368Z" fill="${INK}"/><path d="M-22 354L-14 349V358ZM22 354L14 349V358Z" fill="#fff4e6"/>
    <path d="M-106 188C-106 106-62 64 0 64S106 106 106 188Z" fill="url(#bowl)" stroke="${INK}" stroke-width="5"/>
    ${both('<g fill="none" stroke="#8a72c4" stroke-width="2.600"><path d="M8 66Q24 110 24 180M18 67Q50 104 52 180M34 72Q76 110 80 182M52 80Q94 120 98 184"/></g>')}
    <path d="M-132 212Q0 144 132 212L112 240Q0 194-112 240Z" fill="#2b2148" stroke="${INK}" stroke-width="5"/><path d="M-112 212Q0 160 112 212" fill="none" stroke="#c99be6" stroke-width="3.500"/>
    <g fill="url(#horn)" stroke="${INK}" stroke-width="5" stroke-linejoin="round">${both('<path d="M10 178C48 166 100 126 108 58C111 26 104-6 90-32C142-6 168 50 158 104C146 162 76 196 10 204Z"/>')}<path d="M0 128L22 160L15 210H-15L-22 160Z"/></g><circle cx="0" cy="172" r="8" fill="#5c1740"/></g>`, lace);
  const wave = (g, x, y, s, dir, tone) => { g.save(); g.translate(x, y); g.scale(s * dir, s); g.lineJoin = 'round';
    const body = () => { g.beginPath(); g.moveTo(-1.9, 1.3); g.bezierCurveTo(-1.1, .75, -.62, .1, -.34, -.42); g.bezierCurveTo(-.1, -.86, .38, -1.02, .74, -.74); g.bezierCurveTo(.42, -.76, .18, -.55, .17, -.18); g.bezierCurveTo(.16, .32, .62, .72, 1.6, .86); g.lineTo(1.6, 1.6); g.lineTo(-1.9, 1.6); g.closePath(); };
    body(); g.fillStyle = tone[0]; g.fill(); g.save(); g.clip();
    for (let k = 0; k < 7; k++) { const t = k / 7; g.beginPath(); g.moveTo(-1.7 + t * .5, 1.5); g.bezierCurveTo(-1 + t * .75, .8 + t * .1, mix(-.52, .04, t), mix(.12, .2, t), mix(-.26, .1, t), mix(-.36, -.22, t)); g.bezierCurveTo(mix(-.06, .14, t), mix(-.78, -.52, t), .3, mix(-.92, -.76, t), .62, -.76); g.lineWidth = .052; g.strokeStyle = k % 2 ? tone[2] : tone[1]; g.stroke(); }
    for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(.3 + k * .1, .5 + k * .16); g.bezierCurveTo(.7, .82 + k * .14, 1.1, .92 + k * .14, 1.7, .96 + k * .14); g.lineWidth = .035; g.strokeStyle = tone[2]; g.stroke(); } g.restore();
    body(); g.lineWidth = .026; g.strokeStyle = INK; g.stroke();
    // foam with claws
    const path = t => { const a = [[-.42, -.28], [-.1, -.86], [.38, -1.02], [.76, -.72]], u = 1 - t; return [0, 1].map(j => u ** 3 * a[0][j] + 3 * u * u * t * a[1][j] + 3 * u * t * t * a[2][j] + t ** 3 * a[3][j]); };
    const foam = []; for (let k = 0; k <= 20; k++) { const [a, b] = path(k / 20); foam.push([a, b, .045 + .06 * hash(k, x | 0, 2) + .035 * k / 20]); } for (let k = 0; k < 11; k++) { const t = k / 10; foam.push([mix(.76, .26, t) + .03, mix(-.7, -.5, t) + .06 * Math.sin(t * 3), .07 - .03 * t]); }
    for (const grow of [.024, 0]) { g.fillStyle = grow ? INK : '#fbf3ea'; for (const [a, b, q] of foam) { g.beginPath(); g.arc(a, b, q + grow, 0, 7); g.fill(); }
      for (let k = 0; k < 12; k++) { const t = k / 11, a = mix(.84, .22, t), b = mix(-.68, -.42, t) + .05 * Math.sin(t * 3), len = .2 + .12 * hash(k, x | 0, 5), lean = .1 - .22 * t; g.beginPath(); g.moveTo(a - .05 - grow, b); g.quadraticCurveTo(a - .02 + lean, b + len * .6, a + lean * 1.6 - .06, b + len + grow * 1.6); g.quadraticCurveTo(a + .06 + lean, b + len * .5, a + .055 + grow, b); g.fill(); } }
    g.fillStyle = '#fbf3ea'; for (let k = 0; k < 26; k++) { const a = .5 + hash(k, 1, x | 0) * .9, b = -1.12 + hash(k, 2, x | 0) * .75; g.beginPath(); g.arc(a, b, .008 + .02 * hash(k, 3) ** 2, 0, 7); g.fill(); } g.restore(); };
  const pic = layer(g => {
    let q = g.createLinearGradient(0, 0, 0, 820); q.addColorStop(0, '#171a45'); q.addColorStop(.34, '#40307c'); q.addColorStop(.64, '#a5528f'); q.addColorStop(.86, '#ee9a98'); q.addColorStop(1, '#fbd6c2'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    q = g.createLinearGradient(0, 0, 1150, 0); q.addColorStop(0, 'rgba(19,18,52,.86)'); q.addColorStop(.6, 'rgba(24,20,60,.55)'); q.addColorStop(1, 'rgba(24,20,60,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    q = g.createLinearGradient(0, 0, 0, 900); q.addColorStop(0, '#e0364a'); q.addColorStop(.62, '#f0605a'); q.addColorStop(1, '#fbb49c'); g.fillStyle = q; g.beginPath(); g.arc(cx, cy + 20, 470, 0, 7); g.fill();
    // Fuji
    g.fillStyle = '#4a3a86'; g.beginPath(); g.moveTo(760, 800); g.bezierCurveTo(930, 720, 1010, 590, 1072, 520); g.lineTo(1132, 520); g.bezierCurveTo(1200, 600, 1290, 730, 1480, 800); g.fill(); g.fillStyle = '#fbf3ea'; g.beginPath(); g.moveTo(1010, 598); g.quadraticCurveTo(1045, 560, 1072, 520); g.lineTo(1132, 520); g.quadraticCurveTo(1158, 556, 1190, 596); g.lineTo(1160, 588); g.lineTo(1142, 632); g.lineTo(1116, 590); g.lineTo(1094, 650); g.lineTo(1070, 592); g.lineTo(1044, 622); g.closePath(); g.fill();
    // bands of mist
    const band = (x, y, w, h, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); }; for (const [x, y, w, h, a] of [[1130, 214, 420, 30, .9], [1210, 256, 250, 22, .8], [2010, 150, 460, 30, .9], [2090, 194, 420, 24, .8], [2060, 560, 420, 28, .85], [1090, 700, 330, 24, .8], [830, 742, 520, 30, .75], [2120, 604, 300, 22, .75]]) band(x, y, w, h, `rgba(250,226,226,${a})`);
    for (const [x, y, s] of [[1250, 130, 1], [1318, 98, .8], [1386, 140, .7], [1180, 92, .6]]) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = '#fbf3ea'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(-34, -12); g.quadraticCurveTo(-14, -20, 0, 4); g.quadraticCurveTo(16, -22, 38, -8); g.stroke(); g.restore(); }
    const far = ['#5d58ad', '#7d7fcb', '#3a357f'], mid = ['#3d3f95', '#6f7fce', '#23255f'], front = ['#262a72', '#5c74c8', '#14163f'];
    for (let k = 0; k < 9; k++) wave(g, 120 + k * 300, 850 + 14 * (k % 2), 96, 1, far); wave(g, 2300, 640, 330, -1, mid);
    g.drawImage(kabuto, 0, 0);
    wave(g, 1130, 700, 300, 1, mid); for (let k = 0; k < 8; k++) wave(g, -40 + k * 370, 930 + 18 * (k % 2), 132, 1, front); wave(g, 2140, 930, 190, -1, front); wave(g, 760, 930, 170, 1, front);
    for (let k = 0; k < 46; k++) { const x = 700 + hash(k, 1) * 1750, y = hash(k, 2) * 860, s = 9 + 15 * hash(k, 3); if (x < 960 && y > 280 && y < 690 || Math.hypot(x - 1700, (y - 540) * .8) < 330) continue; g.save(); g.translate(x, y); g.rotate(hash(k, 4) * 7); g.scale(1, .55 + .4 * hash(k, 5)); g.fillStyle = ['#ffd7e0', '#ffeef0', '#f7a9c0'][k % 3]; g.beginPath(); g.moveTo(0, s); g.bezierCurveTo(-s, s * .3, -s * .7, -s, -s * .16, -s * .8); g.lineTo(0, -s * .55); g.lineTo(s * .16, -s * .8); g.bezierCurveTo(s * .7, -s, s, s * .3, 0, s); g.fill(); g.restore(); }
    g.fillStyle = INK; g.globalAlpha = .55; title(g, ['Sengoku', 'Daimyo'], 98, 0, 220, 236, 830); g.globalAlpha = 1; g.fillStyle = '#fffaf2'; title(g, ['Sengoku', 'Daimyo'], 92, 0, 220, 236, 830);
  });
  const D = px(pic);
  return paint((x, y, i, o) => { // ink on paper, pressed from a wooden block
    const gx = x + 60 * fbm(x / 500, y / 160, 3, 3), ringy = noise(gx / 300, (y + 34 * noise(x / 420, y / 300, 8)) / 5.5, 4), fibre = noise(x / 34, y / 3, 6) * .5 + hash(x, y) * .5, blot = fbm(x / 60, y / 60, 4, 11);
    const dark = 1 - (D[i * 4] + D[i * 4 + 1] + D[i * 4 + 2]) / 765, k = 1 - .15 * (1 - ringy) * (.35 + dark) - .06 * (fibre - .5) - .13 * (blot - .5);
    for (let j = 0; j < 3; j++) o[j] = clamp(D[i * 4 + j] / 255 * k + (hash(x >> 1, y >> 1, 2) > .985 ? .07 * dark : 0)); });
}
