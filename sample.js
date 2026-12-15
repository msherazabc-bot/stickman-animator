// Eight-second bus-stop short. Frame numbers below use the scene's original 12 fps.
function busStopDemo(cupHeight=491) {
  const rest = {uaL:-12, faL:5, uaR:16, faR:-6, headA:0, gaze:0.65, dip:0};
  const watch = {...rest, uaR:48, faR:-119, headA:-10, gaze:0.85, dip:10};
  const cupLook = {...rest, headA:-10, gaze:.85, dip:8};
  const startled = {...rest, headA:-14, gaze:1, uaL:-27, uaR:30, mouth:0.24};
  const lapels = {...rest, uaL:-34, faL:143, uaR:34, faR:-143, dip:4};
  const beats = [[18,rest],[22,rest],[29,watch],[39,watch],[44,cupLook],[61,cupLook],
    [65,startled],[71,startled],[75,lapels],[79,lapels],[83,rest],[95,rest]];
  const frames = Array.from({length:96}, (_,i) => {
    const p = {...defaultPose(262,617),...rest, thL:-6,shL:-3,thR:8,shR:2,mouth:0,commuter:true,key:false};
    if(i===0)p.hipX=92;
    if(i>=18){
      const end=beats.findIndex(([t])=>t>=i);
      const [a,from]=beats[Math.max(0,end-1)], [b,to]=beats[end];
      const t=a===b?1:easeInOut((i-a)/(b-a));
      for(const field of [...Object.keys(rest),'mouth']) p[field]=(from[field]||0)*(1-t)+(to[field]||0)*t;
      p.key=i===b;
    }
    return p;
  });
  const clips = [[22,43,'Check watch'],[72,82,'Straighten jacket']].map(([start,end,name]) => {
    const motion = frames.slice(start,end+1).map(p=>({...p}));
    for (let i=start;i<=end;i++) {
      for (const field of motionFields) frames[i][field]=frames[18][field];
    }
    return {name,start,end,frames:motion};
  });
  const caller=makeCastActor(callerTemplate,407,617);
  const wave=waveMotion();
  Object.assign(caller.frames[0],wave[0],{hipX:407,hipY:617,headA:6,gaze:-.55});
  const standing=caller.frames[0], entry=6, arrival=23;
  caller.visibility=[{frame:0,visible:false},{frame:entry,visible:true}];
  caller.frames=Array.from({length:arrival+1},(_,i)=>{
    const t=Math.max(0,(i-entry)/(arrival-entry)), phase=t*3*Math.PI;
    const stride=Math.sin(phase), sway=Math.sin(2*phase);
    return {...standing,hipX:407+173*(1-t),hipY:617-6*Math.abs(stride),
      thL:standing.thL-26*stride,thR:standing.thR+26*stride,
      shL:standing.shL-24*stride+8*sway,shR:standing.shR+24*stride-8*sway,
      uaL:standing.uaL+18*stride,uaR:standing.uaR-18*stride};
  });
  caller.clips=[{name:'Wave',start:26,end:53,frames:wave}];
  caller.dialogue=[{name:'Was that our bus?',source:'demo-question',start:63,end:63+Math.ceil(busVoices['demo-question'].duration*12)-1,offset:0,volume:1}];
  const reply={name:'Yep.',source:'demo-answer',start:81,end:81+Math.ceil(busVoices['demo-answer'].duration*12)-1,offset:0,volume:1};
  const commuterLook={...callerTemplate.look,hair:'Curls',coat:'#a75436',trim:'#ffdc97'};
  const commuter={id:'route18-commuter',name:'Commuter',color:'#292c33',look:commuterLook,frames,clips,dialogue:[reply]};
  const approach=walkingPoses(frames[0],commuterLook,262,617,12);
  applyWalk(commuter,0,approach);
  const cup=busStopCup(commuter,cupHeight);
  return {name:'Right on Time',fps:12,bgColor:'#f8e8cc',scenery:'route18',cupShelf:true,showDialogueSubs:true,subtitleNames:true,dialogueAssets:busVoices,rehearsal:{start:60,end:95},
    titles:[{id:'route18-opening',text:'Route 18 · 8:05 AM',start:0,end:17,x:.06,y:.075,size:27}],
    figures:[commuter,caller],props:[cup],captions:[]};
}

function busStopCup(actor,cupHeight){
  const shelf={...stageKey(0,346,580),...cupHandle};
  const handle=gripOnStage(shelf,shelf.gripX,shelf.gripY),raised={x:327,y:cupHeight};
  const handAt=i=>computeJoints(actor.frames[i],actor.look).haR;
  const beats=[[44,handAt(44)],[49,handle],[51,handle],[58,raised],[61,raised],[66,handle],[68,handle]];
  for(let b=1;b<beats.length;b++){
    const [start,from]=beats[b-1],[end,to]=beats[b];
    for(let i=start+1;i<=end;i++){
      const t=easeInOut((i-start)/(end-start)),pose=actor.frames[i];
      const target={x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t};
      // Prefer the lower elbow so the lifted cup can pass between the actors.
      Object.assign(pose,matchedArm({...pose,uaR:0},actor.look,'right',target));
      if(i===end)pose.key=true;
    }
  }
  for(let i=69;i<71;i++){
    const t=easeInOut((i-68)/3);
    for(const field of ['uaR','faR'])actor.frames[i][field]=actor.frames[68][field]*(1-t)+actor.frames[71][field]*t;
  }
  const pickup={...shelf,frame:50,hand:'right',actor:actor.id,lockAngle:true};
  return {kind:'cup',name:'Coffee cup',keys:[shelf,pickup,{...shelf,frame:67}]};
}

function drawBusStop(c,frame,scene=project) {
  c.save();
  function box(x,y,w,h,color,r=0) {
    c.fillStyle=color; c.beginPath(); c.roundRect(x,y,w,h,r); c.fill();
  }
  function circle(x,y,r,color) {c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();}
  function label(words,x,y,font,color) {c.fillStyle=color;c.font=font;c.fillText(words,x,y);}
  // Distant terraces and recessed windows behind the road.
  circle(405,165,55,'#efb778');
  for(let i=0;i<7;i++) {
    const x=i*97-28, y=280+[34,4,64,13][i%4];
    box(x,y,93,400,'#d9c7ad'); box(x-3,y,99,8,'#b7ab9c');
    for(let row=0;row<3;row++) for(let col=0;col<3;col++) box(x+10+col*27,y+22+row*60,15,29,'#b8b3a7',2);
  }
  box(0,649,540,116,'#7d8786');
  for(let i=0;i<4;i++)box(i*160-12,704,79,5,'#e2d6b9');
  // The bus enters from the right while the commuter is looking left.
  if(scene.passingBus!==false && frame>=45 && frame<=61) {
    const x=553-(frame-45)*63;
    c.save();c.translate(x,0);
    box(0,397,443,245,'#ae4238',28);box(3,487,437,7,'#f2c58a');
    for(let row=0;row<2;row++)for(let col=0;col<6;col++) {
      box(14+col*70,411+row*90,61,61,'#29484c',7);
      box(19+col*70,416+row*90,49,44,'#9eb7ad',4);
    }
    box(8,572,100,35,'#343d3a',5);label('18  CITY',17,597,'bold 23px system-ui','#ffeab7');
    circle(78,640,29,'#303639'); circle(78,640,13,'#a8a79b');
    circle(355,640,29,'#303639'); circle(355,640,13,'#a8a79b');
    box(4,614,21,10,'#fff1c8',3);c.restore();
  }
  box(0,757,540,203,'#ded2b9');box(0,757,540,8,'#f7ebd3');
  box(426,301,8,505,'#52635e');box(390,253,81,72,'#a54236',9);
  box(397,260,67,58,'#fff0d6',5);label('18',410,302,'bold 40px system-ui','#343e3b');
  box(391,327,79,24,'#374a45',3);label('BUS STOP',398,344,'bold 13px system-ui','#fff4dc');
  if(scene.cupShelf){
    box(313,602,120,7,'#52635e',2);
    c.beginPath();c.moveTo(380,609);c.lineTo(427,637);c.lineTo(427,609);c.fillStyle='#64756d';c.fill();
  }
  c.restore();
}

function drawCommuterCoat(c,j,look) {
  c.save();c.fillStyle=look?.coat||'#486761';c.strokeStyle='#293933';c.lineWidth=3;
  c.translate(j.hip.x,0);c.scale(buildScale(look),1);c.translate(-j.hip.x,0);
  c.beginPath();c.moveTo(j.shL.x-6,j.shL.y-4);c.lineTo(j.shR.x+5,j.shR.y-4);
  c.lineTo(j.hip.x+27,j.hip.y+18);c.lineTo(j.hip.x-26,j.hip.y+18);c.closePath();c.fill();c.stroke();
  c.strokeStyle=look?.trim||'#d6bb8f';c.beginPath();c.moveTo(j.shL.x,j.shL.y);c.lineTo(j.chest.x+1,j.chest.y+39);
  c.lineTo(j.shR.x,j.shR.y);c.stroke();c.restore();
}
function phonePickupDemo(){
  const x=327,y=619;
  const earGrip={x:282,y:429};
  const actor=makeCastActor(callerTemplate,226,626);
  actor.id='caller';actor.frames=[];
  actor.face=[
    {frame:0,look:{x:-.2,y:0,brow:'Relaxed'}},
    {frame:5,look:{x:.75,y:1,brow:'Raised'}},
    {frame:38,look:{x:0,y:0,brow:'Relaxed'}},
    {frame:45,blink:3},
    {frame:48,look:{x:-.25,y:0,brow:'One raised'}},
    {frame:60,look:{x:.75,y:1,brow:'Relaxed'}},
    {frame:81,look:{x:0,y:0,brow:'Relaxed'}}
  ];
  // Ease the arm angles between poses so the handset arcs around the elbow.
  const joints=computeJoints(defaultPose(226,626)),shoulder=joints.shR;
  const resting=solveIK(joints.shL.x,joints.shL.y,GEO.upperArm,GEO.forearm,203,618,-1);
  const aim=(x,y)=>solveIK(shoulder.x,shoulder.y,GEO.upperArm,GEO.forearm,x,y,-1);
  const relaxed={a1:13,a2:-5},bench=aim(x,y),ear=aim(earGrip.x,earGrip.y);
  const beats=[[0,relaxed],[10,relaxed],[21,bench],[27,bench],[40,ear],[58,ear],
    [73,bench],[78,bench],[88,relaxed],[95,relaxed]];
  for(let i=0;i<96;i++){
    const j=beats.findIndex(b=>b[0]>=i),a=beats[Math.max(0,j-1)],b=beats[j];
    const t=a===b?0:easeInOut((i-a[0])/(b[0]-a[0]));
    const p={...defaultPose(226,626),commuter:true,uaL:-12,faL:1,headA:-3,thL:-7,thR:6,shL:-3,shR:3,key:i===b[0]};
    const mix=field=>a[1][field]+((b[1][field]-a[1][field]+540)%360-180)*t;
    const benchWeight=(a[1]===bench?1-t:0)+(b[1]===bench?t:0);
    p.headA-=3*benchWeight;p.gaze=.65;p.dip=4*benchWeight;
    p.uaL=resting.a1;p.faL=resting.a2;
    p.uaR=mix('a1');p.faR=mix('a2');actor.frames.push(p);
  }
  const onBench={...stageKey(0,x,y),angle:84,gripY:4};
  const pickup={...onBench,frame:24,hand:'right',actor:actor.id,angle:84-actor.frames[24].faR,
    reach:{start:10,contact:21,lift:27,end:40,bend:-1,arc:true}};
  // Turn the handset upright during the lift while keeping the elbow out.
  for(let i=pickup.frame;i<76;i++){
    const pose=actor.frames[i],hand=computeJoints(pose).haR;
    const lift=Math.max(0,Math.min(1,(y-hand.y)/(y-earGrip.y)));
    const desired=onBench.angle+(4-onBench.angle)*lift;
    pose.wristR=desired-pickup.angle-pose.faR;
  }
  actor.clips=[{name:'Caller hello',start:40,end:58,scope:'left',blendEdges:true,frames:waveMotion()}];
  return {name:'The Call',fps:12,rehearsal:{start:0,end:26},bgColor:'#f3e8ce',scenery:'park-bench',figures:[actor],
    effects:[{name:'Phone ring',source:'ring',start:3,end:23,offset:0,volume:.65},
      {name:'Bench tap',source:'tap',start:73,end:75,offset:0,volume:.78}],
    camera:[{camX:0,camY:0,camZoom:1}],
    shots:[{name:'Wide',start:0,panX:0,panY:0,zoom:1},
      {name:'Close-up',start:18,panX:-46,panY:12,zoom:1.42},
      {name:'Wide',start:68,panX:0,panY:0,zoom:1}],
    props:[{kind:'phone',name:'Phone',keys:[onBench,pickup,{...onBench,frame:76}]}],captions:[]};
}
function drawParkBench(c){
  c.save();
  const rect=(x,y,w,h,color,r=0)=>{c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();};
  c.fillStyle='#f0cb82';c.beginPath();c.arc(377,153,49,0,Math.PI*2);c.fill();
  for(const [x,y,r] of [[19,351,110],[160,370,82],[353,356,118],[511,348,112]]){
    rect(x-5,y,10,260,'#9aab91');c.fillStyle='#bdc9ab';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  rect(0,606,540,90,'#aab99c');rect(0,696,540,264,'#ded0b7');
  for(const x of [312,485]){rect(x,535,10,292,'#425657',3);}
  for(const y of [545,577])rect(294,y,224,25,'#bd7956',4);
  rect(274,637,250,16,'#975b45',5);rect(274,635,250,7,'#d8a477',3);
  c.restore();
}
