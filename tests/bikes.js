'use strict';

(async()=>{
  const checks=[];
  const check=(ok,label)=>{if(!ok)throw Error(label+' / '+$('status').textContent);checks.push(label);};
  const report=data=>fetch('/report',{method:'POST',body:JSON.stringify({...data,checks})});
  function destination(x,y){
    const r=canvas.getBoundingClientRect(),cam=cameraAt(frameIndex);
    canvas.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,isPrimary:true,button:0,
      clientX:r.left+r.width*(.5+(x-stageW/2-cam.camX)*cam.camZoom/stageW),
      clientY:r.top+r.height*(.5+(y-stageH/2-cam.camY)*cam.camZoom/stageH)}));
  }
  function contact(scene,actor,bike,frame,sample=null){
    const key=attachmentAt(bike,frame),p=sample?.actors.get(actor)?.pose??poseAt(actor,frame);
    const j=computeJoints(p,actor.look),state=propTransform(key,frame,scene,false,sample);
    for(const s of ['L','R']){
      const foot=pedalPoint(p.bikeCrank+(s==='L'?Math.PI:0));
      for(const [joint,offset] of [[j['ft'+s],bikeOffset(foot.x,foot.y,key)],[j['ha'+s],bikeOffset(bicycle.barX,bicycle.barY,key)]]){
        if(Math.hypot(joint.x-state.x-offset.x,joint.y-state.y-offset.y)>.01)throw Error('Lost contact at frame '+frame);
      }
    }
  }
  try{
    await $('newBtn').onclick();
    $('bgChoose').click();document.querySelector('[data-location="hill-road"]').click();
    $('propKind').value='bike';$('propAdd').click();check(!$('rideControls').hidden,'Bicycle exposes its riding controls');
    const before=snapshot();
    $('rideTo').click();document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));
    check($('rideHint').hidden&&snapshot()===before,'Escape cancels without editing');
    for(const [style,x] of [['relaxed',440],['hard',95]]){
      $('rideStyle').value=style;$('rideTo').click();destination(x,710);
      const bike=currentProp(),key=bike.keys[0],end=frameIndex;
      check(end>0 && !!key.cyclist && key.reverse===(x===95),'Stage click creates '+style+' ride in the chosen direction');
      for(let i=0;i<=end;i++)contact(project,curFig(),bike,i);
      check(true,'Both hands and both feet maintain contact throughout '+style+' ride');
      const last=bike.keys.at(-1),floor=bikeOffset(0,bicycle.axle+bicycle.radius,last);
      check(Math.hypot(last.x+floor.x-x,last.y+floor.y-710)<3,'Both wheels arrive on the selected road');
      const edited=snapshot();$('undoBtn').click();check(snapshot()===before,'Undo restores the parked bike and rider');
      $('redoBtn').click();check(snapshot()===edited,'Redo restores the ride');
      $('undoBtn').click();
    }
    await showGallery('examples');
    const card=[...$('galleryGrid').querySelectorAll('.scene-card')].find(b=>b.textContent.includes('The Hill Ride'));
    await card.onclick();stop();
    check(project.name==='The Hill Ride' && sceneLength()===120 && motionRate(project)===30,'Gallery opens the five-second uphill example');
    const data=JSON.parse(snapshot());await openProject(data);
    const [mina,jules]=project.figures;
    for(let i=0;i<120;i++)for(const [n,actor] of project.figures.entries())contact(project,actor,project.props[n],i);
    for(let n=1;n<149;n++){
      const position=n*24/30,i=Math.floor(position),sample=motionSample(project,position);
      for(const [k,actor] of project.figures.entries())contact(project,actor,project.props[k],i,sample);
    }
    check(true,'Rider contacts remain aligned on the 30 fps export clock');
    check(jules.frames[62].torsoA<mina.frames[62].torsoA-10 && jules.frames[119].bikeCrank>mina.frames[119].bikeCrank &&
      mina.frames[119].hipX-jules.frames[119].hipX>mina.frames[0].hipX-jules.frames[0].hipX+100,'Different effort, cadence and distance survive reopening');
    const surface=Object.assign(document.createElement('canvas'),{width:360,height:640});
    const film=sceneFilm(0,119,project.fps),blob=await encodeTimedFilm(surface,film,true);
    check(film.count===150 && film.fps===30 && blob.type==='video/mp4','MP4 contains 150 scheduled frames at 30 fps');
    const video=document.createElement('video'),url=URL.createObjectURL(blob);
    const ready=new Promise((ok,fail)=>{video.onloadeddata=ok;video.onerror=fail;});
    video.src=url;await ready;
    check(Math.abs(video.duration-5)<.05,'Decoded MP4 runs for five seconds');
    const sheet=Object.assign(document.createElement('canvas'),{width:540,height:320});
    for(const [index,time] of [.1,2.5,4.9].entries()){
      const moved=new Promise(resolve=>video.onseeked=resolve);video.currentTime=time;await moved;
      sheet.getContext('2d').drawImage(video,index*180,0,180,320);
      const actual=sheet.getContext('2d').getImageData(index*180,0,180,320).data;
      const wanted=exportCanvas(180,320,time*24).getContext('2d').getImageData(0,0,180,320).data;
      const error=actual.reduce((sum,v,i)=>sum+Math.abs(v-wanted[i]),0)/actual.length;
      check(error<7,'Export matches the wide shot at '+time+' seconds');
    }
    URL.revokeObjectURL(url);
    await report({ok:true,movie:(await encodeFile(blob)).data.split(',')[1],inspection:sheet.toDataURL().split(',')[1]});
  }catch(e){await report({ok:false,error:String(e.stack||e)});}
})();
