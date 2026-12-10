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
    const cam=cameraAt(0),r=canvas.getBoundingClientRect();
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
    function point(type,x,y){
      canvas.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:1,isPrimary:true,button:0,
        clientX:r.left+r.width*(.5+(x-stageW/2-cam.camX)*cam.camZoom/stageW),
        clientY:r.top+r.height*(.5+(y-stageH/2-cam.camY)*cam.camZoom/stageH)}));
    }
    const capture=canvas.setPointerCapture;canvas.setPointerCapture=()=>{};
    const rungY=base.y-4*ladderRise,rungX=base.x+4*ladderRise*ladderLean;
    try{point('pointerdown',rungX,rungY);point('pointermove',rungX+38,rungY);point('pointerup',rungX+38,rungY);}
    finally{canvas.setPointerCapture=capture;}
    const key=ladder.keys[0];check(Math.abs(key.x-base.x-38)<2,'Stage drag moves the ladder to a different branch position');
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
    await showGallery('examples');
    await [...$('galleryGrid').querySelectorAll('.scene-card')].find(b=>b.textContent.includes('Up the Tree')).onclick();stop();
    check(project.name==='Up the Tree' && sceneLength()===8*project.fps,'Gallery plays the eight-second finished example');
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
