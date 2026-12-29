// Makes units.json: every soldier's name, what kind it is, and the numbers AoE4 World's match summaries use for it.
// Run `node update-units.js` when the game gets new units. Until then Scout just doesn't count those.
import { writeFileSync } from 'node:fs';

const KINDS = [ // the first one that fits
  [null, /Worker|Trader|Villager|Gatherer|Economic|Mixed Force|Hero|^Ship$/], [null, /Siege Cavalry/], ['ship', /Ship|Warship/], ['siege', /Siege/],
  ['rider', /Cavalry|Camel|Elephant/], ['ranged', /Ranged|Gunpowder/], ['foot', /Infantry|Highland/], ['holy', /Religious|Monk/],
];
const response = await fetch('https://data.aoe4world.com/units/all-optimized.json');
if (!response.ok) throw new Error(`AoE4 World answered ${response.status}`);
const units = {};
for (const { name, displayClasses, variations } of (await response.json()).data) {
  const kind = name !== 'Scout' && KINDS.find(([, words]) => displayClasses.some(c => words.test(c)))?.[0];
  if (kind) (units[name] ??= [kind]).push(...variations.map(v => v.pbgid));
}
writeFileSync(new URL('units.json', import.meta.url), `{\n${Object.keys(units).sort().map(name => `  ${JSON.stringify(name)}: ${JSON.stringify(units[name])}`).join(',\n')}\n}\n`);
console.log(`${Object.keys(units).length} units`);
