window.both = half => `${half}<g transform="scale(-1 1)">${half}</g>`;

// Every helmet is drawn around x = 0, about 400 high, as white pieces with gaps, like Scout's own helmet.
window.helmets = {
  // Kabuto: horns, ridged bowl, brow plate, flared neck guard, face mask.
  sengoku: `
    <path fill="var(--cut)" d="M-104 170Q0 40 104 170L128 214L206 380L92 338Q50 396 0 398Q-50 396-92 338L-206 380L-128 214Z"/>
    <path d="M-102 176C-102 104-62 66 0 66S102 104 102 176Q0 138-102 176Z"/>
    <g fill="none" stroke="var(--cut)" stroke-width="5"><path d="M0 60V150M-14 64Q-40 100-42 160M14 64Q40 100 42 160M-34 72Q-74 108-78 172M34 72Q74 108 78 172"/></g>
    <path d="M-126 206Q0 142 126 206L108 230Q0 186-108 230Z"/>
    ${both(`<path d="M118 196L176 172Q190 196 184 226L124 220Z"/>
      <path d="M116 232L190 238Q200 262 200 280L114 262Z"/>
      <path d="M112 274L204 292Q214 316 214 334L108 304Z"/>
      <path d="M106 316L216 346Q224 368 224 388L98 346Z"/>`)}
    <path d="M-88 268L-32 296L-13 262H13L32 296L88 268L84 322Q56 388 0 400Q-56 388-84 322Z"/>
    <path fill="var(--cut)" d="M-46 356Q0 316 46 356L36 366Q0 340-36 366Z"/>
    <g fill="none" stroke="var(--cut)" stroke-width="5" stroke-linecap="round"><path d="M-68 302Q-46 314-44 336M68 302Q46 314 44 336"/></g>
    <g stroke="var(--cut)" stroke-width="8" stroke-linejoin="round" paint-order="stroke">
      ${both('<path d="M10 176C44 164 92 126 98 66C100 40 92 14 82-6C126 18 150 62 142 108C132 160 72 192 10 200Z"/>')}
      <path d="M0 138L20 164L14 204H-14L-20 164Z"/>
    </g>`,
  // Steppe helmet: horsehair plume, tall spire, banded bowl, brow, lamellar neck guard.
  horde: `
    <path fill="var(--cut)" d="M-104 190H104L118 250L134 390H-134L-118 250Z"/>
    <path d="M-5 70L-4 34H4L5 70Z"/>
    <path fill="var(--f1,#fff)" d="M-5 40C-10 6 12-18 50-18C96-18 124 18 128 70C112 42 92 30 72 32C92 50 100 72 98 100C78 64 46 44 5 48Z"/>
    <path d="M-106 196C-106 142-66 118-34 94Q-14 80-11 66H11Q14 80 34 94C66 118 106 142 106 196Q0 162-106 196Z"/>
    <g fill="none" stroke="var(--cut)" stroke-width="6"><path d="M-10 78Q-20 120-22 176M10 78Q20 120 22 176M-36 98Q-66 134-72 186M36 98Q66 134 72 186"/></g>
    <path fill="var(--f2,#fff)" d="M-124 224Q0 176 124 224L118 252Q0 208-118 252Z"/>
    <path clip-path="url(#hood)" fill="url(#lamel)" d="M-150 216H150V420H-150Z"/>`,
  // Indo-Persian helmet: spike, plumes, fluted bowl, sliding nose guard, mail with a pointed edge.
  delhi: `
    <path fill="var(--cut)" d="M-104 190H104L118 250L144 378L118 400L94 386L70 416L46 398L23 426L0 406L-23 426L-46 398L-70 416L-94 386L-118 400L-144 378L-118 250Z"/>
    <path d="M0-24L6 48H-6Z"/><circle cx="0" cy="58" r="11"/>
    <path d="M-108 196C-108 118-58 76 0 76S108 118 108 196Q0 160-108 196Z"/>
    <g fill="none" stroke="var(--cut)" stroke-width="5"><path d="M-12 74Q-34 116-36 176M12 74Q34 116 36 176M-34 80Q-72 124-74 186M34 80Q72 124 74 186"/></g>
    <path d="M-124 224Q0 176 124 224L118 250Q0 206-118 250Z"/>
    <path clip-path="url(#hoodz)" fill="url(#mail)" d="M-150 216H150V440H-150Z"/>
    <g stroke="var(--cut)" stroke-width="8" stroke-linejoin="round" paint-order="stroke">
      ${both('<path fill="var(--f1,#fff)" d="M54 176L62 122C56 78 86 48 128 54C154 58 166 80 160 108C148 90 134 86 120 92C102 100 90 114 84 130L76 180Z"/>')}
      <path d="M0 96C18 116 16 132 8 146L9 268C22 282 20 302 0 320C-20 302-22 282-9 268L-8 146C-16 132-18 116 0 96Z"/>
    </g>`,
};
const HOLE = 'M-66 196V312Q-60 356 0 366Q60 356 66 312V196Z';
window.mail = `<pattern id="mail" width="15" height="15" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10.500" height="10.500" rx="2" fill="#fff"/></pattern>
  <pattern id="lamel" width="24" height="38" patternUnits="userSpaceOnUse" x="-12" y="256"><rect width="19" height="33" rx="3" fill="#fff"/></pattern>
  <clipPath id="hood"><path d="M-119 260Q-92 251-66 246V312Q-60 356 0 366Q60 356 66 312V246Q92 251 119 260L142 392Q0 432-142 392Z"/></clipPath>
  <clipPath id="hoodz"><path d="M-119 260Q-92 251-66 246V312Q-60 356 0 366Q60 356 66 312V246Q92 251 119 260L142 376L118 396L94 382L70 412L46 394L23 422L0 402L-23 422L-46 394L-70 412L-94 382L-118 396L-142 376Z"/></clipPath>`;


window.helmets.french = `
  <path fill="var(--cut)" d="M-100 200C-100 110-50 50 0 28C50 50 100 110 100 200L150 396Q0 440-150 396Z"/>
  <path fill="url(#mail)" d="M-98 262L-148 394Q0 436 148 394L98 262Q66 348 0 370Q-66 348-98 262Z"/>
  <path d="M-100 190C-98 112-50 56-3 36V170Q-60 172-100 190ZM100 190C98 112 50 56 3 36V170Q60 172 100 190Z"/>
  <path d="M-108 200Q-60 180-4 178L-4 214L-86 220L-88 232L-4 232V356Q-66 330-96 270ZM108 200Q60 180 4 178L4 214L86 220L88 232L4 232V356Q66 330 96 270Z"/>
  <g fill="var(--cut)">${[[24, 262], [44, 258], [64, 252], [28, 284], [48, 279], [66, 272], [24, 305], [43, 299]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.500"/><circle cx="-${x}" cy="${y}" r="5.500"/>`).join('')}</g>
  <g stroke="var(--cut)" stroke-width="7" stroke-linejoin="round" paint-order="stroke">
  <path fill="var(--f1,#fff)" d="M-10 52C-60 40-120 0-128-70C-132-98-116-112-98-100C-96-60-60-30-10 20Z"/><path fill="var(--f1,#fff)" d="M10 52C60 40 120 0 128-70C132-98 116-112 98-100C96-60 60-30 10 20Z"/>
  <path fill="var(--f2,#fff)" d="M-10 44C-56 10-74-50-52-104C-42-126-22-124-20-104C-28-60-18-20 0 10Z"/><path fill="var(--f2,#fff)" d="M10 44C56 10 74-50 52-104C42-126 22-124 20-104C28-60 18-20 0 10Z"/>
  <path fill="var(--f3,#fff)" d="M0 52C-22 10-24-70 0-128C24-70 22 10 0 52Z"/></g>
  <path stroke="var(--cut)" stroke-width="6" paint-order="stroke" d="M0 96C14 112 16 126 8 142C22 130 38 134 36 150C35 160 24 164 18 158L12 162H-12L-18 158C-24 164-35 160-36 150C-38 134-22 130-8 142C-16 126-14 112 0 96ZM-13 167H13L7 188H-7Z"/>`;

// ---- second round ----
const ink = 'stroke="#14090e" stroke-width="7" stroke-linejoin="round" paint-order="stroke"';
// Kipchak helmet: a tall spire and a steel face with a moustache.
window.helmets.horde2 = `
  <g ${ink}><path fill="#6b0f1b" d="M-96 356C-170 366-256 396-292 520H292C256 396 170 366 96 356Z"/>
  ${[0, 1, 2].map(r => both(Array.from({ length: 7 }, (_, i) => `<path fill="${(i + r) % 2 ? '#a5161f' : '#c3cfdb'}" stroke-width="5" d="M${-108 - r * 22 - i * 24} ${392 + r * 40 + i * (3 + i)}h-20l-6 34q12 10 24 2Z"/>`).join(''))).join('')}
  <path fill="#46566a" d="M-112 206L-150 398Q0 462 150 398L112 206Z"/></g>
  <g fill="#7d8fa3">${Array.from({ length: 7 }, (_, r) => both(Array.from({ length: 4 }, (_, i) => { const y = 226 + r * 27, x = 72 + r * 1 + i * 19; return x < 98 + r * 6.4 ? `<path d="M${-x} ${y}h-15v18q7.500 9 15 0Z"/>` : ''; }).join(''))).join('')}</g>
  <g ${ink}>
  <path fill="#c3cfdb" d="M-78 210C-84 290-66 346 0 384C66 346 84 290 78 210Z"/><path fill="#7d8fa3" stroke="none" d="M0 214H75C80 290 62 342 0 378Z"/></g>
  ${both('<path fill="#14090e" d="M-72 236L-10 256L-12 276C-40 284-66 272-72 236Z"/><path fill="#f4efe6" d="M-62 251L-20 266C-34 274-54 270-62 251Z"/><path fill="#46566a" d="M-78 222C-52 222-24 230-6 246L-8 262C-28 246-54 238-76 242Z"/>')}
  <path fill="#f4efe6" d="M-8 236L-18 304Q-10 314 0 314V230Z"/><path fill="#46566a" d="M8 236L18 304Q10 314 0 314V230Z"/>
  ${both('<path fill="none" stroke="#46566a" stroke-width="5" stroke-linecap="round" d="M-62 292C-52 302-46 316-46 330"/>')}
  <path fill="#f4efe6" ${ink} stroke-width="5" d="M0 316C-20 306-46 312-58 328C-68 342-64 362-76 386C-52 380-44 358-36 346C-26 336-12 332 0 328C12 332 26 336 36 346C44 358 52 380 76 386C64 362 68 342 58 328C46 312 20 306 0 316Z"/>
  <path fill="#14090e" d="M-18 342Q0 336 18 342L12 351Q0 355-12 351Z"/><path fill="#f4efe6" d="M-11 360Q0 355 11 360L0 392Z"/>
  <g ${ink}><path fill="#a5161f" d="M-3-52C30-92 88-92 136-52C168-26 206-18 250-36C218 2 172 12 132-8C158 18 190 28 222 24C178 50 124 34 94-6C76-30 42-38 4-32Z"/><path fill="#d4352a" stroke="none" d="M6-50C40-76 84-74 124-40C146-22 176-14 206-18C170 0 138-8 112-30C80-56 44-56 8-42Z"/>
  <path fill="#c3cfdb" d="M-6 30L-4-58Q0-68 4-58L6 30Z"/>
  <path fill="#f4efe6" d="M-114 196C-112 132-66 98-32 58C-16 38-10 22-8 6H8C10 22 16 38 32 58C66 98 112 132 114 196Q0 156-114 196Z"/></g>
  <path fill="#c3cfdb" d="M-14 44C-24 92-26 130-26 172Q0 168 26 172C26 130 24 92 14 44L4 14H-4Z"/><path fill="#7d8fa3" d="M22 50C62 100 106 134 110 190Q70 176 32 173C32 130 32 90 22 50Z"/>
  <g fill="none" stroke="#14090e" stroke-width="6"><path d="M-14 40Q-28 100-28 172M14 40Q28 100 28 172"/></g><circle cx="0" cy="6" r="13" fill="#d4352a" ${ink}/>
  <path fill="#d4352a" ${ink} d="M-122 192Q0 146 122 192L117 232Q0 188-117 232Z"/>${[-96, -64, -32, 0, 32, 64, 96].map(x => `<circle cx="${x}" cy="${188 + x * x / 420}" r="7" fill="#f4efe6"/>`).join('')}`;

// War elephant, seen from the front. White is marble, yellow becomes jade, black is a gap.
const Y = '#ffff00', K = 'stroke="#000" stroke-width="9" stroke-linejoin="round" paint-order="stroke"';
window.halfW = y => 82 - 44 * Math.pow((y - 330) / 480, .7);
window.helmets.elephant = `
  <path fill="#000" d="M-150 300L-236 820H236L150 300Z"/><path fill="url(#mail)" d="M-146 330L-222 820H222L146 330Z"/>
  ${both(`<path ${K} d="M-138 120C-214 48-330 58-384 158C-420 240-398 340-326 424C-300 448-268 428-252 392C-234 356-196 350-150 336Z"/><path fill="none" stroke="#000" stroke-width="6" stroke-linecap="round" d="M-176 150C-240 110-310 130-344 196M-352 252C-350 320-334 354-308 388M-300 214C-290 280-276 330-262 372M-240 196C-236 250-228 290-216 326"/>`)}
  ${both(`<path ${K} d="M-60 398L-124 372C-134 462-172 500-240 470C-262 566-84 586-60 398Z"/><path fill="${Y}" ${K} stroke-width="7" d="M-60 398L-124 372L-126 404L-62 432Z"/>`)}
  <path ${K} d="M0 66C-30 2-124-4-158 74C-186 146-176 220-156 270C-146 320-128 352-86 384L-70 420H70L86 384C128 352 146 320 156 270C176 220 186 146 158 74C124-4 30 2 0 66Z"/>
  ${Array.from({ length: 16 }, (_, i) => { const y = 330 + i * 31, a = halfW(y), b = halfW(y + 27); return `<path ${K} stroke-width="6" d="M${-a} ${y}Q0 ${y + 24} ${a} ${y}L${b} ${y + 27}Q0 ${y + 51} ${-b} ${y + 27}Z"/>`; }).join('')}
  ${both(`<path fill="#000" d="M-140 246C-126 226-102 228-92 250C-106 264-128 264-140 246Z"/><circle cx="-115" cy="246" r="8" fill="#fff"/><path fill="none" stroke="#000" stroke-width="6" stroke-linecap="round" d="M-146 222C-130 204-106 206-90 226M-136 276C-122 286-108 286-98 278"/>`)}
  <path ${K} d="M0 40L62 74L92 176L60 300L0 372L-60 300L-92 176L-62 74Z"/><path fill="none" stroke="#000" stroke-width="5" d="M0 62L48 88L74 178L48 290L0 346L-48 290L-74 178L-48 88Z"/>
  <path fill="${Y}" d="M0 96C22 126 44 138 44 172C44 206 20 214 0 250C-20 214-44 206-44 172C-44 138-22 126 0 96Z"/><path fill="#000" d="M0 132C12 150 22 156 22 174C22 192 10 200 0 216C-10 200-22 192-22 174C-22 156-12 150 0 132Z"/><circle cx="0" cy="174" r="11"/>
  <path fill="${Y}" d="M0 270L13 292L0 322L-13 292Z"/>${both(`<circle cx="-52" cy="118" r="8" fill="${Y}"/><circle cx="-58" cy="216" r="8" fill="${Y}"/>`)}
  <path ${K} d="M0-34C16-10 22 8 16 24L24 46H-24L-16 24C-22 8-16-10 0-34Z"/><path fill="${Y}" d="M0-8C7 4 9 12 6 22H-6C-9 12-7 4 0-8Z"/>
  ${[-1, 1].map(s => [0, 1, 2, 3, 4].map(i => `<circle cx="${s * (78 + i * 17)}" cy="${84 + i * i * 5.5 + i * 3}" r="${10 - i * .6}" fill="${i % 2 ? '#fff' : Y}" ${K} stroke-width="5"/>`).join('')).join('')}`;

// Veiled guard: onion dome, wound cloth, mail up to the eyes.
window.helmets.delhi2 = `
  <path fill="#000" d="M-112 180H112L128 250L156 420Q0 480-156 420L-128 250Z"/>
  <path d="M0-92L7 6H-7Z"/><circle cx="0" cy="14" r="13"/><path d="M-14 26H14L20 40H-20Z"/>
  <path d="M-20 44C-62 70-116 100-116 176Q0 128 116 176C116 100 62 70 20 44Z"/>
  <g fill="none" stroke="#000" stroke-width="5"><path d="M-8 46Q-26 96-26 150M8 46Q26 96 26 150M-16 48Q-70 92-76 160M16 48Q70 92 76 160"/></g>
  <g stroke="#000" stroke-width="8" stroke-linejoin="round" paint-order="stroke"><path fill="${Y}" d="M-134 196C-90 138 60 124 126 166L136 196C70 158-60 164-130 222Z"/><path fill="${Y}" d="M-132 226C-66 172 74 168 138 204L134 230C70 200-50 200-122 246Z"/><path d="M-136 182C-60 176 70 186 132 236L120 252C64 214-50 202-134 212Z"/>
  <path fill="${Y}" d="M0 176C-34 140-26 70 14 28C42 78 36 140 0 176Z"/><path d="M0 214L-20 192L0 164L20 192Z"/></g><path fill="none" stroke="#000" stroke-width="4" d="M2 168C-2 130 2 90 12 60"/>
  <path fill="#000" d="M-108 246Q0 206 108 246V312H-108Z"/>
  ${both('<path d="M-88 250L-22 280C-40 292-74 286-88 250Z"/><circle cx="-47" cy="276" r="8.500" fill="#000"/>')}
  <path fill="url(#mail)" d="M-112 268L-90 298Q0 316 90 298L112 268L148 414Q0 468-148 414Z"/>
  <path stroke="#000" stroke-width="7" paint-order="stroke" d="M-7 222H7L8 318C16 330 14 346 0 360C-14 346-16 330-8 318Z"/>`;
for (const k of ['horde2', 'elephant', 'delhi2']) window.helmets[k] = window.helmets[k].replace(/ stroke-width="[\d.]+"([^>]* stroke-width=)/g, '$1');

window.helmets.french3 = window.helmets.french.replace('L-4 214L-86 220L-88 232L-4 232V356', 'L-4 206L-92 210L-94 240L-4 236V356').replace('L4 214L86 220L88 232L4 232V356', 'L4 206L92 210L94 240L4 236V356') + both('<path fill="#8dbaf4" d="M-78 215L-26 222C-34 236-66 236-78 215Z"/>');
