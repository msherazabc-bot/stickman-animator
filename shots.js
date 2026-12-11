'use strict';

// Shots reframe the underlying animated scene camera. A cut changes framing
// instantly, while the scene clock and the existing camera motion keep running.
function shotAt(frame,scene=project) {
  return scene.shots?.findLast(shot=>shot.start<=frame);
}
// Presets frame an actor in stage coordinates. Keep the viewport inside the set
// when the actor enters at an edge or walks out of frame.
function frameSubject(pose,look,zoom,tracking,scene,lookRoom=0){
  const [width,height]=PRESETS[scene.stage] || PRESETS['9:16'];
  const joints=computeJoints(pose,look),rig=rigFor(look);
  const top=joints.headC.y-rig.headR;
  const middle=(top+pose.hipY+rig.thigh+rig.shin)/2;
  // Leave room above the hair for the title, including on shorter stages.
  const centerY=tracking ? Math.min(middle-height*.06/zoom,top+height*.35/zoom) :
    joints.headC.y+height*.17/zoom;
  function pan(point,size){
    const limit=Math.max(0,size*(1-1/zoom)/2);
    return Math.max(-limit,Math.min(limit,point-size/2));
  }
  return {x:pan(tracking?pose.hipX:joints.headC.x+lookRoom,width),y:pan(centerY,height)};
}

function clearCloseUpEdge(pan,actor,frame,zoom){
  const half=stageW/(2*zoom),center=stageW/2+pan.x;
  for(const other of project.figures){
    if(other===actor || !actorOnStage(other,frame))continue;
    const head=computeJoints(poseAt(other,frame),other.look).headC;
    if(Math.abs(head.y-stageH/2-pan.y)>stageH/(2*zoom)+45)continue;
    const distance=Math.abs(head.x-center);
    const margin=rigFor(other.look).headR+10;
    if(Math.abs(distance-half)>=margin)continue;
    // Shift only when the subject can stay in the middle half of the shot.
    const shift=distance-half-margin;
    const x=pan.x+Math.sign(head.x-center)*shift;
    if(Math.abs(shift)<=half*.5 && Math.abs(x)<=stageW/2-half)pan.x=x;
  }
}

// A push is a shot-local offset that fades to the destination framing.
// The scene camera and any later shots keep their own keyframes.
function pushOffset(shot,frame){
  if(shot?.smart?.length)return held(shot.smart,frame-shot.start);
  const move=shot?.push;
  if(!move)return {x:0,y:0,zoom:1};
  const elapsed=frame-shot.start+(move.elapsed||0);
  const weight=1-easeInOut(Math.min(1,elapsed/move.frames));
  return {x:move.x*weight,y:move.y*weight,zoom:1+(move.zoom-1)*weight};
}

function applyCameraPreset(button){
  if(playing)stop();
  const kind=button.dataset.cameraPreset,actor=curFig();
  if(kind!=='wide' && !actorOnStage(actor,frameIndex))return setStatus('Choose an actor on stage.');
  const shots=project.shots||[firstShot()];
  const next=shots.find(s=>s.start>frameIndex);
  const last=(next?.start??sceneLength())-1;
  const pushing=kind==='push',tracking=kind==='track';
  const target=pushing?Math.min(last,frameIndex+Math.round(project.fps)):frameIndex;
  if(pushing && target===frameIndex)return setStatus('Start the push earlier in the shot.');
  const from=cameraAt(frameIndex);
  if(pushing && from.camZoom>=2.5)return setStatus('Zoom out first to make room for a push in.');
  const base=sceneCameraAt(target);
  const shot={start:frameIndex,name:button.textContent};
  let zoom=1,pan={x:0,y:0};
  if(kind!=='wide'){
    const rig=rigFor(actor.look);
    const body=rig.headR*2+rig.neck+rig.torso+rig.thigh+rig.shin;
    zoom=tracking?Math.max(1.25,Math.min(1.6,stageH/(body+120))):
      Math.min(2.5,stageH/(rig.torso+rig.neck+rig.headR*3.5));
    if(pushing)zoom=Math.min(2.5,Math.max(zoom,from.camZoom*1.3));
    const exit=actor.visibility?.find(c=>c.frame>frameIndex && c.frame<=target && !c.visible);
    const pose=poseAt(actor,exit?exit.frame-1:target);
    pan=frameSubject(pose,actor.look,zoom,tracking,project);
    if(tracking)shot.follow={actor:actor.id,...pan,fitZoom:zoom};
    else clearCloseUpEdge(pan,actor,exit?exit.frame-1:target,zoom);
  }
  shot.panX=pan.x-base.camX;shot.panY=pan.y-base.camY;shot.zoom=zoom/base.camZoom;
  if(pushing){
    const start=sceneCameraAt(frameIndex);
    shot.push={frames:target-frameIndex,x:from.camX-start.camX-shot.panX,
      y:from.camY-start.camY-shot.panY,zoom:from.camZoom/(start.camZoom*shot.zoom)};
  }
  pushUndo();
  const existing=shots.find(s=>s.start===frameIndex);
  if(existing?.poster!==undefined)shot.poster=existing.poster;
  project.shots=shots.filter(s=>s!==existing).concat(shot).sort((a,b)=>a.start-b.start);
  if(project.frameFraming)delete project.frameFraming[frameIndex];
  $('cameraMode').value='shot';
  renderAll();
  setStatus(shot.name+' · frame '+(frameIndex+1)+(pushing?' to '+(target+1):''));
}
for(const button of document.querySelectorAll('[data-camera-preset]')){
  button.onclick=()=>applyCameraPreset(button);
}

function cameraAt(frame,scene=project) {
  const motion=sceneCameraAt(frame,scene), shot=shotAt(frame,scene);
  const shift=followShift(shot,frame,scene), adjustment=scene.frameFraming?.[frame];
  const push=pushOffset(shot,frame);
  return {camX:motion.camX+(shot?.panX||0)+shift.x+push.x+(adjustment?.x||0),
    camY:motion.camY+(shot?.panY||0)+shift.y+push.y+(adjustment?.y||0),
    camZoom:motion.camZoom*(shot?.zoom??1)*push.zoom*(adjustment?.zoom??1)};
}
function followShift(shot,frame,scene=project){
  const actor=shot?.follow && scene.figures.find(f=>f.id===shot.follow.actor);
  if(!actor)return {x:0,y:0};
  const exit=actor.visibility?.findLast(c=>c.frame<=frame);
  const sample=exit?.visible===false?Math.max(0,exit.frame-1):frame;
  const pose=poseAt(actor,sample);
  if(shot.follow.fitZoom){
    const pan=frameSubject(pose,actor.look,shot.follow.fitZoom,true,scene);
    return {x:pan.x-shot.follow.x,y:pan.y-shot.follow.y};
  }
  return {x:pose.hipX-shot.follow.x,y:pose.hipY-shot.follow.y};
}
function firstShot() {
  return {name:'Shot 1',start:0,panX:0,panY:0,zoom:1};
}
function splitShot(){
  if(playing)stop();
  if(frameIndex===0 || project.shots?.some(s=>s.start===frameIndex))
    return setStatus('Choose a frame inside the shot');
  pushUndo();
  project.shots??=[firstShot()];
  const current=shotAt(frameIndex);
  const next={...current,start:frameIndex,name:'Shot '+(project.shots.length+1)};
  delete next.podcastCut;
  if (current.cutaway) next.cutaway = {...current.cutaway,offset:(current.cutaway.offset||0)+frameIndex-current.start};
  if(current.smart)next.smart=current.smart.slice(Math.min(frameIndex-current.start,current.smart.length-1));
  if(current.push){
    const elapsed=frameIndex-current.start+(current.push.elapsed||0);
    if(elapsed<current.push.frames)next.push={...current.push,elapsed};
    else delete next.push;
  }
  project.shots.push(next);project.shots.sort((a,b)=>a.start-b.start);
  $('cameraMode').value='shot';renderAll();setStatus('Cut added at frame '+(frameIndex+1));
}
function editCamera(field,value){
  const scene=sceneCameraAt(frameIndex), shot=shotAt(frameIndex);
  const shift=followShift(shot,frameIndex), adjustment=project.frameFraming?.[frameIndex];
  const push=pushOffset(shot,frameIndex);
  if(field==='camZoom')value/=(adjustment?.zoom??1)*push.zoom;
  else value-=field==='camX'?shift.x+push.x+(adjustment?.x||0):shift.y+push.y+(adjustment?.y||0);
  if($('cameraMode').value==='shot'){
    project.shots??=[firstShot()];
    const current=shotAt(frameIndex);
    if(field==='camZoom')current.zoom=value/scene.camZoom;
    else if(field==='camX')current.panX=value-scene.camX;
    else current.panY=value-scene.camY;
  }else{
    const camera={...scene};
    if(field==='camZoom')camera.camZoom=value/(shot?.zoom??1);
    else camera[field]=value-(field==='camX'?(shot?.panX??0):(shot?.panY??0));
    project.camera[frameIndex]=camera;
  }
  markUnsaved();renderAll();
}
$('followActor').onchange=()=>{
  const index=$('followActor').value;
  if(playing)stop();
  pushUndo();project.shots??=[firstShot()];
  const shot=shotAt(frameIndex),shift=followShift(shot,frameIndex);
  shot.panX+=shift.x;shot.panY+=shift.y;delete shot.follow;
  if(index!==''){
    const actor=project.figures[Number(index)],pose=poseAt(actor,frameIndex);
    actor.id??=crypto.randomUUID();
    shot.follow={actor:actor.id,x:pose.hipX,y:pose.hipY};
    const initial=followShift(shot,frameIndex);
    shot.panX-=initial.x;shot.panY-=initial.y;
  }
  renderAll();
};
function moveShotCut(index,frame){
  const shots=project.shots;
  if(!shots || index<=0 || index>=shots.length)return;
  const last=(shots[index+1]?.start??sceneLength())-1;
  const start=Math.min(last,Math.max(shots[index-1].start+1,frame));
  if(start===shots[index].start)return;
  pushUndo();shots[index].start=start;gotoFrame(start);
}
function drawShotTrack(length){
  const lane=makeTrack('Shots'), shots=project.shots||[firstShot()];
  shots.forEach((shot,i)=>{
    const end=shots[i+1]?.start??length;
    const block=document.createElement('button');
    block.type='button';block.className='time-block shot-block';block.textContent=shot.name;
    block.style.left=100*shot.start/length+'%';block.style.width=100*(end-shot.start)/length+'%';
    block.title=shot.name+' · frames '+(shot.start+1)+'–'+end;
    block.onclick=()=>{if(playing)stop();$('cameraMode').value='shot';gotoFrame(shot.start);};
    lane.append(block);
    if(i===0)return;
    const grip=document.createElement('button');
    grip.type='button';grip.className='shot-cut';grip.style.left=block.style.left;
    grip.title='Move cut before '+shot.name+' · drag or use arrow keys';
    grip.setAttribute('aria-label',grip.title);
    grip.onkeydown=e=>{
      if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
      e.preventDefault();if(playing)stop();
      moveShotCut(i,shot.start+(e.key==='ArrowLeft'?-1:1));
      document.querySelectorAll('.shot-cut')[i-1]?.focus();
    };
    grip.onpointerdown=e=>{
      if(e.button!==0)return;
      if(playing){stop();document.querySelectorAll('.shot-cut')[i-1]?.focus();return;}
      const origin=e.clientX,width=lane.clientWidth;
      let proposed=shot.start;
      grip.setPointerCapture(e.pointerId);
      grip.onpointermove=ev=>{
        proposed=Math.max(shots[i-1].start+1,Math.min(end-1,shot.start+Math.round((ev.clientX-origin)*length/width)));
        grip.style.left=100*proposed/length+'%';grip.title='Cut at frame '+(proposed+1);
      };
      grip.onpointercancel=()=>{grip.onpointermove=null;grip.onpointerup=null;grip.style.left=block.style.left;};
      grip.onpointerup=()=>{grip.onpointermove=null;grip.onpointerup=null;moveShotCut(i,proposed);};
    };
    lane.append(grip);
  });
}
$('splitShot').onclick=splitShot;
$('removeCut').onclick=()=>{
  if(playing)stop();
  const shot=shotAt(frameIndex);if(!shot?.start)return;
  pushUndo();project.shots.splice(project.shots.indexOf(shot),1);renderAll();
};
