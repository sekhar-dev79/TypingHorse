import { clickSounds, errorSounds } from '../../core/SoundEngine';
import { layoutIds, layouts } from '../../core/layouts';
import { speedIn, unitLabel, type Settings } from '../../core/settings';

export interface Choice { value: string; label: string; note?: string }
type Base = { key: keyof Settings; label: string; note?: string; /** Other words people search for. */ find?: string; when?: (settings: Settings) => boolean };
export type SettingItem = Base & ({ type: 'toggle' } | { type: 'choice'; options: Choice[]; menu?: boolean } | { type: 'range'; min: number; max: number; step: number; show: (value: number, settings: Settings) => string } | { type: 'text'; placeholder: string });
export interface SettingSection { id: string; title: string; intro?: string; items: SettingItem[] }

const pick = (options: [string, string, string?][]): Choice[] => options.map(([value, label, note]) => ({ value, label, note }));
const limit = (unit: (value: number, settings: Settings) => string) => (value: number, settings: Settings) => value ? unit(value, settings) : 'Off';
const speed = (value: number, settings: Settings) => `${speedIn(value, settings.speedUnit)} ${unitLabel(settings.speedUnit)}`;

/** Every setting in one place. The settings page, its search box and the Find window are all built from this list. */
export const settingSections: SettingSection[] = [
  { id: 'screen', title: 'Typing screen', items: [
    { key: 'menu', type: 'choice', label: 'Main menu', note: 'By itself it shrinks to icons when you type and opens again elsewhere.', find: 'sidebar rail navigation hide', options: pick([['auto', 'By itself'], ['open', 'Open'], ['slim', 'Icons'], ['hidden', 'Hidden']]) },
    { key: 'keyboardView', type: 'choice', label: 'Keyboard under the text', find: 'keymap on screen', options: pick([['off', 'None'], ['next', 'Show the next key'], ['press', 'Light up my keys'], ['still', 'Just show it']]) },
    { key: 'keyLayout', type: 'choice', menu: true, label: 'Keyboard layout', note: 'The letters on the keys in every picture of a keyboard.', find: 'dvorak colemak workman azerty qwertz qwerty', options: layoutIds.map(id => ({ value: id, label: layouts[id].label })) },
    { key: 'remap', type: 'toggle', label: 'Type as if I had this layout', note: 'Try Dvorak or Colemak on an ordinary QWERTY keyboard.', find: 'emulate', when: settings => settings.keyLayout !== 'qwerty' },
    { key: 'showTrack', type: 'toggle', label: 'Show the horse and track' },
    { key: 'showRecord', type: 'toggle', label: 'Show earlier runs under the text', find: 'average history' },
    { key: 'focusHint', type: 'toggle', label: 'Remind me when typing is paused', note: 'Shows a message when you click away from the text.', find: 'out of focus warning' },
    { key: 'capsWarning', type: 'toggle', label: 'Warn me about Caps Lock' },
    { key: 'keyTips', type: 'toggle', label: 'Show hints under the text' },
  ] },
  { id: 'text', title: 'Text', items: [
    { key: 'fontFamily', type: 'choice', menu: true, label: 'Typeface', find: 'font family dyslexia', options: pick([['mono', 'Clear', 'Atkinson Hyperlegible Mono'], ['sans', 'Natural', 'Atkinson Hyperlegible'], ['typewriter', 'Typewriter', 'Courier Prime'], ['jetbrains', 'Code', 'JetBrains Mono'], ['system', 'My system', 'The code font of this device'], ['lexend', 'Easy reading', 'Lexend, spaced to be read quickly'], ['dyslexic', 'Dyslexia', 'OpenDyslexic, with heavy letter feet'], ['comic', 'Handwritten', 'Comic Neue'], ['book', 'Book', 'Literata'], ['own', 'Another font', 'One that is installed on this device']]) },
    { key: 'ownFont', type: 'text', label: 'Name of the font', placeholder: 'Fira Code', when: settings => settings.fontFamily === 'own' },
    { key: 'fontSize', type: 'range', label: 'Text size', find: 'font size', min: 1, max: 4, step: .25, show: value => `${Math.round(value / 1.5 * 100)}%` },
    { key: 'lineHeight', type: 'range', label: 'Space between lines', min: 1.4, max: 2.6, step: .1, show: value => value.toFixed(1) },
    { key: 'visibleLines', type: 'range', label: 'Lines on screen', min: 1, max: 8, step: 1, show: String },
    { key: 'showAllLines', type: 'toggle', label: 'Show every line', note: 'For runs of up to 200 words.', find: 'all lines' },
    { key: 'textWidth', type: 'range', label: 'Longest line', find: 'max line width', min: 0, max: 140, step: 10, show: value => value ? `${value} letters` : 'As wide as it goes' },
    { key: 'scrollStyle', type: 'choice', label: 'How the text moves', find: 'tape mode', options: pick([['lines', 'Line by line'], ['word', 'One line, by word'], ['letter', 'One line, by letter']]) },
    { key: 'scrollMargin', type: 'range', label: 'Where the cursor stands', find: 'tape margin', min: 10, max: 75, step: 5, show: value => `${value}% from the left`, when: settings => settings.scrollStyle !== 'lines' },
    { key: 'smoothLineScroll', type: 'toggle', label: 'Move the text smoothly' },
    { key: 'highlightWord', type: 'toggle', label: 'Underline the current word', find: 'highlight mode' },
    { key: 'lookAhead', type: 'range', label: 'Underline words ahead', min: 0, max: 3, step: 1, show: value => value ? value === 1 ? 'The next one' : `The next ${value}` : 'None', when: settings => settings.highlightWord },
    { key: 'typedEffect', type: 'choice', label: 'Words already typed', find: 'typed effect fade hide dots flip colors', options: pick([['keep', 'Stay'], ['fade', 'Fade'], ['dots', 'Turn to dots'], ['hide', 'Disappear']]) },
    { key: 'colourful', type: 'toggle', label: 'Paint the text in theme colours', find: 'colorful mode' },
    { key: 'indicateTypos', type: 'choice', label: 'Show a wrong letter as', find: 'indicate typos', options: pick([['off', 'Marked'], ['below', 'Yours below'], ['replace', 'Yours instead'], ['both', 'Both']]) },
    { key: 'hideExtra', type: 'toggle', label: 'Hide extra letters', note: 'They still count as mistakes.' },
    { key: 'plainLetters', type: 'toggle', label: 'Leave out accents', note: 'Writes é as e, for keyboards without accent keys.', find: 'lazy mode' },
    { key: 'britishSpelling', type: 'toggle', label: 'British spelling', find: 'english colour' },
  ] },
  { id: 'cursor', title: 'Cursor and pace', items: [
    { key: 'caretStyle', type: 'choice', label: 'Cursor', find: 'caret style', options: pick([['keycap', 'Keycap'], ['line', 'Line'], ['block', 'Block'], ['underline', 'Under'], ['outline', 'Box'], ['none', 'None']]) },
    { key: 'caretSmoothness', type: 'choice', label: 'Cursor movement', find: 'smooth caret', options: pick([['off', 'Instant'], ['normal', 'Quick'], ['medium', 'Smooth'], ['high', 'Gliding']]) },
    { key: 'pace', type: 'choice', menu: true, label: 'Pace horse', note: 'A second horse that keeps a speed for you to chase.', find: 'pace caret', options: pick([['off', 'Ride alone'], ['best', 'My best'], ['average', 'My average'], ['last', 'My last run'], ['today', 'Best of today'], ['target', 'A set speed']]) },
    { key: 'paceTarget', type: 'range', label: 'Its speed', min: 5, max: 250, step: 5, show: speed, when: settings => settings.pace === 'target' },
    { key: 'paceInText', type: 'toggle', label: 'Show the pace in the text too', note: 'A thin line moves through the words.', find: 'pace caret' },
    { key: 'raceRepeat', type: 'toggle', label: 'Race my last run when I repeat a text', note: 'The second horse rides exactly as you did, stops and all.', find: 'repeated pace ghost' },
  ] },
  { id: 'numbers', title: 'Numbers', items: [
    { key: 'liveStatsStyle', type: 'choice', label: 'Numbers while typing', find: 'live stats', options: pick([['text', 'Large'], ['mini', 'Small'], ['hidden', 'Only time']]) },
    { key: 'showSpeed', type: 'toggle', label: 'Speed', find: 'live wpm', when: settings => settings.liveStatsStyle !== 'hidden' },
    { key: 'showAccuracy', type: 'toggle', label: 'Accuracy', find: 'live', when: settings => settings.liveStatsStyle !== 'hidden' },
    { key: 'showBurst', type: 'toggle', label: 'Speed of the last word', find: 'live burst', when: settings => settings.liveStatsStyle !== 'hidden' },
    { key: 'showProgress', type: 'toggle', label: 'Time or words left', find: 'live progress timer' },
    { key: 'statsOpacity', type: 'range', label: 'Strength of the numbers', find: 'opacity', min: .25, max: 1, step: .25, show: value => `${Math.round(value * 100)}%` },
    { key: 'speedUnit', type: 'choice', label: 'Speed is shown in', find: 'unit wpm cpm wps cps wph', options: pick([['wpm', 'WPM', 'Words per minute'], ['cpm', 'CPM', 'Letters per minute'], ['wps', 'WPS', 'Words per second'], ['cps', 'CPS', 'Letters per second'], ['wph', 'WPH', 'Words per hour']]) },
    { key: 'decimals', type: 'toggle', label: 'Always show decimals' },
    { key: 'chartFromZero', type: 'toggle', label: 'Start charts at zero' },
    { key: 'openReplay', type: 'toggle', label: 'Play every run back at once', note: 'The replay starts by itself when a run ends.', find: 'replay history words' },
    { key: 'runLabel', type: 'text', label: 'Label for my next runs', note: 'Saved with every result, so you can tell a new keyboard from the old one.', placeholder: 'New keyboard', find: 'tags' },
  ] },
  { id: 'rules', title: 'Rules', items: [
    { key: 'difficulty', type: 'choice', label: 'End the run', find: 'difficulty expert master', options: pick([['normal', 'At the finish'], ['expert', 'At a wrong word'], ['master', 'At a wrong key']]) },
    { key: 'stopOnError', type: 'choice', label: 'After a wrong key', find: 'stop on error', options: pick([['off', 'Keep going'], ['letter', 'Fix the letter'], ['word', 'Fix the word']]) },
    { key: 'deleteOnError', type: 'choice', label: 'A wrong key takes away', find: 'delete on error', options: pick([['off', 'Nothing'], ['letter', 'The letter before'], ['word', 'The whole word']]) },
    { key: 'blindMode', type: 'toggle', label: 'Hide my mistakes until the end', find: 'blind mode' },
    { key: 'strictSpace', type: 'toggle', label: 'Count a Space in the wrong place', note: 'Usually Space jumps to the next word, or does nothing at the start of one.', find: 'strict space' },
    { key: 'oppositeShift', type: 'toggle', label: 'Shift with the other hand only', note: 'Capitals count when the hand that is free holds Shift.', find: 'opposite shift mode' },
    { key: 'minSpeed', type: 'range', label: 'End if speed drops below', find: 'min speed', min: 0, max: 200, step: 5, show: limit(speed) },
    { key: 'minAccuracy', type: 'range', label: 'End if accuracy drops below', find: 'min accuracy', min: 0, max: 100, step: 5, show: limit(value => `${value}%`) },
    { key: 'minBurst', type: 'range', label: 'End if one word drops below', find: 'min burst', min: 0, max: 200, step: 5, show: limit(speed) },
    { key: 'quickEnd', type: 'toggle', label: 'Finish on the last letter', note: 'Word runs end without a final Space, even with a mistake in the last word.', find: 'quick end' },
    { key: 'restartKey', type: 'choice', label: 'Key that starts again', find: 'quick restart', options: pick([['both', 'Esc or Tab'], ['esc', 'Esc'], ['tab', 'Tab'], ['enter', 'Enter'], ['off', 'None']]) },
    { key: 'keepText', type: 'toggle', label: 'Starting again keeps the same text', find: 'repeat quotes' },
  ] },
  { id: 'sound', title: 'Sound', items: [
    { key: 'clickSound', type: 'choice', menu: true, label: 'Each key', find: 'click sound', options: clickSounds },
    { key: 'errorSound', type: 'choice', menu: true, label: 'A wrong key', find: 'error sound', options: errorSounds },
    { key: 'soundVolume', type: 'range', label: 'Volume', min: 0, max: 1, step: .1, show: value => `${Math.round(value * 100)}%` },
    { key: 'timeWarning', type: 'choice', label: 'Two notes before time is up', find: 'time warning', options: pick([['0', 'Off'], ['3', '3 s'], ['5', '5 s'], ['10', '10 s']]) },
  ] },
  { id: 'games', title: 'Games', items: [
    { key: 'gameSounds', type: 'toggle', label: 'Sounds in the 3D games', note: 'Hooves, wind and arrows. They follow the volume above.', find: 'effects audio mute' },
    { key: 'scenery', type: 'choice', label: '3D scenery', note: 'By itself it uses as much detail as this device can draw smoothly.', find: 'graphics quality performance webgl', options: pick([['auto', 'By itself'], ['best', 'Full detail'], ['light', 'Light']]) },
  ] },
];
export const allSettings = settingSections.flatMap(section => section.items.map(item => ({ ...item, section: section.title })));
/** Choices are text on the page. Some of them stand for numbers in the settings. */
export const settingValue = (item: SettingItem, value: string): Settings[keyof Settings] => item.key === 'timeWarning' ? Number(value) : value as Settings[keyof Settings];

export const backspaceChoices: (Choice & { rules: Partial<Settings>; note: string })[] = [
  { value: 'last', label: 'Last mistake', note: 'Only within the word you are typing.', rules: { confidenceMode: 'off', freedomMode: false } },
  { value: 'any', label: 'Any word', note: 'Back through every word.', rules: { confidenceMode: 'off', freedomMode: true } },
  { value: 'word', label: 'This word', note: 'Only within the word you are typing.', rules: { confidenceMode: 'on', freedomMode: false } },
  { value: 'off', label: 'Nothing', note: 'What you type stays typed.', rules: { confidenceMode: 'max', freedomMode: false } },
];
export const backspaceValue = (settings: Settings) => settings.confidenceMode === 'max' ? 'off' : settings.freedomMode ? 'any' : settings.confidenceMode === 'on' ? 'word' : 'last';
