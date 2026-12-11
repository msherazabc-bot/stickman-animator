'use strict';

const gallery=$('projectGallery'),galleryGrid=$('galleryGrid');
const galleryDemos=[
  ['classroom','classroomDemo',180],['podcast','podcastDemo',12],['friday','fridayDemo'],['evening','eveningDemo',177],['forest','forestDemo',110],['hill','hillDemo',62],
  ['interview','interviewDemo',26],['bench','benchDemo',327],['coffee','coffeeDemo',57],
  ['phone','phoneDemo',35],['bus','sampleBtn',64],['handover','handoverDemo',42]
];
const galleryStills=new Map();
let galleryPage=0,openingCard=false;
const modeKey='stickman.editorMode';
function editorMode(mode){
  document.body.dataset.mode=mode==='advanced'?'advanced':'beginner';
  $('editorMode').value=document.body.dataset.mode;
  if(typeof renderAll==='function'&&!playing)renderAll();
}
$('editorMode').onchange=()=>{
  editorMode($('editorMode').value);
  try{localStorage.setItem(modeKey,$('editorMode').value);}catch{/* Session only. */}
};
let firstMode='beginner';
try{firstMode=localStorage.getItem(modeKey)||firstMode;}catch{}
editorMode(firstMode);

function exampleStill(id,frame){
  if(sequenceDemos[id].thumbnail)return sequenceDemos[id];
  if(!galleryStills.has(id)){
    const scene=upgrade(sequenceDemos[id].build()),[width,height]=PRESETS[scene.stage];
    const still=document.createElement('canvas'),scale=440/Math.max(width,height);
    still.width=Math.round(width*scale);still.height=Math.round(height*scale);
    const source={scene,width,height,background:null,layers:{fig:true,bg:true,fg:true}};
    drawScene(still.getContext('2d'),still.width,still.height,Math.min(frame,sceneLength(scene,0,0)-1),{source,noOnion:true});
    galleryStills.set(id,{thumbnail:still.toDataURL('image/png'),seconds:sceneLength(scene,0,0)/scene.fps});
  }
  return galleryStills.get(id);
}
function galleryCard(name,meta,label,open){
  const b=document.createElement('button'),image=document.createElement('span');
  b.className='scene-card';image.className='scene-image';
  if(meta?.thumbnail){
    const img=document.createElement('img');img.alt='';img.src=meta.thumbnail;
    image.append(img);
  }else image.textContent=name.slice(0,1).toUpperCase();
  if(meta?.seconds){
    const length=document.createElement('span');
    length.textContent=Number(meta.seconds.toFixed(1))+' s';image.append(length);
  }
  const title=document.createElement('strong'),sub=document.createElement('small');
  title.textContent=name;sub.textContent=label;b.append(image,title,sub);
  b.onclick=async()=>{
    if(openingCard)return;
    openingCard=true;b.setAttribute('aria-busy','true');$('galleryNote').textContent='Opening '+name+'…';
    try{
      const ok=await open();
      if(ok===false)throw Error($('status').textContent);
      gallery.close();
    }catch(e){$('galleryNote').textContent=e.message;}
    finally{openingCard=false;b.removeAttribute('aria-busy');}
  };
  return b;
}
function galleryDate(meta){
  return meta?.savedAt?new Date(meta.savedAt).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}):'';
}
async function showGallery(section){
  if(openingCard)return;
  const token=++galleryPage;
  if(!gallery.open){
    if(playing)stop();
    gallery.showModal();
  }
  for(const b of gallery.querySelectorAll('[data-gallery]'))b.setAttribute('aria-pressed',String(b.dataset.gallery===section));
  galleryGrid.replaceChildren();galleryGrid.scrollTop=0;
  const note=$('galleryNote');
  note.textContent='Loading…';
  try{
    const cards=[];
    if(section==='examples'){
      for(const [id,button,frame] of galleryDemos){
        const demo=sequenceDemos[id];
        cards.push(galleryCard(demo.name,exampleStill(id,frame),'Play example',async()=>{
          const previous=project;await $(button).onclick();return project!==previous;
        }));
      }
      note.textContent='Open a fresh, editable scene. Your saved projects stay separate.';
    }else if(section==='saved'){
      const [manual,meta,keys]=await Promise.all([readLocal(),libraryRecord('manual/preview'),libraryKeys(libraryPrefix)]);
      if(token!==galleryPage)return;
      if(manual)cards.push(managedCard(galleryCard(manual.name||'Untitled',meta,'Browser save · '+galleryDate(meta),async()=>{
        const previous=project;await $('loadBtn').onclick();return previous!==project;
        }),manual.name||'Untitled',meta,true));
      const copies=await Promise.all(keys.map(async key=>{
        const name=key.slice(libraryPrefix.length);
        return {name,preview:await libraryRecord(previewPrefix+name)};
      }));
      if(token!==galleryPage)return;
      for(const {name,preview} of copies.sort((a,b)=>(b.preview?.savedAt||0)-(a.preview?.savedAt||0))){
        cards.push(managedCard(galleryCard(name,preview,galleryDate(preview)||'Saved copy',async()=>{
          await listLibrary(name);
          if($('libraryList').value!==name)throw Error('This copy is no longer available.');
          const previous=project;await $('libraryOpen').onclick();return project!==previous;
        }),name,preview));
      }
      note.textContent=cards.length?'Saved in this browser. Use Download project for a portable backup.':'Save a project with Save (browser) or Project library → Save new copy.';
    }else{
      await flushDraft();
      const records=await draftRecords();
      if(token!==galleryPage)return;
      for(const meta of records)cards.push(galleryCard(meta.name,meta,
        (meta.temporary?'Only in this tab · ':'')+'Frame '+meta.frame+' · '+galleryDate(meta),()=>openRecovered(meta.id)));
      note.textContent=cards.length?'Your five most recent drafts. Recovering opens a copy at the saved frame.':'No drafts yet. Edit a scene to start an automatic draft.';
    }
    if(token===galleryPage)galleryGrid.replaceChildren(...cards);
  }catch(e){if(token===galleryPage)note.textContent='Could not load this view. '+e.message;}
}
$('openGallery').onclick=()=>showGallery('examples');
$('closeGallery').onclick=()=>gallery.close();
for(const button of gallery.querySelectorAll('[data-gallery]'))button.onclick=()=>showGallery(button.dataset.gallery);
gallery.onclose=()=>{if(!gallery.open)galleryPage++;};

function managedCard(card,name,meta,manual=false){
  const slot=document.createElement('div'),button=document.createElement('button');
  slot.className='project-slot';button.className='manage';button.textContent='Manage';
  button.setAttribute('aria-label','Manage '+name);
  button.onclick=()=>manageProject(name,meta,manual);
  slot.append(card,button);return slot;
}
function manageProject(name,meta,manual){
  const dialog=$('manageCopy'),input=$('manageName'),del=$('manageDelete'),note=$('manageNote');
  $('manageSource').textContent=(manual?'Browser save · ':'Saved copy · ')+name;
  input.value=name.slice(0,95)+' copy';note.textContent=manual?'Rename changes the project inside the browser save. Duplicate creates a named copy.':'Changes apply to the saved copy only.';
  let confirming=false,busy=false;
  del.textContent='Delete';
  for(const id of ['manageLabel','manageDuplicate','manageRename'])$(id).hidden=false;
  $('manageCancel').onclick=()=>dialog.close();
  async function commit(action){
    if(busy)return;
    const next=input.value.trim();
    if(action!=='delete'&&(!next||next===name)){note.textContent='Enter a different name.';return;}
    if(action==='delete'&&!confirming){
      confirming=true;del.textContent='Confirm delete';
      for(const id of ['manageLabel','manageDuplicate','manageRename'])$(id).hidden=true;
      note.textContent='Delete this saved project permanently? The open scene and recovery drafts will stay available.';
      $('manageCancel').focus();return;
    }
    busy=true;
    try{
      const db=await database(),revision=crypto.randomUUID();
      const key=manual?'current':libraryPrefix+name,poster=manual?'manual/preview':previewPrefix+name;
      let oldRevision;
      await new Promise((resolve,reject)=>{
        const tx=db.transaction('projects','readwrite'),store=tx.objectStore('projects');
        let error='';
        tx.onabort=()=>reject(Error(error||(tx.error?.name==='ConstraintError'?'That copy name is taken.':'Could not update this project.')));
        tx.oncomplete=resolve;
        const read=store.get(key),still=store.get(poster);
        still.onsuccess=()=>{
          const data=read.result;
          if(!data || still.result?.savedAt!==meta?.savedAt){
            error='This project changed. Reopen My projects and try again.';tx.abort();return;
          }
          oldRevision=data.revision;
          if(action==='rename'&&manual){
            store.put({...data,name:next},key);
            store.put({...still.result,savedAt:Date.now()},poster);return;
          }
          if(action!=='delete'){
            store.add({revision,scene:manual?data:data.scene},libraryPrefix+next);
            store.put({...still.result,savedAt:Date.now()},previewPrefix+next);
          }
          if(action!=='duplicate'){store.delete(key);store.delete(poster);}
        };
      });
      if(!manual&&activeCopy?.name===name&&action!=='duplicate'){
        if(action==='rename'&&activeCopy.revision===oldRevision){activeCopy={name:next,revision};$('libraryName').value=next;}
        else detachLibraryCopy();
      }
      dialog.close();await listLibrary(activeCopy?.name);await showGallery('saved');
    }catch(e){note.textContent=e.message;}
    finally{busy=false;}
  }
  $('manageDuplicate').onclick=()=>commit('duplicate');
  $('manageRename').onclick=()=>commit('rename');del.onclick=()=>commit('delete');
  dialog.showModal();input.focus();input.select();
}
