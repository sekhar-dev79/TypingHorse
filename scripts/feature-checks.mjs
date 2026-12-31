import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';

/** Pure modules checked here. verify.mjs turns them into JavaScript first. */
export const featureFiles = ['data/boards', 'app/routes', 'app/pages', 'data/guides', 'lib/faults', 'lib/letters', 'lib/books', 'components/games/gameWords', 'components/games/rideRules', 'components/games/cometRules', 'components/games/bowRules', 'components/games/towerRules', 'components/games/flightRules', 'components/games/lanternRules'];
/** The same "random" numbers every time, so a failure can be looked at again. */
function seeded(seed) { let state = seed; return () => { state = (state * 16807) % 2147483647; return state / 2147483647; }; }
const day = 86_400_000;

export async function verifyFeatures(load) {
  await verifyReplay(load); await verifyMistakes(load); await verifySettings(load); await verifyOwnTheme(load); await verifyPractice(load); await verifyRide(load); await verifyComet(load); await verifyBow(load); await verifyTower(load); await verifyFlight(load); await verifyLake(load); await verifyPages(load); await verifyFaults(load); await verifyRideTexts(load); await verifyBoards(load);
}

/** Every address has its own words for search engines, and every link in a guide leads somewhere. */
async function verifyPages(load) {
  const { everyPage, fullTitle, testLengths } = await load('app/pages'), { guides } = await load('data/guides'), { appModes, gameRoutes } = await load('app/routes');
  const pages = everyPage(), paths = new Set(pages.map(page => page.path));
  assert.equal(paths.size, pages.length); assert.equal(pages.length, appModes.length + gameRoutes.length + testLengths.length + 1 + guides.length);
  assert.equal(new Set(pages.map(page => page.title)).size, pages.length); assert.equal(new Set(pages.map(page => page.description)).size, pages.length);
  for (const page of pages) {
    assert.ok(fullTitle(page).length <= 65 && page.description.length <= 160, `${page.path} is too long for a search result`);
    await fs.access(`public/og/${page.image}.jpg`);
  }
  for (const guide of guides) assert.ok(paths.has(`/${guide.action.to}`), `${guide.slug} leads nowhere`);
  assert.deepEqual(pages.filter(page => !page.found).map(page => page.path), ['/activity', '/profile', '/settings']);
}

/** The database knows the text of every day. If the texts here change, its list has to change with them. */
async function verifyRideTexts(load) {
  const { dailyRide } = await load('lib/daily'), file = 'supabase/leaderboards.sql', sql = await fs.readFile(file, 'utf8');
  const marks = Array.from({ length: 1098 }, (_, index) => createHash('md5').update(dailyRide(new Date(2026, 11, 30 + index, 12)).words.join(' ')).digest('hex').slice(0, 8)).join('');
  if (process.argv.includes('--write-rides')) { await fs.writeFile(file, sql.replace(/select '[0-9a-f]*' as list/, `select '${marks}' as list`)); return; }
  assert.ok(sql.includes(`select '${marks}' as list`), 'The daily texts changed. Run "npm test -- --write-rides", then run supabase/leaderboards.sql again.');
}

/** The database knows every board and the everyday words of the speed tests. */
async function verifyBoards(load) {
  const { boards, boardForRun } = await load('data/boards'), { WORD_LIST } = await load('data/words'), { gameRoutes } = await load('app/routes'), file = 'supabase/leaderboards.sql', sql = await fs.readFile(file, 'utf8');
  assert.equal(new Set(boards.map(board => board.id)).size, boards.length); assert.equal(new Set(boards.map(board => board.mode || board.id)).size, boards.length);
  for (const game of gameRoutes) assert.ok(boards.some(board => board.group === game), `${game} has no board`);
  assert.equal(boardForRun('test', 'Simple English \u00b7 60s').id, 'test-60'); assert.equal(boardForRun('practice', 'Simple English \u00b7 60s'), undefined); assert.equal(boardForRun('test', 'Simple English \u00b7 60s \u00b7 numbers'), undefined);
  assert.equal(boardForRun('game', 'Wild Ride \u00b7 Meadow').id, 'ride-trot'); assert.equal(boardForRun('game', 'Typing Grand Prix \u00b7 Anyone \u00b7 25 words').id, 'race'); assert.equal(boardForRun('game', 'Key Garden').id, 'garden');
  const text = value => `'${value.replaceAll("'", "''")}'`, kind = board => board.group === 'tests' ? 'test' : board.mode ? 'game' : 'none';
  const list = `-- boards:start\ninsert into public.boards(id, kind, unit, mode, most, per_second, accuracy) values\n${boards.map(board => `  (${text(board.id)}, '${kind(board)}', '${board.unit}', ${text(board.mode)}, ${board.most}, ${board.perSecond}, ${board.accuracy})`).join(',\n')}\non conflict (id) do update set kind = excluded.kind, unit = excluded.unit, mode = excluded.mode, most = excluded.most, per_second = excluded.per_second, accuracy = excluded.accuracy;\ninsert into public.board_words(word) select unnest(string_to_array(${text(WORD_LIST.slice(0, 200).join(' '))}, ' ')) on conflict do nothing;\n-- boards:end`;
  if (process.argv.includes('--write-boards')) { await fs.writeFile(file, sql.replace(/-- boards:start[\s\S]*-- boards:end/, () => list)); return; }
  assert.ok(sql.includes(list), 'The boards changed. Run "npm test -- --write-boards", then run supabase/leaderboards.sql again.');
}

async function verifyFaults(load) {
  const { describeFault } = await load('lib/faults'), site = 'https://www.typinghorse.com';
  const fault = (message, stack) => Object.assign(new Error(message), { stack });
  const told = describeFault(fault('Cannot read "my private text" of undefined', `Error\n    at run (${site}/assets/index-a.js:1:20)\n    at x (${site}/games?code=secret#race=ABC:1:2)`), site);
  assert.ok(told.message.startsWith('Error: Cannot read') && !/private/.test(told.message)); assert.ok(told.place.includes('/assets/index-a.js:1:20') && !/secret|race=/.test(told.place));
  assert.equal(describeFault('text', site), null); assert.equal(describeFault(fault('x', 'at chrome-extension://abc/x.js'), site), null); assert.equal(describeFault(fault('x', 'at https://elsewhere.example/a.js'), site), null);
  assert.ok(describeFault(fault('y'.repeat(900), `at ${site}/a.js`), site).message.length <= 300);
}

async function verifyOwnTheme(load) {
  const { buildOwnTheme, contrast } = await load('themes/themes'), random = seeded(41), colour = () => `#${Math.floor(random() * 0xffffff).toString(16).padStart(6, '0')}`;
  for (let round = 0; round < 600; round++) {
    const picked = Object.fromEntries(['page', 'sheet', 'ink', 'accent', 'silk', 'wrong', 'rail'].map(key => [key, colour()])), made = buildOwnTheme(picked);
    for (const text of ['textPrimary', 'textSecondary', 'textMuted', 'accent']) for (const under of ['background', 'cardBg']) assert(contrast(made[text], made[under]) >= 4.49, `${text} can be read on ${under} whatever colours are picked: ${JSON.stringify(picked)}`);
  }
}

async function verifyReplay(load) {
  const { TypingEngine } = await load('core/TypingEngine'), { ReplayPlayer, readStory, momentLabel } = await load('core/replay'), { BACK, readReplay } = await load('core/replayLog');
  let now = 1000; const event = key => ({ key, preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false });
  const engine = new TypingEngine(0, 0, {}, () => now); engine.loadText('the quick horse');
  // Fast start, a wrong letter that is put right, a long stop, then a slow finish.
  const presses = [...[...'the '].map(key => [key, 80]), ['q', 90], ['x', 90], ['Backspace', 300], ...[...'uick '].map(key => [key, 120]), ['h', 2600], ...[...'orse'].map(key => [key, 400])], moments = [];
  for (const [key, gap] of presses) { now += gap; engine.processKey(event(key)); const { currentWordIndex, currentCharIndex, correctChars } = engine.getState(); moments.push([currentWordIndex, currentCharIndex, correctChars]); }
  const run = engine.getState(); assert.ok(run.isFinished && run.replay, 'a finished run can be replayed');
  const log = readReplay(JSON.parse(JSON.stringify(run.replay))); assert.ok(log, 'a replay survives being saved');
  assert.deepEqual(log.gaps, presses.map(([, gap], index) => index ? gap : 0), 'every gap is kept to the millisecond'); assert.equal([...log.keys].filter(key => key === BACK).length, 1);
  const player = new ReplayPlayer(log); let at = 0;
  moments.forEach((moment, index) => { at += log.gaps[index]; const { state } = player.seek(at); assert.deepEqual([state.currentWordIndex, state.currentCharIndex, state.correctChars], moment, `press ${index + 1} looks the same in the replay`); });
  assert.equal(player.seek(at).state.wpm, run.wpm, 'the replay ends at the speed that was measured'); assert.equal(player.seek(at).state.accuracy, run.accuracy);
  const before = player.seek(at - 1700 - 1000).state; assert.equal(before.currentWordIndex, 2, 'the long stop is in the replay too'); assert.equal(player.seek(-1).state.correctChars, 0, 'it can go back to before the first key');
  const story = readStory(log); assert.deepEqual(story.marks.map(mark => mark.kind), ['mistake', 'pause']); assert.deepEqual([story.marks[0].expected, story.marks[0].typed, story.marks[0].word], ['u', 'x', 'quick']); assert.equal(story.marks[1].ms, 2600); assert.equal(story.fixes, 1);
  assert.equal(momentLabel(67_400), '1:07'); for (const bad of [null, {}, { ...log, gaps: [1] }, { ...log, gaps: log.gaps.map(() => 'a') }]) assert.equal(readReplay(bad), null, 'a broken replay is not played');
  const timed = run.keyStats.find(row => row.key === 'o'); assert.equal(timed.ms, 400, 'the time to reach each key is measured');
}

async function verifyMistakes(load) {
  const { mistakeBook, openMistakes, mistakeFocus, plainWord, clearedIn, CLEAN_TO_FIX } = await load('lib/mistakes'), { generateByType } = await load('utils/wordGenerator'), now = Date.parse('2026-12-30T12:00:00Z');
  const run = (days, missed, cleared = []) => ({ id: String(days), kind: 'test', mode: '', occurred_at: new Date(now - days * day).toISOString(), data: { missedWords: missed.map(([word, count]) => ({ word, count })), clearedWords: cleared.map(([word, count]) => ({ word, count })) } });
  const book = mistakeBook([run(0, [['Their,', 1]]), run(3, [['their', 2], ['because', 2]]), run(60, [['weird', 4]]), run(1, [], [['because', CLEAN_TO_FIX]])], now);
  assert.equal(plainWord('"Their,'), 'their'); assert.deepEqual(book.map(row => [row.word, row.misses, row.fixed]), [['their', 3, false], ['weird', 4, false], ['because', 2, true]], 'recent mistakes come first, and three clean goes close a word');
  assert.deepEqual(openMistakes([run(3, [['their', 1]]), run(2, [], [['their', 3]]), run(1, [['their', 1]])]).map(row => row.word), ['their'], 'a word that goes wrong again comes back');
  const word = (text, status = 'correct') => ({ completed: true, chars: [...text].map(char => ({ char, status })) }); assert.deepEqual(clearedIn([word('horse'), word('horse'), word('saddle'), word('other')], [{ word: 'saddle' }], new Set(['horse', 'saddle'])), [{ word: 'horse', count: 2 }]);
  const drill = generateByType('mistakes', 120, ['the', 'and', 'house', 'there', 'them'], mistakeFocus([run(0, [['their', 1], ['because', 1]])])); assert.equal(drill.length, 120); assert.ok(drill.filter(text => text === 'their').length >= 12, 'words from the book come back again and again');
}

async function verifySettings(load) {
  const { cleanSettings, defaultSettings, readSettings } = await load('core/settings'), { settingsFile, readSettingsFile, readPresets } = await load('lib/presets'), { layoutIds, layouts, remapKey, sameHandShift, qwertyTwin } = await load('core/layouts'), { twists, cleanTwists, twistText } = await load('data/twists'), { dailyRide } = await load('lib/daily'), { rosettes, newRosettes } = await load('lib/rosettes');
  assert.deepEqual(cleanSettings({ version: 3, layout: 'sideways', fontSize: 900, gameSounds: 'loud', scenery: 'light' }).layout, defaultSettings.layout, 'unknown choices fall back'); assert.equal(cleanSettings({ version: 3, scenery: 'light' }).scenery, 'light'); assert.ok(cleanSettings({ version: 3, fontSize: 900 }).fontSize < 10); assert.deepEqual(readSettings('{broken'), defaultSettings);
  const file = settingsFile({ ...defaultSettings, layout: 'focus' }, 'paddock', null, [{ id: 'a', name: 'Evening', theme: null, settings: { ...defaultSettings, blindMode: true } }]), back = readSettingsFile(file); assert.equal(back.settings.layout, 'focus'); assert.equal(back.presets[0].settings.blindMode, true); assert.equal(readSettingsFile('{"app":"Other"}'), null); assert.deepEqual(readPresets('nope'), []);
  for (const id of layoutIds) { const keys = layouts[id].plain.flatMap(row => [...row]); for (const letter of 'abcdefghijklmnopqrstuvwxyz') assert.ok(keys.includes(letter), `${id} has the letter ${letter}`); }
  assert.deepEqual([remapKey('KeyS', false, 'dvorak'), remapKey('KeyS', true, 'colemak'), remapKey('Enter', false, 'dvorak'), qwertyTwin('o', 'dvorak')], ['o', 'R', null, 's']); assert.ok(sameHandShift('KeyA', 'ShiftLeft') && !sameHandShift('KeyA', 'ShiftRight') && !sameHandShift('KeyB', 'ShiftLeft'));
  assert.deepEqual(cleanTwists(['flip', 'shout', 'mirror', 'gone']).map(twist => twist.id), ['shout', 'mirror'], 'one twist of each kind'); const text = id => twistText(['Quick', 'horses', 'jump.'], twists.filter(twist => twist.id === id)).join(' ');
  assert.deepEqual(['shout', 'reverse', 'cipher', 'pig', 'echo'].map(text), ['QUICK HORSES JUMP.', 'kciuQ sesroh .pmuj', 'Dhvpx ubefrf whzc.', 'Ickquay orseshay umpjay.', 'QQuuiicckk hhoorrsseess jjuummpp..']);
  const first = dailyRide(new Date('2026-12-31T00:10:00')), later = dailyRide(new Date('2026-12-31T23:50:00')); assert.deepEqual(first, later, 'one text for the whole day'); assert.notDeepEqual(first.words, dailyRide(new Date('2027-01-01T12:00:00')).words); assert.ok(first.words.length > 20 && first.words.every(word => /^[\x21-\x7e]+$/.test(word)));
  const session = { id: 'one', kind: 'test', mode: 'x', occurred_at: '2026-12-30T10:00:00Z', data: { outcome: 'completed', wpm: 47, accuracy: 100, correctChars: 240, elapsedMs: 60000, configuration: { textType: 'words', testMode: 'time', duration: 60 } } }; const won = newRosettes([session], [], 'one').map(row => row.id); for (const id of ['runs-1', 'speed-25', 'speed-45', 'clean-1']) assert.ok(won.includes(id), `${id} is won`); assert.ok(!won.includes('speed-70')); assert.equal(rosettes([], []).filter(row => row.won).length, 0);
}

async function verifyPractice(load) {
  const { letterPath, letterOrder, FIRST_LETTERS } = await load('lib/letters'), { generateLetters } = await load('utils/wordGenerator'), { openAt, pageCount, chapterStart, books } = await load('lib/books');
  assert.equal(new Set(letterOrder).size, 26); const fresh = letterPath([], 25); assert.equal(fresh.open.length, FIRST_LETTERS); assert.equal(fresh.next, letterOrder[FIRST_LETTERS]);
  const run = (at, keys, ms, errors = 0) => ({ id: String(at), kind: 'practice', mode: '', occurred_at: new Date(at * day).toISOString(), data: { wpm: 30, keyStats: [...keys].map(key => ({ key, attempts: 30, errors, ms })) } });
  assert.equal(letterPath([run(1, 'enitrl', 400)], 25).open.length, FIRST_LETTERS + 1, 'six quick clean letters open the seventh'); assert.equal(letterPath([run(1, 'enitrl', 400)], 50).open.length, FIRST_LETTERS, 'a higher goal is harder'); assert.equal(letterPath([run(1, 'enitrl', 400, 6)], 25).open.length, FIRST_LETTERS, 'speed without accuracy does not count');
  assert.equal(letterPath([run(1, 'enitrl', 400), run(2, 'enitrl', 900, 9)], 25).open.length, FIRST_LETTERS + 1, 'a bad day does not close a letter'); assert.equal(letterPath([run(1, 'enitr', 400), run(2, 'l', 900)], 25).focus, 'l', 'the slowest open letter is worked on'); assert.equal(letterPath([run(1, letterOrder, 200)], 25).next, null);
  for (let count = FIRST_LETTERS; count <= 26; count += 4) { const open = letterOrder.slice(0, count), focus = open[count - 1], words = generateLetters(300, open, focus); assert.equal(words.length, 300); assert.ok(words.every(word => word.length > 1 && [...word].every(letter => open.includes(letter))), `${count} letters are enough for every word`); assert.ok(words.filter(word => word.includes(focus)).length > 110, `${focus} comes up often`); }
  for (const { id } of books) {
    const book = JSON.parse(await fs.readFile(`public/data/books/${id}.json`, 'utf8')), total = pageCount(book); assert.ok(total > 50);
    assert.ok(book.chapters.every(chapter => chapter.title && chapter.pages.every(page => page.length > 120 && page.length < 760 && /^[\x20-\x7e]+$/.test(page) && page === page.trim() && !page.includes('  '))), `${id} can be typed on any keyboard`);
    assert.deepEqual([openAt(book, 0).page, openAt(book, 0).chapter], [1, 0]); const second = openAt(book, chapterStart(book, 1)); assert.deepEqual([second.chapter, second.page], [1, 1]); assert.equal(openAt(book, total + 9).page, book.chapters.at(-1).pages.length, 'the last page is the last page');
  }
}

const bagFor = async (load, seed, trouble = []) => (await load('components/games/gameWords')).wordBag(trouble, seeded(seed));
async function verifyRide(load) {
  const rules = await load('components/games/rideRules'), { wordRecord } = await load('components/games/gameWords');
  for (const level of rules.rideLevels) {
    // Typing a fifth faster than the level asks clears twenty fences. Typing nothing ends the ride.
    const ride = rules.newRide(level, await bagFor(load, 5)), gap = 12 / (level.wpm * 1.45); let wait = 0;
    for (let step = 0; step < 40_000 && ride.cleared < 20 && !ride.over; step++) { rules.advanceRide(ride, .02); wait += .02; while (wait >= gap) { wait -= gap; const hurdle = rules.currentHurdle(ride); if (hurdle) assert.notEqual(rules.pressRide(ride, hurdle.choices[hurdle.picked ?? 0].word[hurdle.typed]), 'wrong'); } }
    assert.equal(ride.cleared, 20, `${level.label} can be ridden`); assert.equal(ride.shoes, rules.SHOES); assert.ok(ride.score >= 2000);
    const idle = rules.newRide(level, await bagFor(load, 6)); const events = []; for (let step = 0; step < 20_000 && !idle.over; step++) events.push(...rules.advanceRide(idle, .02)); assert.equal(events.filter(row => row.type === 'crash').length, rules.SHOES); assert.ok(events.some(row => row.type === 'over')); assert.equal(wordRecord(idle.goes, new Set()).missedWords.length > 0, true);
  }
  const ride = rules.newRide(rules.rideLevels[1], await bagFor(load, 8)); ride.hurdles.forEach(hurdle => { if (hurdle.choices.length > 1) assert.notEqual(hurdle.choices[0].word[0], hurdle.choices[1].word[0], 'the first letter chooses the way'); }); assert.equal(rules.pressRide(ride, '1'), 'wrong');
}
async function verifyComet(load) {
  const rules = await load('components/games/cometRules'), { wordRecord } = await load('components/games/gameWords');
  for (const level of rules.cometLevels) {
    const watch = rules.newWatch(level, await bagFor(load, 11), seeded(12)), gap = 12 / (level.wpm * 1.5); let wait = 0, most = 0;
    for (let step = 0; step < 60_000 && !watch.over; step++) { rules.advanceWatch(watch, .02); wait += .02; most = Math.max(most, watch.rocks.length); assert.equal(new Set(watch.rocks.map(rock => rules.rockWord(rock)[0])).size === watch.rocks.length || watch.rocks.some(rock => rock.big), true, 'no two rocks start with the same letter'); while (wait >= gap) { wait -= gap; const rock = watch.rocks.find(item => item.id === watch.target) ?? [...watch.rocks].sort((a, b) => a.left - b.left)[0]; if (rock) rules.pressWatch(watch, rules.rockWord(rock)[rock.typed]); } }
    assert.ok(watch.won, `${level.label} can be won`); assert.ok(most <= 12); const idle = rules.newWatch(level, await bagFor(load, 13), seeded(14)); for (let step = 0; step < 30_000 && !idle.over; step++) rules.advanceWatch(idle, .02); assert.ok(idle.over && !idle.won && idle.shields === 0);
    assert.equal(wordRecord(idle.goes, new Set()).missedWords.reduce((sum, row) => sum + row.count, 0), rules.SHIELDS);
  }
  const watch = rules.newWatch(rules.cometLevels[1], () => 'horse', seeded(3)); for (let step = 0; step < 60; step++) rules.advanceWatch(watch, .02); assert.equal(rules.pressWatch(watch, 'h').result, 'right'); assert.equal(rules.pressWatch(watch, 'x').result, 'wrong'); assert.equal(rules.pressWatch(watch, 'Backspace').result, 'let go'); assert.equal(watch.rocks[0].typed, 0);
}
async function verifyBow(load) {
  const { lineGoes } = await load('components/games/gameWords'); assert.deepEqual(lineGoes("She walks. Don't stop", new Set([5, 7, 9])), [{ word: 'She', errors: 0, done: true }, { word: 'walks', errors: 2, done: true }, { word: "Don't", errors: 0, done: true }, { word: 'stop', errors: 0, done: true }], 'a slip belongs to the word it is in');
  const rules = await load('components/games/bowRules');
  for (const level of rules.bowLevels) { const lines = rules.bowLines(level.letters, seeded(4)); assert.equal(lines.length, rules.ARROWS); assert.equal(new Set(lines).size, rules.ARROWS, 'ten different lines'); assert.ok(lines.every(line => line.length >= level.letters[0] && line.length <= level.letters[1])); }
  const line = 'The horse ran home.', random = seeded(9), clean = rules.scoreArrow(line, 0, 3, 40, random); assert.equal(clean.rings, 10); assert.ok(clean.inner); for (let errors = 1; errors < 8; errors++) { const arrow = rules.scoreArrow(line, errors, 3, 40, random); assert.ok(arrow.rings < 10 && arrow.rings >= 0); assert.ok(arrow.rings <= rules.scoreArrow(line, errors - 1, 3, 40, () => .5).rings + 1); } assert.ok(rules.scoreArrow(line, 0, 60, 40, random).rings < 9, 'a tired arm drifts'); assert.equal(rules.scoreArrow(line, 20, 3, 40, random).rings, 0); assert.equal(rules.bowTotal([clean, clean]), 20);
}
async function verifyTower(load) {
  const rules = await load('components/games/towerRules');
  const clean = rules.newTower(rules.towerLevels[1], await bagFor(load, 21), seeded(22)), named = []; for (let floor = 0; floor < 32; floor++) for (const letter of clean.word) named.push(...rules.pressTower(clean, letter).events.filter(event => event.type === 'landmark').map(event => event.name)); assert.equal(clean.floors.length, 32); assert.equal(clean.lean, 0, 'clean floors stand straight'); assert.deepEqual(named, ['the Leaning Tower of Pisa', 'Big Ben']);
  const rough = rules.newTower(rules.towerLevels[1], await bagFor(load, 23), seeded(24)); for (let step = 0; step < 40_000 && !rough.over; step++) rules.advanceTower(rough, .05); assert.ok(rough.over && Math.abs(rough.lean) >= 1, 'a tower nobody looks after falls'); assert.equal(rules.pressTower(rough, 'a'), null);
  const mend = rules.newTower(rules.towerLevels[0], await bagFor(load, 25), seeded(26)); rules.pressTower(mend, '1'); for (const letter of mend.word) rules.pressTower(mend, letter); const leaning = Math.abs(mend.lean); assert.ok(leaning > 0); for (const letter of mend.word) rules.pressTower(mend, letter); assert.ok(Math.abs(mend.lean) < leaning, 'a clean floor pulls it back');
}
async function verifyFlight(load) {
  const rules = await load('components/games/flightRules');
  for (const level of rules.flightLevels) {
    const text = rules.flightText(level.letters, seeded(31)); assert.ok(text.length >= level.letters * .8 && text.length <= level.letters * 1.6, `${level.label} is about as long as it says`); assert.ok(/^[\x20-\x7e]+$/.test(text));
    const fly = wpm => { const flight = rules.newFlight(level, text), gap = 12 / wpm; let wait = 0, rings = 0; for (let step = 0; step < 100_000 && !flight.over; step++) { rules.advanceFlight(flight, .02); wait += .02; while (wait >= gap && !flight.over) { wait -= gap; if (rules.pressFlight(flight, text[flight.typed]) === 'ring') rings++; } } return { flight, rings }; };
    const good = fly(level.wpm * 1.1); assert.ok(good.flight.landed, `${level.label} can be flown`); assert.equal(good.rings, rules.ringCount(text)); assert.ok(good.flight.rings.every(ring => ring === 'gold')); assert.ok(!fly(level.wpm * .35).flight.landed, 'far too slow ends in the water');
  }
  const flight = rules.newFlight(rules.flightLevels[0], 'a'.repeat(120)); assert.equal(rules.advanceFlight(flight, 60), null, 'nothing moves before the first key'); assert.equal(flight.height, .62); rules.pressFlight(flight, 'b'); for (let index = 0; index < rules.RING_GAP; index++) rules.pressFlight(flight, 'a'); assert.deepEqual(flight.rings, ['silver'], 'a slip costs the gold');
}
async function verifyLake(load) {
  const rules = await load('components/games/lanternRules');
  for (const level of rules.lanternLevels) {
    const lake = rules.newLake(level, await bagFor(load, 41)), sizes = []; let seen = [];
    for (let step = 0; step < 60_000 && !lake.over; step++) { for (const event of rules.advanceLake(lake, .05)) if (event.type === 'light') { assert.equal(rules.pressLake(lake, 'a').length, 0, 'nothing can be typed while the lanterns are lit'); seen.push(lake.lanterns[event.index].word); } if (lake.stage === 'recall') { sizes.push(seen.length); for (const word of seen.reverse()) for (const letter of word) rules.pressLake(lake, letter); seen = []; } }
    assert.equal(lake.nights.length, rules.NIGHTS); assert.deepEqual(sizes, Array.from({ length: rules.NIGHTS }, (_, index) => Math.min(10, level.from + index)), 'one more lantern after every full night'); assert.ok(lake.nights.every(night => night.found.length === night.words.length));
    assert.ok(lake.nights.every(night => night.words.every(word => night.words.every(other => other === word || !other.startsWith(word)))), 'no word is the start of another');
  }
  const lake = rules.newLake(rules.lanternLevels[0], await bagFor(load, 43)); for (let step = 0; step < 400 && lake.stage === 'show'; step++) rules.advanceLake(lake, .05); for (let miss = 0; miss < rules.MISSES; miss++) for (const key of 'zz ') rules.pressLake(lake, key); assert.equal(lake.stage, 'rest', 'three wrong guesses end the night'); assert.equal(lake.nights[0].found.length, 0);
}
