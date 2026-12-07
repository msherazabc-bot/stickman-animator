'use strict';

(async()=>{
  const checks=[];
  function check(ok,msg){if(!ok)throw Error(msg);checks.push(msg);}
  function target(hand){$('propTarget').value=hand;$('propTarget').dispatchEvent(new Event('change'));}
  function near(a,b){return Math.hypot(a.x-b.x,a.y-b.y)<.00001;}
  const handAt=(actor,frame,side)=>computeJoints(poseAt(actor,frame),actor.look)['ha'+side];
  try{
    function walkTo(x,y){
      $('walkTo').closest('details').open=true;$('walkTo').click();
      const r=canvas.getBoundingClientRect(),cam=cameraAt(frameIndex);
      canvas.dispatchEvent(new PointerEvent('pointerdown',{button:0,isPrimary:true,pointerType:'mouse',
        clientX:r.left+(stageW/2+(x-stageW/2-cam.camX)*cam.camZoom)*r.width/stageW,
        clientY:r.top+(stageH/2+(y-stageH/2-cam.camY)*cam.camZoom)*r.height/stageH}));
    }
    await $('newBtn').onclick();
    const empty=snapshot();
    $('walkTo').click();document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));
    check($('walkHint').hidden && snapshot()===empty,'Escape cancels destination picking');
    walkTo(110,831);
    const landed=computeJoints(curPose(),curFig().look);
    check(frameIndex>0 && Math.abs(curPose().hipX-110)<.01 && Math.abs(Math.max(landed.ftL.y,landed.ftR.y)-831)<.01,
      'A leftward floor click extends a single frame to the target');
    $('undoBtn').click();
    check(snapshot()===empty,'Undo restores the complete track in one step');
    await $('sampleBtn').onclick();stop();seekFrame(0);
    const tail=JSON.stringify(curFig().frames.slice(19)),caller=JSON.stringify(project.figures[1]);
    const demoWalk=JSON.stringify(curFig().frames.slice(0,19));
    curFig().frames[7].hipX=99;
    walkTo(322,583);
    check(frameIndex===18 && curPose().hipX===262 && JSON.stringify(curFig().frames.slice(0,19))===demoWalk,
      'Clicking the cup rebuilds the demonstration walk and lands on frame 19');
    check(sceneLength()===96 && JSON.stringify(curFig().frames.slice(19))===tail && JSON.stringify(project.figures[1])===caller,
      'The caller, watch, pickup and reply keep their poses and timing');
    let planted=0;
    for(let i=1;i<=18;i++){
      const a=computeJoints(curFig().frames[i-1]),b=computeJoints(curFig().frames[i]);
      if(near(a.ftL,b.ftL)||near(a.ftR,b.ftR))planted++;
      if(b.hip.x<=a.hip.x)throw Error('Walk reversed at '+i);
    }
    check(planted>=16,'Alternating feet hold their contacts between strides');
    seekFrame(25);const priorWalk=snapshot();walkTo(140,835);
    check(snapshot()===priorWalk && $('status').textContent.includes('whole-body'),'Walk protects existing whole-body actions');
    seekFrame(50);
    $('propApply').closest('details.panel').open=true;
    const actor=curFig(),cup=currentProp(),onShelf=attachmentAt(cup,49);
    const grip={x:onShelf.x,y:onShelf.y},raised={x:327,y:491};
    check(cup.kind==='cup' && onShelf.gripX===24 && onShelf.gripY===-3 && near(handAt(actor,50,'R'),grip),
      'The demo starts the pickup on the outer right edge of the cup handle');
    check(!$('propLockLabel').hidden && $('propLockAngle').checked,'The demo pickup locks the cup angle');
    $('propDeleteKey').click();
    check($('propLockLabel').hidden,'Stage placements hide the lock');
    // Start with a visibly different arm so a no-op cannot pass.
    actor.frames[50].faR+=15;renderAll();
    const before={...curPose()},props=JSON.stringify(cup.keys),other=JSON.stringify(project.figures[1]);
    target('right');check(!$('matchHand').hidden,'Choosing a hand reveals Match hand to prop');
    $('matchHand').click();
    check(near(handAt(actor,50,'R'),grip) && JSON.stringify(cup.keys)===props && $('propTarget').value==='right',
      'Matching places the right hand on the handle and keeps the cup staged');
    check(Object.keys(before).every(k=>['uaR','faR','key'].includes(k)||before[k]===curPose()[k]) &&
      JSON.stringify(project.figures[1])===other,'Left arm, body and caller keep their poses');
    check(!$('propLockLabel').hidden && !$('propLockAngle').checked && $('propAngle').valueAsNumber===0,
      'A new hand attachment starts unlocked at the shelf angle');
    $('propLockAngle').click();
    $('propApply').click();
    const attached=attachmentAt(cup,50);
    check(attached.hand==='right' && attached.actor===actor.id && near(propTransform(attached,50),grip) &&
      Math.abs(propTransform(attached,50).angle)<.00001,'Separate attachment keeps the handle and cup orientation continuous');
    await openProject(JSON.parse(snapshot()));
    const reopened=currentProp();
    for(let i=50;i<=66;i++){
      const key=attachmentAt(reopened,i),t=propTransform(key,i);
      if(key.hand!=='right' || !near(t,handAt(curFig(),i,'R')) || Math.abs(t.angle)>.00001)
        throw Error('Hand or cup drift at frame '+(i+1));
    }
    check(near(propTransform(attachmentAt(reopened,58),58),raised) && attachmentAt(reopened,67).hand==='stage' &&
      near(propTransform(attachmentAt(reopened,67),67),grip),'Reopened cup rises 89 stage units, stays upright and returns to the shelf');

    const sheet=document.createElement('canvas');
    sheet.width=1000;sheet.height=600;
    const context=sheet.getContext('2d');
    for(const [index,frame] of [0,3,7,11,16,18,49,50,58,67].entries()){
      const scene=exportCanvas(540,960,frame);
      context.drawImage(scene,0,270,450,630,(index%5)*200,Math.floor(index/5)*300,200,280);
    }
    let movie;
    const original=downloadBlob;
    try{downloadBlob=blob=>{movie=blob;};await $('exportWebmBtn').onclick();}finally{downloadBlob=original;}
    const video=document.createElement('video'),url=URL.createObjectURL(movie);
    try{
      video.muted=true;
      const loaded=new Promise((ok,fail)=>{video.onloadeddata=ok;video.onerror=fail;});video.src=url;await loaded;
      for(const [frame,center] of [[50,grip],[58,raised],[67,grip]]){
        const seek=new Promise(ok=>video.onseeked=ok);video.currentTime=(frame+.5)/project.fps;await seek;
        const tile=document.createElement('canvas');tile.width=tile.height=12;
        const c=tile.getContext('2d'),scale=video.videoWidth/stageW;
        c.drawImage(video,(center.x-24-6)*scale,(center.y+3-3)*scale,12*scale,12*scale,0,0,12,12);
        const data=c.getImageData(0,0,12,12).data;let hits=0;
        for(let i=0;i<data.length;i+=4)
          if(Math.abs(data[i]-198)+Math.abs(data[i+1]-96)+Math.abs(data[i+2]-72)<45)hits++;
        check(hits>120,'Decoded WebM shows the cup body at the expected position on frame '+(frame+1));
      }
    }finally{video.removeAttribute('src');video.load();URL.revokeObjectURL(url);}

    seekFrame(52);
    $('propAngle').value=12.5;$('propApply').click();seekFrame(55);
    check($('propLockAngle').checked && propTransform(attachmentAt(reopened,55),55).angle===12.5,
      'A locked fractional tilt survives wrist motion');
    $('propLockAngle').click();$('propApply').click();
    const unlocked=attachmentAt(reopened,55);
    check(!unlocked.lockAngle && Math.abs(propTransform(unlocked,55).angle-12.5)<.001 &&
      Math.abs(propTransform(unlocked,58).angle-12.5)>1,'Unlocking preserves the current angle and resumes wrist rotation');
    seekFrame(28);
    const stage=stageKey(0,299,540);Object.assign(stage,{angle:90,size:1.5,gripX:4,gripY:2});
    project.props=[{kind:'cup',name:'Test cup',keys:[stage]}];curFig().look.body='Compact';renderAll();
    const leftBefore=JSON.stringify(poseAt(curFig(),27)),clip=curFig().clips[0];
    target('left');$('propLockAngle').click();$('gripX').value=24;$('gripY').value=-3;$('matchHand').click();
    const transformed={x:306.5,y:570};
    check(near(handAt(curFig(),28,'L'),transformed) && JSON.stringify(poseAt(curFig(),27))===leftBefore &&
      Object.keys(clip.frameEdits[28-clip.start]).sort().join(',')==='faL,uaL',
      'Compact left arm matches a rotated, scaled grip during an action with only local arm edits');
    $('propApply').click();const leftKey=attachmentAt(currentProp(),28),t=propTransform(leftKey,28);
    check(leftKey.lockAngle && leftKey.gripX===24 && leftKey.gripY===-3 && near(t,transformed) && Math.abs(t.angle-90)<.00001,
      'Attach retains the edited local grip on the transformed prop');
    $('undoBtn').click();seekFrame(28);$('undoBtn').click();seekFrame(28);
    check(!curFig().clips[0].frameEdits && attachmentAt(currentProp(),28).hand==='stage','Match and attach undo independently');
    currentProp().keys[0].x=2000;renderAll();target('left');const prior=snapshot(),undo=undoStack.length;
    $('matchHand').click();check(snapshot()===prior && undoStack.length===undo && $('status').textContent.includes('reach'),
      'Unreachable grips give feedback and preserve the scene');
    await $('phoneDemo').onclick();stop();seekFrame(24);
    const phone=currentProp(),pickup=attachmentAt(phone,24);
    check(!$('propLockAngle').checked && Math.abs(propTransform(pickup,24).angle-84)<.01,
      'The phone starts unlocked at its bench angle');
    for(let i=40;i<=58;i++){
      const heldPhone=propTransform(attachmentAt(phone,i),i);
      if(Math.hypot(heldPhone.x-282,heldPhone.y-429)>.01 || Math.abs(heldPhone.angle-4)>.01)
        throw Error('Phone drift at frame '+(i+1));
    }
    checks.push('The phone turns to 4 degrees and stays beside the right ear during Caller hello');
    let prev;
    for(let i=0;i<96;i++){
      const j=computeJoints(poseAt(curFig(),i),curFig().look),cam=cameraAt(i);
      if(j.elR.x<j.shR.x || j.haR.x<j.shR.x || (prev && Math.hypot(j.elR.x-prev.x,j.elR.y-prev.y)>21))
        throw Error('Right elbow crossed or jumped on frame '+(i+1));
      if(i>=24 && i<76 && stageW/2+(j.haR.x+36-stageW/2-cam.camX)*cam.camZoom>stageW)
        throw Error('Phone cropped on frame '+(i+1));
      prev=j.elR;
    }
    checks.push('Right arm stays outside the torso with a smooth elbow and room for the phone');
    seekFrame(49);
    const beforeDrag=computeJoints(curPose(),curFig().look),cam=cameraAt(49),rect=canvas.getBoundingClientRect();
    const capture=canvas.setPointerCapture;canvas.setPointerCapture=()=>{};
    try{
      for(const [type,dx] of [['pointerdown',0],['pointermove',4],['pointerup',4]]){
        canvas.dispatchEvent(new PointerEvent(type,{pointerId:1,pointerType:'mouse',button:0,isPrimary:true,
          clientX:rect.left+(stageW/2+(beforeDrag.haR.x+dx-stageW/2-cam.camX)*cam.camZoom)*rect.width/stageW,
          clientY:rect.top+(stageH/2+(beforeDrag.haR.y-stageH/2-cam.camY)*cam.camZoom)*rect.height/stageH}));
      }
    }finally{canvas.setPointerCapture=capture;}
    const movedArm=computeJoints(curPose(),curFig().look);
    check(Math.abs(movedArm.haR.x-beforeDrag.haR.x-4)<2 && near(movedArm.haL,beforeDrag.haL) &&
      Math.hypot(movedArm.elR.x-beforeDrag.elR.x,movedArm.elR.y-beforeDrag.elR.y)<10,
      'Dragging the raised right hand keeps its elbow bend and leaves the waving hand alone');
    $('undoBtn').click();seekFrame(49);
    check(near(computeJoints(curPose(),curFig().look).haR,beforeDrag.haR),'Undo restores the hand at the ear');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks,inspection:sheet.toDataURL().split(',')[1]})});
  }catch(err){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:String(err.stack||err)})});}
})();
