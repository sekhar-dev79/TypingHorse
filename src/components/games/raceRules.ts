import { WORD_LIST } from '../../data/words';

export type RaceFormat = 'words' | 'characters' | 'paragraph';
export type RaceContent = 'words' | 'numbers' | 'alphanumeric' | 'punctuation';
export interface RaceSettings { format: RaceFormat; content: RaceContent; length: number }
export const defaultRaceSettings: RaceSettings = { format:'words', content:'words', length:25 };
const raceWordPool=WORD_LIST.filter(word=>word.length>=2&&word.length<=7);
export function validRaceSettings(value: unknown): value is RaceSettings {
  if (!value || typeof value !== 'object') return false;
  const v=value as RaceSettings;
  return ['words','characters','paragraph'].includes(v.format) && ['words','numbers','alphanumeric','punctuation'].includes(v.content) && [10,25,50,100].includes(v.length);
}
export const raceBucket = (s:RaceSettings) => `${s.format}-${s.content}-${s.length}`;
export function raceText(settings:RaceSettings, seed:number) {
  let state=seed>>>0;
  const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  const pick=(text:string)=>text[Math.floor(random()*text.length)]!;
  const pool=raceWordPool;
  if(settings.format==='characters') {
    const alphabet=settings.content==='numbers'?'0123456789':settings.content==='alphanumeric'?'abcdefghijklmnopqrstuvwxyz0123456789':settings.content==='punctuation'?'abcdefghijklmnopqrstuvwxyz.,!?;:-()':'abcdefghijklmnopqrstuvwxyz';
    return Array.from({length:settings.length},()=>pick(alphabet)).join('');
  }
  if(settings.format==='paragraph'&&settings.content!=='numbers') {
    const plain=['a steady rhythm helps you find your own pace','keep your hands relaxed and your eyes on the next word','small steps build a lasting skill with every race','the road curves past the quiet lake and into the town','let accuracy guide you through the final turn','each clean lap brings you closer to your goal'];
    const result:string[]=[];
    while(result.join(' ').split(' ').length<settings.length) {
      let sentence=plain[Math.floor(random()*plain.length)]!;
      if(settings.content==='alphanumeric') sentence=`lap ${1+Math.floor(random()*9)} ${sentence} past gate ${10+Math.floor(random()*90)}`;
      if(settings.content==='punctuation') sentence=sentence[0]!.toUpperCase()+sentence.slice(1)+'.';
      result.push(sentence);
    }
    const words=result.join(' ').split(' ').slice(0,settings.length);
    if(settings.content==='punctuation'&&!/[.!?]$/.test(words[words.length-1]!))words[words.length-1]+='.';
    return words.join(' ');
  }
  return Array.from({length:settings.length},(_,i)=>{
    if(settings.content==='numbers')return String(10+Math.floor(random()*9990));
    if(settings.content==='alphanumeric')return Array.from({length:4},()=>pick('abcdefghijklmnopqrstuvwxyz0123456789')).join('');
    const word=pool[Math.floor(random()*pool.length)]!;
    return settings.content==='punctuation'?`${i%5===0?word[0]!.toUpperCase()+word.slice(1):word}${pick('.,!?;:')}`:word;
  }).join(' ');
}
export interface RacePlayer { id:string; name:string; joined:number; ready:boolean }
export interface RaceRound { id:string; host:string; seed:number; settings:RaceSettings; startsAt:number; players:RacePlayer[] }
export interface RaceUpdate { round:string; id:string; seq:number; correct:number; errors:number; keys:number; elapsed:number; done:boolean; stopped:boolean }
export function validPlayer(v:unknown):v is RacePlayer {
  if(!v||typeof v!=='object')return false;const p=v as RacePlayer;
  return typeof p.id==='string'&&/^[a-f0-9-]{36}$/.test(p.id)&&typeof p.name==='string'&&p.name.length>0&&p.name.length<=24&&Number.isFinite(p.joined)&&typeof p.ready==='boolean';
}
export function validRound(v:unknown, host:string, now=Date.now()):v is RaceRound {
  if(!v||typeof v!=='object')return false;const r=v as RaceRound;
  return typeof r.id==='string'&&/^[a-f0-9-]{36}$/.test(r.id)&&r.host===host&&validRaceSettings(r.settings)&&Number.isInteger(r.seed)&&r.seed>=0&&r.seed<=0xffffffff&&Number.isFinite(r.startsAt)&&r.startsAt>now-185000&&r.startsAt<now+15000&&Array.isArray(r.players)&&r.players.length>=2&&r.players.length<=4&&r.players.every(validPlayer)&&new Set(r.players.map(p=>p.id)).size===r.players.length&&r.players.some(p=>p.id===host);
}
export function validUpdate(v:unknown, round:RaceRound):v is RaceUpdate {
  if(!v||typeof v!=='object')return false;const p=v as RaceUpdate;
  const length=raceText(round.settings,round.seed).length;
  if(p.done&&(p.correct!==length||p.stopped))return false;
  return p.round===round.id&&round.players.some(player=>player.id===p.id)&&Number.isInteger(p.seq)&&p.seq>=0&&Number.isInteger(p.correct)&&p.correct>=0&&p.correct<=length&&Number.isInteger(p.errors)&&p.errors>=0&&Number.isInteger(p.keys)&&p.keys===p.correct+p.errors&&p.keys<=100000&&Number.isFinite(p.elapsed)&&p.elapsed>=0&&p.elapsed<=185&&typeof p.done==='boolean'&&typeof p.stopped==='boolean';
}
type RacePosition = Pick<RaceUpdate,'done'|'elapsed'|'correct'|'errors'>;
export function raceOrder(a:RacePosition,b:RacePosition) {
  if(a.done!==b.done)return a.done?-1:1;
  return a.done?a.elapsed-b.elapsed:b.correct-a.correct||a.errors-b.errors;
}
