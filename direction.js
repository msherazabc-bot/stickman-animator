'use strict';

// Facing affects the drawing only. Joint identities and hand attachments never swap.
function facingSign(pose){
  return pose.facing==='right'?1:pose.facing==='left'?-1:0;
}
$('facing').onchange=()=>{
  const next=$('facing').value;
  if(playing)stop();
  const actor=curFig(),before=held(actor.frames,frameIndex).facing||'front';
  if(before===next)return;
  pushUndo();editablePose();
  for(let i=frameIndex;i<actor.frames.length && (actor.frames[i].facing||'front')===before;i++)
    actor.frames[i].facing=next;
  renderAll();setStatus('Facing '+next+' from frame '+(frameIndex+1));
};

function drawProfile(c,head,pose,face,filled){
  const dir=facingSign(pose),ink=c.fillStyle;
  const s=face?.shape,look=face?.look||neutralFace;
  const height=(s?.eyes??1)*(1-(face?.closure||0))*(1-.94*(pose.sipping||0));
  c.save();c.translate(head.x,head.y);c.scale(dir,1);
  // The nose meets the head contour above the lip contact point.
  c.lineWidth=4;c.beginPath();c.moveTo(32,-9);c.lineTo(41,1);c.lineTo(32,4);
  if(filled){c.fillStyle='#ffdbb2';c.fill();c.fillStyle=ink;}
  c.stroke();
  const [a,b,arch]=s?[s.b10,s.b11,s.b12]:browShape(look.brow,-1);
  c.lineWidth=3;c.beginPath();c.moveTo(10,-5-b);c.quadraticCurveTo(17,-5-(a+b)/2-arch,24,-5-a);c.stroke();
  c.beginPath();
  if(height<.22){
    c.moveTo(11,-4);c.quadraticCurveTo(17,0,24,-4);c.stroke();
  }else{
    c.ellipse(18,-5,6.8,5.8*height,0,0,2*Math.PI);
    c.save();c.fillStyle='#fffaf0';c.fill();c.lineWidth=2;c.stroke();c.clip();
    const gaze=dir*(look.x+(face?.dx||0)),down=look.y+(face?.dy||0);
    c.fillStyle=ink;c.beginPath();c.arc(20+gaze*3,-5+down*3,3,0,2*Math.PI);c.fill();c.restore();
  }
  const open=pose.sipping ? .16 : (pose.mouthDriven||face?.speaking ? pose.mouth : pose.mouth||s?.open)||0;
  c.lineWidth=3.5;c.beginPath();
  if(open>.05){
    c.ellipse(27,11,5,2+open*6,0,0,2*Math.PI);c.fill();
  }else{
    const smile=s?.smile??.25;
    c.moveTo(17,11-smile*4);c.quadraticCurveTo(23,12+smile*6,32,10);c.stroke();
  }
  c.restore();
}

// The rim and grip use the same cup-local coordinates as paintProp.
// Follow the animated lips, including the expression tilt and nod.
function sipTarget(actor,pose,frame,key,angle){
  const head=computeJoints(pose,actor.look).headC,dir=facingSign(pose);
  const face=visibleFace(actor,frame),tilt=(face?.shape?.tilt||0)*DEG;
  const x=dir?dir*32:(pose.gaze||0)*13,y=dir?11:10+(pose.dip||0);
  const lipX=head.x+x*Math.cos(tilt)-y*Math.sin(tilt);
  const lipY=head.y+4*(face?.dip||0)+x*Math.sin(tilt)+y*Math.cos(tilt);
  const dx=(key.gripX+dir*15)*key.size,dy=(key.gripY+17)*key.size;
  const a=angle*DEG;
  return {x:lipX+dx*Math.cos(a)-dy*Math.sin(a),y:lipY+dx*Math.sin(a)+dy*Math.cos(a)};
}
$('drinkCup').onclick=()=>{
  const actor=curFig(),cup=currentProp(),first=frameIndex,key=cup && attachmentAt(cup,first);
  if(playing || cup?.kind!=='cup' || !key || key.hand==='stage' ||
    key.actor!==actor.id || !actorOnStage(actor,first))return;
  const side=key.hand==='left'?'L':'R',upper='ua'+side,lower='fa'+side,wrist='wrist'+side;
  const base=held(actor.frames,first),dir=facingSign(base);
  const frames=seconds=>Math.max(2,Math.round(seconds*project.fps));
  const raise=frames(.67),pause=frames(.83),duration=raise*2+pause,end=first+duration;
  const during=k=>k.frame>first && k.frame<=end;
  if(cup.keys.some(during) || actor.visibility?.some(k=>during(k)&&!k.visible) ||
    actor.clips?.some(c=>c.start<=end && c.end>=first && (!armFieldsFor(c)||c.scope===key.hand)))
    return setStatus('Choose a clear interval with the cup in hand.');
  const origin=propTransform(key,first),poses=[];
  const stableFields=[upper,lower,'hipX','hipY','torsoA','headA',wrist,'facing'];
  for(let i=first+1;i<=end;i++){
    const src=held(actor.frames,i);
    if(stableFields.some(f=>src[f]!==base[f]))
      return setStatus('Start Drink after the lift, in a still hold.');
  }
  let prior=base;
  for(let i=1;i<duration;i++){
    const frame=first+i,src=held(actor.frames,frame);
    const approach=easeInOut(Math.min(1,i/raise,(duration-i)/raise));
    const sip=i>=raise && i<=raise+pause?Math.sin(Math.PI*(i-raise)/pause)**2:0;
    const pose={...src,headA:base.headA+dir*(-5*approach+10*sip),sipping:sip,
      caption:frame<actor.frames.length?src.caption:'',key:i===raise || i===raise+Math.round(pause/2) || i===raise+pause};
    const angle=origin.angle*(1-approach)-(dir?dir*34:side==='R'?14:-14)*sip;
    const target=sipTarget(actor,pose,frame,key,angle);
    const grip={x:origin.x+(target.x-origin.x)*approach,
      y:origin.y+(target.y-origin.y)*approach+9*Math.sin(approach*Math.PI)};
    const arm=matchedArm({...pose,[upper]:prior[upper]},actor.look,key.hand,grip);
    if(!arm)return setStatus('The rim is out of reach. Check the cup scale and grip.');
    Object.assign(pose,arm);
    pose[wrist]=angle-pose[lower];
    poses.push(pose);prior=pose;
  }
  // Restore the exact original grip and wrist at the end, including a locked cup.
  const final=held(actor.frames,end);
  pushUndo();
  while(actor.frames.length<=first)actor.frames.push({...base,caption:'',key:false});
  poses.forEach((p,i)=>actor.frames[first+1+i]=p);
  actor.frames[end]={...final,key:true,caption:end<actor.frames.length?final.caption:''};
  putKey(cup,{...key,frame:first+1,angle:0,lockAngle:false});
  putKey(cup,{...key,frame:end});
  gotoFrame(end);
  setStatus('Sip on frame '+(first+raise+Math.round(pause/2)+1)+' · cup lowered on frame '+(end+1));
};
