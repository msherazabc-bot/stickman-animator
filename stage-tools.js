'use strict';

function titlesAt(frame,scene=project){
  return (scene.titles||[]).filter(t=>t.start<=frame && frame<=t.end);
}
function titleBox(c,title,width,height){
  if(title.style==='banner'||title.style==='reaction')return comicTitleBox(c,title,width,height);
  c.font='700 '+title.size+'px system-ui, sans-serif';
  const w=Math.min(width-12,c.measureText(title.text).width),h=title.size*1.25;
  return {w,h,x:Math.max(6,Math.min(width-w-6,title.x*width)),y:Math.max(6,Math.min(height-h-6,title.y*height))};
}
function drawStageTitles(c,frame,width,height,scene=project,position=frame,behind=false){
  for(const title of titlesAt(frame,scene)){
    if((title.style==='reaction')!==behind)continue;
    c.save();
    const box=titleBox(c,title,width,height);
    if(title.style==='banner'||title.style==='reaction'){
      drawComicTitle(c,title,box,position,scene.fps);c.restore();continue;
    }
    c.textAlign='left';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=4;
    c.strokeStyle='rgba(0,0,0,.8)';c.fillStyle='white';
    c.strokeText(title.text,box.x,box.y+box.h/2,box.w);
    c.fillText(title.text,box.x,box.y+box.h/2,box.w);c.restore();
  }
}
function selectedTitle(){return project.titles?.find(t=>t.id===$('titleList').value);}
function showTitle(){
  const title=selectedTitle();
  $('titleText').value=title?.text||'';
  $('titleStyle').value=title?.style||'plain';
  $('titleFrom').value=(title?.start??frameIndex)+1;
  $('titleThrough').value=(title?.end??Math.max(frameIndex,Math.min(sceneLength()-1,frameIndex+project.fps-1)))+1;
  $('titleSize').value=title?.size??30;
  $('saveTitle').textContent=title?'Update title':'Add title';$('removeTitle').disabled=!title;
}
function titleList(id=''){
  const list=$('titleList');
  list.replaceChildren(new Option('New title',''),...(project.titles||[]).map(t=>new Option(t.text,t.id)));
  list.value=id;showTitle();
}
$('titleList').onchange=()=>{
  const title=selectedTitle();
  if(title){if(playing)stop();gotoFrame(title.start);}
  showTitle();
};
$('titleEditor').ontoggle=()=>{if($('titleEditor').open)showTitle();};
$('saveTitle').onclick=()=>{
  const text=$('titleText').value.trim(),start=$('titleFrom').valueAsNumber-1,end=$('titleThrough').valueAsNumber-1;
  const size=$('titleSize').valueAsNumber;
  if(!text || !Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||end<start||
     !Number.isFinite(size)||size<12||size>96)return setStatus('Enter title text, a size from 12 to 96 and a valid frame range within the short');
  if(playing)stop();pushUndo();
  let title=selectedTitle();
  if(!title){title={id:crypto.randomUUID(),x:.06,y:.08};(project.titles??=[]).push(title);}
  const style=$('titleStyle').value;
  if(style!=='plain'&&!title.style)title.centered=true;
  if(style==='plain'){delete title.style;delete title.centered;}
  else title.style=style;
  Object.assign(title,{text,start,end,size});titleList(title.id);gotoFrame(start);renderAll();
};
$('removeTitle').onclick=()=>{
  const title=selectedTitle();if(!title)return;
  if(playing)stop();pushUndo();project.titles=project.titles.filter(t=>t!==title);titleList();renderAll();
};
// Keep one foot planted while the other swings to its next contact.
function walkingPoses(start,look,x,y,fps,landing=null){
  const rig=rigFor(look),reach=rig.thigh+rig.shin;
  const dx=x-start.hipX,dy=y-start.hipY,distance=Math.hypot(dx,dy);
  const steps=Math.max(2,1+Math.ceil(distance/(reach*.36)));
  const duration=Math.max(steps*2,Math.round(steps*.375*fps));
  const joints=computeJoints(start,look);
  const target=landing?computeJoints({...landing,hipX:x,hipY:y},look):null;
  const direction=dx<0?-1:1;
  const lead=(joints.ftR.x-joints.ftL.x)*direction>=0?'R':'L';
  const stride=Math.min(1,distance/(reach*.3));
  const poses=[];
  for(let i=0;i<=duration;i++){
    const phase=i*steps/duration,step=Math.floor(phase),u=phase-step;
    // Depart and arrive at rest, with constant travel between steps.
    const advance=step===0?u*u/2:phase>steps-1?steps-1-(steps-phase)**2/2:phase-.5;
    const progress=advance/(steps-1);
    const contact=Math.round(Math.round(phase)*duration/steps);
    const pose={hipX:start.hipX+dx*progress,hipY:start.hipY+dy*progress,key:i===contact};
    const lift=Math.sin(Math.PI*u)**2*stride;
    const feet={};
    for(const side of ['L','R']){
      const moving=(side===lead)===(step%2===0);
      const from=Math.max(0,step-1)/(steps-1),to=Math.min(1,(step+1)/(steps-1));
      const travel=moving?from+(to-from)*u*u*(3-2*u):Math.min(1,step/(steps-1));
      const foot=joints['ft'+side],offset=side==='L'?-8:8;
      const goal=target?.['ft'+side];
      const fx=foot.x+(goal?goal.x-foot.x:dx)*travel;
      const fy=foot.y+(goal?goal.y-foot.y:dy)*travel-(moving?reach*.105*lift:0);
      const span=fx-pose.hipX-offset;
      // Lower the hips enough to reach the planted heel at full stride.
      pose.hipY=Math.max(pose.hipY,fy-Math.sqrt(Math.max(0,reach*reach-span*span)));
      feet[side]={x:fx,y:fy,offset};
    }
    const weight=easeInOut(Math.min(1,phase,steps-phase))*stride;
    pose.hipY+=weight*(3-2*lift);
    if(start.dynamicWalk)pose.twist=weight*Math.sin(phase*Math.PI);
    for(const side of ['L','R']){
      const foot=feet[side],thigh='th'+side,shin='sh'+side;
      const leg=solveIK(pose.hipX+foot.offset,legRoot(pose,side).y,rig.thigh,rig.shin,foot.x,foot.y,direction,true);
      pose[thigh]=leg.a1;pose[shin]=leg.a2;
      const swing=(dx*progress-(foot.x-joints['ft'+side].x))*125/reach;
      const arm='ua'+side,forearm='fa'+side;
      pose[arm]=start[arm]*(1-weight)+weight*(swing+foot.offset);
      // Follow the shoulder by a fraction of a step, relaxing near contact.
      const lag=(side===lead?1:-1)*direction*6*Math.sin(phase*Math.PI);
      pose[forearm]=start[forearm]*(1-weight)+weight*(swing+direction*(10+4*lift)+lag);
    }
    if(start.dynamicWalk){
      pose.wristL=10*pose.twist;pose.wristR=-pose.wristL;
    }
    if(illustrated(look)||start.dynamicWalk){
      // Counterbalance the support leg and let the trailing toe leave last.
      const sway=Math.sin(phase*Math.PI),drive=weight*(4+2*lift);
      pose.torsoA=start.torsoA-direction*drive+weight*1.6*sway;
      pose.headA=start.headA+direction*drive*.72-weight*2*sway;
      for(const side of ['L','R']){
        const swing=(side===lead)===(step%2===0);
        pose['roll'+side]=swing?direction*stride*Math.sin(Math.PI*u)*(32-54*u):0;
        pose['fa'+side]+=direction*weight*(8+5*lift);
      }
    }
    if(i===0 || i===duration){
      for(const field of ['thL','shL','thR','shR'])pose[field]=(i===duration && landing?landing:start)[field];
      pose.key=true;
    }
    poses.push(pose);
  }
  return poses;
}

function applyWalk(actor,start,poses,pickupFrame=null){
  const frames=actor.frames,end=start+poses.length-1;
  const landing=held(frames,end),last=poses.at(-1);
  const dx=last.hipX-landing.hipX,dy=last.hipY-landing.hipY;
  // A planned grip has an absolute contact point. Ordinary walks carry
  // subsequent movement forward relative to the new landing instead.
  for(let i=end+1;i<frames.length;i++){
    if(pickupFrame!==null){
      if(i>=pickupFrame)break;
      frames[i].hipX=last.hipX;frames[i].hipY=last.hipY;
    }else{
      frames[i].hipX+=dx;frames[i].hipY+=dy;
    }
  }
  while(frames.length<=end)frames.push({...frames.at(-1),caption:'',key:false});
  poses.forEach((pose,i)=>Object.assign(frames[start+i],pose));
}

function cancelWalk(){
  $('rideHint').hidden=true;$('rideTo').setAttribute('aria-pressed','false');
  $('walkTo').setAttribute('aria-pressed','false');
  $('walkTo').classList.remove('active');
  $('walkHint').hidden=true;
  canvas.style.removeProperty('cursor');
}
$('walkTo').onclick=()=>{
  if(!$('rideHint').hidden)cancelWalk();
  if(curPose().seatedOn)return setStatus('Select the seat in Props and choose Stand up before walking.');
  if(!$('walkHint').hidden){cancelWalk();return;}
  if(playing)stop();
  if(!layers.fig || !actorOnStage(curFig(),frameIndex))return setStatus('Choose a visible actor first.');
  $('walkTo').setAttribute('aria-pressed','true');
  $('walkTo').classList.add('active');
  $('walkHint').hidden=false;
  canvas.style.cursor='crosshair';
};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && (!$('walkHint').hidden||!$('rideHint').hidden)){e.preventDefault();cancelWalk();}
});
$('rideTo').onclick=()=>{
  const active=!$('rideHint').hidden;
  cancelWalk();
  if(active)return;
  if(!layers.fig || !actorOnStage(curFig(),frameIndex) || shotAt(frameIndex)?.cutaway)return setStatus('Choose a visible rider on the stage.');
  $('rideHint').hidden=false;$('rideTo').setAttribute('aria-pressed','true');canvas.style.cursor='crosshair';
};
canvas.addEventListener('pointerdown',e=>{
  if(!$('rideHint').hidden && e.button===0 && e.isPrimary){
    e.stopImmediatePropagation();cancelWalk();placeBicycleRide(canvasPos(e));return;
  }
  if($('walkHint').hidden || shotAt(frameIndex)?.cutaway || e.button!==0 || !e.isPrimary)return;
  e.stopImmediatePropagation();cancelWalk();
  const actor=curFig(),start=curPose(),point=canvasPos(e);
  const hit=stagePropAt(point),joints=computeJoints(start,actor.look);
  let pickupFrame=null;
  let x=point.x,y=point.y-Math.max(joints.ftL.y,joints.ftR.y)+start.hipY;
  const lion=actor.look?.species==='lion';
  if(lion)y=point.y-66;
  if(hit){
    const pickup=hit.prop.keys.find(k=>k.frame>frameIndex && k.hand!=='stage' && k.actor===actor.id);
    if(!pickup)return setStatus('Choose a floor point or a prop with a pickup for this actor.');
    pickupFrame=pickup.frame;
    const contact=poseAt(actor,pickupFrame);
    x=contact.hipX;y=contact.hipY;
  }
  if(Math.hypot(x-start.hipX,y-start.hipY)<1)return setStatus('Choose a destination farther away.');
  const poses=lion?lionWalk(start,x,y,project.fps):walkingPoses(start,actor.look,x,y,project.fps);
  const end=frameIndex+poses.length-1;
  const blocked=actor.clips?.some(c=>!armFieldsFor(c) && c.start<=end && c.end>=frameIndex);
  if(blocked)return setStatus('Walk overlaps a whole-body action. Choose a free interval.');
  if(project.props?.some(prop=>prop.keys.some(k=>k.hand!=='stage' && k.actor===actor.id && k.frame>frameIndex && k.frame<=end)))
    return setStatus('Start earlier so the walk finishes before pickup.');
  pushUndo();
  const first=frameIndex;
  applyWalk(actor,first,poses,pickupFrame);
  gotoFrame(end);
  setStatus(actor.name+' walked from frame '+(first+1)+' to '+(end+1));
},true);

let titleDrag=null;
function screenPoint(e){
  const rect=canvas.getBoundingClientRect();
  return {x:(e.clientX-rect.left)*stageW/rect.width,y:(e.clientY-rect.top)*stageH/rect.height};
}
canvas.addEventListener('pointerdown',e=>{
  if(playing||shotAt(frameIndex)?.cutaway||e.button!==0||!layers.fg||!$('titleEditor').open||!$('titleEditor').closest('.panel').open)return;
  const point=screenPoint(e);
  for(const title of titlesAt(frameIndex).reverse()){
    ctx.save();const b=titleBox(ctx,title,stageW,stageH);ctx.restore();
    if(point.x<b.x-4||point.x>b.x+b.w+4||point.y<b.y-4||point.y>b.y+b.h+4)continue;
    e.stopImmediatePropagation();canvas.setPointerCapture(e.pointerId);pushUndo();
    $('titleList').value=title.id;showTitle();titleDrag={title,dx:point.x-b.x,dy:point.y-b.y,w:b.w,h:b.h};break;
  }
},true);
canvas.addEventListener('pointermove',e=>{
  if(!titleDrag)return;
  const {title,dx,dy,w,h}=titleDrag,p=screenPoint(e);
  delete title.centered;
  title.x=Math.max(6,Math.min(stageW-w-6,p.x-dx))/stageW;
  title.y=Math.max(6,Math.min(stageH-h-6,p.y-dy))/stageH;
  drawScene(ctx,stageW,stageH,frameIndex,{handles:true});
});
function finishTitleDrag(){if(titleDrag){titleDrag=null;markUnsaved();renderAll();}}
canvas.addEventListener('pointerup',finishTitleDrag);
canvas.addEventListener('lostpointercapture',finishTitleDrag);

function panStage(enabled){
  $('stageWrap').classList.toggle('panning',enabled);
  $('panStage').setAttribute('aria-pressed',String(enabled));
  $('panStage').textContent=enabled?'Resume posing':'Pan view';
}
$('panStage').onclick=()=>panStage(!$('stageWrap').classList.contains('panning'));
// Touch scrolling is native. A mouse can also drag the magnified surface.
$('stageWrap').addEventListener('pointerdown',e=>{
  const wrap=e.currentTarget;
  if(!wrap.classList.contains('panning') || e.pointerType==='touch' || e.button!==0)return;
  const x=e.clientX+wrap.scrollLeft,y=e.clientY+wrap.scrollTop;
  wrap.setPointerCapture(e.pointerId);
  wrap.onpointermove=event=>{
    if(event.pointerId!==e.pointerId)return;
    wrap.scrollLeft=x-event.clientX;
    wrap.scrollTop=y-event.clientY;
  };
  wrap.onlostpointercapture=()=>{wrap.onpointermove=null;};
});
$('stagePlay').onclick=()=>$('playBtn').click();
$('stagePrev').onclick=()=>stepTo(frameIndex-1);
$('stageNext').onclick=()=>stepTo(frameIndex+1);
$('stageSeek').oninput=e=>stepTo(e.target.valueAsNumber-1);
$('stageView').onchange=()=>{
  $('panStage').hidden=$('stageView').value==='1';
  if($('panStage').hidden)panStage(false);
  const wrap=$('stageWrap'),x=(wrap.scrollLeft+wrap.clientWidth/2)/wrap.scrollWidth;
  const y=(wrap.scrollTop+wrap.clientHeight/2)/wrap.scrollHeight;
  wrap.style.setProperty('--view-scale',$('stageView').value);
  wrap.scrollLeft=x*wrap.scrollWidth-wrap.clientWidth/2;
  wrap.scrollTop=y*wrap.scrollHeight-wrap.clientHeight/2;
};
function resetStageTools(){
  $('stageView').value='1';$('stageView').onchange();
  titleDrag=null;titleList();
}
function refreshStageTools(){
  const current=shotAt(frameIndex);
  $('fixSpacing').hidden=true;
  $('smartFrame').textContent=current?.smart?'Reframe shot':'Smart frame';
  const follow=current?.follow;
  const idx=follow?project.figures.findIndex(f=>f.id===follow.actor):-1;
  $('followActor').value=idx<0?'':String(idx);
}
function refreshFollowActors(){
  for(const actor of project.figures)actor.id??=crypto.randomUUID();
  $('followActor').replaceChildren(new Option('Off',''),...project.figures.map((f,i)=>new Option(f.name,i)));
}

let sceneClipboard=null;
$('copyScope').onchange=()=>{
  const label=$('copyScope').value==='scene'?'scene frame':'pose';
  $('copyFrameBtn').textContent='Copy '+label;$('pasteFrameBtn').textContent='Paste '+label;
};
function copyAtPlayhead(){
  if(playing)stop();
  if($('copyScope').value==='pose'){
    clipboard=structuredClone(curPose());return setStatus('Pose copied');
  }
  sceneClipboard={camera:cameraAt(frameIndex),actors:project.figures.map(actor=>({
    id:actor.id,pose:structuredClone(poseAt(actor,frameIndex)),visible:actorOnStage(actor,frameIndex)
  }))};
  setStatus('Scene frame copied');
}
function setFrameVisibility(actor,visible){
  if(actorOnStage(actor,frameIndex)===visible)return;
  const next=actorOnStage(actor,frameIndex+1),restoreNext=frameIndex+1<sceneLength();
  const cues=(actor.visibility||[]).filter(c=>c.frame!==frameIndex);
  cues.push({frame:frameIndex,visible});
  if(restoreNext&&!cues.some(c=>c.frame===frameIndex+1))cues.push({frame:frameIndex+1,visible:next});
  actor.visibility=cues.sort((a,b)=>a.frame-b.frame);
}
function pasteActorPose(actor,pose,singleFrame){
  const frames=actor.frames,original=held(frames,frameIndex);
  const protectNext=singleFrame && frameIndex>=frames.length-1 && frameIndex+1<sceneLength();
  while(frames.length<=frameIndex)frames.push({...original,key:false});
  if(protectNext)frames.push({...original,key:false});
  const clip=actor.clips?.find(c=>c.start<=frameIndex && frameIndex<=c.end);
  const base=frames[frameIndex];
  const values={...pose};
  if(singleFrame)values.key=true;
  if(clip){
    const fields=armFieldsFor(clip)||['hipX','hipY',...motionFields,'wristL','wristR'];
    const overrides={};
    for(const key of fields){
      overrides[key]=pose[key]??0;
      // The clip's first underlying hip also anchors all subsequent frames.
      values[key]=base[key];
    }
    (clip.frameEdits??={})[frameIndex-clip.start]=overrides;
  }
  frames[frameIndex]=values;
}
function pasteAtPlayhead(){
  if(playing)stop();
  if($('copyScope').value==='pose'){
    if(!clipboard)return setStatus('Copy a pose first');
    pushUndo();pasteActorPose(curFig(),clipboard,false);
  }else{
    const actors=new Map(project.figures.map(actor=>[actor.id,actor]));
    if(!sceneClipboard || sceneClipboard.actors.length!==actors.size || !sceneClipboard.actors.every(a=>actors.has(a.id)))
      return setStatus('Copy a scene frame from this project first');
    pushUndo();
    for(const {id,pose,visible} of sceneClipboard.actors){
      const actor=actors.get(id);
      pasteActorPose(actor,pose,true);setFrameVisibility(actor,visible);
    }
    const offsets=project.frameFraming??={};delete offsets[frameIndex];
    const base=cameraAt(frameIndex),target=sceneClipboard.camera;
    offsets[frameIndex]={x:target.camX-base.camX,y:target.camY-base.camY,zoom:target.camZoom/base.camZoom};
  }
  renderAll();setStatus('Pasted at frame '+(frameIndex+1));
}
