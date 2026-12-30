import type { LearningLesson } from './curriculum';
import { academy } from './academy';
import { passages as stories } from './passages';
// Appended storage identities keep every previously saved lesson index intact.
export const masteryLessons: LearningLesson[] = [];
const add=(stage:number,title:string,tip:string,text:string,allowed?:string)=>masteryLessons.push({stage,title,tip,text,allowed,keys:'Topic mastery',speed:0});
const rowKeys=['','asdfjkl;','qwertyuiop','zxcvbnm,./'];
const banks=['','sad dad add ask all fall flask salad lass lads falls asks','we were quiet write type tree power poetry tower paper proper','van can box mix move brave zebra banana common minimum'];
const passages=['','a sad lad asks dad a flask falls a lass adds salad dad asks a lad','we were quiet as we read the paper we wrote a short story together the words were great the work was steady','we can move calmly from one row to another a brave learner builds a useful habit by taking small steps every day'];
for(let stage=1;stage<=3;stage++){
 const keys=rowKeys[stage]!;
 const allowed=stage===1?'asdfjkl; ':stage===2?'asdfghjkl;qwertyuiop ':'abcdefghijklmnopqrstuvwxyz,./; ';
 add(stage,'Every key in the row','Four taps on each key. Listen for an even beat.',[...keys].map(k=>k.repeat(4)).join(' '),allowed);
 add(stage,'Neighbours','Each key with the one beside it, forwards and back.',[...keys].slice(0,-1).map((k,i)=>`${k}${keys[i+1]} ${keys[i+1]}${k} ${k}${keys[i+1]}${k}`).join(' '),allowed);
 add(stage,'There and back','The second half of each group is the first half reversed.',[...keys].slice(0,-2).map((_,i)=>keys.slice(i,i+3)+keys.slice(i,i+3).split('').reverse().join('')).join(' '),allowed);
 if(stage>1){const earlier=stage===2?'asdfghjkl;':'asdfghjkl;qwertyuiop';add(stage,'Row to row','Jump between this row and the ones you already know.',[...keys].map((k,i)=>`${earlier[i%earlier.length]}${k} ${k}${earlier[i%earlier.length]} ${earlier[i%earlier.length]}${k}${k}`).join(' '),allowed);}
 add(stage,'More words','Only keys you have met so far.',`${banks[stage]} ${banks[stage]}`,allowed);
 add(stage,'A longer passage',stage===1?'The home row makes few words, so this one is a little silly.':'Everything you know so far, in longer lines.',`${passages[stage]} ${passages[stage]}`,allowed);
 add(stage,'Everything in the row','Keys, words and lines from this row, all in one go.',`${keys} ${keys.split('').reverse().join('')} ${banks[stage]} ${passages[stage]}`,allowed);
}
for(let stage=4;stage<=15;stage++){
 const source=academy.filter(l=>l.stage===Math.min(stage,14)&&!l.duration&&!l.question);
 // The speed stages have one text each, so their extra practice draws on the other passages.
 const texts=stage>=9?[0,1,2].map(step=>stories[(stage*3+step*5)%stories.length]!.text):source.map(l=>l.text);
 const allowed=stage<7?source[0]?.allowed:undefined;
 const tip='Everything from this stage in one longer run.';
 add(stage,'All of it, once through',tip,texts.join(' '),allowed);
 add(stage,'In a different order','The same material, shuffled, so you cannot go on autopilot.',texts.slice().reverse().join(' '),allowed);
 add(stage,'The long version',tip,[...texts,...texts.slice(0,2)].join(' '),allowed);
}
