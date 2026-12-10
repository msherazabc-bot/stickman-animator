'use strict';

(async()=>{
  const checks=[];
  const check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
  const click=id=>$(id).onclick();
  const imageAt=i=>exportCanvas(270,480,i).toDataURL();
  const list=$('templateList');
  const name='Route 18 studio';
  const firstPass=!sessionStorage.getItem('templateChecks');
  const sheet=document.createElement('canvas');
  sheet.width=810;sheet.height=480;
  const capture=(i,col)=>sheet.getContext('2d').drawImage(exportCanvas(270,480,i),270*col,0);
  try{
    editorMode('advanced');
    $('templatePanel').closest('.project-library').open=true;
    $('templatePanel').open=true;
    await new Promise(r=>setTimeout(r,60));
    while(libraryBusy)await new Promise(r=>setTimeout(r,20));
    if(firstPass){
      check(list.value==='bus' && $('templateRemove').hidden,'Bus stop is available in a fresh browser');
      await click('sampleBtn');stop();seekFrame(24);
      $('splitShot').click();
      $('camZoom').value='1.25';$('camZoom').dispatchEvent(new Event('input'));
      $('camX').value='-10';$('camX').dispatchEvent(new Event('input'));
      seekFrame(58);
      $('libraryName').value='Original';await click('libraryCreate');
      const original=snapshot();
      $('templateName').value=name;await click('templateSave');
      check(snapshot()===original && frameIndex===58 && activeCopy?.name==='Original',
        'Saving during the lift preserves the project, playhead and named copy');
      check(list.value===templatePrefix+name && !$('templateRemove').hidden,'Custom template appears in the library');
      $('templateName').value=name;await click('templateSave');
      check($('status').textContent.includes('taken') && list.length===5,'Duplicate names cannot overwrite a template');
      sessionStorage.setItem('templateChecks',JSON.stringify(checks));location.reload();return;
    }
    checks.push(...JSON.parse(sessionStorage.getItem('templateChecks')));
    list.value=templatePrefix+name;list.onchange();
    check(list.selectedIndex===4,'Saved template survives reloading the editor');
    await click('libraryOpen');
    const source=project;
    const cameras=Array.from({length:96},(_,i)=>cameraAt(i,source));
    await click('templateStart');
    check(!playing && !activeCopy && !filmEdit && frameIndex===0 && $('libraryUpdate').disabled,
      'New scene opens independently on frame one');
    check(project.stage===source.stage && project.fps===12 && project.scenery==='route18' &&
      project.cupShelf && project.bgColor===source.bgColor && sceneLength()===96,'Bus-stop set and stage timing match the original');
    check(cameras.every((cam,i)=>JSON.stringify(cameraAt(i))===JSON.stringify(cam)) &&
      cameraAt(23).camZoom===1 && cameraAt(24).camZoom===1.25 && cameraAt(24).camX===-10,
      'All 96 camera views match, including the custom frame 25 cut');
    const cup=currentProp();
    check(cup.keys.length===1 && JSON.stringify(cup.keys[0])===JSON.stringify(source.props[0].keys[0]) &&
      attachmentAt(cup,58).hand==='stage','Cup stays on the shelf with the original grip throughout');
    check(project.figures.every(f=>f.frames.length===1 && !f.clips && !f.dialogue && !f.face) &&
      !project.titles?.length && !project.captions.length && !project.dialogueAssets && !project.effects?.length &&
      !project.rehearsal && !hasSceneAudio(),'New scene starts without animation, titles, dialogue or sound');
    check(imageAt(25)===imageAt(53),'No passing bus or inherited motion plays behind the new scene');
    capture(0,0);capture(53,1);
    const opening=imageAt(0);
    $('propX').value=365;$('propApply').click();
    $('walkTo').closest('details').open=true;$('walkTo').click();
    const rect=canvas.getBoundingClientRect();
    canvas.dispatchEvent(new PointerEvent('pointerdown',{button:0,isPrimary:true,pointerType:'mouse',
      clientX:rect.left+rect.width*277/540,clientY:rect.top+rect.height*836/960}));
    check(frameIndex>0 && Math.abs(curPose().hipX-277)<.01 && currentProp().keys[0].x===365,'Moved the cup and animated a new walk');
    capture(frameIndex,2);
    $('libraryName').value='Second story';await click('libraryCreate');
    await click('templateStart');
    check(imageAt(0)===opening && curFig().frames.length===1 && currentProp().keys[0].x===346,'Reusing the template restores a clean layout');
    $('libraryList').value='Original';await click('libraryOpen');
    check(attachmentAt(currentProp(),58).lockAngle && curFig().frames.length===96 && hasSceneAudio(),
      'Source animation, pickup and dialogue remain in the original copy');
    list.value='bus';list.onchange();await click('templateStart');
    check(imageAt(0)===opening && imageAt(0)===imageAt(53),'Built-in Bus stop opens the same set with a steady wide camera');
    const art=document.createElement('canvas');art.width=art.height=20;
    art.getContext('2d').fillRect(0,0,20,20);
    const png=art.toDataURL();
    project.bgImage=png;
    project.props.push({name:'Sign',kind:'png',image:png,keys:[{...stageKey(6,50,80),angle:15,size:2}]});
    $('followActor').value='0';$('followActor').onchange();
    $('templateName').value='Artwork';await click('templateSave');await click('templateStart');
    await bgImgEl.decode();
    check(project.bgImage===png && project.props[1].image===png && project.props[1].keys[0].frame===0 &&
      project.props[1].keys[0].angle===15 && project.props[1].keys[0].size===2 &&
      shotAt(0).follow.actor===curFig().id,'Imported background, PNG placement and actor tracking survive reuse');
    const confirmBefore=window.confirm;
    try{window.confirm=()=>true;await click('templateRemove');}finally{window.confirm=confirmBefore;}
    check(list.length===5 && project.bgImage===png && $('templateRemove').hidden,'Removing a template leaves its working scene and built-in option intact');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks,inspection:sheet.toDataURL().split(',')[1]})});
  }catch(error){
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:String(error.stack||error),status:$('status').textContent})});
  }
})();
