import type { LearningLesson } from './curriculum';
import { academy } from './academy';
// Appended storage identities keep every previously saved lesson index intact.
export const masteryLessons: LearningLesson[] = [];
const add=(stage:number,title:string,tip:string,text:string,allowed?:string)=>masteryLessons.push({stage,title,tip,text,allowed,keys:'Topic mastery',speed:0});
const rowKeys=['','asdfjkl;','qwertyuiop','zxcvbnm,./'];
const banks=['','sad dad add ask all fall flask salad lass lads falls asks','we were quiet write type tree power poetry tower paper proper','van can box mix move brave zebra banana common minimum'];
const passages=['','a sad lad asks dad a flask falls a lass adds salad dad asks a lad','we were quiet as we read the paper we wrote a short story together the words were great the work was steady','we can move calmly from one row to another a brave learner builds a useful habit by taking small steps every day'];
for(let stage=1;stage<=3;stage++){
 const keys=rowKeys[stage]!;
 const allowed=stage===1?'asdfjkl; ':stage===2?'asdfghjkl;qwertyuiop ':'abcdefghijklmnopqrstuvwxyz,./; ';
 add(stage,'Every key, deliberately','Use the assigned finger for each key. Repeat calmly and correct every mistake.',[...keys].map(k=>k.repeat(4)).join(' '),allowed);
 add(stage,'Connect neighboring keys','Pair a key with its neighbor. Keep the same finger assignments when reversing the pattern.',[...keys].slice(0,-1).map((k,i)=>`${k}${keys[i+1]} ${keys[i+1]}${k} ${k}${keys[i+1]}${k}`).join(' '),allowed);
 add(stage,'Mirror challenge','Read each sequence carefully: the second half reverses the first. Complete every pattern without skipping.',[...keys].slice(0,-2).map((_,i)=>keys.slice(i,i+3)+keys.slice(i,i+3).split('').reverse().join('')).join(' '),allowed);
 if(stage>1){const earlier=stage===2?'asdfghjkl;':'asdfghjkl;qwertyuiop';add(stage,'Connect with earlier rows','Switch between the new row and previously learned rows. Return toward home after each reach.',[...keys].map((k,i)=>`${earlier[i%earlier.length]}${k} ${k}${earlier[i%earlier.length]} ${earlier[i%earlier.length]}${k}${k}`).join(' '),allowed);}
 add(stage,'Words in this skill set','Build whole-word movements while keeping your accuracy. These words use only keys introduced so far.',`${banks[stage]} ${banks[stage]}`,allowed);
 add(stage,'A longer connected passage',stage===1?'Home-row vocabulary is limited, so this deliberately constrained passage repeats familiar words. Focus on control, not literary meaning.':'Read short phrases ahead. This passage combines the current row with earlier keys.',`${passages[stage]} ${passages[stage]}`,allowed);
 add(stage,'Row mastery assessment','Demonstrate this row in keys, connections, words, and connected text. Two independent passes confirm the skill.',`${keys} ${keys.split('').reverse().join('')} ${banks[stage]} ${passages[stage]}`,allowed);
}
for(let stage=4;stage<=15;stage++){
 const source=academy.filter(l=>l.stage===Math.min(stage,14)&&!l.duration&&!l.question);
 const texts=source.map(l=>l.text);
 const allowed=stage<7?source[0]?.allowed:undefined;
 const tip='Review the full topic at a controlled pace. Complete every character and correct errors before moving on. Two independent passes are required.';
 add(stage,'Topic consolidation',tip,texts.join(' '),allowed);
 add(stage,'Precision challenge','Type these topic patterns without skipping. Look for repeated letters and punctuation; reduce your pace if errors increase.',texts.slice().reverse().join(' '),allowed);
 add(stage,'Extended mastery checkpoint',tip,[...texts,...texts.slice(0,2)].join(' '),allowed);
}
