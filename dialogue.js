'use strict';

const dialogueRate=60;
function bakeLine(line,buffer){
  const data=buffer.getChannelData(0),step=buffer.sampleRate/dialogueRate;
  line.mouth=Array.from({length:Math.ceil(buffer.duration*dialogueRate)},(_,i)=>{
    const a=Math.floor(i*step),b=Math.min(data.length,Math.floor((i+1)*step));
    let power=0;
    for(let j=a;j<b;j++)power+=data[j]*data[j];
    const opening=Math.min(1,Math.round(Math.max(0,Math.sqrt(power/Math.max(1,b-a))-.009)*540)/100);
    return opening*(line.mouthScale??1);
  });
}
// The engines return phones without timestamps. Allocate more voiced time to
// vowels, skipping quiet gaps, and store shape codes on the source clock.
function phoneShapes(ipa,mouth){
  const shapes=[];
  for(const ch of ipa){
    if(/[mbp]/u.test(ch))shapes.push('m','m');
    else if(/[uʊoɔɒwOQW]/u.test(ch))shapes.push('o','o','o');
    else if(/[aɑæɐʌIA]/u.test(ch))shapes.push('a','a','a');
    else if(/[ieɪɛəɜ]/u.test(ch))shapes.push('e','e');
    else if(/\p{L}/u.test(ch))shapes.push('s');
  }
  const count=mouth.filter(v=>v>.015).length;
  let tick=0;
  return mouth.map(v=>v>.015?shapes[Math.floor(tick++*shapes.length/count)]||'-':'-').join('');
}
function dialogueAt(actor,frame){
  return actor.dialogue?.find(c=>c.start<=frame && frame<=c.end);
}
// Corrections use the recording's time axis, shared with the 60 Hz mouth bake.
function mouthTicks(line,frame,fps=project.fps){
  const seconds=(line.offset||0)+(frame-line.start)/fps;
  const start=Math.round(seconds*dialogueRate);
  const end=Math.round((seconds+1/fps)*dialogueRate);
  return {start,end,mid:Math.floor((start+end)/2)};
}
function speakingPose(actor,frame,fps=project.fps){
  const pose=poseAt(actor,frame),line=dialogueAt(actor,frame);
  if(!line)return pose;
  if(line.mouthEdits){
    const edit=line.mouthEdits[mouthTicks(line,frame,fps).mid];
    if(Number.isFinite(edit))return {...pose,mouth:edit};
  }
  if(!line.mouth)return pose;
  const seconds=line.offset+(frame-line.start)/fps;
  const start=Math.floor(seconds*dialogueRate),end=Math.ceil((seconds+1/fps)*dialogueRate);
  let mouth=0;
  for(let i=start;i<end;i++)mouth=Math.max(mouth,line.mouth[i]||0);
  if(line.smoothMouth){
    // A short look-ahead and release soften one-frame spikes. Explicit
    // corrections above bypass this filter and the source bake is untouched.
    const peak=from=>{
      let value=0;
      for(let i=from;i<from+end-start;i++)value=Math.max(value,line.mouth[i]||0);
      return value;
    };
    const previous=frame>line.start?peak(start-(end-start)):mouth;
    const next=frame<line.end?peak(end):mouth;
    mouth=.68*mouth+.2*previous+.12*next;
  }
  if(line.visemes){
    const shape=line.visemes[mouthTicks(line,frame,fps).mid];
    if(shape==='m')mouth=0;
    if(shape==='s')mouth*=.38;
    if(shape==='e')mouth*=.65;
    if(shape==='a')mouth=Math.min(1,mouth*1.35);
    if(shape==='o')return {...pose,mouth,roundLip:1,roundedSpeech:true};
  }
  return {...pose,mouth};
}
function refreshMouthEditor(){
  const actor=curFig(),line=dialogueAt(actor,frameIndex);
  const host=$(line && line===selectedBlock?'dialogueMouth':'voiceMouth');
  if($('mouthRow').parentElement!==host)host.append($('mouthRow'));
  $('mouth').value=speakingPose(actor,frameIndex).mouth||0;
  $('mouthTarget').textContent=line?.name||'';
  $('resetMouth').hidden=!line?.mouthEdits ||
    !Object.hasOwn(line.mouthEdits,mouthTicks(line,frameIndex).mid);
}
function writeMouthValue(value){
  const actor=curFig(),line=dialogueAt(actor,frameIndex);
  if(line){
    const {start,end}=mouthTicks(line,frameIndex);
    const edits=line.mouthEdits??={};
    for(let tick=start;tick<end;tick++){
      if(value===null)delete edits[tick];else edits[tick]=value;
    }
    if(value===null && !Object.keys(edits).length)delete line.mouthEdits;
  }else if(value!==null)Object.assign(editablePose(),{mouth:value,mouthDriven:true});
  markUnsaved();renderAll();
}
let mouthEditing=false;
$('mouth').onpointerdown=()=>{if(playing)stop();};
$('mouth').oninput=e=>{
  const value=+e.target.value;
  if(playing)stop();
  if(!mouthEditing){pushUndo();mouthEditing=true;}
  writeMouthValue(value);
};
$('mouth').onchange=$('mouth').onblur=()=>{mouthEditing=false;};
$('resetMouth').onclick=()=>{if(playing)stop();pushUndo();writeMouthValue(null);};
function hasSceneAudio(){
  return !!(voice.buffer||music.buffer||project.effects?.length||project.figures.some(f=>f.dialogue?.length));
}
function refreshDialoguePanel(){
  refreshDucking();
  $('podcastCutsRow').hidden=project.scenery!=='podcast';
  $('podcastCuts').checked=!!project.autoSpeakerCuts;
  $('podcastReactions').checked=!!project.autoListenerReactions;
  const owner=project.figures.find(f=>f.dialogue?.includes(selectedBlock));
  syncSubtitles(owner);
  if(typeof showLineMix==='function')showLineMix(owner?selectedBlock:null);
  const picker=$('lineSpeaker');
  picker.replaceChildren(...project.figures.map((f,i)=>new Option(f.name,i)));picker.value=figIndex;
  $('typedVoice').value=curFig().speechVoice||'samir';
  $('speechLang').value=curFig().speechLang||'auto';
  $('bakeLine').disabled=!owner;$('assignLine').disabled=!owner;
}
for(const [id,field] of [['podcastCuts','autoSpeakerCuts'],['podcastReactions','autoListenerReactions']])$(id).onchange=e=>{
  const enabled=e.target.checked;
  if(playing)stop();
  pushUndo();project[field]=enabled;
  syncPodcastDialogue(project);renderAll();
};
$('lineSpeaker').onchange=e=>{figIndex=+e.target.value;rebuildFigureSel();renderAll();};
$('importLine').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  if(playing)stop();
  const actor=curFig(),scene=project,start=frameIndex,fps=scene.fps,name=$('lineText').value.trim()||file.name;
  try{
    const buffer=await effectContext().decodeAudioData(await file.arrayBuffer());
    const asset=await encodeFile(file);
    if(scene!==project||!project.figures.includes(actor)||fps!==project.fps)return;
    const end=start+Math.ceil(buffer.duration*fps)-1;
    if(conflicts(actor.dialogue||[],null,start,end))return setStatus('Choose an empty range on this speaker’s dialogue row');
    pushUndo();
    const source=crypto.randomUUID();buffer.asset=asset.data;effectBuffers.set(source,buffer);
    (scene.dialogueAssets??={})[source]=asset;
    const line={name,subtitle:$('lineText').value.trim(),source,start,end,offset:0,volume:1};
    (actor.dialogue??=[]).push(line);selectedBlock=line;
    syncPodcastDialogue(scene);
    figIndex=project.figures.indexOf(actor);rebuildFigureSel();gotoFrame(start);
    setStatus('Line placed · choose Bake line lip-sync');
  }catch(error){setStatus('Could not load dialogue: '+error.message);}
  finally{e.target.value='';}
};
$('bakeLine').onclick=()=>{
  const line=selectedBlock,buffer=line&&getEffectBuffer(line.source);
  if(!buffer)return;
  if(playing)stop();pushUndo();bakeLine(line,buffer);renderAll();setStatus('Line lip-sync baked');
};
$('assignLine').onclick=()=>{
  const line=selectedBlock,owner=project.figures.find(f=>f.dialogue?.includes(line)),actor=curFig();
  if(!owner||owner===actor)return;
  if(conflicts(actor.dialogue||[],null,line.start,line.end))return setStatus('This speaker already has a line at that time');
  if(playing)stop();pushUndo();owner.dialogue.splice(owner.dialogue.indexOf(line),1);
  (actor.dialogue??=[]).push(line);syncPodcastDialogue(project);renderAll();
};
