/** Short articles that answer the questions people bring to a typing site. The build also writes them out as plain pages. */
export interface GuideSection { heading: string; text?: string[]; list?: string[]; table?: { head: string[]; rows: string[][] } }
export interface Guide { slug: string; title: string; summary: string; updated: string; sections: GuideSection[]; action: { label: string; to: string } }

const updated = '2026-12-30';
export const guides: Guide[] = [
  {
    slug: 'average-typing-speed', title: 'What is a good typing speed?', updated,
    summary: 'The average typing speed, what counts as fast, and which number you should aim for.',
    sections: [
      { heading: 'The short answer', text: ['Around 40 words a minute is enough for everyday email and school work. At 60 you can write almost as fast as you think. Above 70 is fast.', 'In a study of 168,000 volunteers who took an online typing test, published by Aalto University and the University of Cambridge in 2018, the average was 52 words a minute. People who choose to take a typing test are probably a little quicker than everyone else.'] },
      { heading: 'What the numbers mean', text: ['TypingHorse names speeds after the way a horse moves. The bands are our own, meant as a rough guide.'], table: { head: ['Pace', 'Words a minute', 'What it feels like'], rows: [['Walk', '0 to 24', 'You are looking for some of the keys'], ['Trot', '25 to 44', 'Fine for messages and short emails'], ['Canter', '45 to 69', 'Comfortable for work and study'], ['Gallop', '70 and up', 'Your fingers keep up with your thoughts']] } },
      { heading: 'Accuracy comes first', text: ['Every mistake costs you the wrong key, a Backspace and the right key. At 90% accuracy, one key in ten is wrong. Aim for 95% or better before you try to go faster.'] },
      { heading: 'What to aim for', list: ['Add five words a minute to the speed you have now. A near goal is easier to keep.', 'Measure with the same length of test each time, or the numbers cannot be compared.', 'Look at your average over a week. One lucky run says little.'] },
    ],
    action: { label: 'Measure my speed', to: 'test/1-minute' },
  },
  {
    slug: 'how-to-type-faster', title: 'How to type faster', updated,
    summary: 'Seven habits that make you faster, in the order that helps most.',
    sections: [
      { heading: 'Slow down first', text: ['Speed comes from moves you no longer think about. If you practise mistakes, you learn the mistakes. Type at a pace where nearly every key is right, and let the speed come by itself.'] },
      { heading: 'Seven habits that work', list: ['Keep your eyes on the screen. Looking down breaks your rhythm every time.', 'Start and end with your fingers on the home row.', 'Read a word or two ahead of the one you are typing.', 'Keep an even beat. Bursts followed by stops are slower than a steady pace.', 'Work on your slowest keys, not on the ones you already know.', 'Practise the words you get wrong until they come out clean three times.', 'Stop while it still goes well. Ten minutes a day beats an hour on Sunday.'] },
      { heading: 'Find out what slows you down', text: ['Most people lose time on a handful of letters and letter pairs. After each run TypingHorse shows which ones, and the smart drill builds the next text from them. The replay shows where you stopped and why.'] },
      { heading: 'When you get stuck', text: ['Progress comes in steps, with flat weeks in between. When you are on a flat stretch, change something: a longer test, punctuation, or a game that asks for accuracy.'] },
    ],
    action: { label: 'Start a smart drill', to: 'practice' },
  },
  {
    slug: 'finger-placement', title: 'Where to put your fingers on the keyboard', updated,
    summary: 'The home row, which finger presses which key, and how to sit.',
    sections: [
      { heading: 'Find the home row', text: ['Feel for the small bumps on F and J. Put your index fingers there. The other fingers rest on the keys beside them: A, S, D and F on the left, J, K, L and the semicolon on the right. Your thumbs stay over the space bar.'] },
      { heading: 'Which finger presses which key', text: ['This is for a QWERTY keyboard. Each finger moves up and down its own column and then comes back.'], table: { head: ['Finger', 'Left hand', 'Right hand'], rows: [['Little finger', 'Q A Z', 'P ; /'], ['Ring finger', 'W S X', 'O L .'], ['Middle finger', 'E D C', 'I K ,'], ['Index finger', 'R F V, T G B', 'U J M, Y H N'], ['Thumb', 'Space', 'Space']] } },
      { heading: 'Capital letters', text: ['Hold Shift with the little finger of the other hand. For a capital A, the right hand holds Shift.'] },
      { heading: 'Sit so that nothing hurts', list: ['Feet flat, shoulders loose, elbows about as high as the keyboard.', 'Wrists straight and just above the desk, not pressed on its edge.', 'Press lightly. A key needs far less force than most people use.', 'Take a short break every half hour. If something keeps hurting, ask a doctor.'] },
      { heading: 'Do you have to do it this way?', text: ['No. Some quick typists use fewer fingers and habits of their own. But if you are starting out, this way gives every key a fixed finger, and that makes it easier to stop looking down.'] },
    ],
    action: { label: 'Learn it key by key', to: 'learn' },
  },
  {
    slug: 'learn-touch-typing', title: 'How to learn touch typing', updated,
    summary: 'What touch typing is, how long it takes, and a simple plan for the first four weeks.',
    sections: [
      { heading: 'What touch typing is', text: ['Touch typing means typing without looking at the keys. Your fingers know the way, so your eyes and your mind stay with the words.'] },
      { heading: 'How long it takes', text: ['It is different for everyone. With ten to fifteen minutes a day, many people know all the letters after a few weeks. Getting back to your old speed can take longer. Being slower for a while is part of it, and it passes.'] },
      { heading: 'A plan for four weeks', list: ['Week 1: the home row. Only accuracy counts.', 'Week 2: the top row, a letter or two a day.', 'Week 3: the bottom row, then whole words.', 'Week 4: capitals, full stops and commas, then real sentences.'] },
      { heading: 'Three things that make it stick', list: ['Practise a little every day. Sleep does some of the work.', 'Do not look down. If you are lost, feel for the bumps on F and J.', 'Go back to old letters now and then. The course here brings them back for you.'] },
    ],
    action: { label: 'Start the first lesson', to: 'learn' },
  },
  {
    slug: 'typing-for-kids', title: 'Typing practice for kids', updated,
    summary: 'When children can start, how to keep it fun, and which games suit beginners.',
    sections: [
      { heading: 'When to start', text: ['A child is ready when their hands can reach the home row comfortably and they can read simple words. For many children that is somewhere around seven or eight. Before that, playing with letters on the keyboard is enough.'] },
      { heading: 'Keep it short and light', list: ['Five to ten minutes at a time is plenty.', 'Praise clean typing, not fast typing.', 'Let them stop while they still want to go on.', 'Sit together for the first lessons and look at the finger picture.'] },
      { heading: 'Good games to begin with', list: ['Key Garden: letter pairs grow into plants, with no rush.', 'Kingdom Trail: one row of keys at a time, and no clock.', 'Sky Tower: a clean word sets a floor down straight.', 'Bullseye: careful typing lands closer to the middle.'] },
      { heading: 'For parents and teachers', text: ['TypingHorse is free and works without an account. Without one, results stay in the browser on that computer. One of the games, Typing Grand Prix, can be raced against other people online, so choose the steady horses if you want to keep it offline. Children should make an account only together with a parent or guardian.'] },
    ],
    action: { label: 'See all the games', to: 'games' },
  },
  {
    slug: 'words-per-minute', title: 'How words per minute is measured', updated,
    summary: 'Why a word is five letters, how accuracy is counted, and why two sites give you two numbers.',
    sections: [
      { heading: 'A word is five key presses', text: ['Real words have different lengths, so typing tests count every five characters as one word, spaces included. If you type 250 characters in one minute, that is 50 words a minute.'] },
      { heading: 'Why sites give different numbers', list: ['Some count every key you press, others only the right ones.', 'Short common words are quicker than long ones, numbers or punctuation.', 'A 15-second test is a sprint. Most people are slower over five minutes.', 'Some texts have capitals and commas, and some have none.'] },
      { heading: 'Accuracy', text: ['Accuracy is the share of your key presses that were right. A mistake counts even when you correct it, because it still cost you time.'] },
      { heading: 'How to compare fairly', text: ['Pick one kind of test and stay with it. One minute of common words is a good standard. Change the text or the length and you have a new number, not a better one.'] },
    ],
    action: { label: 'Take the one-minute test', to: 'test/1-minute' },
  },
];
export const guideFor = (slug: string | null) => guides.find(guide => guide.slug === slug) ?? null;
