'use strict';
(async()=>{
  const checks=[];
  function check(ok,label) {
    if (!ok) throw Error(label);
    checks.push(label);
  }
  function change(id,value,event='change') {
    $(id).value=value;
    $(id).dispatchEvent(new Event(event));
  }
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  try {
    await $('benchDemo').onclick();
    stop();
    editorMode('advanced');
    change('figureSel',0);
    seekFrame(0);
    $('clearRange').click();
    change('rangeIn',193);
    check($('autoKeys').disabled,'Single frame excluded');
    change('rangeOut',288);
    const before=snapshot(), original=JSON.parse(before), history=undoStack.length;
    $('autoKeys').click();
    check($('keyPreview').open && $('keyRange').textContent.includes('Samir · Frames 193–288'),'Selected actor and inclusive range');
    $('keyPlay').click();
    await wait(350);
    $('keyPlay').click();
    check(Number($('keySeek').value)>193,'Preview advances');
    $('keyNext').click();
    check($('keyPosition').textContent.includes('Key'),'Navigate to proposed key');
    $('keyPrev').click();
    change('keyStrength',10);
    $('keyOriginal').click();
    $('keyCancel').click();
    check(before===snapshot() && history===undoStack.length && frameIndex===0,'Cancel preserves project, history and playhead');
    $('autoKeys').click();
    const stats=$('keyStats').textContent;
    let changed=0;
    for (let i=193;i<=288;i++) {
      change('keySeek',i,'input');
      const fitted=$('keyCanvas').toDataURL();
      $('keyOriginal').click();
      if (fitted!==$('keyCanvas').toDataURL()) {changed=i;break;}
      $('keyOriginal').click();
    }
    check(changed && snapshot()===before,'Visible comparison without project mutations');
    $('keyOriginal').click();
    const preview=$('keyCanvas').toDataURL();
    $('keyApply').click();
    const after=snapshot(), frames=curFig().frames;
    const copy=JSON.parse(after);
    copy.figures[0].frames.splice(192,96,...original.figures[0].frames.slice(192,288));
    check(JSON.stringify(copy)===before && after!==before && undoStack.length===history+1,'Only selected range edited in one operation');
    check(frames[192].key && frames[287].key && frames.slice(192,288).filter(p=>p.key).length===23 &&
      stats.includes('3.55 stage units'),stats);
    const still=document.createElement('canvas');
    still.width=stageW;still.height=stageH;
    const context=still.getContext('2d');
    drawScene(context,stageW,stageH,changed-1,{noOnion:true});
    check(preview===still.toDataURL(),'Applied scene matches preview pixels');
    $('undoBtn').click();
    check(snapshot()===before && frameIndex===0,'Exact undo');
    $('redoBtn').click();
    check(snapshot()===after && frameIndex===192,'Exact redo');
    await openProject(JSON.parse(after));
    check(JSON.stringify(curFig().frames)===JSON.stringify(frames),'Reopened generated track');
    const seq=await sequenceFilm([{scene:JSON.parse(after)}],new AbortController().signal,()=>{});
    seq.draw(context,stageW,stageH,260);
    const sequenceImage=still.toDataURL();
    sceneFilm(0,671,24).draw(context,stageW,stageH,260);
    check(seq.count===840 && sequenceImage===still.toDataURL(),'Sequence and movie agree');
    seekFrame(192);
    $('poseTiming').open=true;
    refreshPoseTiming();
    check($('keyChk').checked && !$('timingControls').hidden,'Generated keys editable in Pose timing');
    $('keyChk').click();
    check(!curFig().frames[192].key,'Unmark a generated key');
    $('undoBtn').click();
    change('figureSel',1);
    commitRange({start:0,end:671});
    $('autoKeys').click();
    check($('keyRange').textContent.includes('Osaka'),'Second actor selected');
    $('keyApply').click();
    const actor=curFig(), source=original.figures[1];
    let drift=0, plant=0, grip=0;
    for (let i=0;i<672;i++) {
      const a=computeJoints(source.frames[i],source.look), b=computeJoints(actor.frames[i],actor.look);
      const previous=i && computeJoints(source.frames[i-1],source.look);
      const dist=(u,v)=>Math.hypot(u.x-v.x,u.y-v.y);
      for (const tip of ['ftL','ftR','haL','haR']) {
        drift=Math.max(drift,dist(a[tip],b[tip]));
        if (previous && dist(a[tip],previous[tip])<0.001) plant=Math.max(plant,dist(a[tip],b[tip]));
      }
      if (i>=542 && i<=560) grip=Math.max(grip,dist(a.haR,b.haR));
    }
    check(drift<=4 && plant<=0.001 && grip<0.001,'Bounded shift '+drift+' · planted '+plant+' · grip '+grip);
    check(project.shots.every(s=>actor.frames[s.start].key && (!s.start || actor.frames[s.start-1].key)),'Both sides of cuts keyed');
    $('undoBtn').click();
    check(figIndex===1 && JSON.stringify(curFig().frames)===JSON.stringify(source.frames),'Undo restores second actor');
    const dense=Array.from({length:12},(_,i)=>({...defaultPose(),headA:i===5?1:0,caption:String(i),mouth:i/12}));
    const test={frames:dense,clips:[{start:7,end:8}],visibility:[{frame:10,visible:false}]};
    const scene={figures:[test],props:[{keys:[{frame:3}]}]};
    const fit=keep=>automaticKeys(scene,test,{start:0,end:15},4,keep);
    check(fit(true).frames[5].headA===1 && fit(false).frames[5].headA===0,'Optional dense key reduction');
    const result=fit(false);
    check(result.frames.length===12 && [7,8,10,11].every(i=>result.frames[i]===dense[i]) &&
      result.keys.includes(2) && result.keys.includes(3) && result.skipped===8,'Clip, visibility, contact boundaries and held tail');
    check(result.frames.every((p,i)=>p.caption===String(i) && p.mouth===i/12),'Frame-local data preserved');
    const wrap={frames:[179,-180,-179].map(headA=>({...defaultPose(),headA,key:false}))};
    const fitted=automaticKeys({figures:[wrap]},wrap,{start:0,end:2},1,true);
    check(fitted.keys.length===2 && Math.abs(fitted.frames[1].headA)===180,'Shortest rotation across 180 degrees');
    const hidden=automaticKeys(scene,test,{start:10,end:12},10,false);
    check(!hidden.changed && !hidden.keys.length,'Unavailable range produces no edit');
    await $('phoneDemo').onclick();
    stop();
    commitRange({start:0,end:95});
    const phoneBefore=snapshot();
    $('autoKeys').click();
    const counts=[];
    for (const value of [1,4,10]) {
      change('keyStrength',value);
      counts.push(parseInt($('keyStats').textContent,10));
    }
    check(counts[0]>=counts[1] && counts[1]>=counts[2] && counts[0]>counts[2],'Smoothing levels change key density');
    $('keyApply').click();
    const prop=project.props[0], key=attachmentAt(prop,36);
    const gripPoint=propTransform(key,36), hand=computeJoints(poseAt(curFig(),36),curFig().look).haR;
    check(!$('keyPreview').open && snapshot()!==phoneBefore && Math.hypot(hand.x-gripPoint.x,hand.y-gripPoint.y)<0.001,
      'Phone follows edited hand');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  } catch(error) {
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:String(error.stack||error)})});
  }
})();
