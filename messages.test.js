import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { ComponentType, MessageFlags, UserSelectMenuBuilder } from 'discord.js';
import {
  addDone, addNote, callMessage, changeAgreed, changeChoice, changeDone, changeNote, changeRequest, confessionWords, detailsForm, guessCard, hostControls, howPicked, icons, lobby, lobbyStatsCard, privateCard, profileCard, ratingList, readPrivate, readResult, resolutionWords, result, shareForm, shareStatus, shownCard,
  swapDone, swapNote, swapRequest, whoGoes, whoIsIn, whoIsOut, whoLeavesOne, whoLeavesTwo, whoLeft,
} from './messages.js';
import { EXTRA } from './game.js';
import { bannerPicture, iconFile, resultPicture, voteCards } from './pictures.js';

const maps = JSON.parse(readFileSync(new URL('./maps.json', import.meta.url), 'utf8'));
const id = n => `1234567890123456${String(n).padStart(3, '0')}`;
const eight = Array.from({ length: 8 }, (_, i) => id(i));

function fullLobby() {
  const votes = Object.fromEntries(eight.map(p => [p, 0]));
  return { starter: eight[0], players: eight, votes, closesAt: 0, maps: [1, 2, 3].map(i => ({ name: `${i}`.repeat(80) })) };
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

test('every civ with a described banner has the picture, and other civs get the plain one', () => {
  const civs = JSON.parse(readFileSync(new URL('./civs.json', import.meta.url), 'utf8'));
  for (const [id, { name, title, banner, banner_2 }] of Object.entries(civs)) {
    assert.ok(name && title, id);
    assert.ok(bannerPicture(id).endsWith(banner ? `${id}.webp` : 'blank.webp'), id);
    assert.equal(bannerPicture(`${id}_2`).endsWith(`${id}_2.webp`), !!banner_2, id);
  }
  assert.ok(existsSync(bannerPicture('a_new_civ')) && existsSync(bannerPicture(undefined)));
});

test('a profile fits in a message, with and without a Discord picture', () => {
  const shown = Array.from({ length: 8 }, () => ({ label: 'x'.repeat(30), say: 'x'.repeat(200) }));
  const full = { name: `<@${id(0)}>`, avatar: 'https://example.com/a.png', banner: 'x'.repeat(200), title: 'x'.repeat(60), reason: 'x'.repeat(200), numbers: { games: 1, hours: 1234, civs: 25, maps: 99, often: 'x'.repeat(24) }, battles: { games: 1, units: 1234567, buildings: 99999, orders: 9999999 }, shown, next: 'x'.repeat(200) };
  checkLimits(profileCard(full));
  checkLimits(profileCard({ ...full, avatar: undefined }));

  const stat = { label: 'l'.repeat(28), what: 'w'.repeat(50), say: 's'.repeat(140) }; // the longest chapter has 14 of these
  const stats = lobbyStatsCard({ title: 'Maps and nights', from: 'f'.repeat(130), stats: Array(14).fill(stat) }, ['civs', 'treasury', 'battles', 'habits'].map(c => ({ id: c, title: c })), 'Banner');
  checkLimits(stats);
  assert.deepEqual(stats.allowedMentions, { parse: [] });
  checkLimits(lobbyStatsCard({ title: 'Civs', from: 'f', stats: [{ label: 'l', say: 's' }] }, [], 'Banner')); // the only chapter: no buttons
  assert.deepEqual(profileCard(full).allowedMentions, { parse: [] });
  assert.match(JSON.stringify(profileCard(full)), /\*\*1\*\* game · \*\*1,234\*\* hours · \*\*25\*\* civs, often x+ · \*\*99\*\* maps\\nIn 1 of them: \*\*1,234,567\*\* units · /);
  assert.doesNotMatch(JSON.stringify(profileCard({ ...full, battles: undefined })), /of them|undefined/);
});

test('the longest guess fits, pings nobody and works without a picture', () => {
  const full = { name: `<@${id(0)}>`, avatar: 'https://example.com/a.png', title: 'x'.repeat(100), body: `<@${id(1)}> ${'x'.repeat(2000)}`, sure: 'x'.repeat(200) };
  for (const m of [guessCard(full), guessCard({ ...full, avatar: undefined })]) {
    checkLimits(m);
    assert.deepEqual(m.allowedMentions, { parse: [] });
    assert.ok(!(m.flags & MessageFlags.Ephemeral));
    for (const part of [full.name, `## ${full.title}`, full.body, `-# ${full.sure}`]) assert.ok(JSON.stringify(m).includes(part));
  }
  assert.doesNotMatch(JSON.stringify(guessCard({ ...full, avatar: undefined })), /undefined|accessory/);
});

test('a confession and the resolutions are private until their owner shows them, and then say exactly the same', () => {
  const all = {
    confess: confessionWords({ title: 'x'.repeat(100), fact: 'y'.repeat(200), joke: 'z'.repeat(200) }),
    resolutions: resolutionWords({ title: 'x'.repeat(100), body: `**Try the Mongols.** <@${id(1)}>\n\n${'y'.repeat(2000)}`, sure: 'z'.repeat(200) }),
  };
  for (const [kind, words] of Object.entries(all)) {
    const own = privateCard(kind, words), after = privateCard(kind, words, true), open = shownCard(kind, id(0), words);
    for (const m of [own, after, open]) {
      checkLimits(m);
      assert.deepEqual(m.allowedMentions, { parse: [] });
      assert.ok(JSON.stringify(m).includes(JSON.stringify(words)));
    }
    assert.ok(own.flags & MessageFlags.Ephemeral && after.flags & MessageFlags.Ephemeral && !(open.flags & MessageFlags.Ephemeral));
    assert.equal(readPrivate(own), words);
    assert.ok(JSON.stringify(own).includes(`"${kind}"`) && !JSON.stringify([after, open]).includes(`"${kind}"`)); // the button is gone
  }
  assert.match(JSON.stringify(shownCard('confess', id(0), all.confess)), /<@\d+> confessed/);
  assert.match(JSON.stringify(shownCard('resolutions', id(0), all.resolutions)), /<@\d+>'s New Year's resolutions/);
  assert.match(all.resolutions, /^## x+\n\*\*Try the Mongols\.\*\*[^]*\n-# z+$/);
});

test('the forms of /share and /details fit in Discord\'s private box, and the status of /share never shows a link', () => {
  for (const { title, components: [explanation, field] } of [shareForm(), detailsForm()]) {
    assert.ok(title.length <= 45 && explanation.content.length <= 4000 && field.label.length <= 45 && field.component.placeholder.length <= 100);
  }
  for (const refused of [true, false]) assert.match(shareStatus('*Ana*', refused).content, /\\\*Ana\\\*/);
});

test('the longest messages stay within the limits of Discord', () => {
  for (const name in icons) icons[name] = id(0);
  checkLimits(lobby({ ...fullLobby(), removed: { who: id(9), by: id(8) } }, [{ map: '1'.repeat(80), at: 0 }]));
  const open = { ...fullLobby(), players: eight.slice(0, 7), call: { role: id(10) } };
  checkLimits(lobby({ ...open, votes: { [id(0)]: 0 }, removed: { who: id(9), by: id(8) }, away: [id(10), id(11)] }, [{ map: '1'.repeat(80), at: 0 }]));
  checkLimits(lobby({ ...open, removed: { who: id(9), by: id(8) }, away: [id(10), id(11)] }, [{ map: '1'.repeat(80), at: 0 }]));
  checkLimits(callMessage(id(9), open));
  checkLimits(hostControls(open, id(9), undefined, true));
  checkLimits(whoGoes(id(9), eight.map(p => ({ id: p, name: 'x'.repeat(32) }))));
  checkLimits(result({ size: 4, map: { name: 'x'.repeat(80) }, why: 'Why', teams: [eight.slice(0, 4), eight.slice(4)], note: 'Note' }));
  checkLimits(swapRequest(id(9), { sub: id(8), out: id(0), yes: [id(1)] }, eight));
  checkLimits(whoLeft(id(9), [eight.slice(0, 4), eight.slice(4)].map(team => team.map(p => ({ id: p, name: 'x'.repeat(32) })))));
  checkLimits(result({ size: 4, map: { name: 'x'.repeat(80) }, why: 'Why', teams: [eight.slice(0, 3), eight.slice(3)], note: 'Note' }));
  checkLimits(whoLeft(id(9), [eight.slice(0, 3), eight.slice(3, 7)].map(team => team.map(p => ({ id: p, name: 'x'.repeat(32) })))));
  checkLimits(swapRequest(id(9), { sub: id(8), out: EXTRA, yes: [] }, eight.slice(0, 7)));
  const five = eight.slice(0, 5).map(p => ({ id: p, name: 'x'.repeat(32) }));
  checkLimits(changeChoice(id(9), { swap: true, newTeams: true, add: true, remove: true, alone: true, mod: true }));
  checkLimits(whoIsOut(id(9), [eight.slice(0, 5), eight.slice(5)].map(team => team.map(p => ({ id: p, name: 'x'.repeat(32) })))));
  checkLimits(changeRequest(id(9), { by: id(0), what: `out:${id(5)}`, yes: [id(0)] }, eight));
  checkLimits(whoLeavesOne(id(9), five));
  checkLimits(whoLeavesTwo(id(9), id(7), five));
  checkLimits(changeRequest(id(9), { by: id(0), what: `${id(0)}:${id(5)}`, yes: [id(0)] }, eight));
  checkLimits(whoLeft(id(9), [eight.slice(0, 3), eight.slice(3)].map(team => team.map(p => ({ id: p, name: 'x'.repeat(32) })))));
  const player = (_, i) => ({ id: id(i), rating: i % 2 ? 5 : null, level: 'Far stronger, like 3 average players', names: ['A long name in the game', 'Another'] });
  const unlinked = Array(50).fill('*'.repeat(32));
  checkLimits(ratingList('S'.repeat(300), Array.from({ length: 200 }, player), unlinked));
});

const buttons = message => message.components[0].components.flatMap(c => c.components ?? []).map(b => b.label);

test('the lobby says when a map has won and who has to start the game', () => {
  const words = (players, votes) => {
    const post = { starter: eight[0], players: eight.slice(0, players), votes: Object.fromEntries(votes.map((v, i) => [eight[i], v])), closesAt: 0, maps: maps.slice(0, 3) };
    return lobby(post, []).components[0].components.map(c => c.content ?? '').join('\n');
  };
  const won = `## ${maps[1].name} has won\n-# Waiting for <@${eight[0]}> to start the game`;
  assert.ok(words(5, [1, 1, 1]).includes(won), 'the other 2 cannot change it');
  assert.ok(!words(5, [1, 1, 1]).includes('to vote'));
  assert.ok(words(2, [1, 1]).includes(won));
  for (const [why, players, votes] of [['only 2 of 5', 5, [1, 1]], ['half is not enough', 4, [1, 1, 0, 0]], ['nobody else is in yet', 1, [1]], ['a full lobby starts by itself', 8, [1, 1, 1, 1, 1]]]) {
    assert.ok(!words(players, votes).includes('has won'), why);
  }
});

test('a result message can be read back', () => {
  const game = { size: 3, map: maps[0], why: 'Won with 4 of 6 votes', teams: [eight.slice(0, 3), eight.slice(3, 6)], note: 'Balanced teams' };
  assert.deepEqual(readResult({ customId: `again:3:${maps[0].name}`, message: result(game) }, maps), game);
});

test('every message about a game shows the real team sizes, and it can still be read back', () => {
  const game = { size: 4, map: maps[0], why: 'Won with 5 of 8 votes', teams: [eight.slice(0, 3), eight.slice(3)], note: 'Balanced teams' };
  for (const message of [result(game), changeDone(game, 'new'), changeDone(game, 'discard', id(0)), changeDone(game, `out:${id(0)}`, id(1)), swapDone(game, id(8), id(0))]) {
    assert.match(JSON.stringify(message), new RegExp(`3v5 on ${maps[0].name}`));
    assert.doesNotMatch(JSON.stringify(message), /4v4/);
  }
  assert.deepEqual(readResult({ customId: `again:4:${maps[0].name}`, message: result(game) }, maps), game);
});

test('the rating list says which accounts are not linked yet, 10 at a time', () => {
  const list = unlinked => JSON.stringify(ratingList('Saved.', [], unlinked));
  assert.doesNotMatch(list([]), /Not linked yet/);
  assert.match(list(['Ivy', 'Kes_trel']), /Not linked yet\*\*\\nIvy · Kes\\\\_trel\\n-# Scout counts them as average/);
  const many = list(Array.from({ length: 12 }, (_, i) => `Name${i}`));
  assert.match(many, /Name9 · and 2 more/);
  assert.doesNotMatch(many, /Name10/);
});

test('a result can be read back after a swap, without the player who left', () => {
  const game = { size: 2, map: maps[0], why: 'Won with 4 of 4 votes', teams: [eight.slice(0, 2), eight.slice(2, 4)], note: swapNote(eight[3], eight[7], true) };
  assert.deepEqual(readResult({ customId: `again:2:${maps[0].name}`, message: result(game) }, maps), game);
});

test('only mods can remove players, and only an open lobby can call for players', () => {
  const labels = (post, mod) => hostControls(post, id(9), undefined, mod).components[0].components.map(b => b.label);
  const open = { ...fullLobby(), players: eight.slice(0, 5) };
  assert.deepEqual(labels(open, false), ['Start now', 'Add my voice channel', 'Call for players', 'Cancel game']);
  assert.deepEqual(labels(open, true), ['Start now', 'Add my voice channel', 'Call for players', 'Remove a player', 'Cancel game']);
  assert.deepEqual(labels(fullLobby(), false), ['Start now', 'Cancel game']);
});

test('a call counts down and loses its button when the game is full', () => {
  const call = { role: id(10) };
  const open = JSON.stringify(callMessage(id(9), { ...fullLobby(), players: eight.slice(0, 7), call }));
  assert.match(open, /Room for 1 more player"/);
  assert.ok(open.includes(`<@&${id(10)}>`));
  assert.doesNotMatch(JSON.stringify(callMessage(id(9), { ...fullLobby(), call })), /custom_id/);
});

test('a lobby says who removed a player, until that player is back', () => {
  const post = { ...fullLobby(), players: eight.slice(0, 7), removed: { who: eight[7], by: id(9) } };
  assert.match(JSON.stringify(lobby(post, [])), /removed/);
  assert.doesNotMatch(JSON.stringify(lobby({ ...post, players: eight }, [])), /removed/);
});

test('the buttons go when they no longer work', () => {
  const labels = (...args) => buttons(result({ map: maps[0], why: 'Why', teams: [eight.slice(0, 4), eight.slice(4)] }, ...args));
  assert.deepEqual(labels(), ['Next game', 'Change or discard', "Take someone's place"]);
  assert.deepEqual(labels('changed'), labels());
  assert.deepEqual(labels('over'), ['Next game']);
  assert.deepEqual(labels('gone'), []);
});

test('a friend can join a game as an extra player while there is room', () => {
  const five = { map: maps[0], why: 'Why', teams: [eight.slice(0, 2), eight.slice(2, 5)] };
  assert.deepEqual(buttons(result(five)), ['Next game', 'Change or discard', 'Join this game']);
  const names = five.teams.map(team => team.map(p => ({ id: p, name: p })));
  assert.deepEqual(whoLeft(id(9), names).components.at(-1).components.map(b => [b.custom_id, b.label]), [[`left:${id(9)}:${EXTRA}`, 'Join as an extra player']]);
  const full = [eight.slice(0, 4), eight.slice(4)].map(team => team.map(p => ({ id: p, name: p })));
  assert.equal(whoLeft(id(9), full).components.length, 2, 'no room for a ninth');
  const request = JSON.stringify(swapRequest(id(9), { sub: id(8), out: EXTRA, yes: [] }, eight.slice(0, 5)));
  assert.match(request, /Confirm · 0 of 1/);
  assert.doesNotMatch(request, /<@extra>/);
  for (const message of [swapNote(id(8), EXTRA, true), JSON.stringify(swapDone(five, id(8), EXTRA))]) assert.match(message, new RegExp(`<@${id(8)}> joined`));
});

test('people only see the changes they can ask for', () => {
  const choice = can => { const { content, components: [{ components }] } = changeChoice(id(9), can); return [content, ...components.map(b => b.label)].join(' | '); };
  const player = { swap: true, newTeams: true, remove: true };
  assert.equal(choice(player), '**What do you want to do?** More than half the players have to agree. | Swap two players | New teams from Scout | Remove a player | Discard game');
  assert.match(choice({ ...player, newTeams: false, alone: true }), /agree. You can discard the game alone. \| Swap two players \| Remove a player \| Discard game$/);
  assert.match(choice({ ...player, alone: true, mod: true }), /agree. You can remove a player or discard the game alone. \| Swap/);
  assert.equal(choice({ remove: true, alone: true, mod: true }), '**What do you want to do?** You can remove a player or discard the game alone. | Remove a player | Discard game');
  assert.equal(choice({ alone: true, mod: true }), '**Discard this game?** Scout forgets these teams. | Discard game');
  assert.match(choice({ ...player, add: true, alone: true, mod: true }), /agree. You can add players, remove a player or discard the game alone. \| .* \| Add players \| Remove a player \| Discard game$/);
  assert.equal(choice({ add: true, alone: true, mod: true }), '**What do you want to do?** You can add players or discard the game alone. | Add players | Discard game', 'a 1v1 can still grow');
});

test('a request says what changes, and what it leaves behind', () => {
  const [a, b, c] = eight, what = `${a}:${b}`;
  const game = { map: maps[0], why: 'Why', teams: [[a, c], [b, eight[3]]] };
  const first = whoLeavesOne(id(9), [{ id: a, name: 'Ana' }]).components[0].components[0].custom_id;
  assert.equal(first, `pick:${id(9)}:${a}`);
  assert.equal(whoLeavesTwo(id(9), a, [{ id: b, name: 'Ben' }]).components[0].components[0].custom_id, `ask:${id(9)}:${what}`);
  const request = JSON.stringify(changeRequest(id(9), { by: c, what, yes: [c] }, game.teams.flat()));
  assert.match(request, new RegExp(`<@${c}> wants to swap <@${a}> and <@${b}>`));
  assert.match(request, /3 of the 4 players have to agree/);
  assert.match(request, /Agree · 1 of 3/);
  assert.match(JSON.stringify(changeDone(game, what)), new RegExp(`2v2 on ${maps[0].name} · <@${a}> and <@${b}> swapped by group vote, see below`));
  assert.match(JSON.stringify(changeDone(game, 'discard')), /discarded by group vote"/);
  assert.match(JSON.stringify(changeAgreed({ what: 'new', yes: [a] })), /Teams changed · agreed by/);
  assert.deepEqual(['new', what].map(w => changeNote(w, true)), ['Balanced teams, changed by group vote', `<@${a}> and <@${b}> swapped by group vote`], 'Scout cannot promise that a swap is balanced');
  assert.equal(changeNote('new', false), 'Teams changed by group vote');
});

test('removing a player says who is out and who decided it', () => {
  const [a, b, c] = eight, what = `out:${a}`, game = { map: maps[0], why: 'Why', teams: [[a, c], [b]] };
  const rows = whoIsOut(id(9), [[{ id: a, name: 'Ana' }], [{ id: b, name: 'Ben' }]]);
  assert.deepEqual(rows.components.flatMap(r => r.components.map(p => p.custom_id)), [`ask:${id(9)}:${what}`, `ask:${id(9)}:out:${b}`]);
  assert.match(rows.content, /remove yourself without a vote/);
  assert.doesNotMatch(whoIsOut(id(9), [[], []], true).content, /vote/, 'mods never need one');
  const request = JSON.stringify(changeRequest(id(9), { by: b, what, yes: [b] }, game.teams.flat()));
  assert.match(request, new RegExp(`<@${b}> wants to remove <@${a}>\\*\\*`));
  assert.match(request, new RegExp(`2 of the 3 players have to agree, or just <@${a}> or a Scout mod\\.`));
  assert.match(JSON.stringify(changeRequest(id(9), { by: b, what: 'discard', yes: [b] }, eight)), /agree, or just the host or a Scout mod\./);
  assert.equal(changeNote(what, true), `Balanced teams · <@${a}> removed by group vote`);
  assert.equal(changeNote(what, false, b), `<@${a}> removed by <@${b}>`);
  assert.equal(changeNote(what, false, a), `<@${a}> left`);
  assert.match(JSON.stringify(changeDone(game, what, b)), new RegExp(`2v1 on ${maps[0].name} · <@${a}> removed by <@${b}>, see below`));
  assert.match(JSON.stringify(changeDone(game, 'discard', b)), new RegExp(`discarded by <@${b}>"`));
});

test('adding players says who is in and who decided it', () => {
  const [a, b, c, d] = eight, game = { map: maps[0], why: 'Why', teams: [[a], [b]] };
  const { content, components: [{ components: [menu] }] } = whoIsIn(id(9), 3);
  assert.match(content, /^\*\*Who else is playing\?\*\* There is room for 3 more\./);
  assert.deepEqual([menu.custom_id, menu.max_values], [`add:${id(9)}`, 3]);
  assert.ok(new UserSelectMenuBuilder(menu).toJSON(), 'Discord accepts this menu');
  assert.equal(whoIsIn(id(9), 3, 'Already in.').content, 'Already in.');
  assert.equal(addNote([c, d], a, true), `Balanced teams · <@${c}> <@${d}> added by <@${a}>`);
  assert.equal(addNote([c], a, false), `<@${c}> added by <@${a}>`);
  assert.match(JSON.stringify(addDone(game, [c], a)), new RegExp(`1v1 on ${maps[0].name} · <@${c}> added by <@${a}>, new teams below`));
});

test('a lobby says who starts it, how much room is left and who else played last time', () => {
  const words = post => JSON.stringify(lobby(post, []));
  const five = { ...fullLobby(), players: eight.slice(0, 5), votes: { [eight[0]]: 0 }, away: [eight[4], eight[6]] };
  assert.match(words(five), /5 players · room for 3 more/);
  assert.match(words(five), new RegExp(`<@${eight[0]}> starts the game when everyone is here · still to vote: <@${eight[1]}>`));
  assert.match(words(five), new RegExp(`Also played last game: <@${eight[6]}> ·`), 'without the one who is back');
  assert.doesNotMatch(words({ ...fullLobby(), away: [id(9)] }), /starts the game|room for|last game/);
  assert.doesNotMatch(words({ ...five, players: [], votes: {} }), /starts the game/);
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
