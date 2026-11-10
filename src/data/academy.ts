import type { LearningLesson } from './curriculum';
export const academyStages = [
 ['Before you type','Meet your fingers, find home position, and learn how the keyboard works.'],
 ['Home row foundation','One key at a time. Accuracy before speed.'],
 ['Upper row','Reach with one finger and return toward home.'],
 ['Lower row','Learn the lower reaches without losing your home position.'],
 ['Alphabet control','Connect all letters with calm, reliable movements.'],
 ['Word formation','Recognize familiar word patterns instead of hunting for keys.'],
 ['Sentence flow','Build from short phrases to natural paragraphs.'],
 ['Complete keyboard','Shift, numbers, symbols, and everyday digital writing.'],
 ['Accuracy mastery','Keep corrected mistakes visible and build reliable precision.'],
 ['Fluent · 30–50 WPM','Comfortable rhythm on familiar text.'],
 ['Fast · 50–80 WPM','Smooth transitions and frequent word patterns.'],
 ['Advanced · 80–120 WPM','Read ahead and combine controlled bursts with endurance.'],
 ['Elite · 120–150 WPM','Accuracy and sustained pace on varied passages.'],
 ['Competitive · 150–180 WPM','Compare compatible benchmarks and recover calmly.'],
 ['Exceptional · 180–200 WPM','An optional aspiration, never a promised outcome.'],
 ['Your original lessons','Your existing lessons and completions remain available.'],
].map(([name,description])=>({name:name!,description:description!}));
export const academy: LearningLesson[] = [];
function add(stage:number,title:string,tip:string,text:string,extra:Partial<LearningLesson>={}) { academy.push({stage,title,tip,text,keys:'Guided skill',speed:0,...extra}); }
const orientation: [string,string,string,string[]][] = [
 ['Meet your fingers','Each hand has a thumb, index, middle, ring, and little finger. The index is beside the thumb. Point to each finger on your left hand, then on your right.','Which finger is next to your thumb?',['Index','Ring','Little']],
 ['Explore the keyboard','Letters sit in three rows. The long Spacebar separates words. Backspace removes the character before the cursor. Enter starts a new line. Shift makes capitals while held. Find each key without typing.','Which key separates words?',['Spacebar','Shift','Enter']],
 ['Find home position','Left: little on A, ring on S, middle on D, index on F. Right: index on J, middle on K, ring on L, little on semicolon. Rest a thumb near Space. Find the bumps on F and J; lift your hands and find them again.','Where does your right index finger rest?',['J','F','K']],
 ['Reach, press, return','Start at home. Move only the finger needed, press lightly, and return toward home. Use your left index to reach from F to R. Try the movement slowly without chasing speed.','Which finger reaches from F to R?',['Left index','Right index','Left ring']],
 ['Build the no-look habit','Look at the text on screen. When you lose your place, use the F and J bumps to find home. Slow down instead of hunting quickly. The app cannot detect your gaze or which physical finger you used.','How can you find home without looking?',['Feel the F and J bumps','Press keys faster','Guess any row']],
 ['A comfortable start','Choose a comfortable position, relax your shoulders, and keep your wrists neutral. Press lightly and take regular breaks. Stop if typing hurts. This is practice, not a race.','What should you do if typing hurts?',['Stop and take a break','Push through it','Press harder']],
];
orientation.forEach(([title,tip,question,answers])=>add(0,title,tip,'',{question,answers,keys:'No typing required'}));
let learned='';
function introduce(stage:number,key:string,home:string){learned+=key;add(stage,`Meet ${key.toUpperCase()}`,`Learn this key in isolation first. Find its finger in the coach, press gently, then return toward ${home.toUpperCase()}. This isolated exercise has no spaces; use only the displayed key.`,key.repeat(12),{keys:key,allowed:learned,home,practice:[key.repeat(12), (home===key?key+key:home+key+key+home).repeat(4)]});}
function pattern(stage:number,title:string,text:string){add(stage,title,'Keep your eyes on the current character. Use the assigned finger and keep your hands relaxed. Repeat slowly before removing the hints.',text,{allowed:learned,keys:[...new Set(text)].join(' · ')});}
for(const [a,b] of [['f','j'],['d','k'],['s','l'],['a',';']]) {introduce(1,a!,a!);introduce(1,b!,b!);pattern(1,`${a!.toUpperCase()} and ${b!.toUpperCase()} together`,`${a}${b}${b}${a}`.repeat(4));pattern(1,'Connect your learned home keys',learned+learned.split('').reverse().join('')+learned+learned);}
learned+=' ';pattern(1,'Meet the Spacebar','f j f j ff jj fj jf');pattern(1,'Separate short patterns','asdf jkl; fdsa ;lkj as df jk l;');pattern(1,'Your first words','sad dad add ask all fall flask salad');pattern(1,'Home-row checkpoint','a sad lad asks dad a flask falls');
introduce(2,'g','f');introduce(2,'h','j');
for(const [key,home] of [['r','f'],['t','f'],['y','j'],['u','j'],['e','d'],['i','k'],['w','s'],['o','l'],['q','a'],['p',';']]){introduce(2,key!,home!);pattern(2,`${key!.toUpperCase()} reach and return`,`${home}${key} ${key}${home} ${home}${key}${key}${home} ${key}${key} ${home}${home}`);}
pattern(2,'Upper-row words','tree write type quiet water paper power right');
for(const [key,home] of [['v','f'],['n','j'],['b','f'],['m','j'],['c','d'],[',','k'],['x','s'],['.','l'],['z','a'],['/',';']]){introduce(3,key!,home!);pattern(3,`${key!.toUpperCase()} transition`,`${home}${key} ${key}${home} ${key}${home}${key} ${home}${key}${home}`);}
pattern(3,'Three-row checkpoint','van can box mix move brave zebra banana');
const groups:[number,string,string,string][]=[
 [4,'Left hand control','Keep the unused hand relaxed on home.','wax cave grass extra brave craft'],[4,'Right hand control','Do not twist the wrist to reach.','jolly minimum onion milk opinion'],[4,'Alternate hands','Let the hands take turns without forcing a metronome rhythm.','run jump kind mint land help name plan'],[4,'Recognize letters','Look at each character, then recall the movement.','qaz wsx edc rfv tgb yhn ujm ik ol p'],[4,'Alphabet checkpoint','Accuracy matters more than a quick finish.','the quick brown fox jumps over the lazy dog'],
 [5,'Two-letter words','Start recognizing the whole small word.','an at as in is it to of on up we he'],[5,'Three-letter words','Read each word once before typing.','the and you for are can not but get all'],[5,'Four-letter words','Keep transitions inside each word smooth.','that with have this from they will your when what'],[5,'Five-letter words','Notice shared beginnings and endings.','there their about would which could other these first'],[5,'Longer words','Break an unfamiliar word into comfortable parts.','learning practice familiar building direction comfortable'],[5,'Frequent pairs','A bigram is a two-letter sequence. Repeat it, then use it in a word.','th he in er an re on at en nd the there inner another'],[5,'Frequent triples','A trigram is a three-letter sequence. Recognize it as a familiar movement.','the ing and ion ent her for writing attention together'],[5,'Word checkpoint','Combine words without rushing the spaces.','we can learn together and build a steady typing rhythm'],
 [6,'Small phrases','Read only the current word if reading ahead feels difficult.','we can learn it is calm you are ready'],[6,'One thought','Keep the spaces as deliberate as the letters.','we can build a useful habit each day'],[6,'Longer thoughts','Try reading the next word while finishing the current word.','a quiet room and a comfortable pace help us focus on each small movement'],[6,'A short paragraph','This lowercase passage builds flow before Shift is taught.','learning takes patience and regular practice each session gives you a chance to notice one useful improvement keep your hands relaxed and finish with care'],
 [7,'Opposite-hand Shift','Hold right Shift for a left-hand letter, and left Shift for a right-hand letter. Release Shift before the next lowercase letter.','Aa Ff Jj Qq Zz Hello World'],[7,'Commas and periods','Use right middle for comma and right ring for period.','First, read. Then, type. Finally, review.'],[7,'Questions and emphasis','Question mark uses Shift and slash; exclamation uses Shift and 1 on US QWERTY.','Are you ready? Yes! Can we begin? Now!'],[7,'Quotes and apostrophes','Use right little for apostrophe and add opposite Shift for a quotation mark.','It\'s time. She said, "Try again."'],[7,'Number row','Use the coach for each reach. Return toward home between unfamiliar digits.','11 22 33 44 55 66 77 88 99 00 2026 13579 24680'],[7,'Brackets and symbols','These mappings assume US QWERTY. Follow the labels on your physical layout if it differs.','(one) [two] {three} 5% 2+3=5 a_b a-b'],[7,'Editing keys','Backspace removes a mistake. Enter usually makes a new line and Tab moves focus or indents. In this typing trainer, Tab and Escape restart; Space separates words.','correct each mistake calmly and continue'],[7,'Everyday digital text','Keep punctuation exact in addresses and references.','hello@example.com https://example.com Order AB-2048: 12 items.'],
 [8,'Deliberate accuracy','Slow down before difficult transitions. Corrected errors remain counted.','form from quiet quite trail trial their there'],[8,'Precision in sentences','Pause to understand the passage, then start at a comfortable pace.','Please review the details carefully. Correct one mistake calmly, then continue with the next word.'],[8,'Recovery practice','If an error occurs, stop, identify it, use Backspace, and continue. Do not deliberately add errors for a higher score.','A careful recovery protects the rhythm of the rest of your sentence.'],
];groups.forEach(([stage,title,tip,text])=>add(stage,title,tip,text,{allowed:stage<7?learned:undefined}));
const passages=[
 'A quiet library gives every reader a place to think. Near the window, a student writes a short note and checks each detail before turning the page. Small habits make careful work feel natural.',
 'Please review the project update before our meeting. We completed the first round of work on schedule. The next step is to check the remaining details and share a clear summary with the team.',
 'Progress is rarely a straight line. Some sessions feel easy, while others need more patience. When your rhythm breaks, return to a comfortable pace and finish with care. Consistent practice matters more than one impressive result.',
];
for(let stage=9;stage<=14;stage++) {
 const speed=[30,50,80,120,150,180][stage-9]!;
 add(stage,'Read ahead in phrases','Read the next word only when current movements feel automatic. Never sacrifice accuracy to look further ahead.',passages[(stage-9)%3]!,{speed});
 add(stage,'Controlled burst','A short burst is exploration, not proof of sustained speed. Follow it with the longer benchmark.', 'the way we learn is to practice with care and build a steady rhythm', {duration:15,speed:0});
 add(stage,'Sustained benchmark','Hold a comfortable pace for 60 seconds. Compare only the same duration and text category.',passages[(stage-9)%3]!,{duration:60,speed});
 add(stage,'Endurance checkpoint','Take a break before this exercise. Keep a sustainable pace; stop if uncomfortable. Longer results are separate from burst records.',passages[(stage-8)%3]!,{duration:stage<11?180:stage<14?300:600,speed});
}
