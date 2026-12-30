import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import { featureFiles, verifyFeatures } from './feature-checks.mjs';
import { verifyRaceRooms } from './race-room-checks.mjs';

const temporary = await fs.mkdtemp(path.join(os.tmpdir(), 'typinghorse-check-'));
try {
  await fs.writeFile(path.join(temporary, 'package.json'), '{"type":"module"}');
  for (const file of ['core/TypingEngine', 'core/settings', 'core/layouts', 'core/replayLog', 'core/replay', 'data/twists', 'utils/spelling', 'lib/mistakes', 'lib/daily', 'lib/presets', 'lib/rosettes', 'data/extracts', 'utils/calculations', 'utils/consistency', 'themes/themes', 'utils/wordGenerator', 'data/words', 'utils/caretGeometry', 'components/games/skillRounds', 'components/games/trainingRounds', 'components/games/jumpRules', 'components/games/recallRules', 'components/games/dictationRules', 'components/games/checkoutRules', 'components/games/shortcutRules', 'components/games/journeyRules', 'components/games/raceRules', 'components/games/raceRoom', 'lib/sessionData', 'lib/activity', 'lib/learningGoals', 'lib/skillInsights', 'data/curriculum', 'data/academy', 'data/masteryLessons', 'data/passages', 'data/course', 'utils/fingerGuide', 'lib/gaits', 'lib/coach', 'lib/review', 'lib/focus', 'lib/guestStore', 'lib/records', 'lib/plan', ...featureFiles]) {
    const source = await fs.readFile(`src/${file}.ts`, 'utf8');
    const output = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 } }).outputText.replace(/from ["'](\.[^"']+)["']/g, 'from "$1.js"');
    await fs.mkdir(path.dirname(path.join(temporary, `${file}.js`)), { recursive: true });
    await fs.writeFile(path.join(temporary, `${file}.js`), output);
  }
  const { advanceCaret, typingScrollTarget, caretGeometry, caretMotionDuration, placeInText } = await import(pathToFileURL(path.join(temporary, 'utils/caretGeometry.js')));
  assert.equal(typingScrollTarget(4, 4, 54, 3), 0, 'first row stays in place');
  assert.equal(typingScrollTarget(58, 4, 54, 3), 0, 'second row stays in place');
  assert.equal(typingScrollTarget(112, 4, 54, 3), 54, 'third row immediately moves into the second slot');
  assert.equal(typingScrollTarget(166, 4, 54, 3), 108, 'each subsequent row advances by one line');
  assert.equal(typingScrollTarget(58, 4, 54, 1), 54, 'single-line mode keeps the current line visible');
  let at60 = 0, at120 = 0;
  for (let i = 0; i < 6; i++) at60 = advanceCaret(at60, 40, 100 / 6, 220);
  for (let i = 0; i < 12; i++) at120 = advanceCaret(at120, 40, 100 / 12, 220);
  assert.ok(Math.abs(at60 - at120) < .001, 'caret speed is independent of refresh rate');
  assert.ok(at60 > 0 && at60 < 40, 'high smoothing moves through intermediate positions');
  assert.ok(advanceCaret(at60, 60, 16, 220) > at60, 'rapid keys continue from the current painted position');
  assert.equal(advanceCaret(0, 40, 16, 0), 40, 'disabled smoothing moves immediately');
  const { nextGardenPair, gardenSequence, deliveries, deliveryMatches } = await import(pathToFileURL(path.join(temporary, 'components/games/trainingRounds.js')));
  assert.equal(nextGardenPair(3, { th: 4, he: 1 }, 'in'), 'th', 'adaptive rounds revisit the hardest earlier pair');
  assert.notEqual(nextGardenPair(3, { th: 4 }, 'th'), 'th', 'avoid immediately repeating a pair');
  assert.equal(gardenSequence('th'), 'th ht th');
  assert.ok(deliveryMatches({ ...deliveries[0] }, deliveries[0]));
  assert.ok(!deliveryMatches({ ...deliveries[0], reference: deliveries[0].reference.toLowerCase() }, deliveries[0]), 'parcel IDs require exact capitals');
  assert.ok(!deliveryMatches({ ...deliveries[0], route: deliveries[0].route + ' ' }, deliveries[0]), 'trailing spaces count as entry mistakes');
  assert.equal(caretMotionDuration('off', 20, 0, 20, 30), 0, 'off must be instant');
  assert.equal(caretMotionDuration('normal', 20, 0, 20, 30), 70);
  assert.equal(caretMotionDuration('medium', -20, 0, 20, 30), 130, 'backspace uses the same glide as typing');
  assert.equal(caretMotionDuration('high', 20, 0, 20, 30), 220, 'high smoothing must provide a distinct soft glide');
  assert.equal(caretMotionDuration('high', -300, 0, 20, 30), 0, 'restart and large selection jumps must not sweep across the row');
  assert.equal(caretMotionDuration('high', 20, 48, 20, 30), 0, 'new rows must not animate diagonally');
  assert.equal(caretMotionDuration('high', 20, 0, 20, 30, true), 0, 'layout corrections and reduced motion must snap');
  const container = { getBoundingClientRect: () => ({ left: 100, top: 50, width: 600, height: 150 }), closest: () => null, scrollLeft: 4, scrollTop: 120, clientLeft: 2, clientTop: 1 };
  const character = { getBoundingClientRect: () => ({ left: 140, top: 70, width: 20, height: 48 }) };
  const caret = caretGeometry(placeInText(container, character), 28, false);
  assert.equal(caret.x, 42, 'caret accounts for scrolling and the padding-box origin');
  assert.equal(caret.height, 28 * 1.15, 'caret height follows the font, not the line spacing');
  assert.equal(caret.y + caret.height/2, 70 - 50 - 1 + 120 + 24, 'caret stays centered on the text line');
  assert.equal(caretGeometry(placeInText(container, character), 28, true).x, 62, 'end-of-word caret sits after the last character');
  const turned = { ...container, closest: () => ({}) }, word = { offsetLeft: 30, offsetTop: 96, offsetParent: turned }, letter = { offsetLeft: 12, offsetTop: 0, offsetWidth: 14, offsetHeight: 48, offsetParent: word };
  assert.deepEqual(placeInText(turned, letter), { left: 42, top: 96, width: 14, height: 48 }, 'on a page turned by a twist the caret follows the layout, not the screen');
  const { createSkillRound, firstDifference, rhythmGrade } = await import(pathToFileURL(path.join(temporary, 'components/games/skillRounds.js')));
  const repairs = createSkillRound('proofreader', 'normal');
  assert.equal(repairs.length, 8);
  assert.equal(new Set(repairs.map(prompt => prompt.target)).size, 8, 'repairs must not repeat within a round');
  assert.ok(repairs.every(prompt => firstDifference(prompt.initial, prompt.target) >= 0), 'each repair must contain an actual mistake');
  for (const difficulty of ['easy', 'normal', 'hard']) {
    const codes = createSkillRound('vault', difficulty);
    assert.equal(codes.length, 8);
    assert.ok(codes.every(prompt => /\d/.test(prompt.target) && prompt.initial === '' && firstDifference(prompt.target, prompt.target) === -1));
  }
  assert.equal(firstDifference('A B', 'A  B'), 2, 'extra spaces matter');
  assert.equal(firstDifference('key', 'Key'), 0, 'capitals matter');
  assert.equal(rhythmGrade(100, 1000), 'perfect');
  assert.equal(rhythmGrade(-300, 1000), 'steady');
  assert.equal(rhythmGrade(400, 1000), 'offbeat');
  const { worlds, raceCourses, advanceJourney, newJourneyRun, journeyPassed, journeyAccuracy, rivalProgress, worldUnlocked } = await import(pathToFileURL(path.join(temporary, 'components/games/journeyRules.js')));
  for (const [index, allowed] of [[0, 'asdfghjkl; '], [1, 'qwertyuiopasdfghjkl; ']]) {
    assert.ok(worlds[index].missions.every(text => [...text].every(key => allowed.includes(key))), 'early worlds contain only introduced rows');
  }
  assert.ok([...raceCourses[0].text].every(key => 'asdfghjkl; '.includes(key)), 'beginner circuit stays on the home row');
  assert.equal(worldUnlocked(0, new Set()), true);
  assert.equal(worldUnlocked(1, new Set()), false, 'the second world requires mastery');
  assert.equal(worldUnlocked(2, new Set([1])), false, 'a later win cannot skip an earlier prerequisite');
  assert.equal(worldUnlocked(2, new Set([0,1])), true);
  assert.equal(worldUnlocked(5, new Set([0,1,2,3,4])), false);
  const adventure = newJourneyRun();
  assert.equal(advanceJourney(adventure, ['a b'], 'Shift'), false);
  assert.equal(adventure.keys, 0, 'modifiers do not count as attempts');
  advanceJourney(adventure, ['a b'], 'z');
  assert.equal(adventure.offset, 0, 'incorrect keys cannot move the player');
  for (const key of 'a b') advanceJourney(adventure, ['a b'], key);
  assert.equal(adventure.index, 1, 'spaces are required to complete the prompt');
  assert.equal(journeyAccuracy(adventure), 75);
  assert.equal(journeyPassed(adventure, ['a b']), false, 'completion below 95% does not unlock the next world');
  assert.deepEqual(adventure.keyAttempts, {a:2,' ':1,b:1}, 'key evidence counts every attempt, including corrections');
  const perfectAdventure = newJourneyRun();
  for (const prompt of worlds[0].missions) for (const key of prompt) advanceJourney(perfectAdventure, worlds[0].missions, key);
  assert.equal(journeyPassed(perfectAdventure, worlds[0].missions), true, 'all four accurate missions earn mastery');
  const completedKeys = perfectAdventure.keys;
  advanceJourney(perfectAdventure, worlds[0].missions, 'a');
  assert.equal(perfectAdventure.keys, completedKeys, 'typing after the finish cannot inflate records');
  assert.equal(rivalProgress(30, 40, 200), .5, 'computer rivals use the declared WPM');
  assert.equal(rivalProgress(120, 40, 200), 1, 'rival positions stop at the finish');
  const raceRules = await import(pathToFileURL(path.join(temporary, 'components/games/raceRules.js')));
  const { RaceRoom } = await import(pathToFileURL(path.join(temporary, 'components/games/raceRoom.js')));
  await verifyRaceRooms(RaceRoom, raceRules);
  const { TypingEngine } = await import(pathToFileURL(path.join(temporary, 'core/TypingEngine.js')));
  let now = 100;
  Object.defineProperty(globalThis, 'performance', { value: { now: () => now }, configurable: true });
  const key = (key, extra = {}) => ({ key, preventDefault() {}, ctrlKey: false, metaKey: false, altKey: false, ...extra });
  const engine = new TypingEngine(1, 20);
  engine.loadText('hello world');
  for (const event of [key('Shift'), key('Tab'), key('a', { ctrlKey: true }), key('Backspace')]) engine.processKey(event);
  assert.equal(engine.getState().isStarted, false, 'navigation/modifiers must not start a test');
  engine.processKey(key('h'));
  assert.equal(engine.getState().correctChars, 1);
  const { typingSessionData } = await import(pathToFileURL(path.join(temporary, 'lib/sessionData.js')));
  const stored = typingSessionData(engine.getState());
  assert.equal(stored.words.length, 1, 'saved data excludes untouched generated words');
  assert.equal(stored.words[0].chars[0].typed, 'h', 'saved data includes entered characters');
  assert.equal(stored.correctChars, 1, 'saved data includes metrics');
  now += 1500;
  engine.tick();
  assert.equal(engine.getState().isFinished, true, 'idle timed tests must finish');
  assert.equal(engine.getState().elapsedMs, 1000, 'duration must be capped at deadline');
  assert.equal(engine.getState().timeline.at(-1).seconds, 1, 'final graph sample uses the capped duration');
  assert.ok(engine.getState().timeline.every(sample => sample.seconds <= 1), 'idle timers cannot add samples beyond the deadline');
  engine.processKey(key('e'));
  assert.equal(engine.getState().correctChars, 1, 'finished tests reject input');
  engine.loadText('hello world');
  assert.ok(engine.getState().revision >= 2, 'replacing text advances the caret reset identity');
  assert.equal(engine.getState().isStarted, false);
  assert.equal(engine.getState().correctChars, 0);
  assert.deepEqual(engine.getState().timeline, [], 'restart clears the previous graph');
  const lesson = new TypingEngine(0, 2);
  lesson.loadText('fj jf');
  for (const character of 'fj jf') { now += 200; lesson.processKey(key(character)); }
  assert.equal(lesson.getState().isFinished, true);
  assert.equal(lesson.getState().accuracy, 100);
  const corrected = new TypingEngine(0, 2);
  corrected.loadText('ab cd');
  for (const character of ['x', 'Backspace', 'a', 'b', ' ', 'c', 'd']) { now += 300; corrected.processKey(key(character)); }
  assert.equal(corrected.getState().timeline.at(-1).errors, 1, 'corrected errors remain in the historical graph');
  assert.deepEqual(corrected.getState().keyErrors, [{key:'x',count:1}]);
  assert.ok(corrected.getState().timeline.every((sample,index,all) => index===0 || sample.seconds > all[index-1].seconds), 'sample timestamps are strictly increasing');
  const continuous = new TypingEngine(1800, 240);
  continuous.loadText(Array(240).fill('ab').join(' '));
  continuous.setTextSource(() => Array(200).fill('ab').join(' '));
  for (let i = 0; i < 1200; i++) { now += 100; continuous.processKey(key('ab '[i % 3])); }
  assert.equal(continuous.getState().currentWordIndex, 400, 'timed typing crosses generated batches without resetting progress');
  assert.equal(continuous.getState().isFinished, false, 'timed typing never ends just because a batch runs out');
  assert.ok(continuous.getState().words.length < 1000, 'a long practice allocates only its nearby words');
  const typed = (text, keys, config = {}, gap = 200) => {
    const run = new TypingEngine(0, 2, config);
    run.loadText(text);
    for (const input of keys) { now += gap; run.processKey(typeof input === 'string' ? key(input) : input); }
    return run;
  };
  const retyped = typed('abcd ef', ['a', 'Backspace', 'a', 'Backspace', 'a']).getState();
  assert.equal(retyped.correctChars, 1, 'retyping a letter cannot raise the speed');
  assert.equal(retyped.accuracy, 100, 'accuracy counts every key press');
  const skipped = typed('hello world again', ['h', ' ', 'w', ' ', 'a', ' ']).getState();
  assert.equal(skipped.isFinished, true);
  assert.equal(skipped.accuracy, 50, 'leaving words early costs accuracy');
  assert.equal(skipped.correctChars, 3, 'an early space earns nothing');
  assert.equal(skipped.missedChars, 12);
  const deleted = typed('hello world', ['h', 'e', 'x', key('Backspace', { ctrlKey: true })]).getState();
  assert.equal(deleted.currentCharIndex, 0, 'Ctrl+Backspace clears the whole word');
  assert.equal(deleted.correctChars, 0);
  assert.equal(typed('hello', ['h', key('Backspace', { altKey: true })]).getState().currentCharIndex, 0, 'Option+Backspace clears the word on a Mac');
  assert.equal(typed('ab cd', ['a', 'b', ' ', 'Backspace']).getState().currentWordIndex, 1, 'finished words stay finished by default');
  const reopened = typed('ab cd', ['a', ' ', 'Backspace', 'b'], { freedomMode: true }).getState();
  assert.equal(reopened.currentWordIndex, 0, 'a finished word can be reopened when allowed');
  assert.equal(reopened.correctChars, 2);
  assert.equal(reopened.missedChars, 0, 'a letter typed after going back is no longer missed');
  assert.equal(typed('ab', [' ']).getState().isStarted, false, 'Space does not start the clock');
  assert.equal(typed('ab', ['a', 'Backspace', 'Backspace', 'Backspace']).getState().backspaceCount, 1, 'Backspace with nothing to delete is not counted');
  assert.deepEqual(typed('a b', ['a', 'x', 'Backspace', ' ']).getState().keyStats.find(row => row.key === ' '), { key: ' ', attempts: 2, errors: 1 }, 'Space is tracked like any other key');
  assert.equal(typed('ab cd', ['a', ' ', 'b'], { stopOnError: 'letter' }).getState().currentCharIndex, 2, 'Space cannot skip letters when each letter must be right');
  assert.equal(typed("it's", ['i', 't', '\u2019', 's']).getState().accuracy, 100, 'curly quotes from phone keyboards are accepted');
  assert.equal(typed('a@', ['a', key('@', { ctrlKey: true, altKey: true, getModifierState: name => name === 'AltGraph' })]).getState().isFinished, true, 'AltGr symbols are typed, not treated as shortcuts');
  assert.equal(typed('ab cd', ['a', ' '], { difficulty: 'master' }).getState().isFailed, true);
  const rhythm = new TypingEngine(0, 2);
  rhythm.loadText('the then that');
  for (const character of 'the then that') { now += character === 'h' ? 500 : 100; rhythm.processKey(key(character)); }
  assert.deepEqual(rhythm.getState().slowPairs, [{ pair: 'th', ms: 500, count: 3 }], 'slow movements are found from the rhythm');
  assert.equal(rhythm.getState().typicalGapMs, 100);
  assert.deepEqual(typed('ab', ['s', 'Backspace', 'a', 'b']).getState().confusions, [{ expected: 'a', typed: 's', count: 1 }]);
  const { activityRow, compareGroup, dailyActivity, streaks, durationLabel, csvCell, mean } = await import(pathToFileURL(path.join(temporary, 'lib/activity.js')));
  const session = (id, data = {}, kind = 'test', mode = 'English 1k · 10 words', date = '2026-10-27T12:00:00') => activityRow({ id: String(id), kind, mode, occurred_at: date, data });
  assert.equal(session(1).format, '10 words');
  assert.equal(session(1).seconds, null, 'unknown older timings must not become zero');
  assert.equal(session(1, {}, 'practice', 'English 10k · 2m Practice · punctuation').format, '120s');
  assert.equal(session(1, {}, 'practice', 'English 10k · 2m Practice · punctuation').textType, 'punctuation');
  assert.equal(session(1, { elapsedMs: 60000 }).seconds, 60, 'typing milliseconds become seconds exactly once');
  assert.equal(session(1, { activeSeconds: 21, duration: 60 }, 'game', 'Word Quest').seconds, 21, 'ended games use active time rather than their round limit');
  assert.equal(session(1, { stats: { elapsed: 12.5 } }, 'game', 'Reflex Arena').seconds, 12.5);
  assert.equal(session(1, { records: [{ seconds: 4, solved: true }, { seconds: 3, solved: false }] }, 'game', 'Key Garden').seconds, 7);
  assert.equal(session(1, { metrics: [{ label: 'Key accuracy', value: '92%' }] }, 'game', 'Rhythm Trail').accuracy, 92);
  assert.equal(session(1, { metrics: [{ label: 'Solved', value: '4/8' }] }, 'game', 'Symbol Vault').accuracy, null, 'solved round ratios are not keystroke accuracy');
  assert.notEqual(session(1, { settings: { difficulty: 'normal' } }).group, session(2, { settings: { difficulty: 'master' } }).group, 'different difficulty cannot share a record');
  assert.notEqual(session(1).group, session(2, {}, 'practice').group, 'tests and practice are separate comparison groups');
  assert.notEqual(session(1).group, session(2, {}, 'test', 'English 1k · 20 words').group, '10-word and 20-word tests stay separate');
  assert.equal(session(1, { difficulty: 'easy' }, 'game', 'Symbol Vault · easy · 4 of 8 challenges completed').group, session(2, { difficulty: 'easy' }, 'game', 'Symbol Vault · easy · 8 of 8 challenges completed').group, 'completed round count is a result, not a separate game mode');
  const comparisons = [30, 40, 50, 60, 999].map((wpm, index) => session(index, { wpm, accuracy: 98, isFailed: index === 4 }, 'test', 'English 1k · 10 words', `2026-10-${20 + index}T12:00:00`));
  const comparison = compareGroup(comparisons);
  assert.equal(comparison.size, 2);
  assert.equal(comparison.previous, 35);
  assert.equal(comparison.recent, 55, 'comparison excludes failed results and uses disjoint equal batches');
  assert.equal(compareGroup([session(1, { wpm: 60 })]).recent, null, 'one result cannot be compared with itself');
  assert.equal(mean([null, 80, 100]), 90, 'unknown values are excluded from averages');
  const days = [25, 26, 26].map(day => session(day, { elapsedMs: 60000 }, 'test', 'English 1k · 10 words', `2026-10-${day}T12:00:00`));
  assert.deepEqual(streaks(days, new Date('2026-10-27T12:00:00')), { current: 2, longest: 2, days: 2 }, 'a streak survives until the end of today, and multiple sessions count once per day');
  assert.equal(streaks(days, new Date('2026-10-28T12:00:00')).current, 0, 'a full missed day breaks the streak');
  assert.equal(dailyActivity(days, new Date('2026-10-27T12:00:00')).at(-2).seconds, 120);
  assert.equal(durationLabel(3661), '1h 1m');
  assert.equal(csvCell('=SUM(A1)'), '"\'=SUM(A1)"', 'exports neutralize spreadsheet formulas');
  assert.equal(csvCell('a,"b"'), '"a,""b"""', 'exports preserve commas and quotes');
  const { curriculum, learningStages, learningOrder, canOpenLesson } = await import(pathToFileURL(path.join(temporary, 'data/curriculum.js')));
  assert.ok(curriculum.length > 120);
  assert.equal(curriculum[0].title, 'Find your home', 'existing lesson identity stays stable');
  assert.equal(curriculum[11].title, 'Your final stride');
  assert.equal(learningStages.length,16);
  assert.equal(new Set(learningOrder).size,curriculum.length);
  assert.equal(canOpenLesson(0,[]),false,'legacy lessons do not bypass prerequisites');
  assert.equal(canOpenLesson(learningOrder[0],[]),true);
  assert.equal(canOpenLesson(learningOrder[1],[]),false);
  assert.equal(canOpenLesson(learningOrder[1],[learningOrder[0]]),true);
  assert.equal(canOpenLesson(0,[0]),true,'retain access to earned mastery');
  assert.ok(curriculum.slice(36).filter(l=>l.allowed).every(l=>[...l.text].every(key=>l.allowed.includes(key))), 'beginner text only uses introduced keys');
  assert.ok(curriculum.filter(l=>l.stage===0).every(l=>l.question && l.answers.length===3));
  assert.equal(curriculum.find(l=>l.title==='Meet F').text.includes(' '),false,'no space before Spacebar instruction');
  assert.ok(curriculum.filter(l=>l.stage<9).every(l=>l.speed===0),'no speed pressure before accuracy mastery');
  const load = file => import(pathToFileURL(path.join(temporary, `${file}.js`)));
  // Saved progress points at lessons by position, so the list may only grow at the end.
  assert.equal(curriculum.length, 214);
  assert.equal(curriculum[42].title, 'Meet F');
  assert.equal(curriculum[136].duration, 60);
  assert.equal(curriculum[158].title, 'Every key in the row');
  const { coreLessons, isCore, nextLesson, stageLessons } = await load('data/curriculum');
  const { lessonSteps, courseKeys, courseParts, knownKeys, newKey, placedStage, accuracyFor } = await load('data/course');
  assert.equal(coreLessons.length, 122, 'the path is the short course, without extra practice');
  assert.equal(nextLesson([]), 36);
  assert.equal(nextLesson([], 4), 106, 'someone who placed out starts at the first later lesson');
  assert.equal(canOpenLesson(60, [], 4), true, 'skipped lessons stay available');
  assert.equal(canOpenLesson(158, []), false);
  assert.equal(canOpenLesson(158, stageLessons(1, true)), true, 'extra practice opens with its finished stage');
  assert.equal(isCore(158), false);
  assert.equal(new Set(courseKeys).size, 31, 'every letter, Space and four marks are introduced once');
  assert.equal(knownKeys([42, 43]), 'fj');
  assert.equal(placedStage([{ data: { placementStage: 4, passed: true } }, { data: { placementStage: 7, passed: false } }]), 4);
  assert.deepEqual(courseParts.flatMap(part => part.stages), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
  for (const index of coreLessons) {
    const lesson = curriculum[index], steps = lessonSteps(lesson);
    if (lesson.question) { assert.equal(steps.length, 0); continue; }
    assert.ok(steps.length >= 1 && steps.at(-1).guided === false, `${lesson.title} ends without the keyboard picture`);
    for (const step of steps) if (step.id !== 'meet') {
      assert.ok(step.text.trim().length >= 4 && !step.text.includes('  '), `${lesson.title} has text to type`);
      if (lesson.allowed) assert.ok([...step.text].every(key => lesson.allowed.includes(key)), `${lesson.title} only uses introduced keys`);
      if (newKey(lesson)) assert.ok(step.text.includes(newKey(lesson)), `${lesson.title} uses its key`);
    }
  }
  assert.equal(accuracyFor(curriculum[42], 99), 90, 'early lessons forgive a slip');
  assert.equal(accuracyFor(curriculum[136], 100), 99, 'perfection is never required');

  const { passages } = await load('data/passages');
  assert.ok(passages.length >= 18 && passages.every(passage => /^[\x20-\x7e]+$/.test(passage.text)), 'passages can be typed on any keyboard');
  const { gaitFor, nextGait } = await load('lib/gaits');
  assert.deepEqual([0, 24, 25, 44, 45, 69, 70, 200].map(wpm => gaitFor(wpm).id), ['walk', 'walk', 'trot', 'trot', 'canter', 'canter', 'gallop', 'gallop']);
  assert.deepEqual([nextGait(20).gait.id, nextGait(20).missing, nextGait(90)], ['trot', 5, null]);
  const { explainMistake, adviseRun } = await load('lib/coach');
  assert.equal(explainMistake('d', 'k').kind, 'other-hand');
  assert.equal(explainMistake('r', 't').title, 'One key too far right');
  assert.equal(explainMistake('w', 'x').kind, 'row');
  assert.equal(explainMistake('H', 'h').kind, 'shift');
  assert.equal(explainMistake('a', ' ').kind, 'early-space');
  assert.equal(explainMistake(' ', 'a').kind, 'missed-space');
  const run = { accuracy: 96, consistency: 80, wpm: 50, typicalGapMs: 100, confusions: [], slowPairs: [], keyStats: [] };
  assert.deepEqual(adviseRun({ ...run, slowPairs: [{ pair: 'br', ms: 300, count: 4 }] })[0].pairs, ['br']);
  assert.ok(adviseRun({ ...run, accuracy: 80 })[0].title.startsWith('Ease off'));
  assert.equal(adviseRun(run).length, 1, 'a clean run still gets one suggestion');

  const lessonRun = (index, day, extra = {}) => ({ id: `${index}-${day}`, kind: 'lesson', mode: 'Lesson', occurred_at: `2026-10-${String(day).padStart(2, '0')}T12:00:00Z`, data: { lessonIndex: index, passed: true, outcome: 'completed', ...extra } });
  const { lessonMemory, dueReviews } = await load('lib/review');
  const at = day => Date.parse(`2026-10-${String(day).padStart(2, '0')}T13:00:00Z`);
  assert.equal(dueReviews([lessonRun(42, 1)], at(1)).length, 0);
  assert.equal(dueReviews([lessonRun(42, 1)], at(2)).length, 1, 'a new lesson comes back after a day');
  assert.equal(dueReviews([lessonRun(42, 1), lessonRun(42, 2, { review: true })], at(4)).length, 0, 'each clean review waits longer');
  assert.equal(lessonMemory([lessonRun(42, 1), lessonRun(42, 1)])[0].passes, 1, 'repeating at once is not remembering');
  assert.equal(dueReviews([lessonRun(42, 1), lessonRun(42, 2, { review: true, passed: false })], at(2)).length, 1, 'a failed review stays due');

  const { drillFocus, hasFocus } = await load('lib/focus');
  const typing = (day, extra) => ({ id: `t${day}`, kind: 'test', mode: 'Simple English · 60s', occurred_at: `2026-10-${String(day).padStart(2, '0')}T12:00:00Z`, data: { wpm: 40, accuracy: 95, elapsedMs: 60000, outcome: 'completed', configuration: { testMode: 'time', duration: 60 }, ...extra } });
  assert.equal(hasFocus(drillFocus([])), false);
  assert.ok(drillFocus([typing(1, { keyStats: [{ key: 'q', attempts: 20, errors: 8 }, { key: 'e', attempts: 60, errors: 0 }] })]).keys.includes('q'));
  const { generateByType: make, generateSmart, cleanCustomText } = await load('utils/wordGenerator');
  const smart = generateSmart(400, ['quick', 'quiet', 'table', 'house', 'light', 'street', 'garden', 'window'], { keys: ['q'], pairs: [] });
  assert.equal(smart.length, 400);
  assert.ok(smart.filter(word => word.includes('q')).length > 130, 'smart drills lean towards weak keys');
  for (const type of ['words', 'sentences', 'punctuation', 'numbers', 'alphanumeric', 'code', 'smart']) {
    const text = make(type, 80, ['one', 'two', 'three', 'four', 'five', 'six']);
    assert.ok(type === 'sentences' ? text.length >= 80 && /[.!?"]$/.test(text.at(-1)) : text.length === 80, `${type} fills the requested length, and sentences are finished`);
    assert.ok(text.every(word => /^[\x21-\x7e]+$/.test(word)), `${type} can be typed on any keyboard`);
  }
  assert.equal(cleanCustomText('  It\u2019s\n\n a \u201ctest\u201d \u2013 yes  '), 'It\'s a "test" - yes');

  const { runsFor, bestFor } = await load('lib/records');
  const configuration = { testMode: 'time', duration: 60 };
  assert.equal(bestFor([typing(1), typing(2, { wpm: 52 }), typing(3, { wpm: 90, outcome: 'failed' })], 'test', 'Simple English · 60s', configuration), 52, 'stopped runs are not records');
  assert.equal(runsFor([typing(2), typing(1)], 'test', 'Simple English · 60s', configuration)[0].id, 't1');
  const { dayPlan } = await load('lib/plan');
  const fresh = dayPlan([], [], new Date('2026-10-05T10:00:00'));
  assert.deepEqual(fresh.steps.map(step => step.id), ['warmup', 'lesson', 'game']);
  assert.equal(fresh.steps[1].lesson, 36);
  assert.equal(dayPlan([typing(4, { wpm: 60 })], [], new Date('2026-10-05T10:00:00')).steps[1].id, 'test', 'quick typists are not sent to lesson one');
  assert.equal(dayPlan([lessonRun(42, 1)], [36, 37, 38, 39, 40, 41, 42], new Date('2026-10-05T10:00:00')).steps[1].review, true, 'due reviews come before new lessons');
  const { readGoals } = await import(pathToFileURL(path.join(temporary, 'lib/learningGoals.js')));
  assert.equal(readGoals(null).accuracy, 97);
  assert.deepEqual(readGoals({focus:'invalid', wpm:1000, accuracy:1, minutes:-5}), {wpm:200, accuracy:95, minutes:3});
  const { keyEvidence } = await import(pathToFileURL(path.join(temporary, 'lib/skillInsights.js')));
  const evidence = keyEvidence([session(1, {keyStats:[{key:'a',attempts:10,errors:2},{key:'b',attempts:5,errors:7}]}).session, session(2, {keyStats:[{key:'a',attempts:10,errors:0}]}).session]);
  assert.deepEqual(evidence, [{key:'a',attempts:20,errors:2,accuracy:90}]);
  assert.equal(session(1,{outcome:'abandoned',wpm:1000}).outcome, 'Abandoned');
  assert.equal(session(1,{outcome:'stopped'},'game').outcome, 'Stopped');
  assert.equal(compareGroup([...comparisons, session(99,{outcome:'abandoned',wpm:1000})]).recent, 55);
  assert.ok(corrected.getState().keyStats.some(row => row.key === 'a' && row.attempts === 2 && row.errors === 1), 'corrected errors remain in expected-key evidence');
  corrected.loadText('abc');
  assert.deepEqual(corrected.getState().keyStats, [], 'restart resets key evidence');
  const {fingers, fingerIds, keyPosition} = await import(pathToFileURL(path.join(temporary, 'utils/fingerGuide.js')));
  assert.equal(fingers.length,10);
  assert.equal(new Set(fingers.map(f=>f.id)).size,10);
  for(const finger of fingers) assert.ok(fingerIds(finger.home).includes(finger.id));
  assert.deepEqual(fingerIds('R'),['left-index','right-little']);
  assert.deepEqual(fingerIds('?'),['right-little','left-little']);
  assert.deepEqual(fingerIds(' '),['left-thumb','right-thumb']);
  assert.deepEqual(fingerIds('Backspace'),['right-little']);
  assert.deepEqual(fingerIds('Tab'),['left-little']);
  assert.deepEqual(fingerIds(''),[]);
  assert.equal(keyPosition('"'),"'");
  assert.ok([...'abcdefghijklmnopqrstuvwxyz0123456789'].every(key=>fingerIds(key).length===1));
  const corpus = JSON.parse(await fs.readFile('public/data/english-100k.json', 'utf8'));
  assert.equal(corpus.length, 100000);
  assert.equal(new Set(corpus).size, 100000);
  assert.ok(corpus.every(word => /^[a-z]{2,20}$/.test(word)));
  const { generateByType } = await import(pathToFileURL(path.join(temporary, 'utils/wordGenerator.js')));
  assert.deepEqual(generateByType('words', 3, ['precision']), ['precision', 'precision', 'precision']);
  const tokens = new Map();
  globalThis.document = { documentElement: { style: { setProperty: (key, value) => tokens.set(key, value) }, dataset: {} } };
  const { themes, applyTheme, contrast, inkOn, resolveSavedTheme, defaultTheme, themeFamilies } = await import(pathToFileURL(path.join(temporary, 'themes/themes.js')));
  for (const theme of Object.values(themes)) {
    applyTheme(theme);
    assert.equal(tokens.get('--th-background'), theme.background);
    assert.equal(tokens.get('--th-surface-hover'), theme.surfaceHover);
    assert.equal(tokens.get('--th-caret'), theme.caret);
    assert.equal(document.documentElement.style.colorScheme, theme.group);
    const readable = [
      ['text on the sheet', theme.textPrimary, theme.cardBg, 7], ['text on the page', theme.textPrimary, theme.background, 7],
      ['secondary text', theme.textSecondary, theme.background, 4.5], ['muted text', theme.textMuted, theme.background, 4.5], ['muted text on the sheet', theme.textMuted, theme.cardBg, 4.5],
      ['muted text on a control', theme.textMuted, theme.surface, 4.5], ['typed text', theme.correct, theme.cardBg, 4.5], ['mistakes', theme.incorrect, theme.cardBg, 4.5],
      ['button text', inkOn(theme.accent, theme), theme.accent, 4.5], ['silk text', inkOn(theme.silk, theme), theme.silk, 4.5], ['ink on the next-key tint', theme.textPrimary, theme.silkSoft, 4.5],
      ['mistake text', inkOn(theme.incorrect, theme), theme.incorrect, 4.5], ['rail text', theme.railInk, theme.rail, 4.5], ['accent text', theme.accent, theme.cardBg, 4.5], ['accent on the page', theme.accent, theme.background, 4.5],
    ];
    for (const [part, ink, surface, minimum] of readable) assert.ok(contrast(ink, surface) >= minimum, `${theme.label}: ${part} is ${contrast(ink, surface).toFixed(2)}:1, needs ${minimum}:1`);
    assert.ok(themeFamilies.some(family => family.id === theme.family));
  }
  assert.equal(resolveSavedTheme('gruvboxDark'), 'nightShift', 'retired dark themes keep their brightness');
  assert.equal(resolveSavedTheme('quartzLight'), 'homeRow', 'retired light themes keep their brightness');
  assert.equal(resolveSavedTheme(null), null, 'no choice follows the device');
  assert.ok(themes[defaultTheme(true)].group === 'dark' && themes[defaultTheme(false)].group === 'light');
  // The rules behind the newer games
  const game = name => import(pathToFileURL(path.join(temporary, `components/games/${name}.js`)));
  const { rhythmTrail } = await game('skillRounds'), jump = await game('jumpRules'), recall = await game('recallRules'), dictation = await game('dictationRules'), checkout = await game('checkoutRules'), school = await game('shortcutRules'), { createDeliveries } = await game('trainingRounds');
  for (let round = 0; round < 60; round++) {
    const trail = rhythmTrail();
    assert.equal(trail.length, 24);
    assert.ok(trail.every((key, index) => key !== trail[index + 1]), 'no key comes twice in a row');
    const parcels = createDeliveries();
    assert.equal(new Set(parcels.map(parcel => parcel.recipient)).size, 4, 'four different people');
    assert.ok(parcels.every(parcel => /^[A-Z]{2}-\d{4}$/.test(parcel.reference) && / \/ Bay [1-9]$/.test(parcel.route)));
  }
  for (const level of jump.jumpLevels) {
    const course = jump.jumpCourse(level.id);
    assert.equal(course.length, jump.JUMPS);
    assert.equal(new Set(course).size, jump.JUMPS, 'no word appears twice on a course');
    assert.ok(course.every(word => /^[a-z]+$/.test(word)));
    assert.ok(course.every(word => word.length * 12 / level.wpm < jump.approachSeconds(word, level.wpm)), 'typing at the pace of the level always clears the fence');
  }
  const clear = { word: 'gate', cleared: true, errors: 0, spare: 1 }, down = { word: 'wall', cleared: false, errors: 2, spare: 0 };
  assert.equal(jump.jumpFaults([clear, down, down]), 8);
  assert.ok(jump.jumpScore([clear], 24) > jump.jumpScore([{ ...clear, errors: 1 }], 24), 'a slip costs points');
  assert.equal(jump.jumpScore([down], 24), 0, 'scores never go below zero');

  const memory = recall.compareRecall('The lamp needs a new bulb.', 'the lamp a new bulb');
  assert.deepEqual(memory.map(word => word.right), [true, true, false, true, true, true], 'one missing word does not spoil the rest');
  assert.equal(recall.recalled(recall.compareRecall('We met by chance.', 'WE MET BY CHANCE')), 1, 'case and punctuation are not counted');
  assert.equal(recall.recalled(recall.compareRecall('We met by chance.', '')), 0);
  assert.deepEqual([recall.nextLength(6, 1), recall.nextLength(6, .85), recall.nextLength(6, .6), recall.nextLength(6, .2), recall.nextLength(3, 0), recall.nextLength(16, 1)], [8, 7, 6, 5, 3, 16]);
  for (const words of [4, 7, 10, 13, 16]) {
    const used = [];
    for (let round = 0; round < recall.RECALL_ROUNDS; round++) used.push(recall.pickSentence(words, used));
    assert.equal(new Set(used).size, recall.RECALL_ROUNDS, 'sentences do not repeat in a game');
    assert.ok(Math.abs(used[0].split(' ').length - words) <= 1, `the first sentence is about ${words} words long`);
  }
  for (const level of dictation.dictationLevels) { const round = dictation.dictationRound(level.id); assert.equal(round.length, level.rounds); assert.equal(new Set(round).size, level.rounds); }

  for (const { id } of checkout.checkoutLevels) for (let round = 0; round < 80; round++) {
    const item = checkout.checkoutItem(id, 'Tea');
    assert.notEqual(item.name, 'Tea');
    assert.match(item.entry, { counts: /^[1-9]\d{0,2}$/, prices: /^[1-9]\d?\.\d\d$/, codes: /^[1-9]\d{7}$/ }[id]);
  }
  assert.equal(checkout.checkoutScore(20, 2), 150); assert.equal(checkout.checkoutScore(1, 3), 0);

  const combo = (key, extra = {}) => ({ key, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, ...extra }), shortcut = id => school.shortcuts.find(item => item.id === id);
  assert.ok(school.matchesShortcut(combo('c', { ctrlKey: true }), shortcut('copy'), 'windows'));
  assert.ok(!school.matchesShortcut(combo('c', { ctrlKey: true }), shortcut('copy'), 'mac'), 'a Mac uses Command');
  assert.ok(school.matchesShortcut(combo('Z', { metaKey: true, shiftKey: true }), shortcut('redo'), 'mac'));
  assert.ok(!school.matchesShortcut(combo('z', { ctrlKey: true }), shortcut('redo'), 'windows'));
  assert.ok(school.matchesShortcut(combo('y', { ctrlKey: true }), shortcut('redo'), 'windows'));
  assert.ok(school.matchesShortcut(combo('ArrowUp', { metaKey: true }), shortcut('start'), 'mac') && school.matchesShortcut(combo('Home', { ctrlKey: true }), shortcut('start'), 'windows'));
  assert.ok(school.shortcuts.every(item => !['w', 't', 'n', 'q', 'r'].includes(item.key)), 'no shortcut that a browser keeps for itself');
  assert.deepEqual(school.nextShortcut(['a', 'b', 'c', 'd'], false), ['b', 'c', 'a', 'd'], 'a missed shortcut returns two questions later');
  assert.deepEqual(school.nextShortcut(['a'], false), ['a']); assert.deepEqual(school.nextShortcut(['a', 'b'], true), ['b']);
  assert.equal(new Set(school.shortcutLesson()).size, school.SCHOOL_ROUNDS);
  for (let round = 0; round < 40; round++) assert.ok(createSkillRound('proofreader', 'normal').every(prompt => prompt.hint.length > 10));
  // Progress page helpers
  const progress = await import(pathToFileURL(path.join(temporary, 'lib/activity.js'))), skills = await import(pathToFileURL(path.join(temporary, 'lib/skillInsights.js')));
  assert.deepEqual([null, 44.6, 120, 3600, 3900].map(progress.timeLabel), ['–', '45 s', '2 min', '1 h', '1 h 5 min']);
  assert.deepEqual(progress.trailingMean([10, 20, 30], 2), [10, 15, 25]);
  assert.deepEqual(progress.axisTicks(27, 55), [20, 30, 40, 50, 60]);
  for (const [low, high] of [[0, 1], [94.2, 100], [310, 1880], [52, 52]]) { const ticks = progress.axisTicks(low, high); assert.ok(ticks.length >= 2 && ticks.length <= 7 && ticks[0] <= low && ticks.at(-1) >= high, `axis covers ${low} to ${high}`); }
  const noon = new Date('2026-05-10T12:00:00');
  assert.deepEqual([noon.getTime(), noon.getTime() - 86_400_000].map(at => progress.dayLabel(at, noon)), ['Today', 'Yesterday']);
  const oneRun = (kind, mode, data) => progress.activityRow({ id: 'x', kind, mode, occurred_at: '2026-05-10T12:00:00Z', data });
  const minuteTest = oneRun('test', 'Simple English · 60s', { wpm: 40, configuration: { testMode: 'time', duration: 60, textType: 'words', vocabulary: 'Simple English', difficulty: 'expert' } });
  assert.deepEqual([progress.runTitle(minuteTest), progress.runDetail(minuteTest)], ['Speed test', 'Simple English, 1 minute, stops at a wrong word']);
  assert.deepEqual([progress.runTitle(oneRun('game', 'Clear Round · Trot', { game: 'Clear Round' })), progress.runDetail(oneRun('game', 'Clear Round · Trot', { game: 'Clear Round' }))], ['Clear Round', 'Trot']);
  const byFinger = skills.fingerEvidence([{ key: 'a', attempts: 40, errors: 2, accuracy: 95 }, { key: 'Q', attempts: 10, errors: 3, accuracy: 70 }, { key: ' ', attempts: 5, errors: 0, accuracy: 100 }]);
  assert.equal(byFinger.length, 9); assert.deepEqual(byFinger.filter(row => row.attempts).map(row => [row.name, row.attempts, row.rate]), [['Left little', 50, 10], ['Thumbs', 5, 0]]);
  assert.deepEqual(skills.mixUps([{ data: { confusions: [{ expected: 'b', typed: 'v', count: 2 }] } }, { data: { confusions: [{ expected: 'p', typed: 'o', count: 3 }, { expected: 'b', typed: 'v', count: 2 }, { expected: 'x' }] } }]), [{ expected: 'b', typed: 'v', count: 4 }, { expected: 'p', typed: 'o', count: 3 }]);
  await verifyFeatures(load);
  console.log(`Passed: replay, mistake book, letters, books and 3D game rules, caret smoothing and row scrolling, game challenges, adventure progression, race scoring and multiplayer queues, session data, engine behavior, vocabulary, and all ${Object.keys(themes).length} theme mappings.`);
} finally {
  await fs.rm(temporary, { recursive: true, force: true });
}

