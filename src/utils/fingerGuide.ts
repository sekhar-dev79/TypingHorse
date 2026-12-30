export const fingers = [
 {id:'left-little',name:'Left little finger',home:'a',keys:'`1qaz',hand:'Left'},
 {id:'left-ring',name:'Left ring finger',home:'s',keys:'2wsx',hand:'Left'},
 {id:'left-middle',name:'Left middle finger',home:'d',keys:'3edc',hand:'Left'},
 {id:'left-index',name:'Left index finger',home:'f',keys:'45rtfgvb',hand:'Left'},
 {id:'left-thumb',name:'Left thumb',home:' ',keys:' ',hand:'Left'},
 {id:'right-thumb',name:'Right thumb',home:' ',keys:' ',hand:'Right'},
 {id:'right-index',name:'Right index finger',home:'j',keys:'67yuhjnm',hand:'Right'},
 {id:'right-middle',name:'Right middle finger',home:'k',keys:'8ik,',hand:'Right'},
 {id:'right-ring',name:'Right ring finger',home:'l',keys:'9ol.',hand:'Right'},
 {id:'right-little',name:'Right little finger',home:';',keys:"0p;/-=[]\\'",hand:'Right'},
] as const;
const shifted = '~!@#$%^&*()_+{}|:"<>?';
const bases = '`1234567890-=[]\\;\',./';
export function keyPosition(key:string){if(!key)return '';const i=shifted.indexOf(key);return i<0?key.toLowerCase():bases[i]!;}
export function fingerIds(key:string):string[]{
 if(key==='ShiftLeft'||key==='Tab')return ['left-little'];
 if(['ShiftRight','Backspace','Enter'].includes(key))return ['right-little'];
 const base=keyPosition(key);if(!base)return [];
 const assigned=fingers.filter(f=>f.keys.includes(base)&&base.length===1).map(f=>String(f.id));
 if(key.length===1&&base!==key){const shift=assigned[0]?.startsWith('left')?'right-little':'left-little';if(!assigned.includes(shift))assigned.push(shift);}
 return assigned;
}
export function fingerFor(key:string){if(key===' ')return 'Either thumb';const id=fingerIds(key)[0];return fingers.find(f=>f.id===id)?.name??'Keep your hands relaxed';}
export const keyLabel=(key:string)=>key===' '?'Space':key==='ShiftLeft'?'Left Shift':key==='ShiftRight'?'Right Shift':key.length===1?key.toUpperCase():key;
const keyRows=['`1234567890-=','qwertyuiop[]\\',"asdfghjkl;'",'zxcvbnm,./'];
/** Tells a beginner in one or two sentences where a key is and how to reach it. */
export function describeKey(key:string):string{
 if(key===' ')return 'Space is the long key at the bottom. Tap it with the side of either thumb.';
 const base=keyPosition(key),id=fingerIds(base)[0],finger=fingers.find(f=>f.id===id);
 if(!finger)return 'Find this key on your keyboard and tap it.';
 const hand=finger.name.toLowerCase();
 if(finger.home===base)return `Your ${hand} rests here.${base==='f'||base==='j'?' Feel for the small bump.':''} Tap it lightly and stay put.`;
 const row=keyRows.findIndex(keys=>keys.includes(base)),home=finger.home.toUpperCase();
 const way=row===2?`just beside ${home}. Stretch your ${hand} sideways`:row===1?`on the row above ${home}. Reach up with your ${hand}`:row===0?`on the number row. Reach up two rows with your ${hand}`:`on the row below ${home}. Curl your ${hand} down`;
 return `${keyLabel(base)} is ${way}, tap, and come back to ${home}.`;
}
