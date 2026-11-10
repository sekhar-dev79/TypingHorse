import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import { validPlayer, validRound, validUpdate, type RacePlayer, type RaceRound, type RaceSettings, type RaceUpdate } from './raceRules';

export interface RoomState { status:'connecting'|'connected'|'error'; message:string; players:RacePlayer[]; host:string; round:RaceRound|null; updates:Record<string,RaceUpdate>; seen:Record<string,number> }
export const emptyRoom:RoomState={status:'connecting',message:'Connecting to the starting grid…',players:[],host:'',round:null,updates:{},seen:{}};

// Casual, unranked races: only aliases and race telemetry cross this public channel.
// Broadcast handles frequent telemetry; Presence only handles membership/readiness.
export class RaceRoom {
  state:RoomState={...emptyRoom};
  private channel:RealtimeChannel;
  private disposed=false;
  private autoStart:ReturnType<typeof setTimeout>|undefined;
  private heartbeat:ReturnType<typeof setInterval>|undefined;
  private latestUpdate:RaceUpdate|null=null;
  private own:RacePlayer;
  private seenRounds=new Set<string>();
  constructor(private client:SupabaseClient, topic:string, private settings:RaceSettings, player:RacePlayer, private automatic:boolean, private onChange:(state:RoomState)=>void) {
    this.own={...player};
    this.channel=client.channel(`th-race-v3:${topic}`,{config:{broadcast:{ack:true,self:false},presence:{key:player.id},private:false}});
    this.channel.on('presence',{event:'sync'},()=>this.sync());
    this.channel.on('broadcast',{event:'round'},({payload})=>this.receiveRound(payload));
    this.channel.on('broadcast',{event:'progress'},({payload})=>this.receiveProgress(payload));
    this.channel.on('broadcast',{event:'request'},()=>{if(this.isHost&&this.state.round)void this.send('round',this.state.round);});
    this.channel.subscribe(async status=>{
      if(this.disposed)return;
      if(status==='SUBSCRIBED') {
        this.state={...this.state,status:'connected',message:'Connected. Waiting for racers.'};this.emit();
        try {
          const result=await this.channel.track(this.own);
          if(result!=='ok'){this.fail('Could not join the grid. Check your connection and try again.');return;}
        } catch { this.fail('Could not join the grid. Check your connection and try again.');return; }
        if(this.disposed)return;
        void this.send('request',{});
      }else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED')this.fail('Connection lost. Check your network and Supabase Realtime public-channel access, then rejoin.');
    });
    this.heartbeat=setInterval(()=>{
      if(this.state.status!=='connected')return;
      if(this.latestUpdate)void this.send('progress',this.latestUpdate);
      if(this.isHost&&this.state.round&&Date.now()<this.state.round.startsAt+6000)void this.send('round',this.state.round);
      this.refreshHost();this.maybeStart();
    },1500);
  }
  private emit(){if(!this.disposed)this.onChange({...this.state});}
  private fail(message:string){if(this.disposed)return;this.state={...this.state,status:'error',message};this.emit();}
  private async send(event:string,payload:unknown){if(this.disposed)return;try {const result=await this.channel.send({type:'broadcast',event,payload});if(result!=='ok')this.fail('Race updates could not be delivered. Rejoin when your connection returns.');}catch{this.fail('Race connection unavailable. Leave the room and retry.');}}
  get isHost(){return this.state.host===this.own.id;}
  private sync(){
    if(this.disposed)return;
    const people:RacePlayer[]=(Object.values(this.channel.presenceState()).flat() as unknown[]).filter(validPlayer);
    const players=[...new Map(people.map(p=>[p.id,p])).values()].sort((a,b)=>a.joined-b.joined||a.id.localeCompare(b.id));
    this.state={...this.state,players};this.refreshHost();this.emit();this.maybeStart();
    if(this.isHost&&this.state.round)void this.send('round',this.state.round);
  }
  private roundOver(){const r=this.state.round;return !r||Date.now()>r.startsAt+180000||r.players.every(p=>!this.state.players.some(v=>v.id===p.id)||this.state.updates[p.id]?.done||this.state.updates[p.id]?.stopped);}
  private refreshHost(){
    const ongoing=this.state.round&&!this.roundOver()?this.state.round:null;
    const eligible=this.automatic&&!ongoing?this.state.players.filter(p=>p.ready):this.state.players;
    const host=ongoing?(this.state.players.find(p=>p.id===ongoing.host)??this.state.players.find(p=>ongoing.players.some(r=>r.id===p.id))??this.state.players[0])?.id??'':eligible[0]?.id??this.state.players[0]?.id??'';
    if(host!==this.state.host){this.state={...this.state,host};this.emit();}
  }
  private maybeStart(){
    if(!this.automatic||!this.isHost||!this.roundOver()||this.state.players.filter(p=>p.ready).length<2||!this.own.ready){clearTimeout(this.autoStart);this.autoStart=undefined;return;}
    if(!this.autoStart)this.autoStart=setTimeout(()=>{this.autoStart=undefined;this.start();},1800);
  }
  async ready(value:boolean){this.own={...this.own,ready:value};if(this.state.status==='connected'){try{const result=await this.channel.track(this.own);if(result!=='ok')this.fail('Could not update readiness. Please rejoin.');}catch{this.fail('Could not update readiness. Please rejoin.');}}}
  start(){
    if(!this.isHost||this.state.status!=='connected'||!this.roundOver())return false;
    const players=this.state.players.filter(p=>p.ready).slice(0,4);
    if(players.length<2||!players.some(p=>p.id===this.own.id))return false;
    const round:RaceRound={id:crypto.randomUUID(),host:this.own.id,seed:crypto.getRandomValues(new Uint32Array(1))[0]!,settings:this.settings,startsAt:Date.now()+5000,players};
    this.acceptRound(round);void this.send('round',round);return true;
  }
  private acceptRound(round:RaceRound){
    if(this.seenRounds.has(round.id)||(this.state.round&&round.startsAt<=this.state.round.startsAt))return;
    this.seenRounds.add(round.id);
    if(this.seenRounds.size>100)this.seenRounds.delete(this.seenRounds.values().next().value!);
    this.latestUpdate=null;
    this.state={...this.state,round,updates:{},seen:{},message:'Race scheduled. Get ready!'};
    if(round.players.some(p=>p.id===this.own.id))void this.ready(false);
    this.emit();
  }
  private receiveRound(value:unknown){
    if(!value||typeof value!=='object')return;
    const announcedHost=(value as Partial<RaceRound>).host;
    if(typeof announcedHost!=='string'||!validRound(value,announcedHost))return;
    // Presence readiness can reach a peer before the start broadcast. Validate
    // the frozen starting grid rather than electing a new leader mid-delivery.
    const leader=[...value.players].sort((a,b)=>a.joined-b.joined||a.id.localeCompare(b.id))[0];
    if(leader?.id!==announcedHost||!this.state.players.some(known=>known.id===announcedHost))return;
    if(this.state.round?.id!==value.id&&!this.roundOver())return;
    this.acceptRound(value);
  }
  private receiveProgress(value:unknown){
    const r=this.state.round;if(!r||!validUpdate(value,r))return;
    const previous=this.state.updates[value.id];
    if(previous&&value.seq<previous.seq)return;
    if(previous&&(value.correct<previous.correct||value.errors<previous.errors||(previous.done&&!value.done)||(previous.stopped&&!value.stopped)))return;
    this.state={...this.state,updates:{...this.state.updates,[value.id]:value},seen:{...this.state.seen,[value.id]:Date.now()}};this.refreshHost();this.emit();
  }
  publish(update:RaceUpdate){
    if(!this.state.round||!validUpdate(update,this.state.round)||update.id!==this.own.id)return;
    this.latestUpdate=update;this.receiveProgress(update);if(this.state.status==='connected')void this.send('progress',update);
  }
  dispose(){this.disposed=true;clearTimeout(this.autoStart);clearInterval(this.heartbeat);void this.client.removeChannel(this.channel);}
}
