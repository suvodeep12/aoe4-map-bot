// Outlined shapes, as text for svg(). As properties of window, because some drawings have their own version.
Object.assign(window, {
  io: (w = 8, c = E.line) => `stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`,
  ln: (d, w = 5, c = E.line, more = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`,
  limb: pts => { const sd = sides(pts); return D([...sd.map(s => s[0]), ...sd.map(s => s[1]).reverse()]) + 'Z'; },
  shape: (fill, d, w = 8) => `<path fill="${fill}" ${window.io(w)} d="${d}"/>`,
  flat: (fill, d, more = '') => `<path fill="${fill}" d="${d}" ${more}/>`,
  // A tapering tube through points of [x, y, width].
  tube: (P, fill, w = 8, n = 12) => window.shape(fill, window.limb(spline(P, n)), w),
  dot: (x, y, r, fill, w = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${w ? window.io(w) : ''}/>`,
  put: (x, y, s, body, more = '') => `<g transform="translate(${x} ${y}) ${more} scale(${s})">${body}</g>`,
  flip: body => `<g transform="scale(-1 1)">${body}</g>`,
  clipTo: (id, d, body) => `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${body}</g>`,
  // Points along a line that ends in a spiral around (x, y).
  spiral: (lead, x, y, R, turns, a0, w0, w1, dir = 1) => { const p = lead.slice(); for (let k = 0; k <= turns * 10; k++) { const t = k / (turns * 10), a = a0 + dir * t * turns * 6.283, r = R * (1 - .88 * t); p.push([x + Math.cos(a) * r, y + Math.sin(a) * r, mix(w0, w1, t)]); } return spline(p, 6); },
  // 1 behind the title and 0 elsewhere, with soft edges, so that textures fade out under the words.
  calm: (x, y, x1, y0, y1) => smooth(x1 + 90, x1 - 90, x) * smooth(y0 - 80, y0 + 40, y) * smooth(y1 + 80, y1 - 40, y),
  words: (g, lines, gap = 0, max = 830, shade = E.line, size = 250) => { g.fillStyle = shade; g.globalAlpha = .55; title(g, lines, 98, 0, size, gap, max); g.globalAlpha = 1; g.fillStyle = '#fffaf2'; title(g, lines, 92, 0, size, gap, max); },
  sky: (g, stops, x1 = 0, y1 = H) => { const q = g.createLinearGradient(0, 0, x1, y1); stops.forEach(([t, c]) => q.addColorStop(t, c)); g.fillStyle = q; g.fillRect(0, 0, W, H); },
  glowAt: (g, x, y, r, c, r0 = 0) => { const q = g.createRadialGradient(x, y, r0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(0, 0, W, H); },
});
