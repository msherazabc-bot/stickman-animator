'use strict';
(async()=>{
  const checks=[],key='workspace-check';
  const check=(ok,msg)=>{if(!ok)throw Error(msg+' / '+$('status').textContent+' / '+$('galleryNote').textContent);checks.push(msg);};
  const change=(id,value)=>{$(id).value=value;$(id).dispatchEvent(new Event('change'));};
  const cards=()=>[...$('galleryGrid').querySelectorAll('.scene-card')];
  const card=name=>cards().find(c=>c.querySelector('strong').textContent===name);
  const tab=name=>document.querySelector('[data-gallery="'+name+'"]').onclick();
  const wait=ms=>new Promise(done=>setTimeout(done,ms));
  try{
    if(!sessionStorage.getItem(key)){
      check(document.body.dataset.mode==='beginner','Beginner by default');
      await $('openGallery').onclick();
      await Promise.all(cards().map(c=>c.querySelector('img').decode()));
      check(gallery.open && cards().length===galleryDemos.length && cards().every(c=>c.querySelector('img').naturalWidth>0),'All example cards have previews');
      check(card('Same Soup').nextElementSibling===card('Who Put Friday on the Flyer?'),'Podcast examples are adjacent');
      await card('The Funniest Interview').onclick();
      check(!gallery.open && playing && sceneLength()===288,'Gallery plays the new interview');
      stop();seekFrame(168);
      const before=snapshot();
      $('facePanel').open=$('faceDetails').open=true;
      check(!$('faceEyes').checkVisibility(),'Beginner hides Fine-tune');
      change('editorMode','advanced');
      check($('faceEyes').checkVisibility() && snapshot()===before && frameIndex===168,'Advanced reveals Fine-tune without changing the scene');
      change('projectName','Manual project');await $('saveBtn').onclick();
      $('libraryName').value='Pinned';await $('libraryCreate').onclick();
      change('projectName','Unsaved draft');seekFrame(168);
      await $('phoneDemo').onclick();stop();await flushDraft();
      check((await readLocal()).name==='Manual project','Switching demos preserves the manual slot');
      sessionStorage.setItem(key,JSON.stringify(checks));location.reload();return;
    }
    checks.push(...JSON.parse(sessionStorage.getItem(key)));
    for(let i=0;i<100 && $('resumeDraft').hidden;i++)await wait(50);
    check($('editorMode').value==='advanced','Mode persists across reload');
    check($('resumeDraft').textContent.includes('Unsaved draft'),'Resume offered after reload');
    await $('resumeDraft').onclick();
    check(project.name==='Unsaved draft' && frameIndex===168 && project.figures[0].dialogue.length===3,'Resume restores frame and dialogue');
    await $('openGallery').onclick();await tab('saved');
    check(cards().length===2 && card('Pinned') && card('Manual project') && cards().every(c=>c.querySelector('img')),'Two independent saved previews');
    await card('Pinned').onclick();check(activeCopy?.name==='Pinned','Open named copy');
    await $('openGallery').onclick();await tab('saved');await card('Manual project').onclick();
    check(!gallery.open && project.name==='Manual project' && !activeCopy,'Open the manual save from its picture');
    await $('newBtn').onclick();await $('loadBtn').onclick();
    check(project.name==='Manual project','Load saved retrieves manual save');
    await $('openGallery').onclick();await tab('recovery');await card('Unsaved draft').onclick();
    check(project.name==='Unsaved draft' && frameIndex===168,'Recover another copy from the gallery');
    change('projectName','Debounced');await wait(700);await latestWrite;
    check((await draftRecords())[0].name==='Debounced' && $('draftState').textContent==='Draft saved','Timed draft write');
    check($('resumeDraft').hidden,'No redundant Resume button for the current draft');
    await $('newBtn').onclick();
    $('undoBtn').click();await flushDraft();
    check(project.name==='Debounced' && (await draftRecords()).filter(r=>r.name==='Debounced').length===1,'Undo across a project switch keeps the same draft');
    for(let i=0;i<6;i++){
      await $('newBtn').onclick();change('projectName','Draft '+i);await flushDraft();
    }
    const records=await draftRecords();
    check(records.length===5 && records[0].name==='Draft 5' && records[4].name==='Draft 1','Keep five editing sessions');
    check((await readLocal()).name==='Manual project','Recovery rotation leaves manual project intact');
    const write=writeDraft;
    try{
      writeDraft=()=>Promise.reject(Error('Quota'));
      change('projectName','Temporary');await flushDraft();
      check($('draftState').classList.contains('storage-warning') && (await draftRecords())[0].temporary,'Storage warning and temporary draft');
      await $('newBtn').onclick();await openRecovered(records[0].id);
      check(project.name==='Temporary','Temporary draft can be recovered in this tab');
    }finally{writeDraft=write;}
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  }catch(e){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:e.stack})});}
})();
