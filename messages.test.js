import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { ComponentType } from 'discord.js';
import { howPicked, icons, lobby, ratingList, readResult, result, swapNote, swapRequest, whoLeft } from './messages.js';
import { iconFile, resultPicture, voteCards } from './pictures.js';

const maps = JSON.parse(readFileSync(new URL('./maps.json', import.meta.url), 'utf8'));
const id = n => `1234567890123456${String(n).padStart(3, '0')}`;
const eight = Array.from({ length: 8 }, (_, i) => id(i));

function fullLobby() {
  const votes = Object.fromEntries(eight.map(p => [p, 0]));
  return { size: 4, starter: eight[0], players: eight, votes, closesAt: 0, maps: [1, 2, 3].map(i => ({ name: `${i}`.repeat(80) })) };
}

// Discord refuses the whole message when it breaks one of these limits.
function checkLimits(message) {
  const ids = [];
  let parts = 0, letters = 0;
  (function count(list) {
    for (const c of list) {
      parts++;
      letters += c.content?.length ?? 0;
      if (c.type === ComponentType.TextDisplay) assert.ok(c.content.trim());
      if (c.custom_id) ids.push(c.custom_id);
      if (c.label) assert.ok(c.label.length <= 80);
      if (c.type === ComponentType.ActionRow) assert.ok(c.components.length >= 1 && c.components.length <= 5);
      count([...c.components ?? [], ...(c.accessory ? [c.accessory] : [])]);
    }
  })(message.components);
  assert.ok(parts <= 40, `${parts} parts`);
  assert.ok(letters <= 4000, `${letters} letters`);
  assert.ok(ids.every(i => i.length <= 100));
  assert.equal(new Set(ids).size, ids.length);
}

test('the longest messages stay within the limits of Discord', () => {
  for (const name in icons) icons[name] = id(0);
  checkLimits(lobby(fullLobby(), [{ map: '1'.repeat(80), at: 0 }]));
  checkLimits(result({ size: 4, map: { name: 'x'.repeat(80) }, why: 'Why', teams: [eight.slice(0, 4), eight.slice(4)], note: 'Note' }, 4));
  checkLimits(swapRequest(id(9), { sub: id(8), out: id(0), yes: [id(1)] }, eight));
  checkLimits(whoLeft(id(9), [eight.slice(0, 4), eight.slice(4)].map(team => team.map(p => ({ id: p, name: 'x'.repeat(32) })))));
  const player = (_, i) => ({ id: id(i), rating: i % 2 ? 5 : null, level: 'Much stronger', names: ['A long name in the game', 'Another'] });
  checkLimits(ratingList('Saved.', Array.from({ length: 200 }, player)));
});

test('a result message can be read back', () => {
  const game = { size: 3, map: maps[0], why: 'Won with 4 of 6 votes', teams: [eight.slice(0, 3), eight.slice(3, 6)], note: 'Balanced teams' };
  assert.deepEqual(readResult({ customId: `again:3:${maps[0].name}`, message: result(game, 0) }, maps), game);
});

test('a result can be read back after a swap, without the player who left', () => {
  const game = { size: 2, map: maps[0], why: 'Won with 4 of 4 votes', teams: [eight.slice(0, 2), eight.slice(2, 4)], note: swapNote(eight[3], eight[7], true) };
  assert.deepEqual(readResult({ customId: `again:2:${maps[0].name}`, message: result(game) }, maps), game);
});

test('the swap button goes when it no longer works', () => {
  const labels = (...args) => result({ size: 3, map: maps[0], why: 'Why', teams: [eight.slice(0, 3), eight.slice(3, 6)] }, ...args)
    .components[0].components.flatMap(c => c.components ?? []).map(b => b.label);
  assert.deepEqual(labels(0), ['Next game, same players', 'Vote for new teams · 0 of 4', "Take someone's place"]);
  assert.deepEqual(labels(), ['Next game, same players', "Take someone's place"]);
  assert.deepEqual(labels(undefined, false), ['Next game, same players']);
  assert.deepEqual(labels(null), []);
});

test('the result says how the vote went', () => {
  const post = { ...fullLobby(), votes: { a: 0, b: 0, c: 1 } };
  assert.equal(howPicked(post, post.maps[0]), 'Won with 2 of 3 votes');
  assert.match(howPicked({ ...post, votes: { a: 0, b: 1 } }, post.maps[0]), /tie/);
  assert.match(howPicked({ ...post, votes: {} }, post.maps[0]), /Nobody voted/);
});

test('every map has its pictures, and a map without one still works', () => {
  for (const map of maps.filter(m => m.image)) assert.doesNotMatch(resultPicture(map), /blank/, `${map.name}: run node art/bake.js`);
  assert.match(resultPicture({ name: 'West Lake' }), /blank/);
  for (const name in icons) assert.ok(existsSync(iconFile(name)));
  for (let i = 0; i < maps.length; i += 2) {
    const png = voteCards([maps[i], maps[i + 1] ?? maps[0], { name: 'West Lake' }]);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 472]);
  }
});
