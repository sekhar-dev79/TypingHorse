import { masteryLessons } from './masteryLessons';
import { academy, academyStages } from './academy';
const foundation = [
  { title: 'Find your home', keys: 'F · J', tip: 'Place your index fingers on the bumps of F and J. Keep your eyes on the screen.', text: 'fff jjj fjf jfj ffj jjf fjfj jfjf fff jjj fj fj fj fj' },
  { title: 'Build your foundation', keys: 'A S D F · J K L ;', tip: 'Rest all eight fingers on the home row. Return to this position after each keystroke.', text: 'asdf jkl; asdf jkl; aaa sss ddd fff jjj kkk lll ;;; sad fall flask ask dad lad' },
  { title: 'A steady rhythm', keys: 'HOME ROW WORDS', tip: 'Press space with your thumb. Aim for a steady rhythm before increasing speed.', text: 'a sad lad asks dad a flask falls a lass adds salsa dad asks a lad a flask' },
  { title: 'Reach upward', keys: 'Q W E R T · Y U I O P', tip: 'Reach to the top row, then bring each finger home. Use the same finger for each column.', text: 'qq ww ee rr tt yy uu ii oo pp quiet power write type your quite upper tower' },
  { title: 'Reach downward', keys: 'Z X C V B · N M', tip: 'Move only the finger you need. Keep your wrists relaxed and off the desk edge.', text: 'zz xx cc vv bb nn mm zone exam cave brave move name calm become mix box' },
  { title: 'Connect the alphabet', keys: 'ALL LETTERS', tip: 'Keep looking at the screen. Slow down on unfamiliar letter combinations.', text: 'the quick brown fox jumps over the lazy dog practice makes progress every small step builds confidence' },
  { title: 'Make a capital start', keys: 'SHIFT', tip: 'Hold Shift with the opposite hand to the letter you are typing.', text: 'Hello World My Name Is Alex Today We Learn To Type With Care And Confidence' },
  { title: 'Give words a voice', keys: 'PUNCTUATION', tip: 'Use your right pinky for the semicolon. Keep punctuation as deliberate as letters.', text: 'Hello, world! Are you ready? Yes, I am. Take your time; accuracy comes first. Keep going!' },
  { title: 'Count on your fingers', keys: 'NUMBERS', tip: 'Reach above the top row for numbers and return your fingers to home row.', text: '10 20 30 40 50 60 70 80 90 100 room 24 page 365 year 2026 score 98' },
  { title: 'Everyday fluency', keys: 'SENTENCES', tip: 'Read a word ahead. Stay relaxed, and let speed follow your accuracy.', text: 'A little practice every day can make a lasting difference. Focus on accuracy, find your rhythm, and enjoy the journey.' },
  { title: 'Professional precision', keys: 'WORKPLACE', tip: 'Accuracy matters in professional writing. Pay attention to capitals and punctuation.', text: 'Please review the project update before our meeting. The report includes research, analysis, and recommendations for the next quarter.' },
  { title: 'Your final stride', keys: 'GRADUATION', tip: 'Put it all together. Reach 95% accuracy to complete your learning path.', text: 'Great typing begins with patient practice. In 2026, your goal is simple: stay accurate, keep a steady rhythm, and build a skill that lasts!' },
];

const legacyStages = [
  { name: 'Find your foundation', description: 'Home position, familiar reaches, and a calm rhythm.' },
  { name: 'Connect your hands', description: 'The full alphabet, capitals, and punctuation.' },
  { name: 'Everyday confidence', description: 'Numbers and complete sentences you can use.' },
  { name: 'Smooth transitions', description: 'Frequent letter pairs, endings, and alternating hands.' },
  { name: 'Precision & control', description: 'Punctuation, symbols, and careful capitalization.' },
  { name: 'Numbers in context', description: 'Dates, amounts, references, and mixed data.' },
  { name: 'Digital fluency', description: 'Paths, commands, and simple code patterns.' },
  { name: 'Workplace writing', description: 'Clear messages, reports, and precise instructions.' },
  { name: 'Lasting fluency', description: 'Longer passages, steady pacing, and a final checkpoint.' },
];
const advanced = [
  ['Common connections', 'TH · HE · IN · ER', 'Make the movement between two letters one relaxed gesture.', 'th he in er th he in er the thin thread is there in the other room their inner strength is in the rhythm'],
  ['Alternate hands', 'LEFT → RIGHT', 'Use the pause between words to relax, rather than pausing between letters.', 'run jump turn join kind mint land hand find help name plan time plain learn enjoy journey morning training'],
  ['Smooth endings', 'ING · ED · TION', 'Read the end of the word before you reach it. Keep the same pace through long endings.', 'learning building writing creating finished planned improved action direction attention education information communication'],
  ['Transition checkpoint', 'CONNECTED WORDS', 'Keep a steady pace through the whole paragraph. Accuracy is the gate to your next stage.', 'Learning a new skill takes attention. Small improvements become lasting habits when patient practice and clear direction work together.'],
  ['Sentence boundaries', 'COMMAS · FULL STOPS', 'Finish a sentence deliberately. Give punctuation the same attention as a letter.', 'First, check your posture. Next, relax your shoulders. Then, place your hands on the keyboard. Finally, begin with a comfortable rhythm.'],
  ['Questions & emphasis', '? · ! · SHIFT', 'Use the opposite hand for Shift. Release it before moving to the next key.', 'Are you ready? Yes, I am! What should we practice today? Try a short session. How did it feel? Much more comfortable!'],
  ['Quotes & brackets', '" " · ( ) · [ ]', 'Keep opening and closing symbols paired. Avoid rushing at the end.', 'She said, "Practice with care." The note (updated today) contains three steps. Select [Continue] when you are ready.'],
  ['Precision checkpoint', 'MIXED PUNCTUATION', 'A clean finish matters more than a fast start. Notice small differences.', 'Today\'s goal: "Steady, accurate typing." Check the details (especially capitals), then ask: "Is everything correct?" Great work!'],
  ['Number ladder', 'NUMBER ROW', 'Reach with the same finger each time, then return to the home row.', '12 23 34 45 56 67 78 89 90 102 204 306 408 510 612 714 816 918 2026 13579 24680'],
  ['Dates & schedules', 'DATES · TIMES', 'Read a full group of digits before entering it. Keep separators exact.', 'Meeting: 14:30 on 28/10/2026. Review: 09:15 on 02/11/2026. Break: 12:00-12:30. Deadline: 17:45 on Friday.'],
  ['Amounts & references', 'DECIMALS · IDS', 'Treat each reference as a pattern of letters, numbers, and separators.', 'Order AB-2048: 12 items at 24.50 each. Total: 294.00. Reference: ZX-7319. Discount: 5%. Delivery code: QP-8062.'],
  ['Data-entry checkpoint', 'ACCURATE DETAILS', 'Move through each field calmly. A single swapped digit changes the meaning.', 'Client: Morgan Lee. Account: AC-1804. Date: 15/12/2026. Quantity: 48. Price: 19.75. Reference: INV-6028. Status: Ready.'],
  ['Paths & addresses', '/ · . · @', 'Separate the meaningful groups in your mind while keeping your fingers moving.', 'docs/guide/start.md assets/images/logo.svg hello@example.com training@example.org https://example.com/learn keyboard/settings.json'],
  ['Command patterns', '- · _ · FLAGS', 'Build control over short symbols. Spaces and underscores have different jobs.', 'git status git diff npm run build npm run test user_name session_id --help --version --output typing_report.txt'],
  ['Code punctuation', '{ } · ( ) · ;', 'Slow down for brackets. Match each closing symbol to its opening symbol.', 'const score = 42; const active = true; if (active) { score + 1; } print("Hello"); total = (12 + 8) * 3;'],
  ['Digital checkpoint', 'MIXED SYMBOLS', 'Stay precise while switching between natural words and code patterns.', 'const user_name = "Alex"; const target_wpm = 40; if (score >= 95) { next_step(); } // Save the result in reports/session_01.json'],
  ['A clear message', 'EMAIL', 'Read a phrase ahead. Use natural punctuation without breaking your rhythm.', 'Hello Sam, Thank you for the update. I have reviewed the document and added my comments. Please send the final version by Friday. Best regards, Alex.'],
  ['Useful instructions', 'STEP-BY-STEP', 'Instructions should be accurate and easy to follow. Keep your pace even.', 'Open the project folder. Review the latest changes. Save your work before closing the application. If a warning appears, read it carefully and check the details.'],
  ['A short report', 'PROFESSIONAL WRITING', 'Long words reward a little patience. Keep your wrists and shoulders relaxed.', 'The team completed the first review on schedule. Accuracy improved during the second round of testing. Our next priority is to simplify the instructions and document the remaining questions.'],
  ['Workplace checkpoint', 'MIXED CONTENT', 'Combine fluent sentences with precise names, numbers, and punctuation.', 'Project update (28 October): We completed 18 of 24 tasks. The next review starts at 10:30. Please confirm your notes in "Review 02" and send any questions before the meeting.'],
  ['A comfortable pace', 'ENDURANCE', 'Choose a pace you can hold. Fast bursts are less useful than a steady, accurate rhythm.', 'A comfortable typing rhythm is something you can return to every day. Start slowly enough to notice the next word, keep your shoulders relaxed, and let your fingers move with purpose. There is no need to rush the first sentence. A calm beginning gives you room to finish the whole passage with confidence.'],
  ['Read ahead', 'FLUENCY', 'Let your eyes move slightly ahead of your fingers. Keep errors from disrupting the next phrase.', 'The small library opened just before sunrise. A visitor found a quiet seat near the window and began to write. Outside, the town slowly came to life. Inside, each sentence arrived at an even pace, with enough time to notice the details and choose the right words.'],
  ['Recover your rhythm', 'CONSISTENCY', 'If you make a mistake, correct it calmly. One error does not decide the rest of your session.', 'Progress is rarely a straight line. Some sessions feel easy; others need more patience. When your rhythm breaks, take a breath and return to a comfortable pace. Notice what went well, choose one small thing to improve, and keep going. A useful habit grows from many ordinary days of focused practice.'],
  ['Your fluency checkpoint', 'CAPSTONE', 'Use your full toolkit: accurate reaches, a steady rhythm, and careful attention to details.', 'Your typing journey is built on small, repeatable habits. In this final checkpoint, keep your accuracy high and your rhythm comfortable. Review each number (12, 24, and 48), notice the punctuation, and finish with care. Speed will continue to grow as you practice. What comes next? Set a new goal, revisit a difficult skill, and enjoy the progress you have earned!'],
] as const;
export interface LearningLesson { question?: string; answers?: string[]; allowed?: string; home?: string; practice?: string[]; duration?: number; title: string; keys: string; tip: string; text: string; stage: number; speed: number }
const legacyCurriculum: LearningLesson[] = [
  ...foundation.map((lesson, index) => ({ ...lesson, stage: Math.floor(index / 4), speed: 10 + Math.floor(index / 4) * 5 })),
  ...advanced.map(([title, keys, tip, text], index) => ({ title, keys, tip, text, stage: 3 + Math.floor(index / 4), speed: 20 + Math.floor(index / 4) * 5 })),
];



export const learningStages = academyStages;
export const curriculum: LearningLesson[] = [...legacyCurriculum.map(lesson => ({...lesson, stage:15})), ...academy, ...masteryLessons];
export const learningOrder = academyStages.flatMap((_,stage) => [
 ...academy.map((lesson,i)=>({lesson,index:i+legacyCurriculum.length})).filter(item=>item.lesson.stage===stage).map(item=>item.index),
 ...(stage===15?legacyCurriculum.map((_,i)=>i):[]),
 ...masteryLessons.map((lesson,i)=>({lesson,index:legacyCurriculum.length+academy.length+i})).filter(item=>item.lesson.stage===stage).map(item=>item.index)
]);
const firstCore = legacyCurriculum.length, firstExtra = firstCore + academy.length;
/** The lessons that make up the path. Everything else is optional practice. */
export const isCore = (index: number) => index >= firstCore && index < firstExtra;
export const coreLessons = learningOrder.filter(isCore);
export const stageLessons = (stage: number, core: boolean) => learningOrder.filter(index => curriculum[index]!.stage === stage && isCore(index) === core);
/** The next lesson on the path. People who placed out of early stages start after them. */
export const nextLesson = (mastered: readonly number[], placed = 0) => coreLessons.find(index => !mastered.includes(index) && curriculum[index]!.stage >= placed);
export function canOpenLesson(index: number, mastered: readonly number[], placed = 0) {
 const lesson = curriculum[index];
 if (!lesson) return false;
 if (mastered.includes(index) || lesson.stage < placed || nextLesson(mastered, placed) === index) return true;
 // Extra practice opens once its stage is finished, and the classic lessons once the alphabet is.
 const needed = lesson.stage === 15 ? 3 : lesson.stage;
 return !isCore(index) && coreLessons.every(id => curriculum[id]!.stage !== needed || mastered.includes(id));
}
export const legacyStageNames = legacyStages.map(stage=>stage.name);
