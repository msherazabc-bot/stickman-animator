'use strict';

// Timed actions overlay the actor's original poses. Moving a block reveals the
// original animation and keeps the actor's mouth and captions on their own time.
let selectedBlock = null;
const armFields={left:['uaL','faL','wristL'],right:['uaR','faR','wristR']};
function armFieldsFor(clip){
  return Object.hasOwn(armFields,clip.scope)?armFields[clip.scope]:null;
}
function actionSample(clip,offset){
  if(clip.carryWalk)
    return clip.end===clip.start?clip.frames.length-1:Math.round(offset*(clip.frames.length-1)/(clip.end-clip.start));
  if(clip.repeat)return offset%clip.frames.length;
  return Math.floor(offset*clip.frames.length/(clip.end-clip.start+1));
}
function actionPose(figure,base,clip,offset) {
  const sample = actionSample(clip,offset);
  const motion = clip.frames[sample], first = clip.frames[0];
  const direction = clip.mirror ? -1 : 1;
  const edits=clip.edits?.[clip.repeat?offset:sample],fields=armFieldsFor(clip);
  if(fields){
    const pose={...base};
    for(const field of fields){
      if(Number.isFinite(motion[field]))pose[field]=motion[field]*direction;
      if(Number.isFinite(edits?.[field]))pose[field]=edits[field];
    }
    return pose;
  }
  const anchor = trackBase(figure,clip.start);
  let dx=motion.hipX-first.hipX, dy=motion.hipY-first.hipY;
  if(clip.repeat){
    const cycle=Math.floor(offset/clip.frames.length),last=clip.frames.at(-1);
    dx+=cycle*(clip.cycleTravel?.x ?? (last.hipX-first.hipX));
    dy+=cycle*(clip.cycleTravel?.y ?? (last.hipY-first.hipY));
  }
  const pose = {...base, hipX:anchor.hipX + direction*dx, hipY:anchor.hipY + dy};
  for (const field of motionFields) pose[field] = motion[field]*direction;
  if(clip.dynamics)for(const field of ['twist','wristL','wristR','rollL','rollR']){
    if(Number.isFinite(motion[field]))pose[field]=motion[field]*direction;
  }
  return Object.assign(pose,edits);
}
function edgeWeight(clip,offset){
  const span=clip.end-clip.start;
  const ramp=Math.min(3,Math.floor(span/2));
  if(!clip.blendEdges || ramp===0)return 1;
  return easeInOut(Math.min(1,offset/ramp,(span-offset)/ramp));
}
function poseAt(figure,index){
  const pose=actionPoseAt(figure,index);
  const acted=figure.face?.length?pointOverlay(figure,pose,index):pose;
  return constrainPose(figure,acted);
}
// A destination walk carries later poses along. Derive travel from the
// blocks so dragging or deleting a walk also moves or removes its landing.
function trackBase(figure,index){
  const base=held(figure.frames,index);
  let dx=0,dy=0;
  for(const clip of figure.clips||[]){
    if(!clip.carryWalk || clip.end>=index || armFieldsFor(clip) || clip.blendEdges)continue;
    const first=clip.frames[0],last=clip.frames.at(-1);
    const departure=held(figure.frames,clip.start),arrival=held(figure.frames,clip.end);
    dx+=departure.hipX-arrival.hipX+(last.hipX-first.hipX)*(clip.mirror?-1:1);
    dy+=departure.hipY-arrival.hipY+last.hipY-first.hipY;
  }
  return dx||dy?{...base,hipX:base.hipX+dx,hipY:base.hipY+dy}:base;
}
function actionPoseAt(figure,index){
  const base=trackBase(figure,index);
  const clip=figure.clips?.find(c=>c.start<=index && index<=c.end);
  if(!clip)return base;
  const offset=index-clip.start,pose=actionPose(figure,base,clip,offset);
  const weight=edgeWeight(clip,offset),overrides=clip.frameEdits?.[offset];
  if(weight===1 && !overrides)return pose;
  const fields=armFieldsFor(clip)||['hipX','hipY',...motionFields,'wristL','wristR'];
  for(const field of fields){
    if(Number.isFinite(overrides?.[field])){pose[field]=overrides[field];continue;}
    if(weight===0){
      if(field in base)pose[field]=base[field];else delete pose[field];
    }else if(weight<1 && Number.isFinite(pose[field])){
      const start=base[field]??0;
      let delta=pose[field]-start;
      if(field!=='hipX' && field!=='hipY' && Math.abs(delta)>180)delta=((delta%360+540)%360)-180;
      pose[field]=start+delta*weight;
    }
  }
  return pose;
}
function storeJointEdit(pose) {
  const clip = curFig().clips?.find(c => c.start <= frameIndex && frameIndex <= c.end);
  if (!clip) {
    const actor=curFig(),base=held(actor.frames,frameIndex),display=trackBase(actor,frameIndex);
    if(display!==base){
      for(const key of motionFields)base[key]=pose[key];
      base.hipX+=pose.hipX-display.hipX;
      base.hipY+=pose.hipY-display.hipY;
    }
    return;
  }
  const offset=frameIndex-clip.start;
  const i=clip.repeat?offset:actionSample(clip,offset);
  const fields=armFieldsFor(clip);
  if(fields || clip.blendEdges || clip.frameEdits?.[offset]){
    // Unmasked joint handles still edit this scene frame. Preserve existing
    // clip edits for when the block is switched back to Whole body.
    const base=editablePose(),before=poseAt(curFig(),frameIndex);
    for(const key of ['hipX','hipY',...motionFields]){
      if(pose[key]===before[key])continue;
      if(!fields || fields.includes(key)){
        if(clip.blendEdges || clip.frameEdits?.[offset]){
          // An explicit handle adjustment is the final pose on this frame.
          clip.frameEdits??={};(clip.frameEdits[offset]??={})[key]=pose[key];
        }else{
          clip.edits??={};(clip.edits[i]??={})[key]=pose[key];
        }
      }else if(key==='hipX'||key==='hipY')base[key]=pose[key]-(before[key]-base[key]);
      else base[key]=pose[key];
    }
    return;
  }
  clip.edits ??= {};
  clip.edits[i] = Object.fromEntries(['hipX','hipY',...motionFields].map(k=>[k,pose[k]]));
}
function conflicts(items, block, start, end) {
  return items.some(other => other !== block && start <= other.end && end >= other.start);
}
function placeAction(figure, start) {
  if (playing) stop();
  const action = selectedAction();
  if (!action) return;
  const end = start + actionLength()-1;
  const items = figure.clips ??= [];
  if (conflicts(items,null,start,end)) return setStatus('Choose a gap on this character’s track');
  pushUndo();
  if($('actions').value.startsWith('browser/') && !project.actions.some(a=>a.name===action.name && JSON.stringify(a)===JSON.stringify(action))){
    project.actions.push(structuredClone(action));
    refreshActions($('actions').value);
  }
  selectedBlock = {name:action.name,start,end,frames:action.frames.map(p=>({...p})),mirror:$('mirror').checked};
  if($('repeatMotion').checked){
    selectedBlock.repeat=true;
    if(action.cycleTravel)selectedBlock.cycleTravel={...action.cycleTravel};
  }
  items.push(selectedBlock);
  figIndex=project.figures.indexOf(figure);rebuildFigureSel();gotoFrame(start);
  setStatus('Placed '+action.name);
}
function selectBlock(item, figure) {
  selectedBlock = item;
  if (figure) {figIndex=project.figures.indexOf(figure);rebuildFigureSel();}
  else if(project.captions.includes(item)) {$('phrase').selectedIndex=project.captions.indexOf(item);showPhrase();}
  gotoFrame(item.start);
}
function makeTrack(label) {
  const row=document.createElement('div');row.className='track-row';
  const name=document.createElement('span');name.textContent=label;name.title=label;
  const lane=document.createElement('div');lane.className='track-lane';
  row.append(name,lane);$('trackRows').append(row);return lane;
}
function drawTracks() {
  const len=sceneLength();
  const motionSelected=curFig().clips?.includes(selectedBlock);
  $('actionScopeLabel').hidden=!motionSelected;
  $('blendEdgesLabel').hidden=!motionSelected;
  if(motionSelected){
    $('actionScope').value=armFieldsFor(selectedBlock)?selectedBlock.scope:'whole';
    $('blendEdges').checked=!!selectedBlock.blendEdges;
  }
  $('trackRows').replaceChildren();
  if(project.markers?.length){
    const lane=makeTrack('Markers');
    for(const marker of project.markers){
      const button=document.createElement('button');
      button.className='scene-marker';button.title=marker.name+' · '+(marker.frame+1);
      button.setAttribute('aria-label',button.title);
      button.style.left=100*marker.frame/len+'%';
      button.onclick=()=>{if(playing)stop();gotoFrame(marker.frame);};
      lane.append(button);
    }
  }
  function addLane(label,items,figure,effects=false,dialogue=false) {
    const lane=makeTrack(label);
    const toFrame=x=>Math.max(0,Math.min(len-1,Math.floor((x-lane.getBoundingClientRect().left)/lane.clientWidth*len)));
    lane.onclick=e=>{if(e.target===lane){if(playing)stop();gotoFrame(toFrame(e.clientX));}};
    if(figure && !dialogue) {
      lane.ondragover=e=>{if(e.dataTransfer.types.includes('application/x-stickman-action'))e.preventDefault();};
      lane.ondrop=e=>{e.preventDefault();if(e.dataTransfer.getData('application/x-stickman-action')==='selected')placeAction(figure,toFrame(e.clientX));};
    }
    if(effects){
      lane.ondragover=e=>{if(e.dataTransfer.types.includes('application/x-stickman-effect'))e.preventDefault();};
      lane.ondrop=e=>{e.preventDefault();if(e.dataTransfer.getData('application/x-stickman-effect'))placeEffect(toFrame(e.clientX));};
    }
    for (const item of items) {
      const b=document.createElement('button');
      b.type='button';b.className='time-block '+(dialogue?'dialogue':effects?'effect':figure?'motion':'cue');
      b.classList.toggle('selected',item===selectedBlock);
      const name=(item.name||item.text)+(figure && !dialogue && item.repeat?' ↻':'');
      b.title=name+' · frames '+(item.start+1)+'–'+(item.end+1);
      b.setAttribute('aria-label',b.title);
      const left=document.createElement('i'),right=document.createElement('i'),text=document.createElement('span');
      left.dataset.edge='start';right.dataset.edge='end';text.textContent=name;
      b.append(left,text,right);lane.append(b);
      function position(a,z){b.style.left=(100*a/len)+'%';b.style.width=(100*(z-a+1)/len)+'%';}
      position(item.start,item.end);
      b.onpointerdown=e=>{
        if(e.button!==0)return;
        if(playing){playing=false;cancelAnimationFrame(raf);stopAudio();$('playBtn').textContent='▶ Play';}
        const x=e.clientX, edge=e.target.dataset.edge;
        const originalStart=item.start,originalEnd=item.end;
        let start=originalStart,end=originalEnd,moved=false;
        b.setPointerCapture(e.pointerId);
        b.onpointermove=ev=>{
          if(Math.abs(ev.clientX-x)<3 && !moved)return;
          moved=true;
          const delta=Math.round((ev.clientX-x)*len/lane.clientWidth);
          if(edge==='start')start=Math.max(0,Math.min(end,originalStart+delta));
          else if(edge==='end')end=Math.max(start,Math.min(len-1,originalEnd+delta));
          else {start=Math.max(0,Math.min(len-1-(originalEnd-originalStart),originalStart+delta));end=start+originalEnd-originalStart;}
          if((effects||dialogue) && edge==='start')start=Math.max(start,originalStart-Math.floor(item.offset*project.fps+1e-7));
          if((effects||dialogue) && edge==='end'){
            const available=(getEffectBuffer(item.source)?.duration??0)-item.offset;
            end=Math.min(end,start+Math.max(1,Math.ceil(available*project.fps))-1);
          }
          position(start,end);
        };
        b.onpointercancel=()=>{position(originalStart,originalEnd);b.onpointermove=null;b.onpointerup=null;};
        b.onpointerup=()=>{
          b.onpointermove=null;b.onpointerup=null;
          if(moved && conflicts(items,item,start,end)){position(originalStart,originalEnd);setStatus('That range overlaps another block');return;}
          if(start!==originalStart || end!==originalEnd){pushUndo();if((effects||dialogue) && edge==='start')item.offset=Math.max(0,item.offset+(start-originalStart)/project.fps);Object.assign(item,{start,end});}
          if(dialogue && (start!==originalStart || end!==originalEnd))syncPodcastDialogue(project);
          selectBlock(item,figure);
          if(!moved && (!figure||dialogue))play(item,false);
        };
      };
      if(dialogue)b.onkeydown=e=>{
        if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
        e.preventDefault();
        const delta=e.key==='ArrowRight'?1:-1,start=item.start+delta,end=item.end+delta;
        if(start<0 || conflicts(items,item,start,end))return;
        if(playing)stop();pushUndo();Object.assign(item,{start,end});syncPodcastDialogue(project);selectBlock(item,figure);
        document.querySelector('.dialogue.selected')?.focus();
      };
      b.onclick=e=>{if(e.detail===0){selectBlock(item,figure);if(!figure||dialogue)play(item,false);}};
    }
  }
  drawShotTrack(len);
  addLane('Sound effects',project.effects||[],null,true);
  const effectSelected=project.effects?.includes(selectedBlock);
  $('effectVolume').disabled=!effectSelected;
  if(effectSelected)$('effectVolume').value=selectedBlock.volume;
  // Keep the action and effect drop targets available even before the first clip.
  if(project.captions.length)addLane('Phrases',project.captions,null);
  for (const figure of project.figures){
    if(figure.dialogue?.length)addLane(figure.name+' · Dialogue',figure.dialogue,figure,false,true);
    addLane(figure.name,figure.clips||[],figure);
    drawVisibilityLane(figure,len);
    if(figure.face?.length)drawFaceLane(figure,len);
  }
  drawPropTracks(len);
  refreshDialoguePanel();
  const active=project.figures.some(f=>f.dialogue?.includes(selectedBlock))||effectSelected||project.captions.includes(selectedBlock)||project.figures.some(f=>f.clips?.includes(selectedBlock));
  $('loopBlock').disabled=!active;$('removeBlock').disabled=!active;
}
$('actionScope').onchange=e=>{
  const scope=e.target.value,clip=selectedBlock;
  if(!curFig().clips?.includes(clip) || scope===(clip.scope||'whole'))return;
  if(playing)stop();
  pushUndo();
  if(scope==='whole')delete clip.scope;else clip.scope=scope;
  renderAll();
};
$('blendEdges').onchange=e=>{
  const enabled=e.target.checked,clip=selectedBlock;
  if(!curFig().clips?.includes(clip) || enabled===!!clip.blendEdges)return;
  if(playing)stop();
  pushUndo();
  if(enabled)clip.blendEdges=true;else delete clip.blendEdges;
  renderAll();
};
$('loopBlock').onclick=()=>{if(!selectedBlock)return;stop();gotoFrame(selectedBlock.start);play(selectedBlock,true);};
$('removeBlock').onclick=()=>{
  const list=[project.effects||[],project.captions,...project.figures.flatMap(f=>[f.dialogue||[],f.clips||[]])].find(items=>items.includes(selectedBlock));
  if(!list)return;
  stop();pushUndo();list.splice(list.indexOf(selectedBlock),1);selectedBlock=null;
  if(project.figures.some(actor=>actor.dialogue===list))syncPodcastDialogue(project);
  frameIndex=Math.min(frameIndex,sceneLength()-1);refreshPhrases();renderAll();
};
$('applyAction').ondragstart=e=>e.dataTransfer.setData('application/x-stickman-action','selected');
