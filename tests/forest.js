'use strict';
(async()=>{
  const checks=[];
  function check(ok,label){if(!ok)throw Error(label+' / '+$('status').textContent);checks.push(label);}
  const report=data=>fetch('/report',{method:'POST',body:JSON.stringify({...data,checks})});
  function contacts(actor,frame,key){
    const p=actor.frames[frame],j=computeJoints(p,actor.look),rise=48*key.size;
    return ['ftL','ftR','haL','haR'].map(name=>{
      const tip=j[name],y=tip.y+(name.startsWith('ft')?6:0),rung=(key.y-y)/rise;
      const railX=key.x+(key.y-y)*ladderLean+(name.endsWith('L')?-18:18)*key.size;
      return Math.abs(tip.x-railX)<.01 && Math.abs(rung-Math.round(rung))<.001;
    });
  }
  try{
    $('openTools').click();$('toolQuery').value='Forest clearing';$('toolQuery').dispatchEvent(new Event('input'));
    $('toolGroups').querySelector('button').click();
    await new Promise(r=>setTimeout(r,120));while(libraryBusy)await new Promise(r=>setTimeout(r,20));
    $('templateList').value='forest';$('templateList').onchange();await $('templateStart').onclick();
    check(project.scenery==='forest' && sceneLength()===1 && project.figures[1].look.species==='lion','Fresh template has the forest, idle lion and standing climber');
    const ladder=currentProp(),base=ladder.keys[0],actor=curFig(),lion=project.figures[1];
    check(ladder.kind==='ladder' && !$('climbControls').hidden && $('climbLion').selectedOptions[0].text==='Lion','Ladder offers the lion and climb action');
    const cam=cameraAt(0);
    const silhouette=Object.assign(document.createElement('canvas'),{width:540,height:960});
    const ink=silhouette.getContext('2d');
    ink.translate(270,480);ink.scale(cam.camZoom,cam.camZoom);ink.translate(-270-cam.camX,-480-cam.camY);
    drawForestLion(ink,lion.frames[0]);
    const pixels=ink.getImageData(0,0,540,960).data;
    let left=540,right=0,lowest=0;
    for(let i=3;i<pixels.length;i+=4)if(pixels[i]>180){
      const at=(i-3)/4;left=Math.min(left,at%540);right=Math.max(right,at%540);lowest=Math.max(lowest,Math.floor(at/540));
    }
    const floor=480+(forestBranch.ground-480-cam.camY)*cam.camZoom;
    check(left>4&&right<536&&(right-left)/cam.camZoom>330&&Math.abs(lowest-floor)<3,'Larger lion fits from tail to muzzle with its paws on the path');
    function point(type,x,y,pointerType='mouse'){
      const r=canvas.getBoundingClientRect(),cam=cameraAt(frameIndex);
      canvas.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:1,isPrimary:true,button:0,pointerType,
        clientX:r.left+r.width*(.5+(x-stageW/2-cam.camX)*cam.camZoom/stageW),
        clientY:r.top+r.height*(.5+(y-stageH/2-cam.camY)*cam.camZoom/stageH)}));
    }
    const capture=canvas.setPointerCapture;canvas.setPointerCapture=()=>{};
    const rungY=base.y-4*ladderRise,rungX=base.x+4*ladderRise*ladderLean;
    try{point('pointerdown',rungX,rungY);point('pointermove',rungX+38,rungY);point('pointerup',rungX+38,rungY);}
    finally{canvas.setPointerCapture=capture;}
    const key=ladder.keys[0];check(Math.abs(key.x-base.x-38)<2 && !$('stageProp').open,'Stage drag moves the ladder without opening the prop picker');
    const before=snapshot();$('climbBranch').click();
    const landed=frameIndex,end=sceneLength()-1;
    check(landed>50 && end>landed,'Generated climb finishes before the lion’s approach');
    const heldFrames=actor.frames.map((p,i)=>p.climbing?contacts(actor,i,key):[]);
    check(heldFrames.filter(c=>c.length && (c[0]||c[1]) && (c[2]||c[3])).length>=60 &&
      heldFrames.some(c=>c[0]&&!c[1]) && heldFrames.some(c=>c[1]&&!c[0]),'Alternating hands and feet hold rungs on the moved ladder');
    const pose=actor.frames[landed],feet=computeJoints(pose,actor.look);
    for(const foot of [feet.ftL,feet.ftR])check(foot.x>=forestBranch.left && foot.x<=forestBranch.right && Math.abs(foot.y+7-forestBranch.y)<2,'Shoe lands on the branch');
    const final=lion.frames.at(-1),walk=lion.frames.find(p=>p.lionPace>.8);
    check(walk && final.hipX>lion.frames[0].hipX+70 && final.lionPace===0 && final.lionLook>40 && final.hipX<pose.hipX && final.facing==='right','Lion walks up, plants its paws and raises its head toward Jules');
    const after=snapshot(),lastImage=exportCanvas(180,320,end).toDataURL();
    $('undoBtn').click();check(snapshot()===before,'One Undo removes the paired action and retains the moved ladder');
    $('redoBtn').click();await openProject(JSON.parse(after));check(exportCanvas(180,320,end).toDataURL()===lastImage,'Reopened scene renders the same final look');
    await $('templateStart').onclick();check(sceneLength()===1 && currentProp().keys[0].x===base.x,'Starting again restores the original clean template');
    $('climbLion').value='';$('climbBranch').click();check(frameIndex>0 && project.figures[1].frames.length===1,'Climb alone leaves the lion idle');
    await $('templateStart').onclick();$('propX').value=-350;$('propApply').click();
    const rejected=snapshot();$('climbBranch').click();check(snapshot()===rejected && $('status').textContent.includes('branch'),'An off-branch placement gives feedback without changing the scene');
    await $('newBtn').onclick();$('bgChoose').click();document.querySelector('[data-location="forest"]').click();
    $('propKind').value='ladder';$('propAdd').click();
    $('castLibrary').value='Lion';await $('castAdd').onclick();
    const addedLion=curFig();check(addedLion.look.species==='lion','Lion can be added from Cast in a separate project');
    $('walkTo').click();
    const box=canvas.getBoundingClientRect();
    canvas.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,isPrimary:true,clientX:box.left+box.width*.45,clientY:box.top+box.height*.875}));
    check(addedLion.frames.some(p=>p.lionPace>.8),'Walk to animates the independently added lion');
    gotoFrame(0);$('figureSel').value='0';$('figureSel').dispatchEvent(new Event('change'));
    $('climbLion').value='';$('climbBranch').click();check(frameIndex>0,'A standard-size character climbs a newly added ladder');
    $('castName').value='Forest guest';$('castName').onchange();$('castSave').click();
    await showGallery('examples');
    await [...$('galleryGrid').querySelectorAll('.scene-card')].find(b=>b.textContent.includes('Up the Tree')).onclick();stop();
    check(project.name==='Up the Tree' && sceneLength()===8*project.fps,'Gallery plays the eight-second finished example');
    const original=snapshot(),originalScene=JSON.parse(original),source=originalScene.figures[1];
    const body=source.frames[0],bodyY=body.hipY+66-66*lionScale;
    const history=undoStack.length;
    const demoLadder=originalScene.props[0].keys[0],rise=4*ladderRise*demoLadder.size;
    const demoRung={x:demoLadder.x+rise*ladderLean,y:demoLadder.y-rise};
    function tapRung(type='mouse'){
      for(const event of ['pointerdown','pointerup'])point(event,demoRung.x,demoRung.y,type);
    }
    // Synthesized pointers cannot acquire the browser's physical pointer capture.
    canvas.setPointerCapture=()=>{};
    try{
      gotoFrame(6);$('playBtn').click();tapRung('touch');
      check(!playing && $('stageProp').open && $('stagePropHeading').textContent==='Edit Ladder','A tap on a painted rung pauses playback and opens Edit Ladder');
      $('stagePropCancel').click();
      check(snapshot()===original && undoStack.length===history,'Cancel leaves the original prop and history intact');
      tapRung();
      $('stagePropKind').value='bench';$('stagePropKind').dispatchEvent(new Event('change'));$('stagePropReplace').click();
      const seatedBench=currentProp(),placed=seatedBench.keys[0];
      check(seatedBench.kind==='bench' && project.props.length===1 && placed.x===demoLadder.x &&
        placed.y+138*placed.size===demoLadder.y && placed.frame===demoLadder.frame && JSON.stringify(project.figures)===JSON.stringify(originalScene.figures),
        'Replace swaps in a grounded two-seat bench and preserves both performances');
      $('undoBtn').click();
      check(snapshot()===original && frameIndex===6,'One Undo restores the ladder and playhead after Replace');
      tapRung();$('stagePropRemove').click();
      check(project.props.length===0 && undoStack.length===history+1 && JSON.stringify(project.figures)===JSON.stringify(originalScene.figures),
        'Remove takes out only the clicked ladder');
      $('undoBtn').click();check(snapshot()===original && frameIndex===6,'One Undo restores the removed ladder with its original placement');
      $('redoBtn').click();check(project.props.length===0,'Redo takes the ladder out again');
      $('undoBtn').click();gotoFrame(0);
    }finally{canvas.setPointerCapture=capture;}
    function tapLion(type='mouse'){
      point('pointerdown',body.hipX,bodyY,type);point('pointerup',body.hipX,bodyY,type);
    }
    point('pointerdown',170,100);point('pointerup',170,100);
    check(!$('stageCast').open,'Tapping empty scenery leaves the stage clear');
    point('pointerdown',body.hipX,bodyY);point('pointermove',body.hipX+80,bodyY);point('pointerup',body.hipX+80,bodyY);
    check(!$('stageCast').open,'Dragging across the lion does not open Cast');
    tapLion('touch');check($('stageCast').open && $('stageCastHeading').textContent==='Replace Lion from Cast','Tapping the unselected lion opens its Cast choices');
    $('stageCastCancel').click();
    check(snapshot()===original && undoStack.length===history,'Cancel leaves scene and Undo untouched');
    const lastFrame=sceneLength()-1,lastPose=source.frames[lastFrame];
    gotoFrame(lastFrame);
    $('playBtn').click();
    const lionBodyY=lastPose.hipY+66-66*lionScale;
    for(const type of ['pointerdown','pointerup'])point(type,lastPose.hipX,lionBodyY,'touch');
    check(!playing && $('stageCast').open && !$('stageCastRemove').disabled && curFig().name==='Jules','Tapping the lion while Jules is selected offers Remove during playback');
    $('stageCastRemove').click();
    const withoutLion=snapshot();
    check(!$('stageCast').open && project.figures.length===1 && JSON.stringify(curFig())===JSON.stringify(originalScene.figures[0]) &&
      JSON.stringify(project.props)===JSON.stringify(originalScene.props) && frameIndex<sceneLength() && undoStack.length===history+1,
      'Remove takes just the lion out of the scene as one edit and keeps the playhead in range');
    canvas.focus();canvas.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
    check($('stageCastRemove').disabled && [...$('stageCastChoices').children].some(b=>b.textContent==='Lion'),'The last character is protected and Lion is still a Cast choice');
    $('stageCastCancel').click();
    $('undoBtn').click();
    check(snapshot()===original && frameIndex===lastFrame,'One Undo restores the lion with every pose and returns to the clicked frame');
    $('redoBtn').click();check(snapshot()===withoutLion,'Redo removes the same lion again');
    $('undoBtn').click();gotoFrame(0);
    $('playBtn').click();tapLion();
    check(!playing && $('stageCast').open,'Clicking the lion during playback pauses on that frame');
    [...$('stageCastChoices').children].find(b=>b.textContent==='Mina').click();
    const mina=curFig();
    check(!$('stageCast').open && project.figures.length===2 && mina.name==='Mina' && mina.id===source.id && undoStack.length===history+1,'One choice replaces the lion in place as one undoable edit');
    check(JSON.stringify(project.figures[0])===JSON.stringify(originalScene.figures[0]) && JSON.stringify(project.props)===JSON.stringify(originalScene.props),'Jules and the ladder keep their complete tracks');
    check(mina.frames.length===source.frames.length && mina.frames.every((p,i)=>{
      const j=computeJoints(p,mina.look),s=source.frames[i];
      return p.hipX===s.hipX && p.facing===s.facing && Math.abs(Math.max(j.ftL.y,j.ftR.y)+7-s.hipY-66)<.001;
    }) && mina.frames.some(p=>Math.abs(p.thL+7)>5) && mina.frames.at(-1).headA>10,'Mina follows the original route, steps on the path and looks up');
    const swapped=snapshot();
    $('undoBtn').click();check(snapshot()===original,'Undo restores the original lion and its movement');
    $('redoBtn').click();check(snapshot()===swapped,'Redo restores Mina');
    await $('saveBtn').onclick();await $('loadBtn').onclick();
    check(project.figures[1].name==='Mina' && JSON.stringify(project.figures[1].frames)===JSON.stringify(mina.frames),'Save (browser) and Load saved retain the replacement and her walk');
    canvas.focus();canvas.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
    check($('stageCast').open && $('stageCastHeading').textContent==='Replace Jules from Cast','Enter on the stage targets the selected character');
    [...$('stageCastChoices').children].find(b=>b.textContent==='Forest guest').click();
    check(curFig().name==='Forest guest' && JSON.stringify(curFig().frames)===JSON.stringify(originalScene.figures[0].frames),'A browser-saved Cast character can take over Jules’s complete climb');
    $('undoBtn').click();
    const surface=Object.assign(document.createElement('canvas'),{width:360,height:640});
    const film=sceneFilm(0,sceneLength()-1,project.fps),blob=await encodeTimedFilm(surface,film,true);
    const video=document.createElement('video'),url=URL.createObjectURL(blob);
    const ready=new Promise((ok,fail)=>{video.onloadeddata=ok;video.onerror=fail;});video.src=url;await ready;
    check(Math.abs(video.duration-8)<.05 && film.count===240,'Decoded MP4 runs eight seconds at 30 fps');
    const sheet=Object.assign(document.createElement('canvas'),{width:720,height:320});
    for(const [index,t] of [.2,2.2,4.4,7.7].entries()){
      const moved=new Promise(ok=>video.onseeked=ok);video.currentTime=t;await moved;
      sheet.getContext('2d').drawImage(video,index*180,0,180,320);
      const actual=sheet.getContext('2d').getImageData(index*180,0,180,320).data;
      const expected=exportCanvas(180,320,t*24).getContext('2d').getImageData(0,0,180,320).data;
      const err=actual.reduce((s,v,i)=>s+Math.abs(v-expected[i]),0)/actual.length;check(err<7,'MP4 matches editor at '+t+' seconds');
    }
    URL.revokeObjectURL(url);
    await report({ok:true,movie:(await encodeFile(blob)).data.split(',')[1],inspection:sheet.toDataURL().split(',')[1]});
  }catch(e){await report({ok:false,error:String(e.stack||e)});}
})();
