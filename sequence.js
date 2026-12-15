'use strict';

const sequenceKey='sequence/current';
const sequenceDemos={
  podcast:{name:'Same Soup',build:sameSoupDemo,seconds:(sameSoupTakes.at(-1).cue.end+13)/24},
  friday:{name:'Who Put Friday on the Flyer?',build:loadFridayEpisode,seconds:180,thumbnail:'media/friday-poster.jpg'},
  classroom:{name:'First Lesson',build:classroomDemoScene,seconds:8},
  evening:{name:'Welcome Home',build:eveningDemoScene,seconds:8},
  forest:{name:'Up the Tree',build:forestDemoScene,seconds:8},
  hill:{name:'The Hill Ride',build:hillRideDemo,seconds:5},
  phone:{name:'The Call',build:phonePickupDemo},
  bus:{name:'Right on Time',build:busStopDemo},
  handover:{name:'Cup handover',build:cupHandoverDemo},
  interview:{name:'The Funniest Interview',build:interviewDemo,seconds:12},
  bench:{name:'Two Strangers, One Bench',build:benchDemo,seconds:28},
  coffee:{name:'Coffee Break',build:coffeeBreakDemo,seconds:6.75}
};
function starterSequence(){
  return {revision:'starter',entries:[
    {id:'phone',demo:'phone',name:sequenceDemos.phone.name,seconds:8},
    {id:'bus',demo:'bus',name:sequenceDemos.bus.name,seconds:8,cupHeight:471,transition:'dissolve'}
  ]};
}
let sequenceState=starterSequence(),sequenceBusy=false,sequenceRun=null,sequenceMovie=null;
let filmEdit=null;
const sequenceSeconds=n=>Number(n.toFixed(3))+' s';
function refreshSequenceSources(names){
  const field=$('sequenceSource'),chosen=field.value;
  field.replaceChildren();
  const append=(label,options)=>{
    if(!options.length)return;
    const group=document.createElement('optgroup');group.label=label;group.append(...options);field.append(group);
  };
  append('Saved copies',names.map(n=>new Option(n,libraryPrefix+n)));
  append('Demos',Object.entries(sequenceDemos).map(([k,v])=>new Option(v.name,k)));
  if(Array.from(field.options).some(o=>o.value===chosen))field.value=chosen;
}
function refreshSequenceButtons(){
  const order=$('sequenceOrder'),i=order.selectedIndex,busy=sequenceBusy||!!sequenceRun;
  $('sequenceUp').disabled=busy||i<1;$('sequenceDown').disabled=busy||i<0||i===order.length-1;
  $('sequenceRemove').disabled=busy||i<0;$('sequenceAdd').disabled=busy||!$('sequenceSource').value;
  $('sequencePlay').disabled=$('sequenceExport').disabled=$('publishSequence').disabled=busy||!order.length;
  order.disabled=busy;
  refreshFilmTiles(busy);
  $('sequenceFormat').disabled=busy||!order.length;
  $('filmSave').disabled=busy||!order.length;$('filmOpen').disabled=busy;
  $('sequenceEdit').disabled=busy||i<0;
  $('sequenceEdit').textContent=filmEdit?.id===order.value?'Update scene':'Edit scene';
}
function showSequence(preferred=$('sequenceOrder').value){
  const {entries}=sequenceState,order=$('sequenceOrder');
  order.replaceChildren(...entries.map((entry,i)=>{
    const transition=i && entry.transition!=='cut' && entry.transition;
    const prefix=transition==='fade'?'Fade · ':transition==='dissolve'?'Dissolve · ':'';
    return new Option((i+1)+'. '+prefix+entry.name,entry.id);
  }));
  const index=entries.findIndex(e=>e.id===preferred);
  if(entries.length)order.selectedIndex=Math.max(0,index);
  displayFilmStrip(entries);
  updateFilmTimes();
  refreshSequenceButtons();
  revealFilmTile();
}
// Read and change the order in one transaction so another tab's edits survive.
// A saved copy is captured when added, including its embedded media.
async function readSequence(action='',id='',source='',change=null){
  const db=await database();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('projects',action?'readwrite':'readonly'),store=tx.objectStore('projects');
    const saved=action==='add' && source.startsWith(libraryPrefix);
    const copy=saved && store.get(source),meta=saved && store.get(previewPrefix+source.slice(libraryPrefix.length));
    const get=store.get(sequenceKey);let state,selected=id,failure;
    get.onsuccess=()=>{
      try{
        state=get.result??starterSequence();if(!action)return;
        const entries=state.entries,i=entries.findIndex(e=>e.id===id);
        if(action==='appendStory'){
          if(!change.entries.length)throw Error('Preview a film first.');
          selected=change.entries[0].id;
          entries.push(...change.entries);
        }else if(action==='undoStory'){
          if(state.revision!==change.revision||entries.slice(-change.ids.length).some((entry,n)=>entry.id!==change.ids[n]))
            throw Error('The sequence has changed. Remove individual scenes in Sequence instead.');
          entries.splice(-change.ids.length);
          selected=entries.at(-1)?.id;
        }else if(action==='replace'){
          if(state.revision!==change.expected)throw Error('The sequence changed while opening the film. Reopen Sequence and try again.');
          state.entries=change.entries;selected=change.entries[0]?.id;
        }else if(action==='transition'){
          if(i<1)throw Error('Select a scene after the first one.');
          entries[i].transition=change;
        }else if(action==='update'){
          if(i<0 || entries[i].editRevision!==change.prior)throw Error('This film scene changed. Save your edit as a project copy before reopening it.');
          entries[i]={id,name:entries[i].name,transition:entries[i].transition,scene:change.scene,seconds:change.seconds,editRevision:crypto.randomUUID()};
        }else if(action==='add'){
          selected=crypto.randomUUID();
          if(saved){
            if(!copy.result)throw Error('This saved copy is no longer available.');
            entries.push({id:selected,name:source.slice(libraryPrefix.length),scene:copy.result.scene,seconds:meta.result?.seconds});
          }else entries.push({id:selected,name:sequenceDemos[source].name,demo:source,seconds:sequenceDemos[source].seconds??8});
        }else{
          if(i<0)throw Error('The selected scene has moved. Reopen Sequence to refresh.');
          if(action==='remove'){entries.splice(i,1);selected=entries[Math.min(i,entries.length-1)]?.id;}
          else{
            const dest=action==='move'?entries.findIndex(e=>e.id===change):i+(action==='up'?-1:1);
            if(dest<0||dest>=entries.length)throw Error('Scene order changed. Reopen Sequence to refresh.');
            entries.splice(dest,0,...entries.splice(i,1));
          }
        }
        state.revision=crypto.randomUUID();store.put(state,sequenceKey);
      }catch(err){failure=err;tx.abort();}
    };
    tx.oncomplete=()=>resolve({state,selected});tx.onabort=()=>reject(failure||tx.error||Error('Could not access the sequence.'));
  });
}
async function editSequence(action='',change=null){
  if(sequenceBusy||sequenceRun)return;
  sequenceBusy=true;refreshSequenceButtons();
  try{
    const result=await readSequence(action,$('sequenceOrder').value,$('sequenceSource').value,change);
    sequenceState=result.state;showSequence(result.selected);
    if(action==='remove' && !sequenceState.entries.some(e=>e.id===filmEdit?.id))filmEdit=null;
    if(sequenceMovie?.revision!==sequenceState.revision)sequenceMovie=null;
  }catch(e){$('sequenceStatus').textContent=e.message;}
  finally{sequenceBusy=false;refreshSequenceButtons();}
}
for(const [id,action] of [['sequenceAdd','add'],['sequenceUp','up'],['sequenceDown','down'],['sequenceRemove','remove']])
  $(id).onclick=()=>editSequence(action);
$('sequenceOrder').onchange=()=>selectFilmTile($('sequenceOrder').value);
$('sequencePanel').ontoggle=()=>{if($('sequencePanel').open)editSequence();};
refreshSequenceSources([]);showSequence();

async function commitFilmScene(){
  if(!filmEdit)return;
  const binding=filmEdit,data=snapshot();
  if(data===binding.baseline)return;
  const change={prior:binding.revision,scene:JSON.parse(data),seconds:sceneLength()/project.fps};
  const {state}=await readSequence('update',binding.id,'',change);
  binding.revision=state.entries.find(e=>e.id===binding.id).editRevision;
  binding.baseline=data;sequenceState=state;sequenceMovie=null;
  showSequence();
}
async function filmAction(task){
  if(sequenceBusy||sequenceRun)return;
  sequenceBusy=true;refreshSequenceButtons();
  try{await task();}catch(err){$('sequenceStatus').textContent=err.message;setStatus(err.message);}
  finally{sequenceBusy=false;refreshSequenceButtons();}
}
$('sequenceEdit').onclick=()=>filmAction(async()=>{
  const id=$('sequenceOrder').value,alreadyEditing=filmEdit?.id===id;
  await commitFilmScene();
  if(alreadyEditing){$('sequenceStatus').textContent='Scene updated in this film.';return;}
  const {state}=await readSequence(),entry=state.entries.find(e=>e.id===id);
  if(!entry)throw Error('Choose a scene from the current sequence.');
  const {scene,prepared}=await prepareSequenceScene(entry);
  await openProject(scene,prepared);
  if(project!==scene)return;
  undoStack=[];redoStack=[];renderAll();
  filmEdit={id,revision:entry.editRevision,baseline:snapshot()};
  sequenceState=state;showSequence(id);setStatus('Editing '+entry.name+' in Sequence');
});

// Portable films contain materialized project snapshots. Even the bundled
// examples include their editable poses, baked dialogue and recordings.
const filmFormat='stickman-animator-film';
$('filmSave').onclick=()=>filmAction(async()=>{
  await commitFilmScene();
  const {state}=await readSequence();if(!state.entries.length)throw Error('Add a scene before saving a film.');
  const scenes=[];
  for(const entry of state.entries){
    const scene=entry.demo?(await prepareSequenceScene(entry)).scene:entry.scene;
    checkProjectMedia(scene);scenes.push({name:entry.name,transition:entry.transition,scene});
  }
  downloadBlob(new Blob([JSON.stringify({format:filmFormat,version:1,scenes})],{type:'application/json'}),'stickman-film.json');
  $('sequenceStatus').textContent='Saved editable film · '+scenes.length+' scenes';
});
const filmChooser=$('filmChooser');
$('filmOpen').onclick=()=>filmChooser.showModal();
$('filmCancel').onclick=()=>filmChooser.close();
$('filmBrowse').onclick=()=>$('filmFile').click();
async function replaceFilm(entries,expected){
  const {state,selected}=await readSequence('replace','','',{entries,expected});
  filmEdit=null;sequenceState=state;sequenceMovie=null;showSequence(selected);
}
$('filmStory').onclick=()=>filmAction(async()=>{
  filmChooser.close();
  const expected=sequenceState.revision;
  const entries=await underPressure();
  await replaceFilm(entries,expected);
  setStatus('Opened Under Pressure · 60 s');
});
$('filmExample').onclick=()=>filmAction(async()=>{
  filmChooser.close();
  const entries=starterSequence().entries.map(entry=>({...entry,id:crypto.randomUUID()}));
  await replaceFilm(entries,sequenceState.revision);
  setStatus('Opened the example film');
});
$('filmFile').onchange=()=>filmAction(async()=>{
  const file=$('filmFile').files[0];if(!file)return;
  $('filmFile').value='';filmChooser.close();
  const expected=sequenceState.revision;
  let doc;try{doc=JSON.parse(await file.text());}catch{throw Error('Choose a valid film JSON file.');}
  if(doc?.format!==filmFormat || doc.version!==1 || !Array.isArray(doc.scenes) || !doc.scenes.length)
    throw Error('Choose a film created with Save film.');
  const entries=[];
  for(const item of doc.scenes){
    try{
      if(typeof item?.name!=='string' || !item.name.trim())throw Error('Missing scene name.');
      if(item.transition!==undefined && !['cut','fade','dissolve'].includes(item.transition))throw Error('Unknown transition.');
      const part=await prepareSequenceScene({scene:item.scene});
      entries.push({id:crypto.randomUUID(),name:item.name,transition:item.transition,scene:part.scene,seconds:part.count/part.scene.fps});
    }catch(err){throw Error('Could not open scene '+(entries.length+1)+': '+err.message);}
  }
  await replaceFilm(entries,expected);setStatus('Opened '+file.name);
});

async function prepareSequenceScene(entry){
  const scene=upgrade(entry.demo?await sequenceDemos[entry.demo].build(entry.cupHeight):entry.scene);
  const prepared=await prepareProject(scene);
  const {voice,music,background,effect}=prepared;
  if(entry.demo)for(const actor of scene.figures)for(const line of actor.dialogue||[])bakeLine(line,effect(line.source));
  const count=sceneLength(scene,voice?.duration||0,music?.duration||0),[width,height]=PRESETS[scene.stage];
  return {prepared,scene,width,height,count,background,layers:{bg:true,fig:true,fg:true},
    media:{scene,voice,music,volume:scene.volume,effect},hasAudio:!!(voice||music||scene.effects?.length||scene.figures.some(f=>f.dialogue?.length))};
}
function drawFilmPart(c,w,h,part,frame){
  const scale=Math.min(w/part.width,h/part.height),dw=part.width*scale,dh=part.height*scale;
  c.save();c.fillStyle='#000';c.fillRect(0,0,w,h);c.translate((w-dw)/2,(h-dh)/2);
  c.beginPath();c.rect(0,0,dw,dh);c.clip();
  drawScene(c,dw,dh,frame,{noOnion:true,source:part});c.restore();
}
async function sequenceFilm(entries,signal,progress){
  let duration=0,count=0;
  const parts=[];
  for(const [index,entry] of entries.entries()){
    signal.throwIfAborted();progress('Preparing '+entry.name+'…');
    const part=await prepareSequenceScene(entry);
    part.start=duration;part.first=count;
    const seconds=part.count/part.scene.fps;
    const previous=parts.at(-1);
    if(previous && entry.transition && entry.transition!=='cut'){
      // Each boundary can use at most half of either neighbouring scene.
      const half=Math.min(.5,seconds/2,(previous.end-previous.start)/2);
      previous.outgoing={type:entry.transition,half,other:part,frame:0};
      part.incoming={type:entry.transition,half,other:previous,frame:previous.count-1};
    }
    // Sample blends smoothly even when the animation holds a pose for a second.
    const next=entries[index+1]?.transition;
    part.samples=part.incoming || (next && next!=='cut') ? Math.ceil(12/part.scene.fps) : 1;
    part.rate=part.scene.motionRate||part.scene.fps*part.samples;
    part.outputCount=outputFrames(seconds,part.rate);
    count+=part.outputCount;duration+=seconds;
    part.end=duration;parts.push(part);
  }
  const partAt=i=>parts.findLast(p=>i>=p.first);
  let edgeCanvas,cachedEdge;
  const [width,height]=videoDimensions(parts[0].scene.stage);
  return {count,duration,width,height,fps:Math.max(...parts.map(p=>p.rate)),signal,progress,
    hasAudio:parts.some(p=>p.hasAudio),cutAt:i=>partAt(i).first===i,
    time(i){if(i>=count)return duration;const p=partAt(i);return p.start+(i-p.first)/p.rate;},
    frameAt(t){
      const p=parts.findLast(p=>p.start<=t);
      return p.first+Math.min(p.outputCount-1,Math.floor((t-p.start)*p.rate+1e-8));
    },
    draw(c,w,h,i){
      const p=partAt(i),local=i-p.first;
      const pos=p.scene.motionRate?Math.min(p.count-1,local*p.scene.fps/p.rate):Math.floor(local/p.samples);
      drawFilmPart(c,w,h,p,pos);
      const elapsed=local/p.rate,remaining=p.end-p.start-elapsed;
      const edge=elapsed<remaining?p.incoming:p.outgoing;
      const distance=Math.min(elapsed,remaining);
      if(!edge || distance>=edge.half)return;
      const strength=1-distance/edge.half;
      c.save();
      if(edge.type==='fade'){
        c.globalAlpha=strength;c.fillStyle='#000';c.fillRect(0,0,w,h);
      }else{
        // Composite complete shots so titles and letterboxing blend with the picture.
        edgeCanvas??=document.createElement('canvas');
        if(cachedEdge!==edge || edgeCanvas.width!==w || edgeCanvas.height!==h){
          edgeCanvas.width=w;edgeCanvas.height=h;
          drawFilmPart(edgeCanvas.getContext('2d'),w,h,edge.other,edge.frame);
          cachedEdge=edge;
        }
        c.globalAlpha=strength/2;
        c.drawImage(edgeCanvas,0,0);
      }
      c.restore();
    },
    schedule(ctx,dest,from,to,when){
      const sources=[];
      for(const p of parts){
        const start=Math.max(from,p.start),end=Math.min(to,p.end);
        if(start<end)sources.push(...scheduleMix(ctx,dest,start-p.start,end-p.start,when+start-from,p.media));
      }
      return sources;
    }};
}
const seqDialog=$('sequenceDialog'),seqVideo=$('sequenceVideo');
$('sequenceFormatLabel').hidden=!mp4Mime;
let sequenceUrl=null;
function releaseSequenceVideo(){
  seqVideo.pause();seqVideo.removeAttribute('src');seqVideo.load();seqVideo.hidden=true;
  if(sequenceUrl){URL.revokeObjectURL(sequenceUrl);sequenceUrl=null;}
}
$('sequenceClose').onclick=()=>seqDialog.close();
seqDialog.onclose=()=>{if(!seqDialog.open){sequenceRun?.abort();releaseSequenceVideo();}};
async function runSequence(exporting){
  if(sequenceRun||sequenceBusy||recordingWebm)return;
  if(playing)stop();
  const run=new AbortController();sequenceRun=run;refreshSequenceButtons();
  const format=exporting && mp4Mime ? $('sequenceFormat').value : 'WebM';
  const mp4=format==='MP4';
  const progress=msg=>{
    $('sequenceProgress').textContent=mp4 ? msg+' Keep this tab visible.' : msg;
  };
  progress('Preparing sequence…');seqDialog.showModal();
  try{
    await commitFilmScene();
    const {state}=await readSequence();sequenceState=state;showSequence();
    if(!state.entries.length)throw Error('Add a scene to the sequence first.');
    let movie=sequenceMovie;
    if(mp4 || movie?.revision!==state.revision){
      const film=await sequenceFilm(state.entries,run.signal,progress);
      run.signal.throwIfAborted();
      const canvas=document.createElement('canvas');canvas.width=film.width;canvas.height=film.height;
      const {movie:blob}=await renderVideo(canvas,film,format);
      run.signal.throwIfAborted();
      movie={revision:state.revision,blob,seconds:film.duration};
      if(!mp4)sequenceMovie=movie;
    }
    run.signal.throwIfAborted();
    const message=state.entries.length+' scene'+(state.entries.length===1?'':'s')+' · '+sequenceSeconds(movie.seconds);
    if(exporting){
      seqDialog.close();
      if(mp4)presentMp4(movie.blob,'stickman-sequence.mp4', 'My animated film');
      else downloadBlob(movie.blob,'stickman-sequence.webm');
      if(typeof animatorUsage!=='undefined')animatorUsage.count('video-exports');
      $('sequenceStatus').textContent=message+' · '+format+' exported';
    }else{
      progress(message);sequenceUrl=URL.createObjectURL(movie.blob);
      seqVideo.src=sequenceUrl;seqVideo.hidden=false;
      try{await seqVideo.play();}catch(e){
        if(e.name==='NotAllowedError')progress(message+' · Press Play to start.');
        else throw e;
      }
    }
  }catch(err){if(!run.signal.aborted)progress('Could not prepare sequence. '+err.message);}
  finally{sequenceRun=null;refreshSequenceButtons();}
}
$('sequencePlay').onclick=()=>runSequence(false);
$('sequenceExport').onclick=()=>runSequence(true);
