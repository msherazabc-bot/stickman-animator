'use strict';

function eveningPropKey(kind,frame,w,h){
  const x={door:188,sofa:496,lamp:695}[kind],y=kind==='sofa'?646:810;
  const size=Math.round((kind==='sofa'?0.9:1)*h/960*20)/20;
  return {...stageKey(frame,Math.round(w/2+(x-270)*h/960),Math.round(y*h/960)),size,
    ...(kind==='lamp'?{lit:true}:kind==='door'?{open:0}:{})};
}
function eveningSetup(){
  const actor=cartoonJules('porch-jules',-38,0);
  const p=actor.frames[0],j=computeJoints(p,actor.look);
  p.hipY=803-Math.max(j.ftL.y,j.ftR.y);
  return {name:'Evening living room',stage:'9:16',fps:24,motionRate:30,bgColor:'#263a50',scenery:'evening',
    figures:[actor],props:['door','sofa','lamp'].map(kind=>({kind,id:'room-'+kind,name:kind==='door'?'Front door':propNames[kind],
      keys:[eveningPropKey(kind,0,540,960)]})),camera:[{camX:0,camY:24,camZoom:1}],
    shots:[{...firstShot(),name:'On the porch',roomView:'porch',panX:-167}],captions:[]};
}
function porchView(scene,frame){
  return scene.scenery==='evening' && scene.shots?.findLast(s=>s.roomView && s.start<=frame)?.roomView==='porch';
}
function hiddenInsideRoom(prop,scene,frame){
  return (prop.kind==='lamp'||prop.kind==='sofa') && porchView(scene,frame);
}
function doorOpenness(key,frame){
  return key.swingFrames?easeInOut(Math.min(1,Math.max(0,(frame-key.frame)/key.swingFrames))):key.open||0;
}
function doorHandle(open){
  const a=open*1.37;
  return {x:82-143*Math.cos(a),y:-237-7*Math.sin(a)};
}
function eveningOval(c,x,y,rx,ry,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
}
function drawRoomLamp(c,lit){
  if(lit && c!==propHitContext){
    const g=c.createRadialGradient(0,-248,18,0,-248,167);
    g.addColorStop(0,'rgba(255,213,117,.57)');g.addColorStop(.46,'rgba(255,201,115,.19)');g.addColorStop(1,'rgba(255,202,124,0)');
    c.fillStyle=g;c.fillRect(-168,-415,336,334);
  }
  eveningOval(c,0,-3,34,7,'#493a3d');eveningOval(c,0,-7,26,5,'#a17c59');
  c.fillStyle='#594846';c.fillRect(-4,-252,8,245);c.fillStyle='#dcaf74';c.fillRect(0,-242,2,230);
  c.fillStyle=lit?'#ffe8ab':'#ab9290';
  c.fill(new Path2D('M-28 -302 Q0 -309 28 -302 L49 -235 Q0 -223 -49 -235 Z'));
  c.strokeStyle=lit?'#e6bc7d':'#806d74';c.lineWidth=2;
  for(const x of [-23,-12,0,12,23]){c.beginPath();c.moveTo(x,-302);c.lineTo(x*1.6,-235);c.stroke();}
  eveningOval(c,0,-235,49,5,lit?'#fff2c5':'#8b7475');
  c.fillStyle='#8c694b';c.fillRect(20,-230,1.7,28);eveningOval(c,21,-201,2.6,4,'#b88a59');
}
function drawEveningDoor(c,key,frame,scene){
  const open=doorOpenness(key,frame),a=open*1.37,span=Math.cos(a),left=82-164*span;
  const lamp=scene.props?.find(p=>p.kind==='lamp'),lampKey=lamp&&attachmentAt(lamp,frame),lit=!!lampKey&&lampKey.lit!==false;
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const outside=porchView(scene,frame);
  rect(-95,-474,190,481,'#302f3a');rect(-90,-469,180,469,'#a99481');
  rect(-82,-458,164,458,outside?(lit?'#e8b878':'#6b5b68'):'#344c66');
  if(open>0){
    c.save();c.beginPath();c.rect(-82,-458,164,458);c.clip();
    rect(-82,-52,164,52,outside?(lit?'#a36d49':'#504554'):'#566572');
    if(outside&&lampKey){
      c.save();c.translate(24+Math.max(-55,Math.min(18,(lampKey.x-key.x-507)*.16)),-27);
      c.scale(.71,.71);drawRoomLamp(c,lit);c.restore();
    }else if(!outside){
      for(const [x,y] of [[-76,-140],[-42,-114],[14,-128],[50,-108]])eveningOval(c,x,y,40,86,'#2c4352');
      rect(-82,-63,164,4,'#81909a');
    }
    c.restore();
    if(lit&&porchView(scene,frame)&&c!==propHitContext){
      c.fillStyle='rgba(255,204,125,'+(.32*open)+')';
      c.fill(new Path2D('M-82 0 L'+left+' 0 L'+(left-45)+' 34 L-158 48 Z'));
    }
  }
  c.save();c.transform(span,.042*Math.sin(a),0,1,left,-7*Math.sin(a));
  rect(0,-458,164,458,'#3c414a');rect(5,-453,154,448,'#526975');
  for(const [top,h] of [[-427,179],[-204,172]])for(const x of [18,88]){
    rect(x,top,56,h,'#334b59');rect(x+4,top+4,48,h-8,'#758892');rect(x+6,top+7,44,h-14,'#506671');
  }
  c.restore();
  const knob=doorHandle(open);eveningOval(c,knob.x,knob.y,6,7,'#443b36');eveningOval(c,knob.x,knob.y-2,5,5,'#eec483');
  rect(-95,0,190,6,'#ac8c72');
}
function drawEveningRoom(c,scene,frame,w,h){
  c.save();c.translate(w/2,h/2);c.scale(h/960,h/960);c.translate(-270,-480);
  const rect=(x,y,sw,sh,color)=>{c.fillStyle=color;c.fillRect(x,y,sw,sh);};
  const sky=c.createLinearGradient(0,0,0,840),porch=porchView(scene,frame);
  sky.addColorStop(0,porch?'#172b4a':'#986c68');sky.addColorStop(1,porch?'#6b8290':'#e8c698');
  c.fillStyle=sky;c.fillRect(-2500,-1500,5500,4000);
  if(porch){
    eveningOval(c,-98,245,24,24,'#ebddbd');
    for(const [x,y] of [[-142,202],[-34,166],[-206,291],[0,268],[-98,134]])eveningOval(c,x,y,2,2,'#dce3df');
    for(let i=0;i<15;i++)eveningOval(c,-430+i*36,663+Math.cos(i*1.7)*37,67,119,'#314b5c');
    const door=scene.props?.find(p=>p.kind==='door'),dk=door&&attachmentAt(door,frame),edge=(dk?(dk.x-w/2)*960/h+270:188)-138;
    rect(edge,267,1700,543,'#526577');
    for(let y=278;y<805;y+=27){rect(edge,y,1700,2,'#455767');rect(edge,y+2,1700,1,'#63788a');}
    rect(edge-13,247,1800,26,'#253744');rect(edge-5,272,12,538,'#81909a');
    rect(edge-16,241,1800,6,'#8b9292');
    rect(edge+14,539,23,31,'#3f4d56');rect(edge+18,543,15,22,'#9c9181');
    eveningOval(c,edge+26,553,3,3,'#d0b994');
    rect(-2500,811,5500,1200,'#3c4a57');rect(-2500,821,5500,6,'#6c7378');
    rect(-2500,851,5500,8,'#283947');
    for(let x=-1100;x<1600;x+=111)rect(x,861,2,180,'#334350');
  }else{
    rect(-2300,632,5200,150,'#b09283');rect(-2300,624,5200,8,'#efd5ab');
    for(let x=-900;x<1600;x+=80){rect(x,643,3,126,'#a18379');rect(x+3,644,2,125,'#c2a695');}
    rect(-2300,767,5200,16,'#846858');rect(-2300,783,5200,1500,'#ac8167');
    for(const y of [811,861,936,1036])rect(-2300,y,5200,2,'#92715f');
    rect(338,293,178,215,'#755c57');rect(344,299,166,203,'#e6cdab');rect(353,308,148,185,'#354e68');
    eveningOval(c,469,347,13,13,'#e8d8ab');
    for(let i=0;i<7;i++){const y=432+(i*27)%31;rect(353+i*21,y,20,493-y,'#283e52');}
    rect(423,308,5,185,'#d5b999');rect(353,399,148,5,'#d5b999');rect(334,504,186,9,'#a48369');
    rect(583,335,68,88,'#806653');rect(587,339,60,80,'#ead7b8');rect(593,345,48,68,'#b9bca6');
    eveningOval(c,622,365,10,10,'#e7ba80');
    c.fillStyle='#788b80';c.fill(new Path2D('M593 396 L609 376 L625 392 L641 370 V413 H593 Z'));
    eveningOval(c,477,833,194,30,'#806668');eveningOval(c,477,832,181,24,'#bf9280');
    eveningOval(c,477,832,166,18,'#a77b70');
  }
  c.restore();
}

function planRoomEntrance(scene,actor,door,first){
  const lamp=scene.props.find(p=>p.kind==='lamp'),sofa=scene.props.find(p=>p.kind==='sofa');
  const d=attachmentAt(door,first),l=lamp&&attachmentAt(lamp,first),s=sofa&&attachmentAt(sofa,first);
  if(!d||!s||!l)throw Error('Place a front door, floor lamp and sofa in the room.');
  if(l.lit===false)throw Error('Select the floor lamp and switch it on first.');
  const start=poseAt(actor,first),fps=scene.fps,[w,h]=PRESETS[scene.stage];
  if(!porchView(scene,first)||scene.bgImage||doorOpenness(d,first)>0||start.seatedOn||start.onBicycle||
    actor.look?.species==='lion'||!actorOnStage(actor,first))throw Error('Start on the porch with a standing character and a closed door.');
  const stance={...standingPose(),facing:'right'},feet=computeJoints(stance,actor.look);
  const standY=d.y-7-Math.max(feet.ftL.y,feet.ftR.y)+stance.hipY;
  const gripX=d.x-123*d.size;
  if(start.hipX>gripX+8 || s.x<d.x+90*d.size||l.x<=d.x || d.angle||door.mirror)
    throw Error('Place the character outside on the left, with the upright front door between them and the sofa and lamp.');
  const poses=walkingPoses(start,actor.look,gripX,standY,fps,stance);
  function fit(p,amount){
    const knob=doorHandle(amount),hand=matchedArm({...start,...p},actor.look,'right',{x:d.x+knob.x*d.size,y:d.y+knob.y*d.size});
    if(!hand)throw Error('Adjust the door size so the handle is within reach.');
    return hand;
  }
  const base={...start,...poses.at(-1),facing:'right'},contact=fit(base,0);
  const reach=Math.max(3,Math.round(fps*.38));
  for(let i=1;i<=reach;i++){
    const t=easeInOut(i/reach),p={...base,key:i===reach};
    for(const f of ['uaR','faR'])p[f]=base[f]+((contact[f]-base[f]+540)%360-180)*t;
    poses.push(p);
  }
  const swing=first+poses.length-1,step=walkingPoses(base,actor.look,d.x-13*d.size,standY,fps,stance);
  const swingFrames=step.length-1;
  for(let i=1;i<=swingFrames;i++){
    const p={...base,...step[i]},previous=poses.at(-1);
    Object.assign(p,fit({...p,uaR:previous.uaR,faR:previous.faR},easeInOut(i/swingFrames)));
    poses.push(p);
  }
  const reveal=first+poses.length-1,opened=poses.at(-1);
  const pause=Math.max(4,Math.round(.65*fps));
  for(let i=1;i<=pause;i++){
    const t=easeInOut(i/pause),p={...opened,headA:opened.headA+6*t,key:i===pause};
    for(const f of ['uaR','faR'])p[f]=opened[f]+((stance[f]-opened[f]+540)%360-180)*t;
    poses.push(p);
  }
  const arrival={...start,...poses.at(-1)};
  const seat=seatingMotion({...actor,frames:[arrival]},sofa,s,false,scene,first,w);
  if(!seat)throw Error('Adjust the sofa height or size so the character can sit.');
  const cross=seat.poses.findIndex(p=>p.hipX>=d.x+24*d.size);
  if(cross<0)throw Error('Place the sofa farther inside the room.');
  const cut=first+poses.length-1+cross;
  poses.push(...seat.poses.slice(1));
  const end=first+poses.length-1,within=k=>k.frame>first&&k.frame<=end;
  if(scene.shots.some(k=>k.start>first&&k.start<=end)||[door,lamp,sofa].some(p=>p.keys.some(within))||
    actor.visibility?.some(k=>within(k)&&!k.visible)||actor.clips?.some(c=>c.start<=end&&c.end>=first)||
    scene.props.some(prop=>[attachmentAt(prop,first),...prop.keys.filter(within)].some(k=>k?.actor===actor.id||k?.cyclist===actor.id))||
    scene.figures.some(f=>f!==actor&&poses.some((_,i)=>actorOnStage(f,first+i)&&poseAt(f,first+i).seatedOn===sofa.id)))
    throw Error('Choose a clear interval with a free sofa and free hands.');
  const innerCenter=(d.x-60*d.size+Math.max(s.x+145*s.size,l.x+75*l.size))/2;
  const zoom=Math.min(1,w/(2*(innerCenter-d.x+60*d.size)));
  const shot={...firstShot(),start:cut,name:'Inside the living room',roomView:'inside',panX:innerCenter-w/2,
    panY:h*.065,zoom};
  const head=computeJoints(opened,actor.look).headC;
  return {poses,swing,swingFrames,reveal,shot,end,gazeY:Math.max(-1,Math.min(1,(l.y-267*l.size-head.y)/150))};
}
function writeRoomEntrance(scene,actor,door,first,plan){
  const fields=['hipX','hipY',...motionFields,'rollR','rollL','key','seatedOn','seatDirection'];
  applyWalk(actor,first,plan.poses.map(p=>Object.assign({facing:'right'},Object.fromEntries(fields.filter(k=>p[k]!==undefined).map(k=>[k,p[k]])))));
  const key=attachmentAt(door,first);
  putKey(door,{...key,frame:plan.swing,open:0,swingFrames:plan.swingFrames});
  putKey(door,{...key,frame:plan.reveal,open:1});
  scene.shots.push(plan.shot);scene.shots.sort((a,b)=>a.start-b.start);
  putFaceCue(actor,plan.reveal,{look:{x:.85,y:plan.gazeY,brow:'Raised'},expression:{...expressionPreset('Happy'),intensity:.48}});
  putFaceCue(actor,plan.shot.start,{look:{x:.6,y:.36,brow:'Relaxed'}});
  putFaceCue(actor,plan.end,{look:{x:.38,y:0,brow:'Relaxed'},expression:{...expressionPreset('Happy'),intensity:.65}});
}
function eveningDemoScene(){
  const scene=eveningSetup(),actor=scene.figures[0],door=scene.props[0];
  writeRoomEntrance(scene,actor,door,0,planRoomEntrance(scene,actor,door,0));
  scene.name='Welcome Home';
  while(actor.frames.length<8*scene.fps)actor.frames.push({...actor.frames.at(-1),key:false});
  return scene;
}
function refreshEveningControls(prop,key){
  const enter=$('enterRoom'),lamp=$('switchLamp');
  enter.hidden=playing||prop?.kind!=='door'||!key||!porchView(project,frameIndex);
  lamp.hidden=playing||prop?.kind!=='lamp'||!key;
  enter.parentElement.hidden=enter.hidden&&lamp.hidden;
  if(!lamp.hidden)lamp.textContent=key.lit===false?'Switch lamp on':'Switch lamp off';
}
function placeRoomEntrance(){
  const actor=curFig(),door=currentProp(),first=frameIndex;
  if(playing||door?.kind!=='door')return;
  let plan;
  try{plan=planRoomEntrance(project,actor,door,first);}catch(e){return setStatus(e.message);}
  pushUndo();writeRoomEntrance(project,actor,door,first,plan);gotoFrame(plan.end);
  setStatus(actor.name+' is seated on the sofa at frame '+(plan.end+1));
}
function toggleRoomLamp(){
  const prop=currentProp(),key=prop&&attachmentAt(prop,frameIndex);
  if(playing||prop?.kind!=='lamp'||!key)return;
  pushUndo();putKey(prop,{...key,frame:frameIndex,lit:key.lit===false});renderAll();
}
