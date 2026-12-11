'use strict';

// Split timed sound at the edit so the second piece resumes at its original
// recording offset. The embedded recording and mouth samples remain shared.
function insertAudioGap(cues, at, count, fps) {
  return cues.flatMap(cue => {
    if (cue.end < at) return [cue];
    if (cue.start >= at) return [{...cue,start:cue.start+count,end:cue.end+count}];
    return [{...cue,end:at-1},{...cue,start:at+count,end:cue.end+count,
      offset:(cue.offset||0)+(at-cue.start)/fps}];
  });
}

function sceneWithInsertedShot(source, shot, length) {
  const scene=structuredClone(source), at=shot.start, count=shot.cutaway.frames;
  const shift=n=>n>=at?n+count:n;
  const shiftSpan=cue=>{cue.start=shift(cue.start);cue.end=shift(cue.end);};
  for(const actor of scene.figures){
    // Resolve only actions bisected by the insert before moving any anchors.
    for(const clip of actor.clips||[]){
      if(clip.start<at && clip.end>=at){
        const poses=Array.from({length:clip.end-clip.start+1},(_,i)=>({...actionPoseAt(actor,clip.start+i)}));
        const cut=at-clip.start;
        poses.splice(cut,0,...Array.from({length:count},()=>({...poses[cut-1]})));
        clip.frames=poses;
        for(const key of ['repeat','mirror','blendEdges','edits','frameEdits','cycleTravel'])delete clip[key];
      }
      shiftSpan(clip);
    }
    if(actor.frames.length>at){
      const heldPose=actor.frames[Math.max(0,at-1)];
      actor.frames.splice(at,0,...Array.from({length:count},()=>({...heldPose,key:false,caption:'',mouth:0})));
    }
    for(const cue of [...(actor.face||[]),...(actor.visibility||[])])cue.frame=shift(cue.frame);
    if(actor.dialogue)actor.dialogue=insertAudioGap(actor.dialogue,at,count,scene.fps);
  }
  for(const item of [...scene.captions,...(scene.titles||[])])shiftSpan(item);
  if(scene.rehearsal)shiftSpan(scene.rehearsal);
  if(scene.effects)scene.effects=insertAudioGap(scene.effects,at,count,scene.fps);
  for(const prop of scene.props||[])for(const key of prop.keys){
    key.frame=shift(key.frame);
    if(key.reach)for(const field of ['start','contact','lift','end'])key.reach[field]=shift(key.reach[field]);
  }
  if(scene.frameFraming)scene.frameFraming=Object.fromEntries(Object.entries(scene.frameFraming).map(([i,v])=>[shift(+i),v]));
  if(scene.camera.length>at){
    // Preserve the shape of an interpolated camera move on both sides.
    let left=at-1,right=at;
    while(left>=0&&!source.camera[left])left--;
    while(right<source.camera.length&&!source.camera[right])right++;
    for(let i=left+1;i<right;i++)scene.camera[i]=sceneCameraAt(i,source);
    scene.camera.splice(at,0,...Array(count).fill(sceneCameraAt(Math.max(0,at-1),source)));
  }
  if(!scene.shots?.length)scene.shots=[firstShot()];
  const prior=shotAt(at,scene);
  if(at<length && prior.start!==at){
    const elapsed=at-prior.start,continuation={...prior,start:at};
    delete continuation.podcastCut;
    if(prior.smart)continuation.smart=prior.smart.slice(Math.min(elapsed,prior.smart.length-1));
    if(prior.push)continuation.push={...prior.push,elapsed:(prior.push.elapsed||0)+elapsed};
    if(prior.cutaway)continuation.cutaway={...prior.cutaway,offset:(prior.cutaway.offset||0)+elapsed};
    if(prior.poster>=at)delete prior.poster;else delete continuation.poster;
    scene.shots.push(continuation);
  }
  for(const item of scene.shots){
    item.start=shift(item.start);
    if(Number.isInteger(item.poster))item.poster=shift(item.poster);
  }
  scene.shots.push(shot);
  scene.shots.sort((a,b)=>a.start-b.start);
  return scene;
}

// Continuous narration and music are stored as whole recordings. Preserve
// their source samples and insert silence in a lossless floating-point WAV.
async function padShotRecording(buffer,asset,at,seconds) {
  const rate=buffer.sampleRate, split=Math.round(at*rate), gap=Math.round(seconds*rate);
  if(split>=buffer.length)return null;
  const channels=buffer.numberOfChannels, length=buffer.length+gap;
  const padded=new AudioBuffer({numberOfChannels:channels,length,sampleRate:rate});
  const bytes=new ArrayBuffer(44+length*channels*4), view=new DataView(bytes);
  const tag=(n,s)=>new Uint8Array(bytes,n,s.length).set(new TextEncoder().encode(s));
  tag(0,'RIFF');view.setUint32(4,bytes.byteLength-8,true);tag(8,'WAVE');tag(12,'fmt ');
  view.setUint32(16,16,true);view.setUint16(20,3,true);view.setUint16(22,channels,true);
  view.setUint32(24,rate,true);view.setUint32(28,rate*channels*4,true);
  view.setUint16(32,channels*4,true);view.setUint16(34,32,true);tag(36,'data');view.setUint32(40,bytes.byteLength-44,true);
  for(let ch=0;ch<channels;ch++){
    const samples=buffer.getChannelData(ch), target=padded.getChannelData(ch);
    target.set(samples.subarray(0,split));target.set(samples.subarray(split),split+gap);
    for(let i=0;i<length;i++)view.setFloat32(44+4*(i*channels+ch),target[i],true);
  }
  return {buffer:padded,asset:await encodeFile(new File([bytes],asset.name.replace(/\.[^.]*$/,'')+'.wav',{type:'audio/wav'}))};
}

const insertDialog=$('shotInsertDialog'), insertIdea=$('shotIdea'), placement=$('shotPlacement');
let insertSession=null, shotPreviewToken=0, shotTimer, shotAnimation;
function clearShotPreview(){
  ++shotPreviewToken;clearTimeout(shotTimer);cancelAnimationFrame(shotAnimation);
  if(insertSession)insertSession.shot=null;
  $('shotInsert').disabled=$('shotReplay').disabled=$('shotPreview').hidden=true;
}
function replayShot(){
  const shot=insertSession?.shot;
  if(!shot)return;
  const screen=$('shotPreview'), start=performance.now(), {fps}=project;
  const source={scene:{...project,shots:[shot]},width:stageW,height:stageH,layers};
  screen.width=Math.round(256*stageW/stageH);screen.height=256;screen.hidden=false;
  cancelAnimationFrame(shotAnimation);
  function tick(){
    const pos=Math.min(shot.cutaway.frames-1,Math.floor((performance.now()-start)*fps/1000));
    drawScene(screen.getContext('2d'),screen.width,screen.height,shot.start+pos,{source,noOnion:true});
    if(pos<shot.cutaway.frames-1)shotAnimation=requestAnimationFrame(tick);
  }
  tick();
}
async function previewTimelineShot(){
  clearShotPreview();
  const session=insertSession,token=shotPreviewToken;
  const current=()=>insertDialog.open && session===insertSession && session.scene===project && token===shotPreviewToken;
  try{
    const direction=readVehicleIdea(insertIdea.value);
    $('shotMessage').textContent='Preparing preview…';
    const shot=await makeVehicleShot(+placement.value,Math.max(1,Math.round(project.fps*+$('shotDuration').value)),current,direction,project.figures);
    if(!current()||!shot)return;
    session.shot=shot;$('shotMessage').textContent=shot.name;
    $('shotInsert').disabled=$('shotReplay').disabled=false;
    replayShot();
  }catch(e){if(current())$('shotMessage').textContent=e.message;}
}
function labelInsert(){
  $('shotInsert').textContent='Insert '+placement.selectedOptions[0].textContent.replace(/^./,c=>c.toLowerCase());
}
$('addTimelineShot').onclick=()=>{
  if(playing)stop();
  const length=sceneLength(), choices=new Map([[frameIndex,'At playhead · frame '+(frameIndex+1)],[length,'At end of scene']]);
  const lines=project.figures.flatMap(f=>(f.dialogue||[]).map(d=>({start:d.start,name:f.name}))).sort((a,b)=>a.start-b.start);
  for(const line of lines)choices.set(line.start,'Before '+line.name+'’s '+(line.start===0?'line':'reply'));
  placement.replaceChildren(...[...choices].sort(([a],[b])=>a-b).map(([frame,label])=>new Option(label,frame)));
  const next=lines.find(l=>l.start>=frameIndex && l.start>0);
  placement.value=String(next?.start??frameIndex);
  insertSession={scene:project,shot:null};
  insertIdea.value='';$('shotDuration').value='2';insertDialog.querySelector('details').open=false;
  clearShotPreview();labelInsert();$('shotMessage').textContent='';
  insertDialog.showModal();insertIdea.focus();
};
insertIdea.oninput=()=>{
  clearShotPreview();$('shotMessage').textContent='';
  if(insertIdea.value.trim())shotTimer=setTimeout(previewTimelineShot,300);
};
$('shotBus').onclick=()=>{insertIdea.value='A blue bus arrives at the stop while they wait.';return previewTimelineShot();};
$('shotCar').onclick=()=>{insertIdea.value='A red car drives past at noon while they wait at the stop.';return previewTimelineShot();};
placement.onchange=()=>{labelInsert();if(insertIdea.value.trim())return previewTimelineShot();};
$('shotDuration').onchange=()=>{if(insertIdea.value.trim())return previewTimelineShot();};
$('shotReplay').onclick=replayShot;
$('shotCancel').onclick=()=>insertDialog.close();
insertDialog.addEventListener('close',()=>{if(!insertDialog.open){clearShotPreview();insertSession=null;}});
$('shotInsert').onclick=async()=>{
  const session=insertSession,shot=session?.shot,source=project;
  if(!shot||session.scene!==source||$('shotInsert').disabled)return;
  $('shotInsert').disabled=true;
  const current=()=>insertDialog.open && insertSession===session && session.shot===shot && project===source;
  try{
    const next=sceneWithInsertedShot(source,shot,sceneLength()), padded={};
    let prepared;
    for(const [slot,loaded] of [['voice',voice],['music',music]]){
      if(!source.media?.[slot])continue;
      if(!loaded.buffer && !prepared)prepared=await prepareProject(source);
      const buffer=loaded.buffer || prepared[slot];
      const result=await padShotRecording(buffer,source.media[slot],shot.start/source.fps,shot.cutaway.frames/source.fps);
      if(!current())return;
      if(result){next.media[slot]=result.asset;padded[slot]=result;}
    }
    if(!current())return;
    pushUndo();Object.assign(undoStack.at(-1),{frame:frameIndex,figure:figIndex});
    project=next;selectedBlock=null;
    if(prepared){++mediaGeneration;installSounds(prepared);}
    for(const [slot,result] of Object.entries(padded))setDecodedAudio(slot,result.asset.name,result.buffer);
    rebuildFigureSel();$('cameraMode').value='shot';
    insertDialog.close();gotoFrame(shot.start);refreshPhrases();setStatus(shot.name+' inserted');
  }catch(e){if(current()){$('shotMessage').textContent=e.message;$('shotInsert').disabled=false;}}
};
