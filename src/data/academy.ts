import type { LearningLesson } from './curriculum';
import { passages } from './passages';
export const academyStages = [
 ['Before you type','Meet your fingers and find home position.'],
 ['Home row','The eight keys your fingers rest on, one at a time.'],
 ['Top row','Reach up, tap, and come back home.'],
 ['Bottom row','Curl down, tap, and come back home.'],
 ['The whole alphabet','All the letters, without looking.'],
 ['Whole words','Stop spelling. Start seeing words.'],
 ['Sentences','From short phrases to a full paragraph.'],
 ['Capitals, numbers and symbols','Shift, digits and the keys around the edge.'],
 ['Accuracy','Slow down in the right places.'],
 ['30 words a minute','A comfortable pace on familiar text.'],
 ['50 words a minute','Smooth links and common word patterns.'],
 ['80 words a minute','Read ahead and hold a steady pace.'],
 ['120 words a minute','Fast and exact on varied text.'],
 ['150 words a minute','For people who want to compete.'],
 ['180 words a minute','Very few people ever get here. Entirely optional.'],
 ['Classic lessons','The first TypingHorse course. Anything you finished here still counts.'],
].map(([name,description])=>({name:name!,description:description!}));
export const academy: LearningLesson[] = [];
function add(stage:number,title:string,tip:string,text:string,extra:Partial<LearningLesson>={}) { academy.push({stage,title,tip,text,keys:'Guided skill',speed:0,...extra}); }
const orientation: [string,string,string,string[]][] = [
 ['Meet your fingers','Eight fingers and two thumbs share the keyboard. Your index fingers do the most work, so we start with them.','Which finger is next to your thumb?',['Index','Ring','Little']],
 ['Explore the keyboard','Three keys do not make a letter. Space makes a gap, Backspace removes the last letter, and Enter starts a new line.','Which key makes a space?',['Spacebar','Shift','Enter']],
 ['Find home position','Left hand on A S D F, right hand on J K L ;. Lay your fingers down and leave them there.','Where does your right index finger rest?',['J','F','K']],
 ['Reach, press, return','Every other key is a short trip from home. Reach, tap, and come straight back.','Which finger reaches from F to R?',['Left index','Right index','Left ring']],
 ['Build the no-look habit','F and J have small bumps. Look at the screen and find them by touch alone.','How can you find home without looking?',['Feel the F and J bumps','Press keys faster','Guess any row']],
 ['A comfortable start','Feet flat, shoulders loose, wrists level. Tap lightly. Typing should never hurt.','What should you do if typing hurts?',['Stop and take a break','Push through it','Press harder']],
];
orientation.forEach(([title,tip,question,answers])=>add(0,title,tip,'',{question,answers,keys:'No typing required'}));
let learned='';
/** A new key, mixed from the start with one the learner already has. Mixing is what makes it stick. */
function introduce(stage:number,key:string,home:string){
 const partner=home!==key?home:learned.slice(-1);
 learned+=key;
 const spaced=learned.includes(' ');
 const [k,p]=[key,partner];
 const guided=!p?k.repeat(8):spaced?`${k}${k}${k} ${p}${k} ${k}${p} ${p}${k}${p} ${k}${k}${p} ${k}`:`${k}${k}${k}${p}${k}${k}${p}${p}${k}${p}${k}${k}`;
 const recall=!p?k.repeat(6):spaced?`${p}${k} ${k}${k} ${k}${p}${k} ${p}${p}${k} ${k}${p} ${p}${k}${k}`:`${p}${k}${p}${p}${k}${k}${p}${k}${p}${k}`;
 add(stage,`Meet ${key.toUpperCase()}`,'Keep the other fingers on their home keys. A light tap is enough.',guided,{keys:key,allowed:learned,home,practice:[guided,recall]});
}
function pattern(stage:number,title:string,text:string,tip='Eyes on the screen. If you get lost, feel for the bumps on F and J.'){add(stage,title,tip,text,{allowed:learned,keys:[...new Set(text)].join(' · ')});}
for(const [a,b] of [['f','j'],['d','k'],['s','l'],['a',';']]) {introduce(1,a!,a!);introduce(1,b!,b!);pattern(1,`${a!.toUpperCase()} and ${b!.toUpperCase()} together`,`${a}${b}${b}${a}${a}${b}${a}${b}`.repeat(2),'Let your hands take turns.');pattern(1,`${learned.toUpperCase().split('').join(' ')} mixed`,learned+learned.split('').reverse().join('')+learned.replace(/(.)(.)/g,'$2$1')+learned,'Name each key in your head as you press it.');}
learned+=' ';pattern(1,'Meet the Spacebar','f j f j ff jj fj jf','Tap Space with the side of whichever thumb is comfortable.');pattern(1,'Short groups','asdf jkl; fdsa ;lkj as df jk l;');pattern(1,'Your first words','sad dad add ask all fall flask salad','Real words already. See the word first, then type it.');pattern(1,'Home row check','a sad lad asks dad a flask falls');
introduce(2,'g','f');introduce(2,'h','j');
// Every word uses only keys that have been introduced by that point.
const words:Record<string,string>={
 r:'hard far dark grass shark flash lard',t:'that fast start last hat salt stars',y:'day stay say tray yard fly lastly',u:'just dust hurt truly sugar half full',
 e:'the here these year later great street fresh',i:'his said first right light field their',w:'we was water write why with week',o:'you who would show good world today work',
 q:'quiet quite quote request equal quit',p:'people paper help keep pretty sport power',
 v:'very give have live every over love drive',n:'and when then never nine open even train',b:'been both about bring being able bright',m:'more make time some them home remember',
 c:'come can could place because change music',',':'yes, no, one, two, left, right, here, there',x:'next six extra text box expect mix fix','.':'yes. no. come in. take care. well done.',
 z:'zero size prize lazy dozen zone amaze','/':'and/or yes/no his/her on/off in/out left/right',
};
const wordTitle=(key:string)=>/[a-z]/.test(key)?`Words with ${key.toUpperCase()}`:key===','?'Commas in a list':key==='.'?'Full stops':'Slashes';
for(const [key,home] of [['r','f'],['t','f'],['y','j'],['u','j'],['e','d'],['i','k'],['w','s'],['o','l'],['q','a'],['p',';']]){introduce(2,key!,home!);pattern(2,wordTitle(key!),words[key!]!,'Read the whole word, then let your fingers follow.');}
pattern(2,'Top row check','tree write type quiet water paper power right');
for(const [key,home] of [['v','f'],['n','j'],['b','f'],['m','j'],['c','d'],[',','k'],['x','s'],['.','l'],['z','a'],['/',';']]){introduce(3,key!,home!);pattern(3,wordTitle(key!),words[key!]!,'Read the whole word, then let your fingers follow.');}
pattern(3,'Three rows together','van can box mix move brave zebra banana');
const groups:[number,string,string,string][]=[
 [4,'Left hand control','Rest the other hand on its home keys.','wax cave grass extra brave craft'],[4,'Right hand control','Do not twist the wrist to reach.','jolly minimum onion milk opinion'],[4,'Alternate hands','Your hands take turns here. Notice how easy it feels.','run jump kind mint land help name plan'],[4,'Recognize letters','No words to help you. Trust your fingers.','qaz wsx edc rfv tgb yhn ujm ik ol p'],[4,'Alphabet check','Every letter of the alphabet, once or more. No rush.','the quick brown fox jumps over the lazy dog'],
 [5,'Two-letter words','See the small word as one shape.','an at as in is it to of on up we he'],[5,'Three-letter words','Read each word once before typing.','the and you for are can not but get all'],[5,'Four-letter words','Four letters, one smooth movement.','that with have this from they will your when what'],[5,'Five-letter words','Many of these share a beginning. Your fingers will notice.','there their about would which could other these first'],[5,'Longer words','Take a long word in parts: learn, ing.','learning practice familiar building direction comfortable'],[5,'Frequent pairs','These pairs appear in almost every sentence. Make each one a single gesture.','th he in er an re on at en nd the there inner another'],[5,'Frequent triples','Three letters, one movement.','the ing and ion ent her for writing attention together'],[5,'Word check','Give each space the same time as a letter.','we can learn together and build a steady typing rhythm'],
 [6,'Small phrases','Keep your eyes one word ahead if you can. If not, that is fine.','we can learn it is calm you are ready'],[6,'One thought','Read the whole line once, then type it.','we can build a useful habit each day'],[6,'Longer thoughts','Start reading the next word while you finish this one.','a quiet room and a comfortable pace help us focus on each small movement'],[6,'A short paragraph','Your first full paragraph. Breathe between phrases.','learning takes patience and regular practice each session gives you a chance to notice one useful improvement keep your hands relaxed and finish with care'],
 [7,'Opposite-hand Shift','Shift is held by the hand that is not typing the letter. Let go before the next small letter.','Aa Ff Jj Qq Zz Hello World'],[7,'Commas and periods','Comma is your right middle finger. The full stop is your right ring finger.','First, read. Then, type. Finally, review.'],[7,'Questions and emphasis','? is Shift with /. ! is Shift with 1.','Are you ready? Yes! Can we begin? Now!'],[7,'Quotes and apostrophes','The apostrophe is your right little finger. Add left Shift for a quotation mark.','It\'s time. She said, "Try again."'],[7,'Number row','Each finger reaches straight up two rows. Come home between numbers.','4 5 44 55 45 54 7 6 77 66 67 76 3 8 38 83 2 9 29 92 1 0 10 100 2026 13579 24680'],[7,'Brackets and symbols','These places are for a US keyboard. If yours differs, trust its labels.','(one) [two] {three} 5% 2+3=5 a_b a-b'],[7,'Editing keys','Make a mistake or two on purpose, then fix them with Backspace. Your right little finger reaches it without moving your hand.','correct each mistake calmly and continue'],[7,'Everyday digital text','Addresses must be exact. Slow down for @, / and -.','hello@example.com https://example.com Order AB-2048: 12 items.'],
 [8,'Deliberate accuracy','Easy to mix up. Look twice at each pair. Fixed mistakes still count here.','form from quiet quite trail trial their there'],[8,'Precision in sentences','Read it once for meaning. Then type at a pace you could hold all day.','Please review the details carefully. Correct one mistake calmly, then continue with the next word.'],[8,'Recovery practice','When you slip: stop, fix it, go on. The next word matters more than the last one.','A careful recovery protects the rhythm of the rest of your sentence.'],
];groups.forEach(([stage,title,tip,text])=>add(stage,title,tip,text,{allowed:stage<7?learned:undefined}));
for(let stage=9;stage<=14;stage++) {
 const speed=[30,50,80,120,150,180][stage-9]!, at=(stage-9)*3;
 add(stage,'Read ahead','Let your eyes sit one or two words in front of your fingers.',passages[at]!.text,{speed});
 add(stage,'Fifteen second sprint','Go as fast as you like for fifteen seconds. No speed target, this is just to feel it.','the way we learn is to practice with care and build a steady rhythm', {duration:15,speed:0});
 add(stage,`One minute at ${speed}`,'Settle in quickly, then hold the pace until the end.',passages[at+1]!.text,{duration:60,speed});
 const long=stage<11?180:stage<14?300:600;
 add(stage,`${long/60} minutes at ${speed}`,'Shake out your hands first. Choose a pace you can keep, and stop if anything hurts.',passages[at+2]!.text,{duration:long,speed});
}
