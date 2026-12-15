'use strict';

let propIndex = 0;
const propImages = new WeakMap();
const propNames = {armchair:'Armchair',boomMic:'Boom microphone',board:'Chalkboard',schooldesk:'School desk',chalk:'Chalk',phone:'Phone', cup:'Coffee cup', envelope:'Envelope',notebook:'Notebook',bike:'Bicycle',ladder:'Ladder',door:'Door',lamp:'Floor lamp',bench:'Two-seat bench',chair:'Chair',desk:'Desk',table:'Table',sofa:'Sofa',bed:'Bed'};
function stageOnlyProp(prop){return isFurniture(prop)||prop?.kind==='boomMic'||prop?.kind==='bike'||prop?.kind==='ladder'||prop?.kind==='door'||prop?.kind==='lamp';}
function behindFigures(prop){
  if(prop.kind==='boomMic' && prop.mount==='floor')return false;
  return stageOnlyProp(prop) && !(prop.kind==='schooldesk' && prop.foreground);
}
function splitArmchair(prop){return prop.kind==='armchair' && prop.profile==='lounge';}
let propDrag=null;
const propHitPixel=document.createElement('canvas');
propHitPixel.width=propHitPixel.height=1;
const propHitContext=propHitPixel.getContext('2d',{willReadFrequently:true});

function currentProp() { return project.props?.[propIndex]; }
function attachmentAt(prop, frame) {
  return prop.keys.findLast(key => key.frame <= frame);
}
function handRotation(pose,left){
  return left?pose.faL+(pose.wristL||0):pose.faR+(pose.wristR||0);
}
const cupHandle={gripX:24,gripY:-3};
function gripOnStage(key,gripX,gripY){
  if(key.support)key={...key,...supportedPosition(key,frameIndex,project)};
  const dx=(gripX-key.gripX)*key.size,dy=(gripY-key.gripY)*key.size;
  const angle=key.angle*DEG;
  return {x:key.x+dx*Math.cos(angle)-dy*Math.sin(angle),y:key.y+dx*Math.sin(angle)+dy*Math.cos(angle)};
}
function matchedArm(pose,look,hand,target){
  const side=hand==='left'?'L':'R',joints=computeJoints(pose,look),rig=rigFor(look);
  const shoulder=joints['sh'+side],elbow=joints['el'+side];
  const distance=Math.hypot(target.x-shoulder.x,target.y-shoulder.y);
  if(distance>rig.upperArm+rig.forearm+1e-7 || distance<Math.abs(rig.upperArm-rig.forearm)-1e-7)return null;
  // Pick the reachable solution closest to the current elbow.
  const solve=bend=>solveIK(shoulder.x,shoulder.y,rig.upperArm,rig.forearm,target.x,target.y,bend,true);
  const a=solve(-1),b=solve(1);
  const travel=s=>Math.hypot(s.mid.x-elbow.x,s.mid.y-elbow.y);
  const arm=travel(a)<=travel(b)?a:b;
  return {['ua'+side]:arm.a1,['fa'+side]:arm.a2};
}
function propTransform(key, frame,scene=project,preview=false,sample=null) {
  if(key.cyclist){
    const rider=scene.figures.find(f=>f.id===key.cyclist);
    if(rider){
      const pose=sample?.actors.get(rider)?.pose??poseAt(rider,frame);
      return {x:pose.hipX,y:pose.hipY,angle:key.angle,wheel:pose.bikeWheel,crank:pose.bikeCrank};
    }
  }
  if(key.hand==='stage' && key.support)return {...supportedPosition(key,frame,scene,preview),angle:key.angle};
  let x=key.x, y=key.y, angle=key.angle;
  if (key.hand !== 'stage') {
    const actor=scene.figures.find(f=>f.id===key.actor);
    if(actor){
      const pose=sample?.actors.get(actor)?.pose??poseAt(actor,frame), joints=computeJoints(pose,actor.look);
      const left=key.hand==='left', hand=left?joints.haL:joints.haR;
      x=hand.x; y=hand.y;
      if(!key.lockAngle)angle+=handRotation(pose,left);
    }
  }
  return {x,y,angle};
}
function loadPropImage(prop,refreshEditor=true) {
  let img=propImages.get(prop);
  if(!img){img=new Image();propImages.set(prop,img);if(refreshEditor)img.onload=renderAll;img.src=prop.image;}
  return img;
}
function paintProp(c,prop) {
  if(prop.kind==='boomMic' && prop.mount==='floor')return drawStudioMicStand(c);
  if(prop.kind==='table' && prop.profile==='round')return drawStudioTable(c);
  if(splitArmchair(prop))return drawStudioChair(c,false);
  if(prop.kind==='boomMic')return drawBoomMic(c);
  if(prop.kind==='chalk')return drawChalk(c);
  if(prop.kind==='ladder')return drawForestLadder(c);
  if(isFurniture(prop))return paintFurniture(c,prop.kind);
  function rect(x,y,w,h,r,color){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();}
  if(prop.kind==='png'){
    const img=loadPropImage(prop);
    if(img.naturalWidth){
      const factor=80/Math.max(img.naturalWidth,img.naturalHeight);
      const w=img.naturalWidth*factor,h=img.naturalHeight*factor;c.drawImage(img,-w/2,-h/2,w,h);
    }
  } else if(prop.kind==='coffeeSpill'){
    c.fillStyle='#773922';c.beginPath();c.ellipse(0,0,54,8,0,0,Math.PI*2);c.fill();
    c.fillStyle='#c97942';c.beginPath();c.ellipse(-10,-2,25,2,0,0,Math.PI*2);c.fill();
    for(const [x,y] of [[-61,5],[58,-4],[48,12]])rect(x,y,7,4,2,'#773922');
  } else if(prop.kind==='newspaper'){
    rect(-62,-48,124,96,3,'#fff6dc');
    rect(-1,-48,2,96,0,'#b8ae96');
    c.fillStyle='#293440';c.font='bold 13px Georgia';c.textAlign='center';c.fillText('THE DAILY',0,-28);
    for(const x of [-54,7])for(let y=-20;y<40;y+=6)rect(x,y,47,2,0,'#8c908c');
    rect(-54,-20,47,28,0,'#789a97');
  } else if(prop.kind==='notebook'){
    rect(-33,-42,66,84,6,'#272035');rect(-30,-39,60,78,4,'#fa9956');
    rect(-26,-39,4,78,1,'#ca5141');rect(-16,-23,37,19,2,'#fff4dc');
    for(const y of [-17,-11])rect(-11,y,26,2,1,'#955443');
    for(let x=-20;x<28;x+=10)rect(x,-46,5,12,2,'#272035');
    rect(-19,31,45,3,1,'#ffdb92');
  } else if(prop.kind==='phone'){
    rect(-15,-28,30,56,6,'#202e38');rect(-12,-23,24,44,3,'#57bbaa');
    rect(-6,-20,12,3,1,'#203a40');rect(-6,23,12,2,1,'#b7ccc8');
  } else if(prop.kind==='cup'){
    c.strokeStyle='#354958';c.lineWidth=5;c.beginPath();c.ellipse(17,-3,9,10,0,0,2*Math.PI);c.stroke();
    rect(-17,-19,34,38,6,'#c66048');rect(-16,-18,32,6,2,'#563c33');
  } else {
    rect(-25,-16,50,32,2,'#ebbc73');c.strokeStyle='#775c46';c.lineWidth=2;
    c.beginPath();c.moveTo(-24,-14);c.lineTo(0,2);c.lineTo(24,-14);c.stroke();
  }
}
function drawProp(c,prop,key,frame,scene=project,preview=false,sample=null,nearArm=false){
  const t=propTransform(key,frame,scene,preview,sample);
  c.save();c.translate(t.x,t.y);c.rotate(t.angle*DEG);c.scale(key.size,key.size);
  c.translate(-key.gripX,-key.gripY);if(prop.mirror)c.scale(-1,1);
  if(prop.kind==='coffeeSpill'&&key.stream){
    const cup=scene.props.find(p=>p.id===prop.cupId),heldKey=cup&&attachmentAt(cup,frame);
    if(heldKey?.hand==='left'){
      const grip=propTransform(heldKey,frame,scene,preview,sample);
      const lip=gripOnStage({...heldKey,...grip},-16,-18);
      c.save();c.scale(1/key.size,1/key.size);c.strokeStyle='#773922';c.lineWidth=5;
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(0,lip.y-t.y,lip.x-t.x,lip.y-t.y);c.stroke();c.restore();
    }
  }
  if(nearArm)drawStudioChair(c,true);
  else if(prop.kind==='bike'){c.scale(key.reverse?-1:1,1);drawBicycle(c,prop.paint,t.wheel??key.wheel??0,t.crank??key.crank??0);}
  else if(prop.kind==='board')drawChalkboard(c,boardLetters(prop,key,sample?.position??frame),key.boardText);
  else if(prop.kind==='door')drawEveningDoor(c,key,sample?.position??frame,scene);
  else if(prop.kind==='lamp')drawRoomLamp(c,key.lit!==false);
  else paintProp(c,prop);
  c.restore();
}
function drawProps(c,frame,preview=false,scene=project,furniture=false,sample=null) {
  for(const prop of scene.props||[]){
    const nearArm=!furniture && splitArmchair(prop);
    if((!nearArm && behindFigures(prop)!==furniture) || hiddenInsideRoom(prop,scene,frame))continue;
    const key=attachmentAt(prop,frame);if(!key)continue;
    const owner=key.hand!=='stage' && scene.figures.find(f=>f.id===key.actor);
    if(owner && !actorOnStage(owner,frame))continue;
    const moving=preview && propDrag?.prop===prop && propDrag.frame===frame;
    drawProp(c,prop,moving?propDrag.placement:key,frame,scene,preview,sample,nearArm);
  }
}
function stagePropAt(point,furniture=false,includeAttached=false){
  const props=project.props||[];
  for(let i=props.length-1;i>=0;i--){
    const prop=props[i],key=attachmentAt(prop,frameIndex);
    const nearArm=!furniture && splitArmchair(prop);
    if((!nearArm && behindFigures(prop)!==furniture) || hiddenInsideRoom(prop,project,frameIndex))continue;
    if(!key)continue;
    const owner=key.hand!=='stage' && project.figures.find(f=>f.id===key.actor);
    if(owner && !actorOnStage(owner,frameIndex))continue;
    // Sample the rendered artwork so transparent PNG margins and rotated grips
    // have the same hit area as the object on the stage.
    const c=propHitContext;c.resetTransform();c.clearRect(0,0,1,1);
    c.translate(.5-point.x,.5-point.y);drawProp(c,prop,key,frameIndex,project,false,null,nearArm);
    if(c.getImageData(0,0,1,1).data[3]<16)continue;
    return includeAttached || key.hand==='stage'?{prop,key,index:i}:null;
  }
  return null;
}
function beginPropDrag(e,point,hit=stagePropAt(point,false,true)||stagePropAt(point,true,true)){
    if(!hit || hit.key.hand!=='stage')return false;
    if(behindFigures(hit.prop) && actorOnStage(curFig(),frameIndex) &&
      nearestJoint(point,editorJoints(curFig(),frameIndex)))return false;
    const {prop,key,index}=hit;
    if(key.cyclist)return false;
    propIndex=index;fillPropPanel();
    const origin=propTransform(key,frameIndex);
    propDrag={prop,key,origin,point,frame:frameIndex,pointer:e.pointerId,clientX:e.clientX,clientY:e.clientY,
      moved:false,placement:{...key,...origin,frame:frameIndex}};
    if(prop.kind==='board')propDrag.placement.letters=boardLetters(prop,key,frameIndex);
    delete propDrag.placement.support;
    canvas.setPointerCapture(e.pointerId);
    return true;
}
function previewPropDrag(e){
  const d=propDrag;
  if(!d || e.pointerId!==d.pointer)return;
  if(playing || frameIndex!==d.frame || currentProp()!==d.prop || attachmentAt(d.prop,d.frame)!==d.key){
    endPropDrag(e,false);return;
  }
  if(!d.moved && !movedOnStage(e,d))return;
  const p=canvasPos(e);d.moved=true;
  d.placement.x=Math.round(d.origin.x+p.x-d.point.x);
  d.placement.y=Math.round(d.origin.y+p.y-d.point.y);
  $('propX').value=d.placement.x;$('propY').value=d.placement.y;
  drawScene(ctx,stageW,stageH,frameIndex,{handles:true});
}
function endPropDrag(e,commit){
  const d=propDrag;
  if(!d || e.pointerId!==d.pointer)return;
  propDrag=null;
  if(commit && d.moved && !playing && frameIndex===d.frame && currentProp()===d.prop &&
     attachmentAt(d.prop,d.frame)===d.key && (d.placement.x!==d.origin.x || d.placement.y!==d.origin.y)){
    pushUndo();putKey(d.prop,d.placement);setStatus(d.prop.name+' placed at frame '+(d.frame+1));
  }
  renderAll();
}
canvas.addEventListener('pointermove',previewPropDrag);
canvas.addEventListener('pointerup',e=>{
  if(propDrag?.pointer===e.pointerId){previewPropDrag(e);endPropDrag(e,true);}
});
canvas.addEventListener('pointercancel',e=>endPropDrag(e,false));
canvas.addEventListener('lostpointercapture',e=>endPropDrag(e,false));
function stageKey(frame,x,y){
  return {frame,hand:'stage',x,y,angle:0,size:1,gripX:0,gripY:0};
}
function changePropKeys(prop,keys,frame){
  const previous=prop.keys;prop.keys=keys;
  // A scene can author a pickup with a reach, a contact hold and a lift.
  // Shift just that arm while the changed bench placement affects the target.
  for(const pickup of keys){
    const reach=pickup.reach;
    if(!reach || pickup.frame<=frame || !['left','right'].includes(pickup.hand) ||
       !(0<=reach.start && reach.start<reach.contact && reach.contact<=pickup.frame && pickup.frame<=reach.lift && reach.lift<reach.end))continue;
    const actor=project.figures.find(f=>f.id===pickup.actor);
    if(!actor)continue;
    const side=pickup.hand==='left'?'L':'R',rig=rigFor(actor.look);
    const handAt=i=>computeJoints(held(actor.frames,i),actor.look)['ha'+side];
    const rest=handAt(reach.start),raised=handAt(reach.end);
    for(let i=Math.max(frame,reach.start);i<Math.min(reach.end,actor.frames.length);i++){
      const sample=Math.min(i,pickup.frame-1);
      const before=previous.findLast(k=>k.frame<=sample),after=attachmentAt(prop,sample);
      if(before?.hand!=='stage'||after?.hand!=='stage'||(before.x===after.x && before.y===after.y))continue;
      const weight=easeInOut(Math.max(0,Math.min(1,(i-reach.start)/(reach.contact-reach.start),(reach.end-i)/(reach.end-reach.lift))));
      if(!weight)continue;
      const pose=actor.frames[i],shoulder=computeJoints(pose,actor.look)['sh'+side];
      // An angular reach blends the change in the contact pose, leaving both ends intact.
      const anchor=i<reach.contact?rest:raised;
      const amount=reach.arc?1:weight;
      const aim=key=>solveIK(shoulder.x,shoulder.y,rig.upperArm,rig.forearm,
        anchor.x+(key.x-anchor.x)*amount,anchor.y+(key.y-anchor.y)*amount,reach.bend);
      const from=aim(before),to=aim(after);
      const delta=field=>reach.arc?((to[field]-from[field]+540)%360-180)*weight:to[field]-from[field];
      pose['ua'+side]+=delta('a1');pose['fa'+side]+=delta('a2');
      if(i>=pickup.frame)pose['wrist'+side]=(pose['wrist'+side]||0)-delta('a2');
    }
  }
}
function putKey(prop,key){
  const keys=prop.keys.filter(k=>k.frame!==key.frame).concat(key).sort((a,b)=>a.frame-b.frame);
  changePropKeys(prop,keys,key.frame);
}
function addProp(kind,name,image) {
  if(playing)stop();pushUndo();
  const prop={kind,name,keys:[stageKey(frameIndex,stageW/2,stageH/2)]};
  if(isFurniture(prop)){
    prop.id=crypto.randomUUID();
    let n=1;
    while(project.props?.some(p=>p.name===prop.name))prop.name=name+' '+(++n);
    prop.keys=[furnitureKey(kind)];
  }
  if(kind==='door'||kind==='lamp')prop.keys=[eveningPropKey(kind,frameIndex,stageW,stageH)];
  if(kind==='ladder')prop.keys=[forestLadderKey(frameIndex,stageW,stageH)];
  if(kind==='cup')Object.assign(prop.keys[0],cupHandle);
  if(kind==='bike'){
    prop.keys=[stageKey(frameIndex,stageW/2,Math.min(stageH-155,curPose().hipY))];
    prop.keys[0].size=rigFor(curFig().look).thigh/GEO.thigh;
  }
  if(image)prop.image=image;
  project.props??=[];project.props.push(prop);propIndex=project.props.length-1;renderAll();
}
// Bounds relative to the grip in stage coordinates. Use the visible PNG area
// so a transparent border doesn't leave an object floating above a surface.
const propFootprints=new WeakMap();
function propFootprint(prop,key){
  let bounds;
  if(prop.kind==='png'){
    const img=loadPropImage(prop);
    if(!img.naturalWidth)return null;
    bounds=propFootprints.get(img);
    if(!bounds){
      const tile=document.createElement('canvas'),factor=80/Math.max(img.naturalWidth,img.naturalHeight);
      tile.width=tile.height=160;
      const c=tile.getContext('2d'),w=img.naturalWidth*factor,h=img.naturalHeight*factor;
      c.imageSmoothingEnabled=false;
      c.drawImage(img,80-w,80-h,2*w,2*h);
      const pixels=c.getImageData(0,0,160,160).data;
      let l=160,r=0,t=160,b=0;
      for(let i=0;i<160*160;i++)if(pixels[i*4+3]){
        const x=i%160,y=Math.floor(i/160);
        l=Math.min(x,l);r=Math.max(x+1,r);t=Math.min(y,t);b=Math.max(y+1,b);
      }
      if(r<=l)return null;
      bounds=[l,r,t,b].map(v=>v/2-40);propFootprints.set(img,bounds);
    }
  }else bounds=prop.kind==='cup'?[-17,28.5,-19,19]:prop.kind==='phone'?[-15,15,-28,28]:
    prop.kind==='notebook'?[-33,33,-46,42]:prop.kind==='newspaper'?[-62,62,-48,48]:[-25,25,-16,16];
  const [l,r,t,b]=bounds,cos=Math.cos(key.angle*DEG)*key.size,sin=Math.sin(key.angle*DEG)*key.size;
  const xs=[],ys=[];
  for(const x of [l-key.gripX,r-key.gripX])for(const y of [t-key.gripY,b-key.gripY]){
    xs.push(x*cos-y*sin);ys.push(x*sin+y*cos);
  }
  return {left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...ys),bottom:Math.max(...ys)};
}

function placeOnSurface(){
  const prop=currentProp(),old=prop && attachmentAt(prop,frameIndex),surface=selectedSurface();
  if(playing || isFurniture(prop) || !surface || old?.hand!=='stage')return;
  const fields=['propSize','gripX','gripY'];
  if(fields.some(id=>!$(id).checkValidity() || !Number.isFinite($(id).valueAsNumber)))return setStatus('Enter a valid scale and grip.');
  const [size,gripX,gripY]=fields.map(id=>$(id).valueAsNumber);
  // Keep an already flat phone's slight tilt so a recorded pickup still matches.
  const flat=Math.abs(Math.cos(old.angle*DEG))<.15;
  const angle=prop.kind==='phone'?(flat?old.angle:90):0;
  const key={...old,frame:frameIndex,size,gripX,gripY,angle};
  const shape=propFootprint(prop,key);
  if(!shape)return setStatus('Wait for a visible prop image before placing it.');
  key.y=surface.y-shape.bottom;
  // Find the nearest gap to the preferred spot without stacking stage props.
  let gaps=[[surface.left,surface.right]];
  for(const other of project.props){
    if(stageOnlyProp(other) || other===prop)continue;
    const original=attachmentAt(other,frameIndex);
    if(original?.hand!=='stage')continue;
    const at={...original,...propTransform(original,frameIndex)};
    const box=propFootprint(other,at);
    if(!box || at.y+box.bottom<=key.y+shape.top || at.y+box.top>=surface.y)continue;
    const lo=at.x+box.left-3,hi=at.x+box.right+3;
    gaps=gaps.flatMap(([a,b])=>[[a,Math.min(b,lo)],[Math.max(a,hi),b]]).filter(([a,b])=>b>a);
  }
  const preferred=surface.x+(gripX*Math.cos(key.angle*DEG)-gripY*Math.sin(key.angle*DEG))*size;
  const spots=gaps.filter(([a,b])=>b-a>=shape.right-shape.left)
    .map(([a,b])=>Math.max(a-shape.left,Math.min(b-shape.right,preferred)));
  if(!spots.length)return setStatus('No room on the '+surface.name+'. Reduce Scale or move another prop.');
  key.x=spots.sort((a,b)=>Math.abs(a-preferred)-Math.abs(b-preferred))[0];
  delete key.support;
  if(surface.origin)key.support={id:surface.id,offset:(key.x-surface.origin.x)/surface.origin.size,bottom:shape.bottom};
  const hand=$('propTarget').value,locked=$('propLockAngle').checked;
  pushUndo();putKey(prop,key);renderAll();
  $('propTarget').value=hand;$('propLockAngle').checked=locked;showHandMatch();
  setStatus(prop.name+' placed on the '+surface.name+' at frame '+(frameIndex+1)+'.');
}
$('placeProp').onclick=placeOnSurface;

function fillPropPanel(){
  const props=project.props||[];
  propIndex=Math.max(0,Math.min(propIndex,props.length-1));
  const prop=currentProp(),selector=$('propSelect');
  if(!$('rideHint').hidden)cancelWalk();
  selector.replaceChildren(...props.map((p,i)=>new Option(p.name,i)));selector.value=propIndex;
  $('propSettings').disabled=!prop;
  const furniture=stageOnlyProp(prop);
  const grip=prop && attachmentAt(prop,frameIndex);
  refreshClimbControls(prop,grip);
  refreshEveningControls(prop,grip);
  $('boardControls').hidden=playing||prop?.kind!=='board'||!grip;
  if(!$('boardControls').hidden)refreshBoardText(prop,grip);
  $('rideControls').hidden=playing || prop?.kind!=='bike' || !grip;
  $('rideTo').disabled=!!grip?.cyclist;
  $('propApply').disabled=!!grip?.cyclist;
  $('drinkCup').hidden=playing || prop?.kind!=='cup' || !grip || grip.hand==='stage' ||
    grip.actor!==curFig().id || !actorOnStage(curFig(),frameIndex);
  refreshSurfaces(prop);seatControls(prop);
  $('propTarget').parentElement.hidden=furniture;
  $('propAngle').parentElement.hidden=furniture;
  $('gripX').closest('.row').hidden=furniture;
  $('propApply').textContent=furniture?'Set position':'Set attachment key';
  $('matchHand').hidden=true;
  $('pickUp').hidden=playing || furniture || !prop || attachmentAt(prop,frameIndex)?.hand!=='stage' || !actorOnStage(curFig(),frameIndex);
  $('propLockLabel').hidden=true;
  if(!prop)return;
  const key=attachmentAt(prop,frameIndex)||prop.keys[0], t=propTransform(key,frameIndex);
  $('propTarget').value=key.hand;
  $('propLockLabel').hidden=key.hand==='stage';
  $('propLockAngle').checked=key.hand!=='stage' && !!key.lockAngle;
  $('propX').value=Math.round(t.x);$('propY').value=Math.round(t.y);
  $('propAngle').value=key.hand==='stage' || key.lockAngle ? key.angle : Math.round(t.angle*1000)/1000;$('propSize').value=key.size;
  $('gripX').value=key.gripX;$('gripY').value=key.gripY;
}
function showHandMatch(){
  $('propLockLabel').hidden=$('propTarget').value==='stage';
  const key=currentProp() && attachmentAt(currentProp(),frameIndex);
  $('matchHand').hidden=playing || key?.hand!=='stage' || $('propTarget').value==='stage' || !actorOnStage(curFig(),frameIndex);
}
$('propTarget').onchange=showHandMatch;
$('matchHand').onclick=()=>{
  const prop=currentProp(),hand=$('propTarget').value,actor=curFig();
  const key=prop && attachmentAt(prop,frameIndex);
  if(playing || key?.hand!=='stage' || !['left','right'].includes(hand) || !actorOnStage(actor,frameIndex))return;
  const gx=$('gripX').valueAsNumber,gy=$('gripY').valueAsNumber;
  if(!Number.isFinite(gx)||!Number.isFinite(gy)||!$('gripX').checkValidity()||!$('gripY').checkValidity())return setStatus('Enter valid grip coordinates');
  const lockAngle=$('propLockAngle').checked;
  const arm=matchedArm(curPose(),actor.look,hand,gripOnStage(key,gx,gy));
  if(!arm)return setStatus('Grip outside arm reach. Move the actor or prop and try again.');
  pushUndo();
  const clip=actor.clips?.find(c=>c.start<=frameIndex && frameIndex<=c.end);
  if(clip && (!armFieldsFor(clip) || clip.scope===hand)){
    const edits=clip.frameEdits??={};Object.assign(edits[frameIndex-clip.start]??={},arm);
  }else Object.assign(editablePose(),arm,{key:true});
  renderAll();
  $('propLockAngle').checked=lockAngle;
  $('propTarget').value=hand;$('gripX').value=gx;$('gripY').value=gy;showHandMatch();
  setStatus('Hand matched. Choose Set attachment key to pick up '+prop.name+'.');
};
// Plan the complete movement before editing either the actor or the prop.
function pickupMotion(actor,hand,point){
  const start=held(actor.frames,frameIndex),rig=rigFor(actor.look);
  const side=hand==='left'?'L':'R',direction=hand==='left'?-1:1;
  const shoulder=computeJoints(start,actor.look)['sh'+side];
  const reach=rig.upperArm+rig.forearm;
  const vertical=point.y-shoulder.y;
  if(Math.abs(vertical)>=reach || vertical<=-.65*reach)return null;
  const space=Math.sqrt(reach*reach-vertical*vertical);
  const distance=(point.x-shoulder.x)*direction;
  const offset=Math.min(.39*reach,space*.9);
  // Seated actors reach with the arm only. Never generate a second walk.
  if(start.seatedOn && (distance<0 || distance>space))return null;
  const nearby=!!start.seatedOn || (distance>=.25*reach && distance<=Math.min(.65*reach,space));
  const x=nearby?start.hipX:start.hipX+point.x-shoulder.x-direction*offset;
  if(!Number.isFinite(x) || Math.abs(x-start.hipX)>stageW*4)return null;
  const poses=nearby?[{hipX:start.hipX,hipY:start.hipY,key:true}]:
    walkingPoses(start,actor.look,x,start.hipY,project.fps);
  const landing={...start,...poses.at(-1)};
  const contact=matchedArm(landing,actor.look,hand,point);
  if(!contact)return null;
  const frames=seconds=>Math.max(1,Math.round(seconds*project.fps));
  const reachFrames=frames(.5),pause=frames(.15),liftFrames=frames(.6);
  const touch=frameIndex+poses.length-1+reachFrames;
  const upper='ua'+side,lower='fa'+side;
  for(let i=1;i<=reachFrames+pause;i++){
    const t=easeInOut(Math.min(1,i/reachFrames));
    const pose={...poses.at(-1),key:i===reachFrames || i===reachFrames+pause};
    for(const field of [upper,lower]){
      const delta=((contact[field]-landing[field])%360+540)%360-180;
      pose[field]=landing[field]+t*delta;
    }
    poses.push(pose);
  }
  // Solve each point on a vertical lift so the hand and grip stay together.
  const height=Math.min(reach*.5,vertical+reach*.65);
  for(let i=1;i<=liftFrames;i++){
    const target={x:point.x,y:point.y-height*easeInOut(i/liftFrames)};
    const previous=poses.at(-1);
    const arm=matchedArm({...landing,...previous},actor.look,hand,target);
    if(!arm)return null;
    poses.push({...previous,...arm,key:i===liftFrames});
  }
  for(const pose of poses)pose.torsoA=start.torsoA;
  return {poses,touch,upper,lower};
}

$('pickUp').onclick=()=>{
  const actor=curFig(),prop=currentProp(),key=prop && attachmentAt(prop,frameIndex);
  if(playing || isFurniture(prop) || key?.hand!=='stage' || !actorOnStage(actor,frameIndex))return;
  const hand=$('propTarget').value==='left'?'left':'right';
  if(['gripX','gripY'].some(id=>!$(id).checkValidity() || !Number.isFinite($(id).valueAsNumber)))
    return setStatus('Enter valid grip coordinates');
  const gripX=$('gripX').valueAsNumber,gripY=$('gripY').valueAsNumber;
  const point=gripOnStage(key,gripX,gripY);
  const motion=pickupMotion(actor,hand,point);
  if(!motion)return setStatus(held(actor.frames,frameIndex).seatedOn?
    'Out of seated reach. Move the prop closer or stand up first.':'Place the prop within lifting reach of the actor’s shoulder.');
  const {poses,touch,upper,lower}=motion,end=frameIndex+poses.length-1;
  if(actor.clips?.some(c=>c.start<=end && c.end>=frameIndex && (!armFieldsFor(c) || c.scope===hand)))
    return setStatus('Pickup overlaps an action. Choose a free interval.');
  if(actor.visibility?.some(c=>c.frame>frameIndex && c.frame<=end && !c.visible))
    return setStatus('The actor exits before the lift finishes. Start earlier.');
  if(prop.keys.some(k=>k.frame>frameIndex && k.frame<=end))
    return setStatus('Pickup overlaps a prop key. Choose a free interval.');
  const occupied=k=>k?.hand===hand && k.actor===actor.id;
  if(project.props.some(p=>occupied(attachmentAt(p,frameIndex)) ||
    p.keys.some(k=>k.frame>frameIndex && k.frame<=end && occupied(k))))
    return setStatus('That hand is holding another prop. Choose the other hand or release it first.');

  pushUndo();
  actor.id??=crypto.randomUUID();
  const prior=held(actor.frames,end);
  const oldUpper=prior[upper],oldLower=prior[lower];
  const seated=held(actor.frames,frameIndex);
  if(seated.seatedOn)for(const p of poses)for(const f of ['thL','shL','thR','shR','seatedOn','seatDirection','benchDepth','benchThigh'])p[f]=seated[f];
  applyWalk(actor,frameIndex,poses);
  const contact=actor.frames[touch],raised=actor.frames[end];
  // Carry the hold through duplicate poses, stopping at the next arm edit.
  for(let i=end+1;i<actor.frames.length;i++){
    const pose=actor.frames[i];
    if(pose[upper]!==oldUpper || pose[lower]!==oldLower)break;
    pose[upper]=raised[upper];pose[lower]=raised[lower];
  }
  const pickup={frame:touch,actor:actor.id,hand,...point,gripX,gripY,size:key.size,angle:key.angle};
  if(prop.kind==='cup' || $('propLockAngle').checked)pickup.lockAngle=true;
  else pickup.angle-=handRotation(contact,hand==='left');
  putKey(prop,pickup);
  gotoFrame(end);
  setStatus(prop.name+' picked up on frame '+(touch+1)+' · lifted on frame '+(end+1));
};

function editProp(){
  const prop=currentProp();if(!prop)return;
  const ids=['propX','propY','propAngle','propSize','gripX','gripY'];
  if(ids.some(id=>!$(id).checkValidity() || $(id).value===''))return setStatus('Enter valid prop settings');
  const [x,y,angle,size,gripX,gripY]=ids.map(id=>+$(id).value);
  const hand=stageOnlyProp(prop)?'stage':$('propTarget').value;
  const key={frame:frameIndex,hand,x,y,angle,size,gripX,gripY};
  const current=attachmentAt(prop,frameIndex);
  if(prop.kind==='board' && current)Object.assign(key,{letters:boardLetters(prop,current,frameIndex),writing:!!current.writing,boardText:current.boardText});
  if(prop.kind==='board' && current?.writer && current.frame===frameIndex)Object.assign(key,{writer:current.writer,lead:current.lead});
  if(prop.kind==='lamp')key.lit=current?.lit!==false;
  if(prop.kind==='door' && current)key.open=doorOpenness(current,frameIndex);
  if(prop.kind==='bike'){
    const parked=attachmentAt(prop,frameIndex);
    Object.assign(key,{reverse:parked?.reverse,wheel:parked?.wheel,crank:parked?.crank,gripX:0,gripY:0});
  }
  pushUndo();
  if(hand!=='stage'){
    const actor=curFig();actor.id??=crypto.randomUUID();key.actor=actor.id;
    if($('propLockAngle').checked)key.lockAngle=true;
    else key.angle-=handRotation(poseAt(actor,frameIndex),hand==='left');
    const old=attachmentAt(prop,frameIndex);
    if(old?.frame===frameIndex && old.hand===hand && old.actor===actor.id && old.reach)key.reach=old.reach;
  }
  putKey(prop,key);renderAll();setStatus('Prop key set at frame '+(frameIndex+1));
}
function detachActorProps(actor){
  if(!actor.id)return;
  for(const prop of project.props||[])for(const key of prop.keys){
    if(key.cyclist===actor.id){Object.assign(key,propTransform(key,key.frame));delete key.cyclist;}
    if(key.actor===actor.id){Object.assign(key,propTransform(key,key.frame),{hand:'stage'});delete key.actor;delete key.lockAngle;}
  }
}
function drawPropTracks(length){
  for(const [i,prop] of (project.props||[]).entries()){
    const lane=makeTrack(prop.name);
    prop.keys.forEach((key,j)=>{
      const button=document.createElement('button');
      button.className='time-block prop-key';button.style.left=100*key.frame/length+'%';
      button.style.width=100*((prop.keys[j+1]?.frame??length)-key.frame)/length+'%';
      const owner=project.figures.find(f=>f.id===(key.cyclist||key.actor));
      button.textContent=key.cyclist?'Ride · '+(owner?.name||'Rider'):key.hand==='stage'?'Stage':(owner?.name||'Actor')+' · '+key.hand;
      button.title=prop.name+' · '+button.textContent+' · frame '+(key.frame+1);
      button.onclick=()=>{if(playing)stop();propIndex=i;if(owner){figIndex=project.figures.indexOf(owner);rebuildFigureSel();}gotoFrame(key.frame);};
      lane.append(button);
    });
  }
}
$('propAdd').onclick=()=>addProp($('propKind').value,propNames[$('propKind').value]);
$('climbBranch').onclick=placeForestClimb;
$('boardText').oninput=e=>boardDrafts.set(currentProp(),e.target.value);
$('writeBoard').onclick=writeOnBoard;
$('enterRoom').onclick=placeRoomEntrance;
$('switchLamp').onclick=toggleRoomLamp;
$('propSelect').onchange=e=>{propIndex=+e.target.value;fillPropPanel();};
$('propApply').onclick=editProp;
$('propDeleteKey').onclick=()=>{
  const prop=currentProp();if(!prop)return;
  if(!prop.keys.some(k=>k.frame===frameIndex))return setStatus('Select an attachment key on the timeline first');
  if(prop.keys.length===1)return setStatus('Use Remove prop to remove its final key');
  pushUndo();changePropKeys(prop,prop.keys.filter(k=>k.frame!==frameIndex),frameIndex);frameIndex=Math.min(frameIndex,sceneLength()-1);renderAll();
};
// Standing props use different origins (e.g. ladder feet, bicycle saddle, bench seat).
const propFloorOffset={ladder:0,door:0,lamp:0,bike:bicycle.axle+bicycle.radius,
  armchair:128,bench:138,chair:188,schooldesk:164,desk:208,table:208,sofa:183,bed:183};
function replacementProp(source,kind){
  const next={kind,name:propNames[kind],keys:[]};
  if(isFurniture(next)){
    next.id=crypto.randomUUID();
    let n=1;
    while(project.props.some(p=>p!==source && p.name===next.name))next.name=propNames[kind]+' '+(++n);
  }
  for(const old of source.keys){
    const at=propTransform(old,old.frame);
    const key={...stageKey(old.frame,at.x,at.y),size:old.size,angle:at.angle};
    if(kind==='cup')Object.assign(key,cupHandle);
    if(old.hand!=='stage' && !stageOnlyProp(next)){
      Object.assign(key,{hand:old.hand,actor:old.actor,angle:old.angle,lockAngle:old.lockAngle,reach:old.reach});
    }else if(old.support && !stageOnlyProp(next)){
      const bottom=propFootprint(next,key).bottom;
      key.support={...old.support,bottom};key.y+=old.support.bottom-bottom;
    }else if(Object.hasOwn(propFloorOffset,source.kind) && Object.hasOwn(propFloorOffset,kind)){
      const sourceFloor=source.kind==='table' && source.profile==='round'?133:propFloorOffset[source.kind];
      const offset=(sourceFloor-propFloorOffset[kind])*key.size;
      key.x-=offset*Math.sin(key.angle*DEG);key.y+=offset*Math.cos(key.angle*DEG);
    }
    next.keys.push(key);
  }
  return next;
}
function editSceneProp(prop,kind){
  const index=project.props?.indexOf(prop)??-1;
  if(index<0 || kind===prop.kind)return;
  if(playing)stop();
  const next=kind?replacementProp(prop,kind):null;
  pushUndo(true);
  if(isFurniture(prop))detachFurniture(prop);
  if(next)project.props[index]=next;
  else project.props.splice(index,1);
  propIndex=Math.max(0,Math.min(index,project.props.length-1));
  frameIndex=Math.min(frameIndex,sceneLength()-1);
  renderAll();setStatus(next?'Replaced '+prop.name+' with '+next.name:'Removed '+prop.name+' from the scene');
}
$('propDelete').onclick=()=>editSceneProp(currentProp());
function openStageProp(prop){
  const dialog=$('stageProp'),select=$('stagePropKind');
  $('stagePropHeading').textContent='Edit '+prop.name;
  select.replaceChildren(new Option('Choose a prop',''),...Array.from($('propKind').children,item=>item.cloneNode(true)));
  for(const option of select.options)if(option.value===prop.kind)option.disabled=true;
  select.value='';$('stagePropReplace').disabled=true;
  select.onchange=()=>{$('stagePropReplace').disabled=!select.value;};
  $('stagePropReplace').onclick=()=>{dialog.close();editSceneProp(prop,select.value);};
  $('stagePropRemove').onclick=()=>{dialog.close();editSceneProp(prop);};
  dialog.showModal();
}
$('stagePropCancel').onclick=()=>$('stageProp').close();
$('propImport').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
    if(file.type!=='image/png')throw Error('Choose a PNG image');
    const data=(await encodeFile(file)).data, img=new Image();img.src=data;await img.decode();
    addProp('png',file.name,data);
  }catch(err){setStatus(err.message);}finally{e.target.value='';}
};
