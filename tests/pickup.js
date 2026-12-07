'use strict';

(async()=>{
  const checks=[];
  function check(ok,label){if(!ok)throw Error(label);checks.push(label);}
  const close=(a,b)=>Math.abs(a-b)<.001;
  const sheet=document.createElement('canvas');
  sheet.width=1080;sheet.height=640;
  try{
    $('templatePanel').closest('.project-library').open=true;
    $('templatePanel').open=true;
    await new Promise(resolve=>setTimeout(resolve,60));
    while(libraryBusy)await new Promise(resolve=>setTimeout(resolve,20));
    $('templateList').value='bus';await $('templateStart').onclick();
    $('pickUp').closest('details').open=true;
    const before=snapshot(),undo=undoStack.length;
    check(!$('pickUp').hidden && curFig().name==='Commuter' && currentProp().keys.length===1,
      'Bus stop opens with a staged cup and Pick up available');
    $('pickUp').click();
    const actor=curFig(),cup=currentProp(),pickup=cup.keys[1];
    check(frameIndex===33 && pickup?.frame===24 && pickup.hand==='right' && pickup.actor===actor.id &&
      pickup.lockAngle && $('pickUp').hidden,'One click attaches at frame 25 and completes the upright lift on frame 34');
    check(actor.frames[0].hipX===92 && close(actor.frames[18].hipX,261.8) &&
      actor.frames.slice(18).every(p=>close(p.hipX,261.8)),'Four steps end on frame 19 and the feet stay put');
    check(undoStack.length===undo+1 && sceneLength()===96,'Pickup uses one undo step and preserves the camera timeline');
    const after=snapshot();
    $('undoBtn').click();check(snapshot()===before,'Undo restores the clean template');
    $('redoBtn').click();check(snapshot()===after,'Redo restores both actor and prop tracks');
    $('libraryName').value='Morning coffee';await $('libraryCreate').onclick();
    await $('templateStart').onclick();
    check(currentProp().keys.length===1 && curFig().frames.length===1,'Starting again leaves the template clean');
    await $('libraryOpen').onclick();
    const saved=currentProp();
    let lastY=580;
    for(let i=0;i<96;i++){
      const key=attachmentAt(saved,i),position=propTransform(key,i);
      const hand=computeJoints(poseAt(curFig(),i),curFig().look).haR;
      if(i<24 && key.hand!=='stage')throw Error('Early attachment');
      if(i>=24 && (key.hand!=='right'||!close(hand.x,position.x)||!close(hand.y,position.y)))throw Error('Hand drift at '+i);
      if(key.gripX!==24 || key.gripY!==-3 || !close(position.x,346) || !close(position.angle,0) ||
        position.y>lastY+.001 || (i<=26 && !close(position.y,580)) || (i>=33 && !close(position.y,490)))
        throw Error('Unexpected cup transform on frame '+(i+1));
      lastY=position.y;
    }
    checks.push('Reopened cup meets the right hand at the handle and stays level through the 90-unit lift and hold');
    function mark(first,last){
      for(const [id,n] of [['rangeIn',first],['rangeOut',last]]){
        $(id).value=n;$(id).dispatchEvent(new Event('change'));
      }
    }
    function edit(action,n){
      $('editRange').click();
      if(!$('rangeDialog').open)throw Error('Edit range did not open');
      $('rangeAction').value=action;$('rangeAction').dispatchEvent(new Event('change'));
      if(n!==undefined)$('rangeValue').value=n;
      $('rangeApply').click();
      if($('rangeDialog').open)throw Error('Range edit failed: '+$('rangeError').textContent);
    }
    mark(19,34);
    const marked=snapshot(),other=JSON.stringify(project.figures[1]),camera=JSON.stringify(project.camera);
    const walk=JSON.stringify(curFig().frames.slice(0,19));
    edit('retime',31);
    const slowed=snapshot();
    $('loopRange').click();
    const began=playing && frameIndex===18;
    await new Promise(resolve=>setTimeout(resolve,2800));
    check(began && playing && frameIndex>=18 && frameIndex<28,'Loop range returns to the slowed reach after the lift');
    stop();
    check(savedRange().start===18 && savedRange().end===48 && currentProp().keys[1].frame===30 &&
      curFig().frames.length===49,'Retime stretches frames 19–34 to 19–49 and moves pickup to frame 31');
    check(JSON.stringify(curFig().frames.slice(0,19))===walk && JSON.stringify(project.figures[1])===other &&
      JSON.stringify(project.camera)===camera && sceneLength()===96,'Walk, caller, camera and eight-second duration stay in sync');
    $('undoBtn').click();check(snapshot()===marked,'One Undo restores poses, keys and marked range');
    $('redoBtn').click();check(snapshot()===slowed,'Redo restores the slower lift');
    await $('libraryUpdate').onclick();await $('libraryOpen').onclick();
    check(currentProp().keys[1].frame===30 && savedRange().end===48,'Slower pickup survives updating and reopening the library copy');
    let previousY=580;
    for(let i=0;i<96;i++){
      const key=attachmentAt(currentProp(),i),pos=propTransform(key,i);
      const hand=computeJoints(poseAt(curFig(),i),curFig().look).haR;
      if(i<30 ? key.hand!=='stage' : (key.hand!=='right'||!key.lockAngle||!close(pos.x,hand.x)||!close(pos.y,hand.y)))
        throw Error('Retimed grip missed at frame '+(i+1));
      if(!close(pos.x,346)||!close(pos.angle,0)||key.gripX!==24||key.gripY!==-3||
         (i<=34&&!close(pos.y,580))||(i>=48&&!close(pos.y,490))||(i>34 && i<=48 && pos.y>=previousY))
        throw Error('Retimed lift drift at frame '+(i+1));
      previousY=pos.y;
    }
    checks.push('Right hand meets the handle, holds for contact and lifts vertically at zero degrees on every frame');
    let movie;
    const original=downloadBlob;
    try{downloadBlob=blob=>{movie=blob;};await $('exportWebmBtn').onclick();}finally{downloadBlob=original;}
    const video=document.createElement('video'),url=URL.createObjectURL(movie);
    try{
      video.muted=true;
      const loaded=new Promise((ok,fail)=>{video.onloadeddata=ok;video.onerror=()=>fail(Error('Cannot decode WebM'));});
      video.src=url;await loaded;
      const tile=document.createElement('canvas');tile.width=135;tile.height=240;
      const c=tile.getContext('2d',{willReadFrequently:true});
      for(const [index,i] of [0,8,18,26,30,37,42,48].entries()){
        const seek=new Promise(ok=>video.onseeked=ok);video.currentTime=(i+.5)/12;await seek;
        c.drawImage(exportCanvas(540,960,i),0,0,135,240);
        const expected=c.getImageData(0,0,135,240).data;
        c.drawImage(video,0,0,135,240);
        const actual=c.getImageData(0,0,135,240).data;
        const error=actual.reduce((sum,v,j)=>sum+Math.abs(v-expected[j]),0)/actual.length;
        if(error>5)throw Error('Export differs from preview at '+i);
        sheet.getContext('2d').drawImage(video,0,500,1080,1280,(index%4)*270,Math.floor(index/4)*320,270,320);
      }
      check(video.duration===8,'Eight decoded WebM frames match the walk, contact and lift in the eight-second scene');
    }finally{video.removeAttribute('src');video.load();URL.revokeObjectURL(url);}
    const reopened=snapshot();
    edit('copy',50);
    check(currentProp().keys.map(k=>k.frame).join(',')==='0,30,49,61' && curFig().frames.length===80 &&
      savedRange().start===49,'Copy inserts a second reach with its own stage and hand keys');
    edit('delete');
    check(currentProp().keys.map(k=>k.frame).join(',')==='0,30' && curFig().frames.length===49 &&
      !savedRange(),'Delete closes the gap and removes the copied attachment');
    $('undoBtn').click();$('undoBtn').click();
    check(snapshot()===reopened,'Undo restores the reopened scene after copy and delete');
    edit('move',26);
    check(currentProp().keys[1].frame===37 && savedRange().start===25 && savedRange().end===55 &&
      close(propTransform(currentProp().keys[1],37).y,580),'Move delays the reach and grip together');
    $('undoBtn').click();
    edit('retime',16);
    check(curFig().frames.length===34 && currentProp().keys[1].frame===24,'Shortening restores the original pickup timing');
    edit('retime',12);
    const shortKey=currentProp().keys[1];
    check(shortKey.frame===22 && close(propTransform(shortKey,22).y,580) && curFig().frames[22].key &&
      close(propTransform(shortKey,29).y,490),'Uneven shortening keeps an exact handle contact and the final height');
    const shortened=snapshot();
    $('editRange').click();$('rangeValue').value=2;$('rangeApply').click();
    check($('rangeDialog').open && snapshot()===shortened && $('rangeError').textContent.includes('contacts'),
      'Compression that merges two contacts is rejected without a partial edit');
    $('rangeCancel').click();
    await $('templateStart').onclick();
    seekFrame(10);
    $('propTarget').value='left';$('propTarget').onchange();$('pickUp').click();
    check(currentProp().keys.at(-1).hand==='left' && curFig().frames[9].hipX===92,'Left-hand pickup from a later playhead preserves earlier poses');
    await $('templateStart').onclick();
    $('propY').value=890;$('propApply').click();
    const originalState=snapshot(),history=undoStack.length;
    $('pickUp').click();
    check(snapshot()===originalState && undoStack.length===history && $('status').textContent.includes('reach'),
      'An unreachable grip leaves the scene and undo stack intact');
    await $('sampleBtn').onclick();stop();seekFrame(0);
    const scripted=snapshot();$('pickUp').click();
    check(snapshot()===scripted && $('status').textContent.includes('overlaps'),'An existing watch action is protected');
    mark(20,45);
    const withClip=snapshot();
    $('editRange').click();$('rangeValue').value=2;$('rangeApply').click();
    check(snapshot()===withClip && $('rangeError').textContent.includes('Check watch'),'Retime protects existing action blocks');
    $('rangeCancel').click();
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks,inspection:sheet.toDataURL().split(',')[1]})});
  }catch(error){
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:String(error.stack||error),status:$('status').textContent})});
  }
})();
