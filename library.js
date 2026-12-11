'use strict';

// Named snapshots share the local store with drafts and the manual browser save.
const libraryPrefix='library/';
const previewPrefix='preview/';
let activeCopy=null, libraryBusy=false, previewRequest=0;
function captureLibraryPreview(){
  const scale=200/Math.max(stageW,stageH);
  const canvas=exportCanvas(Math.round(stageW*scale),Math.round(stageH*scale),frameIndex);
  return {thumbnail:canvas.toDataURL('image/png'),frame:frameIndex+1,
    seconds:sceneLength()/project.fps,savedAt:Date.now()};
}
async function showLibraryPreview(){
  const token=++previewRequest,name=$('libraryList').value;
  const preview=$('libraryPreview'),still=$('libraryStill'),details=$('libraryDetails');
  preview.hidden=true;still.hidden=true;still.removeAttribute('src');details.textContent='';
  if(!name)return;
  const db=await database();
  const meta=await new Promise((resolve,reject)=>{
    const req=db.transaction('projects').objectStore('projects').get(previewPrefix+name);
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
  if(token!==previewRequest||name!==$('libraryList').value)return;
  preview.hidden=false;
  if(!meta){details.textContent='Open and update this older copy to add a preview.';return;}
  still.src=meta.thumbnail;still.hidden=false;
  const saved=new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'}).format(meta.savedAt);
  details.textContent=meta.seconds.toLocaleString(undefined,{maximumFractionDigits:2})+' s · Frame '+meta.frame+' · Saved '+saved;
}

function detachLibraryCopy(){
  activeCopy=null;
  $('libraryName').value='';
  updateLibraryButtons();
}
function updateLibraryButtons(){
  refreshTemplateButtons();
  const name=$('libraryList').value;
  $('libraryOpen').disabled=libraryBusy||!name;
  $('libraryUpdate').disabled=libraryBusy||!activeCopy||activeCopy.name!==name;
  $('libraryCreate').disabled=libraryBusy;
  $('libraryRename').disabled=libraryBusy||!name||!$('libraryNewName').value.trim()||$('libraryNewName').value.trim()===name;
  $('libraryList').disabled=libraryBusy||!$('libraryList').options.length;
  $('libraryState').textContent=activeCopy?'Editing copy “'+activeCopy.name+'”':'';
}
async function libraryKeys(prefix){
  const db=await database();
  return new Promise((resolve,reject)=>{
    const request=db.transaction('projects').objectStore('projects').getAllKeys(
      IDBKeyRange.bound(prefix,prefix.slice(0,-1)+'0',false,true));
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}
async function libraryRecord(key){
  const db=await database();
  return new Promise((resolve,reject)=>{
    const request=db.transaction('projects').objectStore('projects').get(key);
    request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
  });
}
async function listLibrary(preferred=$('libraryList').value){
  const names=(await libraryKeys(libraryPrefix)).map(key=>key.slice(libraryPrefix.length));
  const list=$('libraryList');
  list.replaceChildren(...names.map(name=>new Option(name,name)));
  if(names.includes(preferred))list.value=preferred;
  refreshSequenceSources(names);
  updateLibraryButtons();
  await showLibraryPreview();
}
async function writeLibrary(name,prior){
  const scene=structuredClone(project),preview=captureLibraryPreview();
  const db=await database(),key=libraryPrefix+name;
  const revision=crypto.randomUUID();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('projects','readwrite'),store=tx.objectStore('projects');
    let message='';
    tx.oncomplete=()=>resolve({name,revision});
    tx.onabort=()=>reject(Error(message||(tx.error?.name==='ConstraintError'?
      'That name already exists. Choose another copy name.':'Could not save the copy. Download your project to keep it.')));
    const record={revision,scene};
    store.put(preview,previewPrefix+name);
    if(!prior){store.add(record,key);return;}
    const get=store.get(key);
    get.onsuccess=()=>{
      if(get.result?.revision!==prior.revision){
        message='This copy changed in another tab. Save a new copy or reopen it before updating.';tx.abort();return;
      }
      store.put(record,key);
    };
  });
}
async function libraryAction(task){
  if(libraryBusy)return;
  libraryBusy=true;updateLibraryButtons();
  try{await task();}
  catch(err){setStatus(err.message);}
  finally{libraryBusy=false;updateLibraryButtons();}
}
$('libraryCreate').onclick=()=>libraryAction(async()=>{
  const name=$('libraryName').value.trim()||project.name.trim()||'Untitled';
  const scene=project,copy=await writeLibrary(name,null);
  if(scene===project){activeCopy=copy;$('libraryName').value=name;}
  await listLibrary(name);setStatus('Saved library copy “'+name+'”');
});
$('libraryUpdate').onclick=()=>libraryAction(async()=>{
  const prior=activeCopy;if(!prior||prior.name!==$('libraryList').value)return;
  const copy=await writeLibrary(prior.name,prior);
  if(activeCopy===prior)activeCopy=copy;
  await showLibraryPreview();
  setStatus('Updated library copy “'+prior.name+'”');
});
$('libraryOpen').onclick=()=>libraryAction(async()=>{
  const name=$('libraryList').value;
  const record=await libraryRecord(libraryPrefix+name);
  if(!record){await listLibrary();throw Error('This copy is no longer available');}
  await openProject(record.scene);
  undoStack=[];redoStack=[];renderAll();
  activeCopy={name,revision:record.revision};$('libraryName').value=name;
  setStatus('Opened library copy “'+name+'”');
});
$('libraryList').onchange=()=>{
  $('libraryNewName').value='';updateLibraryButtons();
  showLibraryPreview().catch(()=>setStatus('Could not read the saved preview.'));
};
$('libraryNewName').oninput=updateLibraryButtons;
$('libraryRename').onclick=()=>libraryAction(async()=>{
  const oldName=$('libraryList').value,name=$('libraryNewName').value.trim();
  if(!oldName||!name||name===oldName)return;
  const db=await database();
  const revision=await new Promise((resolve,reject)=>{
    const tx=db.transaction('projects','readwrite'),store=tx.objectStore('projects');
    const source=store.get(libraryPrefix+oldName),preview=store.get(previewPrefix+oldName);
    let message='';
    tx.oncomplete=()=>resolve(source.result.revision);
    tx.onabort=()=>reject(Error(message||(tx.error?.name==='ConstraintError'?
      'That name already exists. Choose another copy name.':'Could not rename this copy.')));
    preview.onsuccess=()=>{
      if(!source.result){message='That copy has moved. Refresh the library list.';tx.abort();return;}
      store.add(source.result,libraryPrefix+name);
      if(preview.result)store.put(preview.result,previewPrefix+name);
      store.delete(libraryPrefix+oldName);store.delete(previewPrefix+oldName);
    };
  });
  if(activeCopy?.name===oldName){
    if(activeCopy.revision===revision){activeCopy={name,revision};$('libraryName').value=name;}
    else detachLibraryCopy();
  }
  $('libraryNewName').value='';await listLibrary(name);setStatus('Renamed library copy to “'+name+'”');
});

// Store only the opening layout and camera track, even when saving mid-action.
const templatePrefix='template/';
function sceneTemplate(scene){
  const {stage,fps,bgColor,bgImage,scenery,cupShelf,camera,shots,frameFraming}=scene;
  const figures=scene.figures.map(actor=>{
    const pose={...poseAt(actor,0),key:true,caption:'',bubble:false,mouth:0};
    delete pose.transition;
    const figure={id:actor.id,name:actor.name,color:actor.color,look:actor.look,frames:[pose]};
    if(!actorOnStage(actor,0))figure.visibility=[{frame:0,visible:false}];
    return figure;
  });
  const props=(scene.props||[]).map(prop=>{
    const first=prop.keys[0];
    const position=propTransform(first,first.frame,scene);
    const key={...stageKey(0,position.x,position.y),angle:position.angle,
      size:first.size,gripX:first.gripX,gripY:first.gripY};
    if(prop.kind==='board')Object.assign(key,{letters:first.letters||0,boardText:first.boardText});
    if(prop.kind==='lamp')key.lit=first.lit!==false;
    if(prop.kind==='door')key.open=doorOpenness(first,first.frame);
    if(first.support)key.support={...first.support};
    if(prop.kind==='bike')Object.assign(key,{reverse:first.reverse,wheel:position.wheel??first.wheel,crank:position.crank??first.crank});
    return {...prop,keys:[key]};
  });
  const setup=structuredClone({stage,fps,bgColor,bgImage,scenery,sceneStyle:scene.sceneStyle,bgBlur:scene.bgBlur,cupShelf,figures,props,
    camera,shots,frameFraming});
  if(scenery==='route18')setup.passingBus=false;
  // Retain the length of the last shot when the original poses are removed.
  if(shots?.length || frameFraming){
    const length=sceneLength(scene,0,0);
    if(setup.camera.length<length)setup.camera[length-1]=null;
  }
  return setup;
}
const templateList=$('templateList');
function refreshTemplateButtons(){
  $('templateStart').disabled=libraryBusy;
  $('templateSave').disabled=libraryBusy;
  templateList.disabled=libraryBusy;
  $('templateRemove').hidden=!templateList.value.startsWith(templatePrefix);
  $('templateRemove').disabled=libraryBusy;
}
templateList.onchange=refreshTemplateButtons;
async function listTemplates(preferred=templateList.value){
  const keys=await libraryKeys(templatePrefix);
  templateList.replaceChildren(new Option('Bus stop','bus'),new Option('Forest clearing','forest'),new Option('Evening living room','evening'),new Option('School classroom','classroom'),new Option('Podcast studio','podcast'),
    ...keys.map(key=>new Option(key.slice(templatePrefix.length),key)));
  if([...templateList.options].some(option=>option.value===preferred))templateList.value=preferred;
  refreshTemplateButtons();
}
$('templatePanel').ontoggle=()=>{
  if($('templatePanel').open && !libraryBusy)libraryAction(()=>listTemplates());
};
async function writeTemplate(key,setup){
  const db=await database();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('projects','readwrite'),store=tx.objectStore('projects');
    tx.oncomplete=resolve;
    tx.onabort=()=>reject(Error(tx.error?.name==='ConstraintError'?
      'That template name is taken. Choose a different name.':'Could not change the saved templates.'));
    if(setup)store.add(setup,key);
    else store.delete(key);
  });
}
$('templateSave').onclick=()=>libraryAction(async()=>{
  const name=$('templateName').value.trim() || project.name.trim() || 'Untitled';
  if(['Bus stop','Forest clearing','Evening living room','School classroom','Podcast studio'].includes(name))throw Error(name+' is built in. Choose a different template name.');
  const key=templatePrefix+name;
  await writeTemplate(key,sceneTemplate(project));
  await listTemplates(key);
  $('templateName').value='';
  setStatus('Saved template “'+name+'” in this browser');
});
$('templateStart').onclick=()=>libraryAction(async()=>{
  const key=templateList.value;
  const name=templateList.selectedOptions[0].text;
  const setup=key==='podcast'?podcastSetup():key==='classroom'?classroomSetup():key==='evening'?eveningSetup():key==='forest'?forestSetup():key==='bus'?sceneTemplate(upgrade(busStopDemo())):await libraryRecord(key);
  if(!setup){await listTemplates();throw Error('This template is no longer available.');}
  if(playing)stop();
  const previous=historyEntry();
  await openProject({...setup,name:name+' · New scene'});
  undoStack=[previous];redoStack=[];renderAll();scheduleSave();
  setStatus('New scene from “'+name+'”');
});
$('templateRemove').onclick=()=>libraryAction(async()=>{
  const key=templateList.value;
  if(!key.startsWith(templatePrefix) || !confirm('Remove “'+templateList.selectedOptions[0].text+'” from this browser?'))return;
  await writeTemplate(key,null);
  await listTemplates();
  setStatus('Removed template');
});

function refreshLibraryList(){
  if(!libraryBusy)listLibrary().catch(()=>{updateLibraryButtons();setStatus('Browser library unavailable. Use Download project to save.');});
}
window.addEventListener('focus',refreshLibraryList);
