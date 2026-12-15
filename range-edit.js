'use strict';

// Each output sample refers to an original actor frame. Fractional samples
// interpolate the motion. Keep contact and release on exact source poses.
function stretchSamples({start,end},length,props,actor,curve='linear'){
  if(start===end)return Array(length).fill(start);
  const anchors=new Map([[0,start],[length-1,end]]);
  const warp=t=>curve==='in'?t*t:curve==='out'?1-(1-t)**2:curve==='both'?(1-Math.cos(t*Math.PI))/2:t;
  const inverse=t=>curve==='in'?Math.sqrt(t):curve==='out'?1-Math.sqrt(1-t):curve==='both'?Math.acos(1-2*t)/Math.PI:t;
  const slot=frame=>Math.round(inverse((frame-start)/(end-start))*(length-1));
  for(const prop of props)for(const key of prop.keys){
    if(key.frame<=start || key.frame>=end)continue;
    const target=slot(key.frame);
    if(anchors.has(target) && anchors.get(target)!==key.frame)
      throw Error('Use more frames to keep the prop contacts separate.');
    anchors.set(target,key.frame);
  }
  // Preserve marked poses whenever their nearest output frame is available.
  for(let i=start+1;i<end;i++){
    if(actor.frames[i]?.key && !anchors.has(slot(i)))anchors.set(slot(i),i);
  }
  const samples=[start];
  let previous=start;
  for(const [target,frame] of [...anchors].sort((a,b)=>a[0]-b[0]).slice(1)){
    const count=target-samples.length+1;
    const from=samples.length-1;
    const a=warp(from/(length-1)),b=warp(target/(length-1));
    for(let i=1;i<=count;i++){
      const t=curve==='linear'?i/count:(warp((from+i)/(length-1))-a)/(b-a);
      samples.push(i===count?frame:previous+(frame-previous)*t);
    }
    previous=frame;
  }
  return samples;
}

function rangePlan(actor,props,range,action,value,curve){
  const {start,end}=range;
  const length=Math.max(actor.frames.length,end+1,...props.map(p=>p.keys.at(-1).frame+1),
    ...(actor.clips||[]).map(c=>c.end+1));
  let samples=Array.from({length},(_,i)=>i);
  let insert=samples.slice(start,end+1);
  let at=start;
  if(action!=='copy')samples.splice(start,insert.length);
  if(action==='delete')insert=[];
  if(action==='retime'){
    const clip=actor.clips?.find(c=>c.start<=end && c.end>=start);
    if(clip)throw Error('Drag the timeline edge of “'+clip.name+'” to retime the action, or mark poses outside it.');
    insert=stretchSamples(range,value,props,actor,curve);
  }
  if(action==='move'||action==='copy'){
    at=value-1;
    // Moving beyond the last pose holds the pose before the insertion.
    while(samples.length<at)samples.push(samples.at(-1)??start);
  }
  samples=samples.slice(0,at).concat(insert,samples.slice(at));
  if(!samples.length)throw Error('Keep at least one pose for the actor.');
  const selection=insert.length?{start:at,end:at+insert.length-1}:null;
  return {samples,selection};
}

function rangePose(actor,props,source,index){
  const left=Math.floor(source),t=source-left,base=held(actor.frames,left);
  const pose={...base},timed=actor.frames[index];
  // Speech and frame captions belong to the scene clock.
  for(const field of ['caption','bubble','capSize','mouth']){
    if(timed && field in timed)pose[field]=timed[field];
    else delete pose[field];
  }
  if(left>=actor.frames.length || t){
    pose.key=false;delete pose.transition;
  }
  if(!t || left>=actor.frames.length-1)return pose;
  const next=actor.frames[left+1];
  for(const field of ['hipX','hipY',...motionFields,'wristL','wristR','dip','gaze','twist','rollL','rollR','fabricSwing']){
    if(!(field in base) && !(field in next))continue;
    const a=base[field]??0,b=next[field]??0;
    let delta=b-a;
    if((motionFields.includes(field)||field.startsWith('wrist')) && Math.abs(delta)>180)
      delta=((delta%360+540)%360)-180;
    pose[field]=a+delta*t;
  }
  // Joint-angle interpolation alone can bow a straight lift sideways.
  for(const prop of props){
    const key=attachmentAt(prop,left);
    if(!key?.lockAngle || key.actor!==actor.id || attachmentAt(prop,left+1)!==key)continue;
    const hand=key.hand==='left'?'haL':'haR';
    const a=computeJoints(base,actor.look)[hand],b=computeJoints(next,actor.look)[hand];
    const target={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
    Object.assign(pose,matchedArm(pose,actor.look,key.hand,target));
  }
  return pose;
}

function rangeAttachments(prop,samples,actor){
  const keys=[];
  let last;
  for(const [frame,source] of samples.entries()){
    const original=attachmentAt(prop,source);
    if(original===last)continue;
    if(!original)throw Error('Keep the first placement of '+prop.name+' before the edited frames.');
    const key={...original,frame};
    if(key.reach){
      const reach={...key.reach};
      for(const field of ['start','contact','lift','end']){
        const time=reach[field];
        reach[field]=time<=original.frame?samples.lastIndexOf(time,frame):samples.indexOf(time,frame);
      }
      if([reach.start,reach.contact,reach.lift,reach.end].includes(-1))delete key.reach;
      else key.reach=reach;
    }
    keys.push(key);last=original;
  }
  if(!keys.length)throw Error('Keep at least one placement for '+prop.name+'.');
  // A handoff belongs to both actors. Do not silently move the other grip.
  const other=k=>k.hand!=='stage' && k.actor!==actor.id;
  if(prop.keys.some(other) && JSON.stringify(prop.keys)!==JSON.stringify(keys))
    throw Error('This edit would change another actor’s grip on '+prop.name+'.');
  return keys;
}

function rangeClips(actor,samples){
  const clips=[];
  for(const clip of actor.clips||[]){
    for(let i=0;i<samples.length;i++){
      const source=samples[i];
      if(source<clip.start || source>clip.end)continue;
      const span=clip.end-clip.start;
      for(let j=0;j<=span;j++){
        if(samples[i+j]!==clip.start+j)
          throw Error('Keep “'+clip.name+'” together. Drag its timeline edge to change its duration.');
      }
      clips.push({...structuredClone(clip),start:i,end:i+span});
      i+=span;
    }
  }
  return clips.sort((a,b)=>a.start-b.start);
}

function editActorRange(actor,range,action,value,curve='linear'){
  const props=(project.props||[]).filter(p=>p.keys.some(k=>k.hand!=='stage' && k.actor===actor.id));
  if((action==='retime' && curve==='linear' && value===range.end-range.start+1) || (action==='move' && value===range.start+1))
    throw Error('Choose a different length or start frame.');
  const {samples,selection}=rangePlan(actor,props,range,action,value,curve);
  const clips=rangeClips(actor,samples);
  const attachments=props.map(prop=>rangeAttachments(prop,samples,actor));
  // Keep any trailing caption or baked mouth cue at its original frame.
  const lastCue=actor.frames.findLastIndex(p=>p.caption || p.mouth);
  while(samples.length<=lastCue)samples.push(samples.at(-1));
  const frames=samples.map((source,i)=>rangePose(actor,props,source,i));
  pushUndo();
  actor.frames=frames;
  if(actor.clips)actor.clips=clips;
  props.forEach((prop,i)=>{prop.keys=attachments[i];});
  if(selection)project.rehearsal=selection;
  else delete project.rehearsal;
  selectedBlock=null;
  gotoFrame(selection?.start??range.start);
  setStatus(selection?actor.name+' · Frames '+(selection.start+1)+'–'+(selection.end+1):'Deleted selected poses for '+actor.name);
}

const rangeDialog=$('rangeDialog'),rangeAction=$('rangeAction'),rangeValue=$('rangeValue');
function showRangeAction(){
  const range=savedRange(),action=rangeAction.value;
  const count=range.end-range.start+1;
  const retime=action==='retime',remove=action==='delete';
  $('rangeError').textContent='';
  $('rangeValueLabel').hidden=rangeValue.disabled=remove;
  $('rangeValueName').textContent=retime?'New length (frames)':'Start at frame';
  rangeValue.min=retime && count>1?2:1;
  rangeValue.max=Math.max(86400,sceneLength()+1);
  rangeValue.value=retime?count:range.end+2;
  $('rangeApply').textContent=remove?'Delete frames':'Apply';
  $('rangeHelp').textContent={
    retime:'More frames slow the movement. Fewer frames speed it up. Prop contacts follow the poses.',
    copy:'Insert a copy at the chosen frame and shift later poses forward.',
    move:'Remove the frames, then insert them at the new start. Later poses shift to make room.',
    delete:'Close the gap on this actor’s track and remove the selected prop contacts.'
  }[action];
}
$('editRange').onclick=()=>{
  const range=savedRange();
  if(!range)return;
  if(playing)stop();
  $('rangeSummary').textContent=curFig().name+' · Frames '+(range.start+1)+'–'+(range.end+1)+' · Poses and attached props';
  rangeAction.value='retime';showRangeAction();rangeDialog.showModal();
  rangeValue.select();
};
rangeAction.onchange=showRangeAction;
$('rangeCancel').onclick=()=>rangeDialog.close();
$('rangeForm').onsubmit=e=>{
  e.preventDefault();
  const range=savedRange(),action=rangeAction.value,value=rangeValue.valueAsNumber;
  if(!range || !rangeValue.checkValidity())return;
  try{
    editActorRange(curFig(),range,action,value);
    rangeDialog.close();
  }catch(error){$('rangeError').textContent=error.message;}
};
