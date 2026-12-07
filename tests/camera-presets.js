'use strict';

(async()=>{
  const checks=[];
  const near=(a,b)=>Math.abs(a-b)<.00001;
  const check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
  const button=kind=>document.querySelector('[data-camera-preset="'+kind+'"]');
  function preset(frame,kind){seekFrame(frame);button(kind).click();}
  function actor(index){$('figureSel').value=index;$('figureSel').dispatchEvent(new Event('change'));}
  function view(i){return JSON.stringify(cameraAt(i));}
  function change(id,n){$(id).value=n;$(id).dispatchEvent(new Event('input'));}
  try{
    await $('sampleBtn').onclick();stop();seekFrame(0);
    button('wide').closest('details.panel').open=true;
    const animation=JSON.stringify([project.figures,project.props,project.camera]);
    actor(1);const initial=snapshot();button('close').click();
    check(snapshot()===initial && $('status').textContent.includes('on stage'),'Off-stage close-up leaves the scene intact');
    actor(0);preset(0,'track');
    const first=cameraAt(0),walking=cameraAt(14);
    check($('followActor').value==='0' && walking.camX>first.camX+50 && first.camZoom>1,'Tracking follows the commuter’s entrance');
    for(let i=0;i<19;i++){
      const cam=cameraAt(i);
      const head=computeJoints(poseAt(curFig(),i)).headC;
      if(480+(head.y-44-480-cam.camY)*cam.camZoom<110)throw Error('Title overlaps hair at '+i);
      if(Math.abs(cam.camX)+270/cam.camZoom>270.01 || Math.abs(cam.camY)+480/cam.camZoom>480.01)
        throw Error('Tracking reveals the edge at frame '+(i+1));
    }
    preset(18,'wide');
    check(near(cameraAt(18).camZoom,1) && near(cameraAt(18).camX,0) && !shotAt(18).follow,'Frame 19 returns to the full set');
    actor(1);preset(63,'close');
    const caller=view(63);
    check(cameraAt(63).camZoom>2 && cameraAt(63).camX>100,'Frame 64 frames the Caller');
    const nearby=computeJoints(poseAt(project.figures[0],63)).headC;
    check(nearby.x+34<270+cameraAt(63).camX-270/cameraAt(63).camZoom,'Close-up keeps the other face outside the crop');
    preset(82,'wide');
    actor(0);
    const before=snapshot(),entry=view(44);
    preset(44,'push');
    check(view(44)===entry && view(63)===caller && project.shots.length===5,'Push starts at the existing framing and protects the next shot');
    for(let i=45;i<=56;i++)if(cameraAt(i).camZoom<=cameraAt(i-1).camZoom)throw Error('Push stalled at '+i);
    check(near(cameraAt(56).camZoom,2.5) && view(62)===view(56) && near(cameraAt(82).camZoom,1),
      'One-second push holds on the cup before the close-up and final wide');
    check(animation===JSON.stringify([project.figures,project.props,project.camera]),'Original animation, props and camera keys survive');
    const framed=snapshot();$('undoBtn').click();check(snapshot()===before,'One undo removes the preset');
    $('redoBtn').click();check(snapshot()===framed,'Redo restores all cuts');
    const views=Array.from({length:96},(_,i)=>view(i));
    seekFrame(50);$('splitShot').click();
    check(views.every((v,i)=>view(i)===v),'Splitting halfway through the push keeps every view continuous');
    change('camZoom',1.6);change('camX',-15);
    check(near(cameraAt(50).camZoom,1.6) && near(cameraAt(50).camX,-15),'Manual framing remains editable mid-push');
    await openProject(JSON.parse(framed));
    $('libraryName').value='Bus cameras';await $('libraryCreate').onclick();await $('libraryOpen').onclick();
    check(views.every((v,i)=>view(i)===v),'All 96 presets and intermediate camera positions survive reopening');
    document.querySelector('.shot-block').click();
    $('playBtn').click();
    const seen=new Set(),deadline=performance.now()+13000;
    while(playing && performance.now()<deadline){
      seen.add(shotAt(frameIndex).start);
      if(frameIndex>=87)break;
      await new Promise(resolve=>setTimeout(resolve,35));
    }
    stop();
    check([...seen].join(',')==='0,18,44,63,82','Playback visits the five shots in the guide’s order');
    const source=await sequenceFilm([{scene:JSON.parse(snapshot())}],new AbortController().signal,()=>{});
    const scene=document.createElement('canvas');scene.width=270;scene.height=480;
    let movie;
    const original=downloadBlob;
    try{downloadBlob=blob=>{movie=blob;};await $('exportWebmBtn').onclick();}finally{downloadBlob=original;}
    const sheet=document.createElement('canvas');sheet.width=1080;sheet.height=960;
    const video=document.createElement('video'),url=URL.createObjectURL(movie);
    try{
      video.muted=true;
      const ready=new Promise((ok,fail)=>{video.onloadeddata=ok;video.onerror=()=>fail(Error('WebM decode failed'));});
      video.src=url;await ready;
      const tile=document.createElement('canvas');tile.width=135;tile.height=240;
      const c=tile.getContext('2d',{willReadFrequently:true});
      const pixels=image=>{c.drawImage(image,0,0,135,240);return c.getImageData(0,0,135,240).data;};
      for(const [index,i] of [0,13,18,44,50,58,67,90].entries()){
        const seek=new Promise(ok=>video.onseeked=ok);video.currentTime=(i+.5)/12;await seek;
        const ref=pixels(exportCanvas(540,960,i)),got=pixels(video);
        source.draw(scene.getContext('2d'),270,480,i);
        const seq=pixels(scene);
        for(const sample of [got,seq]){
          const error=sample.reduce((sum,v,j)=>sum+Math.abs(v-ref[j]),0)/sample.length;
          if(error>5)throw Error('Camera mismatch on frame '+(i+1));
        }
        sheet.getContext('2d').drawImage(video,index%4*270,Math.floor(index/4)*480,270,480);
      }
      check(video.duration===8,'Eight decoded WebM views and Sequence rendering match the editor');
    }finally{video.removeAttribute('src');video.load();URL.revokeObjectURL(url);}
    preset(60,'wide');const afterCut=view(63);
    preset(60,'push');
    check(shotAt(60).push.frames===2 && near(cameraAt(62).camZoom,2.5) && view(63)===afterCut,
      'Short push fits before a cut and replaces the shot at the same frame');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks,inspection:sheet.toDataURL().split(',')[1]})});
  }catch(error){
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:String(error.stack||error),status:$('status').textContent})});
  }
})();
