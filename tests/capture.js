'use strict';
(async()=>{
  const checks=[];
  function check(value,label) {
    if (!value) throw Error(label);
    checks.push(label);
  }
  async function until(test) {
    const deadline=performance.now()+45000;
    while (!test()) {
      if (performance.now()>deadline) throw Error('Timeout: '+$('captureStatus').textContent);
      await new Promise(resolve=>setTimeout(resolve,40));
    }
  }
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  try {
    await $('newBtn').onclick();
    editorMode('advanced');
    const actor=curFig(), first=actor.frames[0];
    Object.assign(first,{uaL:-45,faL:45,uaR:45,faR:-45,thL:-35,shL:35,thR:35,shR:-35});
    actor.frames.push({...first,hipX:first.hipX+12,hipY:first.hipY-6});
    renderAll();
    const raw=JSON.stringify(actor.frames), original=computeJoints(first,actor.look);
    for (const tip of lockTips) $('lock'+tip).click();
    const sample=motionSample(project,0.5).actors.get(actor).pose;
    for (const pose of [curPose(),poseAt(actor,1),sample]) {
      const joints=computeJoints(pose,actor.look);
      check(lockTips.every(tip=>distance(joints[tip],original[tip])<0.001),'Four contacts hold within reach');
    }
    const saved=snapshot();
    $('lockhaL').click();
    check(JSON.stringify(actor.frames)===raw && !actor.constraints.haL,'Release is non-destructive');
    $('undoBtn').click();
    check(snapshot()===saved && $('lockhaL').checked,'Undo restores lock');
    await openProject(JSON.parse(saved));
    check(lockTips.every(tip=>$('lock'+tip).checked),'Reopen restores locks');
    for (const tip of lockTips) $('lock'+tip).click();
    $('limitJoints').click();
    const bent=constrainPose(curFig(),{...first,uaL:0,faL:175,thR:0,shR:-178});
    check(bent.faL===150 && bent.shR===-145,'Elbow and knee bend limits');
    const far=constrainPose({constraints:{haL:{x:5000,y:8000}}},first);
    const arm=computeJoints(far);
    check(Math.abs(distance(arm.shL,arm.haL)-180)<0.01,'Unreachable target respects bone length');
    const points=Array.from({length:33},(_,i)=>({x:0.5+i/100,y:i/40,visibility:1}));
    points[16].visibility=0.1;
    const partial=videoPose(points,640,480,first,{});
    check(partial.uncertain && partial.pose.uaL===first.uaL && partial.pose.faL===first.faL,'Occluded arm preserved');
    points[23].visibility=0;
    check(videoPose(points,640,480,first,{})===null,'Missing torso rejected');
    const photo=$('posePhoto');
    if (photo) await photo.decode();
    const surface=document.createElement('canvas');
    surface.width=640;surface.height=428;
    const fps=project.fps;
    const blob=await encodeFilmWebm(surface,{count:8,fps,duration:8/fps,time:i=>i/fps,progress(){},
      draw(c,w,h,i) {
        c.fillRect(0,0,w,h);
        if (photo) c.drawImage(photo,i*6,0,w,h);
      }});
    const before=snapshot();
    async function analyse() {
      const transfer=new DataTransfer();
      transfer.items.add(new File([blob],'motion.webm',{type:'video/webm'}));
      $('captureVideo').click();
      $('captureFile').files=transfer.files;
      $('captureFile').dispatchEvent(new Event('change'));
      await until(()=>!$('captureRun').disabled);
      await $('captureRun').onclick();
    }
    await analyse();
    check(before===snapshot(),'Analysis keeps source intact');
    if (photo) {
      check($('keyPreview').open,'Real MediaPipe capture: '+$('captureStatus').textContent);
      $('keyPlay').click();
      await until(()=>Number($('keySeek').value)>1);
      $('keyPlay').click();
      $('keyOriginal').click();
      $('keyOriginal').click();
      $('keyStrength').value='10';
      $('keyStrength').dispatchEvent(new Event('change'));
      $('keySeek').value=1;
      $('keySeek').dispatchEvent(new Event('input'));
      $('keyNext').click();
      check(Number($('keySeek').value)>1,'Captured preview plays, compares and navigates');
      $('keyPrev').click();
      $('keyCancel').click();
      check(before===snapshot(),'Preview cancel');
      await analyse();
      $('keyApply').click();
      check(curFig().frames.length===8 && curFig().frames[0].key && curFig().frames[7].key &&
        curFig().frames[7].hipX>curFig().frames[0].hipX+5,'Video motion retargeted to editable keys');
      const applied=snapshot();
      $('undoBtn').click();
      check(before===snapshot(),'Undo video');
      $('redoBtn').click();
      check(applied===snapshot(),'Redo video');
      await openProject(JSON.parse(applied));
      check(curFig().frames.length===8 && curFig().constraints.limits,'Reopen motion with limits');
      $('poseTiming').open=true;
      seekFrame(0);
      check($('keyChk').checked && !$('timingControls').hidden,'Captured keys available in Pose timing');
      commitRange({start:2,end:5});
      const outside=JSON.stringify(curFig().frames.slice(6));
      await analyse();
      $('keyApply').click();
      check($('keyRange').textContent.includes('3–6') && JSON.stringify(curFig().frames.slice(6))===outside,
        'Marked range bounds capture');
    } else check($('captureStatus').textContent.includes('No usable poses'),'Blank video rejected: '+$('captureStatus').textContent);
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  } catch(error) {
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:String(error.stack||error),status:$('captureStatus').textContent})});
  }
})();
