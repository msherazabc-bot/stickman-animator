'use strict';

const held = (frames, index) => frames[Math.min(index, frames.length - 1)];
function editablePose() {
  const frames = curFig().frames;
  while (frames.length <= frameIndex) frames.push({...frames.at(-1), key:false});
  return frames[frameIndex];
}
function sceneLength(scene=project,voiceSeconds=voice.duration,musicSeconds=music.buffer?.duration||0) {
  const faceLength=scene.figures.reduce((end,f)=>(f.face||[]).reduce((n,c)=>Math.max(n,c.frame+Math.max(c.blink||1,c.nod||1,c.reaction?.frames||1)),end),0);
  const visibilityLength=scene.figures.reduce((n,f)=>Math.max(n,(f.visibility?.at(-1)?.frame??0)+1),1);
  const dialogueLength=scene.figures.reduce((end,f)=>(f.dialogue||[]).reduce((n,c)=>Math.max(n,c.end+1),end),0);
  const lastShot=scene.shots?.at(-1), cutaway=lastShot?.cutaway;
  const shotEnd=(lastShot?.start??0)+Math.max(1,(cutaway?.frames??1)-(cutaway?.offset??0));
  return Math.max(1, (scene.titles||[]).reduce((n,t)=>Math.max(n,t.end+1),0), dialogueLength, visibilityLength, faceLength, (scene.effects||[]).reduce((n,c)=>Math.max(n,c.end+1),0), ...(scene.props||[]).map(p=>p.keys.at(-1).frame+1), ...scene.figures.map(f => (f.clips||[]).reduce((n,c)=>Math.max(n,c.end+1),f.frames.length)),
    Math.ceil(voiceSeconds * scene.fps), Math.ceil(musicSeconds * scene.fps),
    (scene.markers?.at(-1)?.frame??0)+1,shotEnd, scene.camera.length, scene.captions.reduce((n,c) => Math.max(n,c.end+1),0));
}
const neutralCamera = {camX:0,camY:0,camZoom:1};
function sceneCameraAt(i,scene=project) {
  const keys = scene.camera;
  let a = Math.min(i, keys.length-1);
  while (a >= 0 && !keys[a]) a--;
  const from = keys[a] || neutralCamera;
  if (a === i || i >= keys.length) return from;
  let b = i+1;
  while (b < keys.length && !keys[b]) b++;
  if (b === keys.length) return from;
  const k = easeInOut((i-Math.max(0,a))/(b-Math.max(0,a)));
  return Object.fromEntries(Object.keys(neutralCamera).map(f => [f,from[f]+(keys[b][f]-from[f])*k]));
}
function upgrade(raw) {
  if(raw?.environment && (!Array.isArray(raw.environment.items)||raw.environment.items.some(o=>
    !o||![o.x,o.y,o.size].every(Number.isFinite)||o.size<=0||!['back','front'].includes(o.layer))))
    throw Error('Invalid environment objects.');
  if(raw?.markers!==undefined && (!Array.isArray(raw.markers)||raw.markers.some((m,i)=>
    !Number.isInteger(m?.frame)||m.frame<0||m.frame>=86400||typeof m.name!=='string'||(i&&m.frame<=raw.markers[i-1].frame))))
    throw Error('Invalid frame markers.');
  if (!Array.isArray(raw?.figures) || !raw.figures.length || !Number.isFinite(raw.fps) || raw.fps<1 || raw.fps>30)
    throw Error('Choose a Stickman Animator project');
  for (const fig of raw.figures) {
    if (!Array.isArray(fig.frames) || !fig.frames.length || fig.frames.some(p => !Number.isFinite(p?.hipX) || !Number.isFinite(p.hipY)))
      throw Error('Invalid figure track');
  }
  raw.camera ??= raw.figures[0].frames.map(p => ({camX:p.camX||0,camY:p.camY||0,camZoom:p.camZoom||1}));
  if(raw.shots!==undefined && (!Array.isArray(raw.shots) || raw.shots[0]?.start!==0 ||
    raw.shots.some((s,i)=>!Number.isInteger(s.start) || (i>0 && s.start<=raw.shots[i-1].start) ||
      !Number.isFinite(s.panX) || !Number.isFinite(s.panY) || !Number.isFinite(s.zoom) || s.zoom<=0)))
    throw Error('Invalid shot track');
  for(const shot of raw.shots||[]){
    const insert = shot.cutaway;
    if (insert !== undefined && (!['bus-sketch-v1','car-profile-v1'].includes(insert?.type) ||
      (insert.motion !== undefined && !Object.hasOwn(busActions,insert.motion)) ||
      (insert.light !== undefined && !Object.hasOwn(busLight,insert.light)) ||
      (insert.colour !== undefined && !Object.hasOwn(busPaint,insert.colour)) ||
      (insert.idea !== undefined && (typeof insert.idea !== 'string' || insert.idea.length > 180)) ||
      !Number.isInteger(insert.frames) || insert.frames < 1 ||
      !Number.isInteger(insert.offset ?? 0) || (insert.offset ?? 0) < 0 ||
      (insert.waiting !== undefined && (!Array.isArray(insert.waiting) || insert.waiting.length>2 || insert.waiting.some(id=>typeof id!=='string'))) ||
      (insert.type === 'car-profile-v1' ? !Array.isArray(insert.roof) || insert.roof.length!==17 ||
        insert.roof.some(n=>!Number.isInteger(n)||n<0||n>1000) :
      !Array.isArray(insert.strokes) || !insert.strokes.length || insert.strokes.length > 151 ||
      insert.strokes.some(path => !Array.isArray(path) || path.length < 2 || path.length > 152 ||
        path.some(point => !Array.isArray(point) || point.length !== 2 ||
          point.some(n => !Number.isInteger(n) || n < 0 || n > 255)))))) throw Error('Invalid vehicle cutaway');
    if(shot.smart!==undefined && (!Array.isArray(shot.smart) || !shot.smart.length ||
      shot.smart.some(v=>!Number.isFinite(v?.x)||!Number.isFinite(v.y)||!Number.isFinite(v.zoom)||v.zoom<=0)))
      throw Error('Invalid smart camera track');
    const move=shot.push;
    if(move && (!Number.isFinite(move.frames) || move.frames<=0 || !Number.isFinite(move.x) ||
      !Number.isFinite(move.y) || !Number.isFinite(move.zoom) || move.zoom<=0 ||
      !Number.isFinite(move.elapsed??0) || (move.elapsed??0)<0))throw Error('Invalid camera push');
    const fit=shot.follow?.fitZoom;
    if(fit!==undefined && (!Number.isFinite(fit) || fit<1))throw Error('Invalid tracking zoom');
  }
  if(raw.titles!==undefined && (!Array.isArray(raw.titles)||raw.titles.some(t=>!t || typeof t.text!=='string' ||
    !Number.isInteger(t.start)||!Number.isInteger(t.end)||t.start<0||t.end<t.start||
    !Number.isFinite(t.x)||!Number.isFinite(t.y)||!Number.isFinite(t.size))))throw Error('Invalid stage title');
  if(![24,30].includes(raw.motionRate))delete raw.motionRate;
  raw.version = 2;
  raw.stage = Object.hasOwn(PRESETS, raw.stage) ? raw.stage : '9:16';
  raw.captions ??= []; raw.media ??= {}; raw.actions ??= []; raw.volume ??= 0.4;
  return raw;
}
let saveTimer, dbPromise, mediaGeneration = 0;
function database() {
  return dbPromise ??= new Promise((resolve,reject) => {
    const request = indexedDB.open('stickman-studio',1);
    request.onupgradeneeded = () => request.result.createObjectStore('projects');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function saveLocal() {
  const scene=structuredClone(project);
  let preview={savedAt:Date.now()};
  try{preview=captureLibraryPreview();}catch{/* Saving the project takes priority over its poster. */}
  const db=await database();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('projects','readwrite'),store=tx.objectStore('projects');
    store.put(scene,'current');store.put(preview,'manual/preview');
    tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
  });
}
async function readLocal() {
  const db = await database();
  return new Promise((resolve,reject) => {
    const r = db.transaction('projects').objectStore('projects').get('current');
    r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error);
  });
}
function encodeFile(file) {
  return new Promise((resolve,reject) => {
    const r = new FileReader(); r.onload = () => resolve({name:file.name,data:r.result});
    r.onerror = () => reject(r.error); r.readAsDataURL(file);
  });
}
function checkProjectMedia(scene){
  const embedded=data=>typeof data==='string' && data.startsWith('data:');
  if(!scene || typeof scene!=='object')throw Error('Missing scene project.');
  for(const slot of ['voice','music']){
    if(scene.media?.[slot] && !embedded(scene.media[slot].data))throw Error('Missing embedded '+slot+'.');
  }
  if(scene.bgImage && !embedded(scene.bgImage))throw Error('Missing embedded background.');
  for(const prop of scene.props||[]){
    if(!Array.isArray(prop?.keys) || !prop.keys.length || prop.keys.some(k=>!Number.isInteger(k?.frame) || k.frame<0))throw Error('Missing prop attachment keys.');
    if(prop.kind==='png' && !embedded(prop.image))throw Error('Missing embedded prop image.');
  }
  const assets={...scene.effectAssets,...scene.dialogueAssets};
  for(const asset of Object.values(assets))if(!embedded(asset?.data))throw Error('Missing embedded recording.');
  const cues=[...(scene.effects||[]),...(scene.figures||[]).flatMap(f=>f.dialogue||[])];
  for(const cue of cues){
    if(!Object.hasOwn(soundPresets,cue.source) && !Object.hasOwn(assets,cue.source))throw Error('Missing recording for '+(cue.name||'audio cue')+'.');
  }
}
async function prepareProject(scene){
  checkProjectMedia(scene);
  const buffers=new Map();
  function effect(id){return Object.hasOwn(soundPresets,id)?builtinEffect(id):buffers.get(id);}
  async function audio(slot){
    const asset=scene.media[slot];if(!asset)return null;
    const response=await fetch(asset.data);
    try{return await effectContext().decodeAudioData(await response.arrayBuffer());}
    catch{throw Error('Could not read the embedded '+slot+' recording.');}
  }
  const background=scene.bgImage?new Image():null;
  if(background)background.src=scene.bgImage;
  const [voice,music]=await Promise.all([audio('voice'),audio('music'),prepareEffects(scene,buffers),prepareCostumes(scene),background?.decode().catch(()=>{throw Error('Could not read the background image.');}),
    ...(scene.props||[]).filter(p=>p.kind==='png').map(p=>loadPropImage(p,false).decode())]);

  return {scene,background,buffers,voice,music,effect};
}
function installSounds(prepared){
  effectBuffers.clear();
  for(const [id,buffer] of prepared.buffers)effectBuffers.set(id,buffer);
  voice={buffer:null,name:'',duration:0,peaks:[]};
  music={buffer:null,name:'',volume:project.volume};
  $('audioInfo').textContent='';
  for(const slot of ['voice','music']){
    if(prepared[slot])setDecodedAudio(slot,project.media[slot].name,prepared[slot]);
  }
}
async function restoreSounds(){
  const generation=++mediaGeneration;
  const pending=prepareProject(project);
  voice={buffer:null,name:'',duration:0,peaks:[]};
  music={buffer:null,name:'',volume:project.volume};
  $('audioInfo').textContent='';
  const ready=await pending;
  if(generation===mediaGeneration)installSounds(ready);
}
function applySettings() {
  $('sceneStyle').value = Object.hasOwn(sceneStyleFilters, project.sceneStyle) ? project.sceneStyle : 'original';
  if (playing) stopAudio(); playing=false; cancelAnimationFrame(raf); $('playBtn').textContent='▶ Play';
  stagePreset = project.stage; [stageW,stageH] = PRESETS[stagePreset];
  $('presetSel').value = stagePreset; $('musicVol').value=project.volume;
  $('bgColor').value=project.bgColor; $('scriptText').value=project.script||'';
  $('cameraMode').value=project.shots?'shot':'motion';
  $('phrase').replaceChildren();
  resetStageTools();effectLibrary(); propIndex=0; selectedBlock=null; refreshActions(); refreshPhrases();
}
async function openProject(data,prepared=null) {
  stopEffectPreview();
  // Decode in isolation. Failed imports must leave the open scene and its media intact.
  const next=upgrade(data);
  const ready=prepared??await prepareProject(next);
  sceneLength(next,ready.voice?.duration||0,ready.music?.duration||0);
  flushDraft();beginDraft();
  if(typeof finishLesson==='function')finishLesson();
  timelineViewport.scrollLeft=0;timelineViewport.scrollTop=0;
  detachLibraryCopy();
  filmEdit=null;refreshSequenceButtons();
  ++mediaGeneration;
  project=next;figIndex=0;frameIndex=0;drag=null;
  applySettings();bgImgEl=ready.background;installSounds(ready);rebuildFigureSel();renderAll();
}
$('loadBtn').onclick = async () => {
  try {
    const data = await readLocal() || JSON.parse(localStorage.getItem('stickman-project'));
    if (!data) return setStatus('No manual save yet. Find autosaves in Project gallery → Recovery.');
    await openProject(data); undoStack=[]; redoStack=[]; setStatus('Project restored');
  } catch (e) { setStatus(e.message); }
};
$('saveBtn').onclick = () => saveLocal().then(() => {clearUnsaved();setStatus('Saved in browser');}).catch(() => setStatus('Use Download project to save a copy'));
$('downloadBtn').onclick = () => downloadBlob(new Blob([JSON.stringify(project)],{type:'application/json'}),(project.name||'Animation')+'.json');
$('uploadBtn').onclick = () => $('projectInput').click();
$('projectInput').onchange = async e => {
  try { const file=e.target.files[0]; if (!file) return;
    await openProject(JSON.parse(await file.text())); undoStack=[]; redoStack=[]; scheduleSave(); setStatus('Opened '+file.name);
  } catch(err) { setStatus(err.message); } finally { e.target.value=''; }
};
$('projectName').oninput = $('projectName').onchange = e => {project.name=e.target.value;markUnsaved();};
$('scriptText').oninput = e => {project.script=e.target.value;markUnsaved();};
$('newBtn').onclick = async () => {
  rememberUndo(); await openProject({name:'Untitled',fps:12,bgColor:'#ffffff',figures:[{name:'Stickman',color:COLORS[0],frames:[standingPose()]}]});
};
// Each example is a new editable scene. Browser copies and film entries stay separate.
for(const [button,demo] of Object.entries({interviewDemo:'interview',benchDemo:'bench',sampleBtn:'bus',phoneDemo:'phone',coffeeDemo:'coffee',handoverDemo:'handover',hillDemo:'hill',forestDemo:'forest',eveningDemo:'evening',classroomDemo:'classroom',podcastDemo:'podcast',fridayDemo:'friday'})){
  $(button).onclick=async()=>{
    try{
      if(demo==='podcast'||demo==='friday')await effectContext().resume();
      const {scene,prepared}=await prepareSequenceScene({demo});
      rememberUndo();
      await openProject(scene,prepared);
      play();
      setStatus(scene.name+' · '+sceneLength()/scene.fps+' seconds');
    }catch(e){setStatus(e.message);}
  };
}
function drawPage(mode) {
  const navigating=mode==='seek' && !timelineDirty;
  timelineDirty=false;
  if(!navigating){
    renderFrameRuler();storyboardPages();showRange();refreshCast();drawTracks();
  }
  $('facing').value=curPose().facing||'front';
  refreshVisibility();fillPropPanel();refreshFace();
  if($('interactionPanel').open)refreshInteractions();
  refreshThumbnails(navigating);
  refreshMouthEditor();
}
$('seek').oninput=e=>seekFrame(+e.target.value);
function refreshPhrases() {
  const select=$('phrase'),previous=select.selectedIndex;
  select.replaceChildren(...project.captions.map((c,i)=>new Option(c.text,i)),new Option('New phrase','new'));
  select.selectedIndex=Math.max(0,Math.min(previous,project.captions.length));
  showPhrase();
}
function phraseSpeakers(selected){
  const speaker=$('phraseSpeaker');
  speaker.replaceChildren(...project.figures.map((f,i)=>new Option(f.name,String(i))));
  const idx=project.figures.findIndex(f=>f.id && f.id===selected);
  speaker.selectedIndex=idx<0?figIndex:idx;
}
function showPhrase(){
  const c=project.captions[$('phrase').selectedIndex];
  $('cueStart').value=(c?.start??frameIndex)+1;
  $('cueEnd').value=(c?.end??frameIndex+Math.ceil(project.fps*1.5)-1)+1;
  $('phraseText').value=c?.text||'';
  $('phraseStyle').value=c?.speaker?'speech':c?.bubble?'box':c?'plain':'speech';
  phraseSpeakers(c?.speaker);
  $('phraseSpeaker').parentElement.hidden=$('phraseStyle').value!=='speech';
  $('retime').textContent=c?'Update phrase':'Add phrase';
}
$('phraseStyle').onchange=()=>{$('phraseSpeaker').parentElement.hidden=$('phraseStyle').value!=='speech';};
$('phraseEditor').ontoggle=()=>{if($('phraseEditor').open)showPhrase();};
$('phrase').onchange=()=>{
  if(playing)stop();
  showPhrase();
  const c=project.captions[$('phrase').selectedIndex];if(c)gotoFrame(c.start);
};
$('retime').onclick=()=>{
  const i=$('phrase').selectedIndex,c=project.captions[i],text=$('phraseText').value.trim();
  const start=Number($('cueStart').value)-1,end=Number($('cueEnd').value)-1;
  if(!text||!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<start||end>86400)
    return setStatus('Enter phrase text and a valid frame range');
  if(project.captions.some(p=>p!==c && p.start<=end && p.end>=start) && (!c||c.start!==start||c.end!==end))
    return setStatus('Choose a free range on the Phrases row');
  const style=$('phraseStyle').value,actor=project.figures[$('phraseSpeaker').selectedIndex];
  if(style==='speech'&&!actor)return setStatus('Choose a speaker');
  if(playing)stop();
  pushUndo();
  const phrase=c||{size:30};
  Object.assign(phrase,{text,start,end,bubble:style!=='plain'});
  if(style==='speech')phrase.speaker=actor.id??=crypto.randomUUID();
  else delete phrase.speaker;
  if(!c)project.captions.push(phrase);
  selectedBlock=phrase;refreshPhrases();gotoFrame(start);
};
const walkFrames=walkCycle();
const builtins=[{name:'Walk',frames:walkFrames,cycleTravel:{x:(walkFrames[1].hipX-walkFrames[0].hipX)*walkFrames.length,y:0}},{name:'Point',frames:[pointPose()]},{name:'Wave',frames:waveMotion()}];
const actionPrefix='stickman-animator.action.';
const actionOptions=new WeakMap();
function selectedAction(){return actionOptions.get($('actions').selectedOptions[0]);}
function refreshActionButton(){
  const browser=$('actions').value.startsWith('browser/');
  $('shareAction').hidden=!browser && !$('actions').value.startsWith('project/');
  $('shareAction').textContent=browser?'Remove from browser library':'Keep for other projects';
}
function refreshActions(preferred=''){
  const select=$('actions'),shared=[];
  try{
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i);
      if(!key?.startsWith(actionPrefix))continue;
      try{
        const action=JSON.parse(localStorage.getItem(key));
        if(action?.name===key.slice(actionPrefix.length) && action.frames?.length)shared.push(action);
      }catch{ /* Skip a damaged entry. */ }
    }
  }catch{ /* Project actions are available when storage is disabled. */ }
  shared.sort((a,b)=>a.name.localeCompare(b.name));
  select.replaceChildren();
  function addGroup(label,source,actions){
    if(!actions.length)return;
    const group=document.createElement('optgroup');group.label=label;
    actions.forEach((action,i)=>{
      const option=new Option(action.name,source+'/'+(source==='browser'?action.name:i));
      actionOptions.set(option,action);group.append(option);
    });
    select.append(group);
  }
  addGroup('Built-in','builtin',builtins);addGroup('This project','project',project.actions);
  addGroup('Browser library','browser',shared);
  if(preferred)select.value=preferred;
  if(select.selectedIndex<0)select.selectedIndex=0;
  refreshActionButton();
}
$('actions').onchange=refreshActionButton;
$('shareAction').onclick=()=>{
  const action=selectedAction();if(!action)return;
  const key=actionPrefix+action.name;
  try{
    if($('actions').value.startsWith('browser/')){
      localStorage.removeItem(key);refreshActions();setStatus('Removed '+action.name+' from the browser library');
    }else{
      const data=JSON.stringify(action),prior=localStorage.getItem(key);
      if(prior!==null && prior!==data)return setStatus('That name is already in the browser library. Save the range with another name.');
      localStorage.setItem(key,data);refreshActions('browser/'+action.name);setStatus('Available across projects: '+action.name);
    }
  }catch{setStatus('Browser library unavailable. Your project keeps its saved actions.');}
};
window.addEventListener('storage',e=>{if(!e.key||e.key.startsWith(actionPrefix))refreshActions($('actions').value);});
const motionFields=['torsoA','headA','uaL','faL','uaR','faR','thL','shL','thR','shR'];
$('storeAction').onclick=()=>{
  const name=$('actionName').value.trim(), count=actionLength();
  if(!name)return setStatus('Name the action first');
  pushUndo();project.actions.push({name,frames:Array.from({length:count},(_,i)=>({...poseAt(curFig(),frameIndex+i)}))});
  refreshActions('project/'+(project.actions.length-1));setStatus('Saved '+name);
};
function actionLength(){return Math.max(1,Math.min(720,Math.round(+$('actionLength').value)||1));}
$('applyAction').onclick=()=>placeAction(curFig(),frameIndex);
refreshLibrary();project=upgrade(project);applySettings();rebuildFigureSel();renderAll();

refreshLibraryList();
initRecovery();
