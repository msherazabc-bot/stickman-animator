'use strict';
(async()=>{
  const checks=[];
  function check(ok,label) {
    if (!ok) throw Error(label+' / '+$('motionMessage').textContent);
    checks.push(label);
  }
  function preview(text) {
    if (!$('motionDialog').open) $('textMotion').click();
    $('motionText').value=text;
    $('motionText').dispatchEvent(new Event('input'));
    $('planMotion').click();
  }
  const rows=()=>[...$('motionSteps').children].map(item=>item.textContent);
  try {
    await $('newBtn').onclick();
    editorMode('advanced');
    $('openTools').click();
    $('toolQuery').value='Text to motion';
    $('toolQuery').dispatchEvent(new Event('input'));
    $('toolGroups').querySelector('button').click();
    check($('motionDialog').open,'Tool finder opens commands');
    const original=snapshot(),history=undoStack.length;
    const sentence='Wave for two seconds, then walk right and nod.';
    preview(sentence);
    check(rows().length===3 && rows()[0].endsWith('Frames 1–24'),'Two seconds at 12 fps and three actions');
    $('playMotion').click();
    await new Promise(resolve=>setTimeout(resolve,320));
    $('playMotion').click();
    check(Number($('motionSeek').value)>1,'Preview advances');
    $('cancelMotion').click();
    check(snapshot()===original && undoStack.length===history,'Cancel preserves scene and history');
    preview('Walk left, then wait for a second');
    check(rows().length===2 && rows()[1].includes('Wait'),'Wait after directional walk');
    preview('Point for 6 frames, then wait for 0.5s');
    check(rows()[1].endsWith('Frames 7–12'),'Frame and decimal durations');
    preview(sentence);
    const steps=rows();
    $('motionText').dispatchEvent(new Event('input'));
    check($('motionReview').hidden && !rows().length,'Edit invalidates preview');
    preview(sentence);
    check(JSON.stringify(steps)===JSON.stringify(rows()),'Repeatable plan');
    $('motionSeek').value=30;
    $('motionSeek').dispatchEvent(new Event('input'));
    const pixels=$('motionCanvas').toDataURL();
    $('applyMotion').click();
    const applied=snapshot(),actor=curFig(),[wave,walk,nod]=actor.clips;
    check(wave.scope==='left' && walk.start===24 && nod.start===walk.end+1 &&
      selectedBlock===wave && undoStack.length===history+1,'One edit with ordinary selectable blocks');
    const surface=document.createElement('canvas');
    surface.width=stageW;surface.height=stageH;
    const context=surface.getContext('2d');
    drawScene(context,stageW,stageH,29,{noOnion:true});
    check(surface.toDataURL()===pixels,'Applied pixels match preview');
    const landing=poseAt(actor,walk.end).hipX;
    check(landing>actor.frames[0].hipX && poseAt(actor,nod.start).hipX===landing &&
      poseAt(actor,nod.start+5).headA>poseAt(actor,nod.start).headA,'Nod stays at landing');
    preview('Wave');
    check($('motionReview').hidden && $('motionMessage').textContent.includes('already has') &&
      snapshot()===applied,'Occupied range blocked');
    $('cancelMotion').click();
    $('undoBtn').click();
    check(snapshot()===original,'One undo restores scene');
    $('redoBtn').click();
    check(snapshot()===applied,'Redo restores plan');
    await openProject(JSON.parse(applied));
    check(curFig().clips.length===3 && poseAt(curFig(),nod.start).hipX===landing,'Reopen keeps landing');
    const seq=await sequenceFilm([{scene:JSON.parse(applied)}],new AbortController().signal,()=>{});
    seq.draw(context,stageW,stageH,29);
    check(surface.toDataURL()===pixels,'Sequence matches preview');
    selectBlock(curFig().clips[1],curFig());
    $('removeBlock').click();
    check(poseAt(curFig(),nod.start).hipX===actor.frames[0].hipX,'Removing walk clears travel');
    await $('newBtn').onclick();
    $('addFigureBtn').click();
    project.figures[0].name='Mina';
    project.figures[1].name='Jules';
    project.figures[1].frames[0].hipX=110;
    $('propKind').value='chair';
    $('propAdd').click();
    currentProp().keys[0].x=450;
    project.captions.push({start:0,end:8,text:'Hi'});
    project.actions.push({name:'My gesture',frames:[standingPose(),wavePose()]});
    refreshActions();
    const before=snapshot();
    for (const text of ['Mina waves then walks to the moon','Nobody waves','wait for 0 seconds','point for 1.5 frames','walk right for 1 frame','']) {
      preview(text);
      check($('motionReview').hidden && $('motionMessage').textContent && before===snapshot(),'Reject without changes: '+text);
    }
    preview('Mina waves for two seconds, then walks to the chair. Jules points for 0.5 seconds. Jules performs My gesture for 8 frames.');
    check(rows().length===4 && rows()[2].includes('Jules'),'Named cast, prop and project action');
    $('applyMotion').click();
    const [mina,jules]=project.figures;
    check(mina.clips.length===2 && jules.clips.length===2 && jules.clips[0].end-jules.clips[0].start===5 &&
      jules.clips[1].end-jules.clips[1].start===7 && poseAt(mina,mina.clips[1].end).hipX===390,'Chair destination and timed handoff');
    check(project.captions[0].text==='Hi' && project.props[0].keys[0].x===450,'Captions and prop preserved');
    $('undoBtn').click();
    check(before===snapshot() && figIndex===1,'Multi-actor undo restores selection');
    preview('Jules walks to Mina for 2 seconds');
    check(rows().length===1 && rows()[0].endsWith('Frames 1–24'),'Timed approach to a named actor');
    project.figures[0].visibility=[{frame:16,visible:false}];
    preview('Jules nods. Mina waves.');
    check($('motionMessage').textContent.includes('Step 2') && !rows().length,'Later hidden step blocks the full plan');
    delete project.figures[0].visibility;
    project.figures[1].name='Mina';
    preview('Mina waves');
    check($('motionMessage').textContent.includes('More than one'),'Ambiguous actor blocked');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  } catch(error) {
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:String(error.stack||error)})});
  }
})();
