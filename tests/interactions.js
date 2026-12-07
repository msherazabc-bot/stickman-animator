'use strict';

(async()=>{
  const checks=[];
  function check(ok,label){if(!ok)throw Error(label);checks.push(label);}
  const close=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<.001;
  const hand=(actor,i,side)=>computeJoints(poseAt(actor,i),actor.look)['ha'+side];
  const choice=$('interactionChoice'),partner=$('interactionPartner');
  function interact(value){
    choice.value=value;choice.onchange();$('applyInteraction').click();
  }
  function verifyPass(scene){
    const [giver,receiver]=scene.figures,cup=scene.props[0];
    let previous;
    for(let i=50;i<96;i++){
      const key=attachmentAt(cup,i),pose=propTransform(key,i,scene);
      const giving=i<65,owner=giving?giver:receiver;
      if(key.actor!==owner.id || key.hand!==(giving?'right':'left') || !key.lockAngle ||
        Math.abs(pose.angle)>.001 || key.gripX!==24 || key.gripY!==-3 ||
        !close(pose,hand(owner,i,giving?'R':'L')))throw Error('Incorrect grip on frame '+(i+1));
      if(i>=63 && i<=65 && (!close(pose,hand(giver,i,'R')) || !close(pose,hand(receiver,i,'L'))))
        throw Error('Missed contact on frame '+(i+1));
      if(i>=58 && i<=65 && computeJoints(poseAt(giver,i),giver.look).elR.y<475)
        throw Error('Elbow rises above the shoulder at '+(i+1));
      if(i===65 && !close(previous,pose))throw Error('Cup jumped at transfer');
      if(i>70 && !close(previous,pose))throw Error('Caller lost the hold');
      previous=pose;
    }
  }
  try{
    await $('sampleBtn').onclick();stop();seekFrame(0);
    $('interactionPanel').closest('.panel').open=true;$('interactionPanel').open=true;
    await new Promise(r=>setTimeout(r,40));
    check($('interactionControls').hidden,'Interactions wait for a second visible actor');
    seekFrame(58);
    check(partner.selectedOptions[0].text==='Caller' && choice.options[0].text==='Pass Coffee cup',
      'Commuter can pass the held coffee cup to Caller');
    const before=snapshot(),undo=undoStack.length;
    const lines=JSON.stringify(project.figures.map(f=>f.dialogue));
    const camera=JSON.stringify(project.camera);
    const spare=project.figures.map((f,n)=>Array.from({length:96},(_,i)=>hand(f,i,n?'R':'L')));
    choice.value='0';choice.onchange();
    check($('interactionHint').textContent.includes('68'),'The upcoming shelf release is identified before applying');
    $('applyInteraction').click();
    check(frameIndex===70 && undoStack.length===undo+1 && sceneLength()===96,'Both arm edits and handoff take one undo step and finish on frame 71');
    verifyPass(project);
    check(project.figures.every((f,n)=>spare[n].every((p,i)=>close(p,hand(f,i,n?'R':'L')))) &&
      JSON.stringify(project.figures.map(f=>f.dialogue))===lines && JSON.stringify(project.camera)===camera,
      'Cup stays upright at the shared handle through transfer and hold, with opposite arms, dialogue and camera preserved');
    const after=snapshot();$('undoBtn').click();check(snapshot()===before,'Undo restores the original shelf release');
    $('redoBtn').click();check(snapshot()===after,'Redo restores both characters and the receiving grip');
    $('libraryName').value='Coffee pass';await $('libraryCreate').onclick();await $('libraryOpen').onclick();
    verifyPass(project);checks.push('Named copy reopens with a continuous upright handoff');
    let movie;
    const download=downloadBlob;
    try{downloadBlob=blob=>{movie=blob;};await $('exportWebmBtn').onclick();}finally{downloadBlob=download;}
    const sheet=document.createElement('canvas');sheet.width=1080;sheet.height=640;
    const video=document.createElement('video'),url=URL.createObjectURL(movie);
    try{
      video.muted=true;
      const ready=new Promise((ok,fail)=>{video.onloadeddata=ok;video.onerror=()=>fail(Error('WebM decode failed'));});
      video.src=url;await ready;
      const tile=document.createElement('canvas');tile.width=108;tile.height=112;
      const c=tile.getContext('2d',{willReadFrequently:true});
      for(const [index,i] of [58,61,63,64,65,67,70,90].entries()){
        const sought=new Promise(ok=>video.onseeked=ok);
        video.currentTime=(i+.5)/12;await sought;
        const t=propTransform(attachmentAt(currentProp(),i),i);
        const x=Math.round(t.x-24)-27,y=Math.round(t.y+3)-28;
        const pixels=source=>{
          c.drawImage(source,2*x,2*y,108,112,0,0,108,112);
          return c.getImageData(0,0,108,112).data;
        };
        const ref=pixels(exportCanvas(1080,1920,i)),got=pixels(video);
        if(got.reduce((sum,v,j)=>sum+Math.abs(v-ref[j]),0)/got.length>8)throw Error('Cup differs in WebM at '+(i+1));
        sheet.getContext('2d').drawImage(video,360,550,720,852,index%4*270,Math.floor(index/4)*320,270,320);
      }
      check(video.duration===8,'Decoded WebM matches all eight cup close-ups across the eight-second scene');
    }finally{video.removeAttribute('src');video.load();URL.revokeObjectURL(url);}
    for(const kind of ['shake','five']){
      await $('sampleBtn').onclick();stop();seekFrame(83);
      const a=curFig(),b=project.figures[1],original=hand(a,83,'R');
      interact(kind);
      const {touch,transfer,end}=interactionTiming(83,project.fps,kind);
      for(let i=touch;i<=transfer;i++)if(!close(hand(a,i,'R'),hand(b,i,'L')))throw Error('Missed '+kind+' contact');
      check(close(original,hand(a,end,'R')) && (kind==='five'?hand(a,touch,'R').y<475:hand(a,touch,'R').y>475),
        kind+' meets at the correct height and returns to rest');
    }
    seekFrame(84);project.figures[1].frames.forEach(p=>p.hipX+=500);
    const far=snapshot();interact('five');
    check(far===snapshot() && $('status').textContent.includes('closer'),'Unreachable hands fail without partial edits');
    $('sequencePanel').closest('.panel').open=true;$('sequencePanel').parentElement.open=true;$('sequencePanel').open=true;
    await new Promise(r=>setTimeout(r,60));while(sequenceBusy)await new Promise(r=>setTimeout(r,20));
    $('sequenceSource').value='handover';await $('sequenceAdd').onclick();await $('sequenceEdit').onclick();
    check(project.name==='Cup handover' && project.figures.every(f=>f.dialogue[0].mouth.length),'Built-in Sequence example opens in the editor with both lines');
    verifyPass(project);
    $('playBtn').click();
    const deadline=performance.now()+12000;
    while(frameIndex<70 && playing && performance.now()<deadline)await new Promise(r=>setTimeout(r,40));
    check(playing && frameIndex>=70 && attachmentAt(currentProp(),frameIndex).actor===project.figures[1].id,
      'Example playback reaches the Caller’s hold');
    $('playBtn').click();
    await $('sequenceRemove').onclick();
    check(sequenceState.entries.map(entry=>entry.name).join('|')==='The Call|Right on Time',
      'Removing the example restores the original sequence order');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks,inspection:sheet.toDataURL().split(',')[1]})});
  }catch(error){
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:String(error.stack||error),status:$('status').textContent})});
  }
})();
