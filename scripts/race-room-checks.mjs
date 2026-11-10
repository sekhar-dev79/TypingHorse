import assert from 'node:assert/strict';

export async function verifyRaceRooms(RaceRoom, rules) {
  const {raceText, validRound, validUpdate, defaultRaceSettings, raceOrder}=rules;
  for(const format of ['words','characters','paragraph'])for(const content of ['words','numbers','alphanumeric','punctuation'])for(const length of [10,25,50,100]) {
    const settings={format,content,length}, text=raceText(settings,12345);
    assert.ok(text.length>0&&text.length<2000, 'every race filter produces a bounded, playable course');
    assert.equal(text,raceText(settings,12345),'all racers with the same seed get identical text');
    assert.equal(format==='characters'?text.length:text.split(' ').length,length,'the length filter is honored');
    if(content==='numbers')assert.match(text,/^[0-9 ]+$/);
    if(content==='words')assert.match(text,/^[a-z ]+$/);
    assert.notEqual(text,raceText(settings,54321),'new seeds change the course');
  }
  const idA=crypto.randomUUID(),idB=crypto.randomUUID(),idC=crypto.randomUUID();
  const now=Date.now(), settings={...defaultRaceSettings,format:'characters',content:'numbers',length:10};
  const round={id:crypto.randomUUID(),host:idA,seed:50,settings,startsAt:now+5000,players:[{id:idA,name:'A',joined:now,ready:true},{id:idB,name:'B',joined:now+1,ready:true}]};
  assert.ok(validRound(round,idA,now));
  assert.ok(!validRound({...round,settings:{...settings,length:1e8}},idA,now),'remote payloads cannot request unbounded passages');
  assert.ok(!validRound({...round,players:[round.players[0],round.players[0]]},idA,now),'duplicate racers are rejected');
  assert.ok(!validRound(round,idB,now),'only the elected host can announce a round');
  const update={round:round.id,id:idA,seq:1,correct:2,errors:1,keys:3,elapsed:1,done:false,stopped:false};
  assert.ok(validUpdate(update,round));
  assert.ok(!validUpdate({...update,done:true},round),'finish claims require the full course');
  assert.ok(!validUpdate({...update,correct:Infinity},round));
  assert.ok(!validUpdate({...update,id:idC},round),'spectators cannot enter the race telemetry');
  assert.ok(raceOrder({...update,done:true,elapsed:10},{...update,done:true,elapsed:12})<0,'earliest finish wins');

  // In-memory transport models Presence plus asynchronous Broadcast between clients.
  const channels=[];
  let sends=0;
  const client={
    channel(topic) {
      const handlers=[];
      const channel={topic,own:null,closed:false,
        on(type,filter,callback){handlers.push({type,event:filter.event,callback});return this;},
        subscribe(callback){queueMicrotask(()=>callback('SUBSCRIBED'));return this;},
        presenceState(){return Object.fromEntries(channels.filter(c=>!c.closed&&c.topic===topic&&c.own).map(c=>[c.own.id,[{...c.own,presence_ref:c.own.id}]]));},
        async track(own){this.own={...own};for(const c of channels.filter(c=>!c.closed&&c.topic===topic))queueMicrotask(()=>c.emit('presence','sync',{}));return 'ok';},
        async send(message){if(++sends>500)throw new Error('broadcast feedback loop');for(const c of channels.filter(c=>!c.closed&&c!==this&&c.topic===topic))queueMicrotask(()=>c.emit('broadcast',message.event,{payload:structuredClone(message.payload)}));return 'ok';},
        emit(type,event,payload){if(!this.closed)for(const h of handlers)if(h.type===type&&h.event===event)h.callback(payload);},
      };channels.push(channel);return channel;
    },
    async removeChannel(channel){channel.closed=true;for(const c of channels.filter(c=>!c.closed&&c.topic===channel.topic))queueMicrotask(()=>c.emit('presence','sync',{}));},
  };
  const settle=async()=>{for(let i=0;i<30;i++)await Promise.resolve();};
  const rooms=[];
  try {
    const a=new RaceRoom(client,'test',settings,round.players[0],false,()=>{});rooms.push(a);
    const b=new RaceRoom(client,'test',defaultRaceSettings,round.players[1],false,()=>{});rooms.push(b);
    await settle();
    assert.equal(a.state.players.length,2);assert.equal(a.state.host,idA);assert.equal(b.state.host,idA);
    assert.ok(a.start());await settle();
    assert.equal(a.state.round.id,b.state.round.id,'both clients receive the same round');
    assert.deepEqual(b.state.round.settings,settings,'friend joiners adopt the host configuration');
    assert.equal(b.state.round.startsAt,a.state.round.startsAt,'one countdown deadline for every racer');
    assert.equal(a.start(),false,'an active race cannot be restarted by the host');
    const active=a.state.round;
    a.publish({...update,round:active.id});await settle();
    assert.equal(b.state.updates[idA].correct,2,'live progress reaches the rival');
    channels[1].emit('broadcast','progress',{payload:{...update,round:active.id,seq:0,correct:1,keys:2}});
    assert.equal(b.state.updates[idA].correct,2,'late packets do not rewind a car');
    const c=new RaceRoom(client,'test',settings,{id:idC,name:'C',joined:now+2,ready:true},false,()=>{});rooms.push(c);await settle();
    assert.equal(c.state.round.id,active.id,'late joiners learn that a race is already in progress');
    assert.ok(!c.state.round.players.some(p=>p.id===idC),'late joiners wait for the next grid');
    const length=raceText(settings,active.seed).length;
    a.publish({...update,round:active.id,seq:2,correct:length,errors:1,keys:length+1,elapsed:10,done:true});
    b.publish({...update,round:active.id,id:idB,seq:1,correct:length,errors:0,keys:length,elapsed:12,done:true});await settle();
    await a.ready(true);await b.ready(true);await settle();
    // Ensure a distinct later start timestamp without a real-time sleep.
    const realNow=Date.now;Date.now=()=>now+8000;
    try{assert.ok(a.start());}finally{Date.now=realNow;}
    await settle();
    const rematch=a.state.round.id;assert.notEqual(rematch,active.id);assert.equal(b.state.round.id,rematch);
    channels[1].emit('broadcast','round',{payload:active});
    assert.equal(b.state.round.id,rematch,'a retransmitted old round cannot replace a rematch');
    a.dispose();await settle();assert.equal(b.state.host,idB,'the next connected racer inherits the lobby');
    channels[1].emit('broadcast','progress',{payload:{...update,round:active.id}});
    assert.equal(b.state.round.id,rematch,'cross-round progress is ignored');
    const spectator=new RaceRoom(client,'queue-test',settings,{id:idA,name:'Idle spectator',joined:now,ready:false},true,()=>{});rooms.push(spectator);
    const first=new RaceRoom(client,'queue-test',settings,{id:idB,name:'Queue B',joined:now+1,ready:true},true,()=>{});rooms.push(first);
    const second=new RaceRoom(client,'queue-test',settings,{id:idC,name:'Queue C',joined:now+2,ready:true},true,()=>{});rooms.push(second);
    await settle();
    assert.equal(first.state.host,idB,'an unready spectator does not own the public queue');
    await new Promise(resolve=>setTimeout(resolve,2000));await settle();
    assert.ok(first.state.round,'online matching automatically starts without pressing a host button');
    assert.equal(second.state.round.id,first.state.round.id);
    assert.equal(first.state.host,idB,'the host stays stable after racers become not-ready during a live race');
    assert.equal(spectator.state.host,idB);
    const nextPlayers=[crypto.randomUUID(),crypto.randomUUID()].map((id,index)=>({id,name:`Next ${index}`,joined:now+3+index,ready:true}));
    const nextRooms=nextPlayers.map(player=>new RaceRoom(client,'queue-test',settings,player,true,()=>{}));rooms.push(...nextRooms);await settle();
    const firstRound=first.state.round;
    for(const [controller,id] of [[first,idB],[second,idC]])controller.publish({round:firstRound.id,id,seq:1,correct:raceText(settings,firstRound.seed).length,errors:0,keys:raceText(settings,firstRound.seed).length,elapsed:1,done:true,stopped:false});
    await settle();
    await new Promise(resolve=>setTimeout(resolve,2000));await settle();
    assert.notEqual(nextRooms[0].state.round.id,firstRound.id,'new ready guests can race while finished drivers stay in the lobby');
    assert.deepEqual(nextRooms[0].state.round.players.map(p=>p.id),nextPlayers.map(p=>p.id));
    assert.equal(nextRooms[1].state.round.id,nextRooms[0].state.round.id);
  }finally{for(const room of rooms)room.dispose();}
}

