'use strict';

// The existing "current" key belongs exclusively to Save (browser). A draft
// belongs to one editing session, so two tabs never write the same draft.
const recoveryKey='recovery/index',recoveryLimit=5;
let draftId=crypto.randomUUID(),pendingDraft=false,draftVersion=0;
let latestWrite=Promise.resolve(),draftDb,lastDraft;
const temporaryDrafts=new Map();
function draftStatus(message,problem=false){
  $('draftState').textContent=message;
  $('draftState').classList.toggle('storage-warning',problem);
}
function updateResume(meta){
  const button=$('resumeDraft');
  lastDraft=meta;
  button.hidden=!meta||meta.id===draftId;
  if(button.hidden)return;
  button.textContent='Resume '+meta.name;
  button.title='Recover '+meta.name+' · '+new Date(meta.savedAt).toLocaleString();
  button.onclick=()=>openRecovered(meta.id);
}
function beginDraft(id=crypto.randomUUID()){
  clearTimeout(saveTimer);pendingDraft=false;draftId=id;draftVersion++;
  updateResume(lastDraft);draftStatus('');clearUnsaved();
}
function scheduleSave(){
  pendingDraft=true;draftVersion++;
  clearTimeout(saveTimer);
  draftStatus('Saving draft…');
  saveTimer=setTimeout(flushDraft,450);
}
function writeDraft(db,scene,meta){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('projects','readwrite'),store=tx.objectStore('projects');
    tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
    const index=store.get(recoveryKey);
    index.onsuccess=()=>{
      const records=[meta,...(index.result||[]).filter(r=>r.id!==meta.id)];
      store.put(scene,'draft/'+meta.id);
      store.put(records.slice(0,recoveryLimit),recoveryKey);
      for(const old of records.slice(recoveryLimit))store.delete('draft/'+old.id);
    };
  });
}
function flushDraft(){
  if(!pendingDraft)return latestWrite;
  clearTimeout(saveTimer);pendingDraft=false;
  // Snapshot before awaiting storage. A demo can replace the stage immediately.
  const scene=structuredClone(project),version=draftVersion;
  const meta={id:draftId,name:scene.name?.trim()||'Untitled',savedAt:Date.now(),frame:frameIndex+1,seconds:sceneLength()/scene.fps};
  try{Object.assign(meta,captureLibraryPreview());}catch{/* A failed preview must not block recovery. */}
  async function persist(){
    try{
      const db=draftDb??await database();
      await writeDraft(db,scene,meta);
      temporaryDrafts.delete(meta.id);
      if(version===draftVersion){clearUnsaved();draftStatus('Draft saved');}
    }catch{
      temporaryDrafts.delete(meta.id);
      temporaryDrafts.set(meta.id,{scene,meta:{...meta,temporary:true}});
      if(temporaryDrafts.size>recoveryLimit)temporaryDrafts.delete(temporaryDrafts.keys().next().value);
      draftStatus('Draft only in this tab · Download project',true);
    }
    updateResume(meta);
  }
  latestWrite=persist();
  return latestWrite;
}
async function draftRecords(){
  const disk=await libraryRecord(recoveryKey).catch(()=>[]);
  return [...Array.from(temporaryDrafts.values(),v=>v.meta),...(disk||[]).filter(m=>!temporaryDrafts.has(m.id))]
    .sort((a,b)=>b.savedAt-a.savedAt).slice(0,recoveryLimit);
}
async function openRecovered(id){
  try{
    await flushDraft();
    const temp=temporaryDrafts.get(id);
    const meta=(await draftRecords()).find(m=>m.id===id);
    const data=temp?structuredClone(temp.scene):await libraryRecord('draft/'+id);
    if(!data)throw Error('Draft is no longer available. Reopen the gallery.');
    await openProject(data);
    if(lastDraft?.id===id)updateResume(null);
    undoStack=[];redoStack=[];gotoFrame((meta?.frame||1)-1);
    setStatus('Recovered '+project.name+' · Save new copy to keep it');
    return true;
  }catch(e){setStatus(e.message);return false;}
}
async function initRecovery(){
  try{
    draftDb=await database();
    const records=await draftRecords();
    if(!draftVersion)updateResume(records[0]);
  }catch{draftStatus('Storage unavailable · Download project',true);}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushDraft();});
window.addEventListener('pagehide',flushDraft);
