'use strict';

const forestLion={name:'Lion',color:'#493523',look:{species:'lion',body:'Classic',hair:'Bald',outfit:'Stick figure',coat:'#d99945',trim:'#805034'}};
const forestBranch={left:48,right:412,y:360,ground:840};
const ladderRise=48,ladderLean=.14;
function forestLadderKey(frame,w,h){
  return {...stageKey(frame,w/2-118*h/960,forestBranch.ground*h/960),size:h/960};
}
function drawForest(c,w,h){
  c.save();c.translate(w/2,0);c.scale(h/960,h/960);c.translate(-270,0);
  function path(d,fill,stroke,width){
    const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p);}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}
  }
  function oval(x,y,rx,ry,color,angle=0){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,2*Math.PI);c.fill();
  }
  const sky=c.createLinearGradient(0,-220,0,850);
  sky.addColorStop(0,'#86c9c5');sky.addColorStop(.62,'#dfecd0');sky.addColorStop(1,'#c7d099');
  c.fillStyle=sky;c.fillRect(-3000,-1800,6500,5000);
  // Overlapping crowns get darker towards the clearing. Leave a patch of sky
  // behind the branch so the climber's outline stays readable.
  for(let i=-12;i<=12;i++){
    const x=i*130,y=530+60*Math.sin(i*4);
    path('M'+(x-10)+' 845 Q'+(x+6)+' 690 '+(x-13)+' '+y+' L'+(x+12)+' '+y+' L'+(x+14)+' 845Z','#9cbba3');
    oval(x,y,92,97,'#a1c6a7');oval(x-35,y+25,68,61,'#b0d1ad');
  }
  for(let i=-9;i<=9;i++){
    const x=i*163+28,y=654+24*Math.sin(i);
    oval(x,y+65,132,107,'#7ba480');oval(x+30,y+43,95,74,'#83ac84');
  }
  for(let i=-6;i<=8;i++){
    const x=i*88,y=715+17*Math.cos(i*3);
    path('M'+x+' 789 q8 -46 -3 -95 m6 54 q15 -8 24 -31',null,'#749c7c',4);
    for(let n=0;n<4;n++)oval(x+11*n,y+9*Math.sin(n*4+i),9,4,'#98b88b',-.5);
  }
  path('M-3000 800 Q-280 710 102 781 Q340 826 660 750 L3000 700 V2500 H-3000Z','#92aa70');
  path('M-1500 1200 Q-25 785 253 790 Q364 791 513 749 Q467 809 314 848 Q160 893 380 1050 L810 1550Z','#dfc595');
  for(let i=0;i<35;i++){
    const x=-230+(i*127)%1120,y=816+(i*83)%312;
    oval(x,y,6+i%9,2,'#b99c71');
  }
  // Large trunk with a continuous, level landing along its lower bough.
  path('M534 -550 Q385 -100 418 185 Q432 286 411 333 L402 354 L132 359 L48 360 Q32 364 45 371 Q147 385 277 389 Q370 390 393 418 Q405 555 390 735 Q386 806 331 844 Q389 832 425 814 Q439 840 515 851 L493 817 Q564 840 627 833 Q530 792 529 729 Q507 499 546 344 Q571 232 697 116 L878 -60 L788 -78 Q626 56 550 108 Q527 61 613 -310Z','#795638','#443e31',6);
  path('M414 361 Q346 380 250 376 L101 370 Q282 375 400 357 Q438 314 444 256 Q446 325 414 361Z','#ac8550');
  path('M467 393 Q440 480 450 566 Q464 665 424 778 M493 545 Q473 676 492 748 M462 161 Q465 249 439 314',null,'#634b34',8);
  path('M389 360 Q282 365 171 365 L60 366',null,'#bdaf65',5);
  for(const [x,y,s] of [[-88,92,1],[9,-144,1.4],[380,-272,1.35],[590,9,1.2],[762,121,1],[-220,390,1.3]]){
    oval(x,y,150*s,117*s,'#456e54');oval(x-38*s,y-26*s,115*s,105*s,'#58825c');
    oval(x+62*s,y+3*s,78*s,63*s,'#688e61');
    for(let i=0;i<14;i++){
      const lx=x+Math.cos(i*2.4)*s*(34+i*5),ly=y+(32*Math.sin(i*2.4)+20)*s;
      oval(lx,ly,10*s,4*s,i%3?'#749667':'#81a06d',Math.sin(i));
    }
  }
  for(const [x,y,s] of [[-85,860,1.1],[577,817,.85],[-65,1007,.9],[643,1020,1.3]]){
    oval(x,y,104*s,43*s,'#496d54');
    for(let j=-3;j<=3;j++)oval(x+j*16*s,y-24*s,13*s,(32+6*Math.cos(j))*s,'#64875a',j*.24);
  }
  c.restore();
}
function drawForestLadder(c){
  const top=-(12*ladderRise+17),timber='#885e38',edge='#4e3c2c';
  function beam(x,y,X,Y,width,colour){
    c.strokeStyle=colour;c.lineWidth=width;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
  }
  for(let i=1;i<=12;i++){
    const y=-ladderRise*i,x=-y*ladderLean;
    beam(x-29,y,x+29,y,12,edge);beam(x-29,y-1,x+29,y-1,7,'#cd9b60');
  }
  for(const x of [-32,32]){
    beam(x,0,x-top*ladderLean,top,14,edge);beam(x,-1,x-top*ladderLean,top,9,timber);
    beam(x-2,-3,x-2-top*ladderLean,top,2,'#d4aa73');
  }
}
function drawForestForeground(c,w,h){
  c.save();c.translate(w/2,0);c.scale(h/960,h/960);c.translate(-270,0);
  for(const [x,y,mirror] of [[-72,902,1],[559,916,-1],[635,859,-1]]){
    c.save();c.translate(x,y);c.scale(mirror,1);
    for(let i=0;i<6;i++){
      c.fillStyle=i%2?'#41674f':'#527957';c.beginPath();
      c.ellipse(i*12-8,-i*4,15,30+i*2,i*.23,0,2*Math.PI);c.fill();
    }
    c.restore();
  }
  c.restore();
}
const lionScale=1.55;
function drawForestLion(c,p){
  const dir=p.facing==='left'?-1:1,phase=p.lionStride||0,pace=p.lionPace||0;
  const ink='#483329',gold='#d99b49',light='#f1c777';
  function oval(x,y,rx,ry,fill,edge=0){
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);c.fillStyle=fill;c.fill();
    if(edge){c.strokeStyle=ink;c.lineWidth=edge;c.stroke();}
  }
  function stroke(d,col,width){c.strokeStyle=col;c.lineWidth=width;c.stroke(new Path2D(d));}
  c.save();c.translate(p.hipX,p.hipY+66);c.scale(dir*lionScale,lionScale);c.translate(0,-66);c.lineJoin=c.lineCap='round';
  oval(3,66,83,8,'#423b242b');
  const bob=3*Math.sin(phase*2)*pace;
  function leg(x,offset,far){
    const a=phase+offset,swing=Math.sin(a)*pace;
    const toe=x+20*swing,y=61-12*Math.max(0,Math.cos(a))*pace;
    const d='M'+x+' '+(bob+4)+' Q'+(x+(x<0?-15:9))+' 27 '+(toe-3)+' '+(y-4);
    stroke(d,ink,14);stroke(d,far?'#a56b39':gold,9);oval(toe+3,y,10,5,far?'#a56b39':light,2);
  }
  leg(-39,Math.PI,true);leg(39,.5,true);
  const tailY=-25+12*Math.sin(phase)*pace;
  stroke('M-47 1 Q-83 12 -93 -14 Q-98 -40 -110 '+tailY,ink,10);
  stroke('M-47 1 Q-83 12 -93 -14 Q-98 -40 -110 '+tailY,gold,6);
  oval(-111,tailY,8,12,'#75482c',2);
  oval(0,bob,64,29,gold,3);oval(4,bob+12,44,12,light);
  leg(-42,.25,false);leg(40,Math.PI+.55,false);
  c.save();c.translate(49,bob-18);c.rotate(-(p.lionLook||0)*DEG);
  const mane=new Path2D();
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16,r=i%2?43:50,x=r*Math.cos(a),y=(r+5)*Math.sin(a);
    if(i)mane.lineTo(x,y);else mane.moveTo(x,y);
  }
  mane.closePath();c.fillStyle='#986037';c.fill(mane);c.strokeStyle=ink;c.lineWidth=3;c.stroke(mane);
  oval(-8,-33,12,13,gold,3);oval(-8,-34,5,6,'#b97851');
  oval(9,-5,31,30,gold,3);oval(32,4,17,12,'#f8d99c',2.5);
  oval(44,0,6,4,ink);oval(22,-13,6,7,'#fff7de',1.8);
  oval(25,-14-(p.lionLook||0)/30,2.8,3.7,ink);
  stroke('M12 -22 Q20 -25 28 -22',ink,2.5);stroke('M42 7 Q37 12 30 10',ink,2);
  c.restore();c.restore();
}

function cartoonJules(id,hipX,hipY){
  const look={style:'Cartoon',faceStyle:'Comic',body:'Compact',outfit:'Coat',hair:'Tufts',head:'Round',
    skin:'#bc865f',coat:'#397c8a',trim:'#f8ce79',hat:'Cap'};
  return {id,name:'Jules',color:'#333038',look,frames:[{...standingPose(),hipX,hipY,facing:'right'}]};
}
function forestSetup(){
  const climber=cartoonJules('clearing-climber',91,654);
  const lion={...forestLion,id:'clearing-lion',look:{...forestLion.look},frames:[{...standingPose(),hipX:-14,hipY:774,facing:'right'}]};
  return {name:'Forest clearing',stage:'9:16',fps:24,motionRate:30,bgColor:'#c4ddc7',scenery:'forest',
    figures:[climber,lion],props:[{kind:'ladder',name:'Ladder',keys:[forestLadderKey(0,540,960)]}],
    camera:[{camX:-132,camY:-46,camZoom:.76}],shots:[{...firstShot(),name:'Forest clearing'}],captions:[]};
}

// Rung zero is the ground. One foot holds its previous rung while the
// opposite foot and hand travel to the next pair of contact points.
function ladderPose(actor,key,step,finalStep){
  const rig=rigFor(actor.look),rise=ladderRise*key.size;
  const level=Math.min(finalStep,Math.floor(step)),u=step-level;
  function limbLevel(odd){
    const holds=Math.max(0,level-(level%2===odd?0:1));
    return (level+1)%2===odd ? holds+(level+1-holds)*easeInOut(u) : holds;
  }
  const right=limbLevel(1),left=limbLevel(0),mid=(right+left)/2;
  // At the rail ends a tall climber crouches for the step onto the branch.
  const railEnd=key.y-12*rise;
  const hipY=Math.max(key.y-rise*mid-(rig.thigh+rig.shin)*.68,
    railEnd+rig.torso-(rig.upperArm+rig.forearm)*.82);
  const hipX=key.x+ladderLean*(key.y-hipY)-22*key.size;
  const pose={...standingPose(),hipX,hipY,torsoA:174,headA:12,facing:'right',climbing:true,key:u===0};
  const joints=computeJoints(pose,actor.look),handGap=Math.round(((rig.thigh+rig.shin)*.68+rig.torso+42)/rise);
  for(const [side,foot,opposite] of [['L',left,right],['R',right,left]]){
    const lane=(side==='L'?-18:18)*key.size;
    for(const [isHand,level] of [[false,foot],[true,Math.min(12,opposite+handGap)]]){
      const y=key.y-level*rise;
      const x=key.x+ladderLean*(key.y-y)+lane;
      const root=isHand?joints['sh'+side]:{x:hipX+(side==='L'?-8:8),y:hipY};
      const l1=isHand?rig.upperArm:rig.thigh,l2=isHand?rig.forearm:rig.shin;
      const targetY=y-(isHand?0:6);
      if(Math.hypot(x-root.x,targetY-root.y)>l1+l2+.01)throw Error('Adjust the ladder scale so the rungs are within reach.');
      const ik=solveIK(root.x,root.y,l1,l2,x,targetY,isHand?-1:1,true);
      pose[(isHand?'ua':'th')+side]=ik.a1;pose[(isHand?'fa':'sh')+side]=ik.a2;
    }
  }
  return pose;
}
function lionWalk(start,x,y,fps){
  const dx=x-start.hipX,dy=y-start.hipY,distance=Math.hypot(dx,dy);
  const frames=Math.max(2,Math.round(fps*distance/133));
  return Array.from({length:frames+1},(_,i)=>{
    const t=i/frames,v=t*t*(3-2*t);
    return {hipX:start.hipX+dx*v,hipY:start.hipY+dy*v,facing:dx<0?'left':'right',
      lionPace:Math.min(1,5*t,5*(1-t)),lionStride:(start.lionStride||0)+distance*v/16,
      lionLook:(start.lionLook||0)*(1-Math.min(1,t*4)),key:i===0||i===frames};
  });
}
function planForestClimb(scene,actor,ladder,lion,first){
  const key=attachmentAt(ladder,first),[w,h]=PRESETS[scene.stage],scale=h/960;
  if(scene.scenery!=='forest'||scene.bgImage||!key||actor.look?.species==='lion')
    throw Error('Choose Forest clearing, a ladder and a human character.');
  const start=poseAt(actor,first),rig=rigFor(actor.look),fps=scene.fps;
  const branchY=forestBranch.y*scale,ground=forestBranch.ground*scale;
  const left=w/2+(forestBranch.left-270)*scale,right=w/2+(forestBranch.right-270)*scale;
  const rise=ladderRise*key.size,height=key.y-branchY,topX=key.x+height*ladderLean;
  const count=Math.round(height/rise);
  if(!Number.isFinite(count)||count<3||count>11||Math.abs(key.y-ground)>rise*.7||key.angle||key.hand!=='stage'||
     topX<left+12||topX>right-12)throw Error('Place the ladder feet on the path with its top against the branch.');
  if(start.seatedOn||start.onBicycle||!actorOnStage(actor,first))throw Error('Choose a standing climber on stage.');
  const feet=computeJoints(start,actor.look);
  if(Math.max(feet.ftL.y,feet.ftR.y)<branchY+rise)throw Error('Start the climb with the character on the ground.');
  const landingX=topX+(topX+78*scale<right?69:-69)*scale;
  const standing={...standingPose(),facing:landingX>=topX?'right':'left'};
  const j=computeJoints(standing,actor.look),stance=Math.max(j.ftL.y,j.ftR.y)-standing.hipY+7;
  const mount=ladderPose(actor,key,0,count),poses=walkingPoses(start,actor.look,mount.hipX,key.y-stance,fps);
  const approach={...start,...poses.at(-1)},settle=Math.max(2,Math.round(fps*.32));
  for(let i=1;i<=settle;i++){
    const p=tweenPose(approach,mount,easeInOut(i/settle),actor.look);
    poses.push({...p,facing:'right',climbing:true,key:i===settle});
  }
  const perRung=Math.max(3,Math.round(fps*.27));
  for(let i=1;i<=count*perRung;i++)poses.push(ladderPose(actor,key,i/perRung,count));
  const last=poses.at(-1),landing={...standing,hipX:landingX,hipY:branchY-stance};
  const dismount=walkingPoses(last,actor.look,landingX,landing.hipY,fps,landing);
  for(let i=1;i<dismount.length;i++){
    const t=easeInOut(i/(dismount.length-1)),p={...dismount[i],climbing:i<dismount.length-1,facing:landing.facing};
    for(const field of ['uaL','uaR','faL','faR','torsoA','headA'])p[field]=last[field]+((standing[field]-last[field]+540)%360-180)*t;
    poses.push(p);
  }
  const landed=first+poses.length-1;
  let approachLion=[],lionEnd=landed;
  if(lion){
    const origin=poseAt(lion,landed),side=origin.hipX<=landingX?-1:1;
    const destination=landingX+side*176*scale;
    approachLion=lionWalk(origin,destination,ground-66,fps);
    const stop=approachLion.at(-1),facing=side<0?'right':'left';
    const head=computeJoints(landing,actor.look).headC;
    const tilt=Math.min(64,Math.atan2(stop.hipY+66-84*lionScale-head.y,Math.abs(head.x-stop.hipX)-49*lionScale)/DEG);
    const lift=Math.max(3,Math.round(.55*fps)),hold=Math.max(2,Math.round(.65*fps));
    for(let i=1;i<=lift+hold;i++)approachLion.push({...stop,facing,lionPace:0,lionLook:tilt*easeInOut(Math.min(1,i/lift)),key:i===lift});
    lionEnd=landed+approachLion.length-1;
  }
  function busy(f,a,b){
    const within=k=>k.frame>a&&k.frame<=b;
    return !actorOnStage(f,a)||f.visibility?.some(k=>within(k)&&!k.visible)||f.clips?.some(c=>c.start<=b&&c.end>=a)||
      (scene.props||[]).some(prop=>[attachmentAt(prop,a),...prop.keys.filter(within)].some(k=>k&&f.id&&(k.actor===f.id||k.cyclist===f.id)));
  }
  if(ladder.keys.some(k=>k.frame>first&&k.frame<=landed)||busy(actor,first,landed)||(lion&&busy(lion,landed,lionEnd)))
    throw Error('Choose a clear interval for the climb and the lion’s approach.');
  return {poses,landed,approachLion};
}
function writeForestClimb(actor,lion,first,plan){
  const fields=['hipX','hipY','torsoA','headA','uaL','uaR','faL','faR','thL','thR','shL','shR','rollL','rollR','facing','climbing','key'];
  const movement=plan.poses.map(p=>Object.fromEntries(fields.filter(k=>p[k]!==undefined).map(k=>[k,p[k]])));
  applyWalk(actor,first,movement);
  if(lion){
    applyWalk(lion,plan.landed,plan.approachLion);
    const x=Math.sign(plan.approachLion.at(-1).hipX-plan.poses.at(-1).hipX);
    putFaceCue(actor,plan.landed,{look:{x:x*.7,y:.9,brow:'One raised'}});
  }
}
function forestDemoScene(){
  const scene=forestSetup(),[actor,lion]=scene.figures;
  const plan=planForestClimb(scene,actor,scene.props[0],lion,0);
  writeForestClimb(actor,lion,0,plan);
  scene.name='Up the Tree';
  while(lion.frames.length<8*scene.fps)lion.frames.push({...lion.frames.at(-1),key:false});
  return scene;
}
function refreshClimbControls(prop,key){
  const box=$('climbControls');box.hidden=playing||prop?.kind!=='ladder'||!key||curFig().look?.species==='lion';
  if(box.hidden)return;
  const select=$('climbLion'),lions=project.figures.filter(f=>f.look?.species==='lion');
  const signature=JSON.stringify(lions.map(f=>[project.figures.indexOf(f),f.name]));
  if(select.dataset.list!==signature){
    select.replaceChildren(...lions.map(f=>new Option(f.name,project.figures.indexOf(f))),new Option('Climb alone',''));
    select.dataset.list=signature;
  }
}
function placeForestClimb(){
  const actor=curFig(),ladder=currentProp(),lion=project.figures[$('climbLion').value],first=frameIndex;
  if(playing||ladder?.kind!=='ladder')return;
  let plan;
  try{plan=planForestClimb(project,actor,ladder,lion,first);}catch(e){return setStatus(e.message);}
  pushUndo();writeForestClimb(actor,lion,first,plan);
  gotoFrame(plan.landed);setStatus(actor.name+' reached the branch on frame '+(plan.landed+1));
}
