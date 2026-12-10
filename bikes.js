'use strict';

// Bicycle-local coordinates use the saddle as their origin. Both the drawing
// and the leg/arm solvers use these contact points.
const bicycle={rear:-62,front:119,axle:110,radius:55,barX:88,barY:-42,crankX:22,crankY:99,arm:31};
function pedalPoint(phase){
  return {x:bicycle.crankX+bicycle.arm*Math.cos(phase),y:bicycle.crankY+bicycle.arm*Math.sin(phase)};
}
function bikeOffset(x,y,key){
  x*=key.reverse?-key.size:key.size;y*=key.size;
  const a=key.angle*Math.PI/180;
  return {x:x*Math.cos(a)-y*Math.sin(a),y:x*Math.sin(a)+y*Math.cos(a)};
}
function drawBicycle(c,paint='#338783',wheel=0,crank=0){
  const b=bicycle,ink='#26333b';
  function line(points,color,width){
    c.beginPath();c.moveTo(...points[0]);
    for(const point of points.slice(1))c.lineTo(...point);
    c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  function circle(x,y,r,color,width){
    c.beginPath();c.arc(x,y,r,0,2*Math.PI);
    if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke();}else{c.fillStyle=color;c.fill();}
  }
  c.lineJoin='round';c.lineCap='round';
  for(const x of [b.rear,b.front]){
    c.fillStyle='rgba(39,47,46,.24)';c.beginPath();
    c.ellipse(x,b.axle+b.radius,18,2.2,0,0,2*Math.PI);c.fill();
    for(let i=0;i<10;i++){
      const a=wheel+i*Math.PI/5;
      line([[x,b.axle],[x+(b.radius-4)*Math.cos(a),b.axle+(b.radius-4)*Math.sin(a)]],'#78898b',1.8);
    }
    circle(x,b.axle,b.radius-4,ink,8);circle(x,b.axle,b.radius-9,'#ccd5c9',2);
    circle(x,b.axle,5,ink);const a=wheel+.4;
    circle(x+42*Math.cos(a),b.axle+42*Math.sin(a),3,'#efb95a');
  }
  const rear=[b.rear,b.axle],hub=[b.crankX,b.crankY],seat=[4,24],head=[81,15];
  const tubes=[rear,seat,head,hub,rear];
  line(tubes,ink,10);line(tubes,paint,6);line([seat,hub],ink,10);line([seat,hub],paint,6);
  line([[b.front,b.axle],head,[77,-29],[b.barX,b.barY]],ink,7);
  line([[b.barX-8,b.barY+1],[b.barX+7,b.barY-1]],'#353a3d',9);
  line([[0,0],seat],'#59666e',7);line([[-18,0],[12,0]],ink,10);
  circle(...hub,12,'#46545a');circle(...hub,6,'#dce3d9');
  for(const phase of [crank+Math.PI,crank]){
    const p=pedalPoint(phase);line([hub,[p.x,p.y]],'#506064',4);
    line([[p.x-8,p.y],[p.x+8,p.y]],ink,5);
  }
}

function fitBikeContacts(pose,look,geometry){
  const rig=rigFor(look),joints=computeJoints(pose,look),dir=geometry.reverse?-1:1;
  const bar=bikeOffset(bicycle.barX,bicycle.barY,geometry);
  for(const side of ['L','R']){
    const foot=pedalPoint(pose.bikeCrank+(side==='L'?Math.PI:0)),pedal=bikeOffset(foot.x,foot.y,geometry);
    const hip={x:pose.hipX+(side==='L'?-8:8),y:pose.hipY};
    for(const [root,offset,a,b,bend,upper,lower] of [
      [joints['sh'+side],bar,rig.upperArm,rig.forearm,-dir,'ua','fa'],
      [hip,pedal,rig.thigh,rig.shin,dir,'th','sh']]){
      const x=pose.hipX+offset.x,y=pose.hipY+offset.y,reach=Math.hypot(x-root.x,y-root.y);
      if(reach>a+b || reach<Math.abs(a-b))return false;
      const ik=solveIK(root.x,root.y,a,b,x,y,bend,true);
      pose[upper+side]=ik.a1;pose[lower+side]=ik.a2;
    }
  }
  return true;
}
function planBikeRide(actor,roadFrom,roadTo,size,style,steps,initial={}){
  const dx=roadTo.x-roadFrom.x,dy=roadTo.y-roadFrom.y,dir=Math.sign(dx);
  const angle=Math.atan(dy/dx)/DEG, reverse=dir<0,hard=style==='hard';
  const distance=Math.hypot(dx,dy),poses=[];
  const geometry={size,angle,reverse},floor=bikeOffset(0,bicycle.axle+bicycle.radius,geometry);
  for(let i=0;i<=steps;i++){
    const t=i/steps,progress=t*t*(3-2*t),travel=distance*progress;
    const wheel=(initial.wheel||0)+travel/(bicycle.radius*size);
    const crank=(initial.crank||0)+travel/((hard?29:62)*size);
    const lean=(hard?43+5*Math.sin(2*crank):11+1.5*Math.sin(2*crank));
    const hipX=roadFrom.x+dx*progress-floor.x,hipY=roadFrom.y+dy*progress-floor.y;
    const pose={hipX,hipY,torsoA:180-dir*lean-angle,headA:dir*(hard?5:6)+angle*.55,
      facing:reverse?'left':'right',onBicycle:true,bikeWheel:wheel,bikeCrank:crank,
      rollL:angle,rollR:angle,key:i===0||i===steps};
    if(!fitBikeContacts(pose,actor.look,geometry))return null;
    poses.push(pose);
  }
  return {poses,geometry};
}
function writeBikeRide(actor,bike,first,ride){
  const {poses,geometry}=ride,last=poses.at(-1),end=first+poses.length-1;
  actor.id??=crypto.randomUUID();applyWalk(actor,first,poses);
  const startKey={...stageKey(first,poses[0].hipX,poses[0].hipY),...geometry,cyclist:actor.id};
  const stopKey={...stageKey(end,last.hipX,last.hipY),...geometry,wheel:last.bikeWheel,crank:last.bikeCrank};
  bike.keys=bike.keys.filter(k=>k.frame!==first && k.frame!==end).concat(startKey,stopKey).sort((a,b)=>a.frame-b.frame);
}
function placeBicycleRide(target){
  const bike=currentProp(),actor=curFig(),first=frameIndex,key=bike&&attachmentAt(bike,first);
  if(bike?.kind!=='bike'||!key||key.cyclist||!actorOnStage(actor,first))return;
  const floor=bikeOffset(0,bicycle.axle+bicycle.radius,key);
  const from={x:key.x+floor.x,y:key.y+floor.y};
  if(Math.abs(target.x-from.x)<12)return setStatus('Choose a destination farther left or right along the road.');
  const hard=$('rideStyle').value==='hard',distance=Math.hypot(target.x-from.x,target.y-from.y);
  const steps=Math.max(3,Math.round(project.fps*distance/((hard?140:195)*key.size))),end=first+steps;
  const overlaps=k=>k.frame>first&&k.frame<=end;
  if(steps>1800 || actor.clips?.some(c=>c.start<=end&&c.end>=first) ||
      actor.visibility?.some(k=>overlaps(k)&&!k.visible) || bike.keys.some(overlaps) ||
      project.props.some(p=>[attachmentAt(p,first),...p.keys.filter(overlaps)].some(k=>k&&actor.id&&(k.cyclist===actor.id||k.actor===actor.id))) ||
      held(actor.frames,first).seatedOn)return setStatus('Choose a clear interval with a standing rider and both hands free.');
  const ride=planBikeRide(actor,from,target,key.size,hard?'hard':'relaxed',steps,key);
  if(!ride)return setStatus('The grips or pedals are out of reach. Use a gentler slope or adjust the bicycle scale.');
  pushUndo();writeBikeRide(actor,bike,first,ride);gotoFrame(end);setStatus(actor.name+' rode to frame '+(end+1));
}

function hillRideDemo(){
  const fps=24,steps=119,figures=[],props=[];
  for(const [name,style,color,x,travel] of [['Mina','relaxed','#237d80',320,810],['Jules','hard','#bf6839',50,640]]){
    const mina=name==='Mina';
    const look={style:'Cartoon',faceStyle:'Comic',body:'Classic',outfit:'Coat',hair:mina?'Long':'Tufts',hat:mina?'None':'Cap',
      head:mina?'Round':'Square',coat:color,trim:mina?'#e8bb77':'#f2c457',skin:mina?'#bc805a':'#e9aa7c'};
    const actor={id:'hill-'+name,name,color:'#282e37',look,frames:[standingPose()]};
    const bike={kind:'bike',name:name+'’s bicycle',paint:mina?'#357e87':'#c57743',keys:[]};
    const road=x=>({x,y:830-.34*x});
    writeBikeRide(actor,bike,0,planBikeRide(actor,road(x),road(x+travel),1,style,steps));
    putFaceCue(actor,0,{look:{x:.8,y:0,brow:'Automatic'},expression:expressionPreset('Happy')});
    if(!mina)putFaceCue(actor,Math.round(fps*1.8),{look:{x:.55,y:.5,brow:'Worried'},
      expression:{...expressionPreset('Nervous'),eyes:.55,open:.66,smile:-.8,tilt:7}});
    figures.push(actor);props.push(bike);
  }
  const camera=figures[0].frames.map((_,i)=>{
    const a=figures[0].frames[i],b=figures[1].frames[i];
    const zoom=Math.min(.9,518/(a.hipX-b.hipX+319));
    return {camX:(a.hipX+b.hipX)/2-244,camY:(a.hipY+b.hipY)/2-505,camZoom:zoom};
  });
  return {name:'The Hill Ride',stage:'9:16',fps,motionRate:30,bgColor:'#b5d9de',scenery:'hill-road',figures,props,camera,captions:[],shots:[{...firstShot(),name:'Uphill together'}]};
}
