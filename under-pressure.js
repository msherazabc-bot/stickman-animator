'use strict';

// Under Pressure. All timing is local to the six editable 12 fps scenes.
// The film uses ordinary camera, action, prop and caption tracks throughout.
async function underPressure(){
  const fps=12,film=[];
  const cast=busStopDemo().figures;
  const neutral={uaL:-12,faL:4,uaR:12,faR:-4,thL:-6,thR:7,shL:-3,shR:3,headA:0};
  const wide=(start=0)=>shot(start,'Wide',1,270,480);
  function shot(start,name,zoom,x,y,frames=0){
    const push=frames?{frames,x:0,y:0,zoom:1.12/zoom}:undefined;
    return {start,name,zoom,panX:x-270,panY:y-480,push};
  }
  const pair=t=>shot(t,'Two shot',1.63,270,480);
  const close=(t,who)=>shot(t,who?'Candidate':'Interviewer',2.85,who?357:166,458);
  function actor(index,x,length,prior){
    const {name,look,color}=cast[index];
    const first=prior?{...prior.frames.at(-1),mouth:0}:{...defaultPose(x,617),...neutral,commuter:true};
    return {name,look,color,id:index?'candidate':'interviewer',face:[],clips:[],
      frames:Array.from({length},(_,i)=>({...first,key:i===0}))};
  }
  function stopScene(name,seconds,shots,previous){
    const figures=[actor(0,183,seconds*fps,previous?.figures[0]),actor(1,357,seconds*fps,previous?.figures[1])];
    return {name,fps,figures,shots,stage:'9:16',scenery:'route18',passingBus:false,
      camera:[{...neutralCamera}],bgColor:'#f8e8cc',captions:[],effects:[],props:[],titles:[]};
  }
  function add(scene,transition='cut'){
    upgrade(scene);
    film.push({id:crypto.randomUUID(),scene,name:scene.name,transition,seconds:scene.figures[0].frames.length/fps});
  }
  function act(person,beats){
    // Each beat changes only the named joints. Walking and hand contact survive.
    for(const field of new Set(beats.flatMap(([,pose])=>Object.keys(pose)))){
      let start=0,from=person.frames[0][field];
      for(const [end,pose] of beats){
        if(!(field in pose))continue;
        for(let f=start;f<=end;f++){
          const k=start===end?1:easeInOut((f-start)/(end-start));
          person.frames[f][field]=from+(pose[field]-from)*k;
        }
        person.frames[end].key=true;start=end;from=pose[field];
      }
      for(let f=start+1;f<person.frames.length;f++)person.frames[f][field]=from;
    }
  }
  function look(person,...beats){
    person.face=beats.map(([frame,x,y=0,brow='Relaxed'])=>x===null?{frame,blink:3}:{frame,look:{x,y,brow}});
  }
  // Preserve the directed sight lines. Each reaction is a regular Face cue.
  function perform(person,...beats){
    person.autoBlink=true;person.eyeDrift=true;
    for(const cue of person.face)if(cue.look)cue.look.brow='Automatic';
    for(const [frame,name,intensity=1,nod=false] of beats){
      const expression={...expressionPreset(name),intensity};
      putFaceCue(person,frame,{expression,...(nod?{nod:7}:{})});
    }
  }
  function say(scene,person,start,end,text){
    scene.captions.push({start,end,text,size:26,bubble:true});
    const shapes=[.28,.65,.17,0,.45,.32,0];
    for(let f=start;f<end-2;f++)Object.assign(person.frames[f],{mouth:shapes[(f-start)%shapes.length],mouthDriven:true});
  }
  function steps(scene,person,start,x){
    const path=walkingPoses(person.frames[start],person.look,x,person.frames[start].hipY,fps);
    applyWalk(person,start,path);
    for(let i=1;i<path.length;i++)if(path[i].key){
      scene.effects.push({name:'Footstep',source:'tap',start:start+i,end:start+i+1,volume:.14,offset:0});
    }
  }
  function carry(scene,person,hand){
    scene.props=[{kind:'cup',name:'Coffee cup',keys:[{...stageKey(0,0,0),...cupHandle,
      hand,actor:person.id,lockAngle:true}]}];
  }
  function title(scene,text,start,end,x,y,size){
    scene.titles.push({id:crypto.randomUUID(),text,start,end,x,y,size});
  }
  // The ticket is standard PNG artwork. Its keys keep it in the wide shots.
  function ticket(scene,start,zoom,y,headline,stub){
    const art=document.createElement('canvas');art.width=1380;art.height=426;
    const c=art.getContext('2d');c.scale(3,3);
    const ink='#193d3b',paper='#fff5d9',red='#bb492e';
    c.beginPath();c.roundRect(2,2,456,138,15);c.clip();
    c.fillStyle=ink;c.fillRect(0,0,460,142);
    c.fillStyle=red;c.fillRect(359,0,101,142);
    c.strokeStyle=paper;c.lineWidth=1.5;c.setLineDash([4,5]);
    c.beginPath();c.moveTo(359,0);c.lineTo(359,142);c.stroke();c.setLineDash([]);
    c.fillStyle=paper;c.textAlign='center';
    c.font='700 15px system-ui';c.fillText('R O U T E',409,40);
    c.font='900 58px system-ui';c.fillText('18',409,101);
    c.font='700 14px system-ui';c.fillText('C I T Y    T R A N S I T     /     '+stub,181,32);
    c.font='900 46px system-ui';c.fillText(headline,181,87,319);
    c.strokeStyle='#ebc487';c.lineWidth=3;c.beginPath();c.moveTo(33,112);c.lineTo(329,112);c.stroke();
    for(let i=0;i<6;i++){
      c.beginPath();c.arc(33+59.2*i,112,5,0,Math.PI*2);c.fillStyle=i===5?'#ff8054':paper;c.fill();
    }
    c.globalCompositeOperation='destination-out';
    for(const edge of [0,142]){c.beginPath();c.arc(359,edge,10,0,Math.PI*2);c.fill();}
    const key={...stageKey(start,270,y),size:5.75/zoom};
    scene.props.push({kind:'png',name:'Route 18 ticket',image:art.toDataURL(),
      keys:start?[key]:[key,{...key,frame:30,x:-300}]});
  }
  // 00:00. The morning call. Keep the handset in his hand as he leaves.
  const call=phonePickupDemo(),hero=call.figures[0];
  call.name='The appointment';call.titles=[];hero.clips=[];call.effects.length=1;
  call.shots=[wide(),shot(30,'The reminder',1.85,268,461),wide(74)];
  call.shots[0].poster=12;
  call.props[0].keys.pop();
  delete call.props[0].keys[1].reach;
  const lowered={...hero.frames[58],uaR:14,faR:3,headA:-4,wristR:0};
  for(let i=59;i<96;i++)hero.frames[i]={...lowered,key:false};
  // Retrace the outward arc, then let the phone hang at his side.
  for(let i=59;i<=73;i++){
    const pose=hero.frames[i],source=hero.frames[Math.max(27,40-(i-58))];
    const k=easeInOut(Math.max(0,(i-68)/5));
    for(const field of ['uaR','faR','wristR'])pose[field]=source[field]+(lowered[field]-source[field])*k;
  }
  steps(call,hero,74,375);
  call.props[0].keys.push({...call.props[0].keys[1],frame:58,lockAngle:true,angle:4});
  ticket(call,0,1,147,'UNDER PRESSURE','08:05');
  say(call,hero,40,70,'Eight fifteen? I’ll be there.');
  perform(hero,[0,'Neutral'],[6,'Surprised',.65],[21,'Thinking',.55],[41,'Happy',.8,true],[73,'Nervous',.68]);
  add(call);

  // 00:08. Rehearsing an answer in private.
  const practice=stopScene('The rehearsal',10,[wide(),shot(35,'Gather courage',2.6,357,466,22),close(86,1)]);
  const candidate=practice.figures[1];
  practice.figures[0].visibility=[{frame:0,visible:false}];
  for(const p of candidate.frames)p.hipX=70;
  steps(practice,candidate,0,357);
  title(practice,'8:05 AM  /  ROUTE 18',0,33,.065,.08,28);
  title(practice,'Job interview in 10 minutes',0,33,.065,.13,25);
  const watch={uaR:48,faR:-119},rest={uaR:12,faR:-4};
  act(candidate,[[34,{...rest,headA:0}],[41,{...watch,headA:-14}],[51,{...watch,headA:-14}],
    [58,{...rest,headA:1}],[70,{uaL:-32,faL:146,headA:6}],[84,{uaL:-32,faL:146}],
    [93,{uaL:-12,faL:4,headA:-6}],[109,{headA:2}],[119,{headA:9}]]);
  look(candidate,[0,1],[36,.45,1,'Furrowed'],[52,null],[56,0,0,'Raised'],[81,null],[86,0,0],[111,-1,0,'One raised']);
  say(practice,candidate,55,78,'My greatest strength?');
  say(practice,candidate,82,112,'I stay calm under pressure.');
  perform(candidate,[0,'Nervous',.65],[39,'Thinking'],[56,'Happy',.75],[85,'Happy',1,true],[114,'Surprised',.8]);
  add(practice,'dissolve');

  // 00:18. A stranger notices the nervous rehearsal.
  const offer=stopScene('A spare coffee',10,[wide(),shot(41,'The offer',2.48,194,462),shot(70,'Caught',2.85,389,458),pair(93)]);
  const [stranger,nerves]=offer.figures;
  for(const p of stranger.frames)p.hipX=-51;
  steps(offer,stranger,1,183);
  const holdCup={uaR:17,faR:138};
  act(stranger,[[0,{...holdCup,headA:-5}],[36,{...holdCup,headA:-5}],
    [49,{headA:-11}],[64,{headA:-3}],[90,holdCup],[102,{uaR:33,faR:138,headA:-8}]]);
  act(nerves,[[0,{headA:9}],[34,{headA:2}],[44,{headA:13}],[73,{uaR:28,faR:-132}],
    [85,{headA:-3}],[93,{headA:12,...rest}],[115,{headA:16}]]);
  look(stranger,[0,.9],[39,null],[43,1,0,'One raised'],[91,.7,.7],[102,1]);
  look(nerves,[0,-.8],[31,null],[40,-1,0,'Raised'],[69,null],[74,-.7,.75,'Furrowed'],[94,-.8,.7]);
  carry(offer,stranger,'right');
  say(offer,stranger,42,66,'First interview?');
  say(offer,nerves,71,91,'That obvious?');
  say(offer,stranger,96,119,'Here. It’s decaf.');
  perform(stranger,[0,'Happy',.65],[43,'Thinking',.7],[62,'Happy',.85],[99,'Happy',1,true]);
  perform(nerves,[0,'Surprised',.7],[21,'Nervous'],[71,'Nervous',1,true],[100,'Happy',.79]);
  add(offer);

  // 00:28. The handover and the bus share the same moment.
  const missed=stopScene('The one that got away',10,[pair(0),shot(23,'The cup',2.32,270,474),wide(43),pair(69),close(94,0)],offer);
  const [giver,receiver]=missed.figures;
  carry(missed,giver,'right');missed.passingBus=true;
  act(giver,[[0,{headA:-8}],[42,{headA:-12}],[62,{headA:13}],[87,{headA:13}],[96,{headA:-5}],[103,{headA:-15}],[111,{headA:-5}]]);
  act(receiver,[[0,{headA:16}],[43,{headA:11}],[59,{headA:17}],[70,{headA:5}],[90,{headA:12}]]);
  look(giver,[0,1,.6],[49,null],[55,-1,0,'Raised'],[90,null],[94,1,0,'Relaxed']);
  look(receiver,[0,-1,1],[40,null],[54,-1,.6],[61,-1,-.2,'Raised'],[87,null],[91,-1,0,'Furrowed']);
  say(missed,receiver,4,28,'Thanks. I needed that.');
  // Relax the giver's fingers and elbow away from the new owner.
  for(let i=49;i<giver.frames.length;i++)Object.assign(giver.frames[i],rest);
  planInteraction(missed,giver,receiver,37,'pass',missed.props[0])();
  missed.effects.push({name:'Cup handle',source:'tap',start:42,end:43,offset:0,volume:.36});
  missed.dialogueAssets=busVoices;missed.showDialogueSubs=true;
  const buffers=new Map();await prepareEffects(missed,buffers);
  for(const [i,start] of [[1,71],[0,97]]){
    const line={...cast[i].dialogue[0],start,end:start+cast[i].dialogue[0].end-cast[i].dialogue[0].start};
    bakeLine(line,buffers.get(line.source));missed.figures[i].dialogue=[line];
  }
  const traffic=await busSound();
  missed.effectAssets={traffic};
  missed.effects.push({name:'Passing bus',source:'traffic',start:44,end:67,volume:.86,offset:0});
  perform(giver,[0,'Happy'],[53,'Surprised'],[76,'Sad',.65],[95,'Sad',.88,true]);
  perform(receiver,[0,'Happy',.85,true],[54,'Surprised'],[85,'Sad'],[109,'Nervous']);
  add(missed);

  // 00:38. The stranger knows the address.
  const reveal=stopScene('Finch & Co.',12,[pair(0),close(15,1),close(48,0),close(77,1),close(103,0)],missed);
  const [boss,late]=reveal.figures;
  carry(reveal,late,'left');
  act(late,[[0,{...rest,headA:12}],[11,{...watch,headA:-16}],[25,{...watch,headA:-16}],
    [33,{uaR:45,faR:138,headA:9}],[46,{...rest,headA:13}],[75,{headA:4}],[87,{headA:13}],[104,{headA:8}],[128,{headA:1}]]);
  act(boss,[[0,{headA:-5}],[39,{headA:-10}],[53,{headA:-3,uaL:-28,faL:-158}],
    [71,{uaL:-12,faL:4,headA:-9}],[101,{headA:-9}],[112,{headA:-4,uaR:38,faR:-142}],[136,{...rest,headA:-8}]]);
  look(late,[0,-.9],[6,.5,1,'Furrowed'],[25,null],[29,-1,0,'Raised'],[74,null],[78,-1,0,'One raised'],[122,0,0,'Raised']);
  look(boss,[0,1],[43,null],[49,1,0,'One raised'],[79,1],[100,null],[106,1,0,'Raised']);
  say(reveal,late,16,46,'I’m late for my interview!');
  say(reveal,boss,50,74,'At Finch & Co.?');
  say(reveal,late,79,101,'How did you know?');
  say(reveal,boss,106,139,'I’m your interviewer.');
  perform(late,[0,'Nervous'],[12,'Surprised'],[31,'Sad'],[77,'Thinking',.7],[121,'Surprised']);
  perform(boss,[0,'Sad',.85],[44,'Thinking'],[80,'Happy',.5],[107,'Happy',1,true]);
  add(reveal);

  // 00:50. Callback to the answer he rehearsed.
  const end=stopScene('Under pressure',10,[pair(0),close(16,0),shot(49,'The question',2.25,348,463),pair(94)],reveal);
  const [interviewer,applicant]=end.figures;
  carry(end,applicant,'left');
  act(interviewer,[[0,{headA:-8}],[13,{headA:-4}],[23,{uaR:32,faR:165,headA:-11}],
    [43,{...rest,headA:-4}],[90,{headA:-6}],[99,{headA:-14}],[106,{headA:-4}],[113,{headA:-10}]]);
  act(applicant,[[0,{headA:1}],[14,{headA:8}],[46,{headA:7}],[55,{headA:17}],
    [64,{headA:17}],[74,{headA:4}],[88,{headA:9}],[102,{headA:3}]]);
  look(interviewer,[0,1],[14,null],[18,1,0,'One raised'],[68,1],[97,null],[102,1,0,'Raised']);
  look(applicant,[0,0,0,'Raised'],[9,null],[13,-1],[50,-.6,1,'Furrowed'],[66,null],[71,-1,0,'One raised'],[101,-.5,.7]);
  say(end,interviewer,2,14,'So…');
  say(end,interviewer,17,47,'How are you under pressure?');
  say(end,applicant,71,101,'Was this really decaf?');
  // A nervous little toast. Keep the wrist level and the rim clear of the face.
  const arm=applicant.frames[0];
  act(applicant,[[65,{uaL:arm.uaL,faL:arm.faL}],[76,{uaL:-24,faL:-158}],
    [82,{uaL:-20,faL:-154}],[87,{uaL:-24,faL:-158}],[100,{uaL:-20,faL:-151}]]);
  for(const f of [98,99,102,103,104,107])interviewer.frames[f].mouth=.27;
  ticket(end,103,1.63,266,'THE END','08:15');
  perform(interviewer,[0,'Happy',.82],[16,'Thinking',.85],[54,'Happy',.45],[97,'Laughing',1,true],[112,'Happy']);
  perform(applicant,[0,'Surprised'],[12,'Nervous'],[52,'Thinking'],[69,'Nervous',.8],[98,'Happy',1,true]);
  add(end);
  // A more distant vehicle in the quiet pauses keeps the street audible.
  for(const [scene,start] of [[practice,29],[offer,59],[reveal,5],[reveal,86],[end,43]]){
    scene.effectAssets={traffic};
    scene.effects.push({name:'Distant traffic',source:'traffic',start,end:start+23,volume:.065,offset:0});
  }
  for(const frame of [78,85])end.effects.push({name:'Cup rattle',source:'tap',start:frame,end:frame+1,offset:0,volume:.2});
  return film;
}

// Air and tyre noise for the passing bus. Store it as a normal embedded effect
// so that saving and reopening a film needs no external files or sound library.
async function busSound(){
  const rate=16000,samples=rate*2;
  const bytes=new Uint8Array(44+samples*2),view=new DataView(bytes.buffer);
  const tag=(offset,name)=>bytes.set(new TextEncoder().encode(name),offset);
  tag(0,'RIFF');view.setUint32(4,bytes.length-8,true);tag(8,'WAVEfmt ');
  view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
  view.setUint32(24,rate,true);view.setUint32(28,rate*2,true);
  view.setUint16(32,2,true);view.setUint16(34,16,true);tag(36,'data');view.setUint32(40,samples*2,true);
  let seed=18,tyres=0,rumble=0;
  for(let i=0;i<samples;i++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    const noise=seed/2147483648-1,t=i/samples;
    tyres+=.23*(noise-tyres);rumble+=.048*(tyres-rumble);
    const pass=Math.sin(Math.PI*t)**2/(1+18*(t-.4)**2);
    view.setInt16(44+2*i,Math.round(27000*pass*(.32*tyres+rumble)),true);
  }
  return encodeFile(new File([bytes],'Route 18.wav',{type:'audio/wav'}));
}
