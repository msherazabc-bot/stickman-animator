'use strict';

(async()=>{
  const checks=[];
  function check(ok,message){if(!ok)throw Error(message);checks.push(message);}
  const equal=(a,b)=>Math.abs(a-b)<1e-6;
  function change(id,value){$(id).value=value;$(id).dispatchEvent(new Event('change'));}
  const pixels=frame=>exportCanvas(180,320,frame).toDataURL();
  async function digest(buffer){
    const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',buffer));
    return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  }
  function rms(buffer,from,through){
    let total=0;
    const samples=buffer.getChannelData(0),a=Math.floor(from*buffer.sampleRate),b=Math.floor(through*buffer.sampleRate);
    for(let i=a;i<b;i++)total+=samples[i]**2;
    return Math.sqrt(total/(b-a));
  }
  const originalDownload=downloadBlob;
  let captured,filename;
  downloadBlob=(blob,name)=>{captured=blob;filename=name;};
  try{
    await $('sampleBtn').onclick();stop();seekFrame(0);
    const actor=curFig(),sourceCamera=cameraAt(0);
    change('followActor','0');
    check(equal(cameraAt(0).camX,sourceCamera.camX),'Following starts with the same composition');
    const shift=cameraAt(10).camX-sceneCameraAt(10).camX-shotAt(10).panX;
    check(equal(shift,poseAt(actor,10).hipX-poseAt(actor,0).hipX)&&Math.abs(shift)>5,'Camera tracks the moving commuter');
    seekFrame(14);$('splitShot').click();change('followActor','');
    check(!!shotAt(10).follow&&!shotAt(15).follow,'Follow can stop at a cut');
    seekFrame(3);change('copyScope','scene');$('copyFrameBtn').click();
    const source=project.figures.map(f=>({...poseAt(f,3)})),camera=cameraAt(3);
    const adjacent=[pixels(27),pixels(29)],lines=JSON.stringify(project.figures.map(f=>f.dialogue));
    seekFrame(28);$('pasteFrameBtn').click();
    check(project.figures.every((f,i)=>['hipX','hipY',...motionFields].every(k=>equal(poseAt(f,28)[k],source[i][k]))) &&
      equal(cameraAt(28).camX,camera.camX)&&equal(cameraAt(28).camZoom,camera.camZoom),'Scene paste copies both body poses and framing into an active wave');
    check(adjacent[0]===pixels(27)&&adjacent[1]===pixels(29)&&lines===JSON.stringify(project.figures.map(f=>f.dialogue)),
      'Neighbouring frames and dialogue keep their timing');
    $('undoBtn').click();seekFrame(28);$('pasteFrameBtn').click();
    check(equal(cameraAt(28).camX,camera.camX),'Paste works again after undo');
    const copied=pixels(28);await openProject(JSON.parse(snapshot()));
    check(pixels(28)===copied,'Copied frame and camera follow survive reopening');
    change('copyScope','pose');seekFrame(7);const arm=curPose().uaR;
    $('copyFrameBtn').click();seekFrame(31);const other=poseAt(project.figures[1],31).uaR;
    $('pasteFrameBtn').click();
    check(curPose().uaR===arm && poseAt(project.figures[1],31).uaR===other,'Copy pose edits the selected actor independently');
    const panel=$('titleEditor');panel.closest('.panel').open=true;panel.open=true;
    await new Promise(r=>setTimeout(r,25));change('titleList','');
    $('titleText').value='Last bus';$('titleFrom').value=64;$('titleThrough').value=73;$('titleSize').value=33;$('saveTitle').click();
    const title=selectedTitle(),before=pixels(63);
    check(title && titlesAt(63).includes(title)&&!titlesAt(73).includes(title)&&subtitleLines(63).length,'Title and dialogue subtitle share a frame');
    const fit=canvas.getBoundingClientRect().width,unzoomed=pixels(63);
    change('stageView','2');
    check(Math.abs(canvas.getBoundingClientRect().width/fit-2)<.04 && pixels(63)===unzoomed,'Stage view doubles edit scale with identical exported framing');
    const r=canvas.getBoundingClientRect(),oldX=title.x,oldY=title.y;
    const point={clientX:r.left+(title.x*stageW+8)*r.width/stageW,clientY:r.top+(title.y*stageH+10)*r.height/stageH};
    const capture=canvas.setPointerCapture;canvas.setPointerCapture=()=>{};
    for(const [type,d] of [['pointerdown',0],['pointermove',38],['pointerup',38]])
      canvas.dispatchEvent(new PointerEvent(type,{pointerId:3,button:0,clientX:point.clientX+d,clientY:point.clientY+d,bubbles:true}));
    canvas.setPointerCapture=capture;
    check(title.x>oldX && title.y>oldY && pixels(63)!==before,'A title can be dragged at 2× stage view');
    const placed=pixels(63);await openProject(JSON.parse(snapshot()));
    check(pixels(63)===placed && $('stageView').value==='1','Title placement reopens and stage view resets to Fit');
    change('titleList',title.id);$('titleThrough').value=65;$('saveTitle').click();
    check(titlesAt(64).length===1 && !titlesAt(65).length,'Updating a title uses inclusive frame numbers');
    $('removeTitle').click();check(!titlesAt(63).length,'Remove title clears its interval');
    seekFrame(0);addProp('envelope','Letter');const letter=currentProp();
    putKey(letter,stageKey(0,210,550));
    const sprite=document.createElement('canvas');sprite.width=sprite.height=80;
    sprite.getContext('2d').fillRect(40,0,40,80);
    addProp('png','Half transparent',sprite.toDataURL());const pngProp=currentProp();
    await loadPropImage(pngProp).decode();
    putKey(pngProp,{...stageKey(0,210,550),angle:90,size:1.5,gripX:4,gripY:3});
    const pointer={pointerId:8,clientX:100,clientY:100};
    const captureProp=canvas.setPointerCapture;canvas.setPointerCapture=()=>{};
    try{
      check(beginPropDrag(pointer,{x:210,y:538}) && currentProp()===letter,'A transparent PNG margin lets the prop underneath be selected');
      endPropDrag(pointer,false);
      check(beginPropDrag(pointer,{x:210,y:560}) && currentProp()===pngProp,'Rotated and scaled PNG artwork picks the top prop using its grip');
      endPropDrag(pointer,false);
    }finally{canvas.setPointerCapture=captureProp;}
    await $('phoneDemo').onclick();stop();seekFrame(24);
    const heldPhone=project.props[0],attached=attachmentAt(heldPhone,24);
    check(!beginPropDrag(pointer,propTransform(attached,24)) && attached.hand==='right','Grabbing a held phone leaves it attached to the right hand');
    await $('exportBundle').onclick();
    check(captured?.type==='application/zip' && filename.includes(project.fps+'fps'),'Export frames + audio produces one ZIP');
    const info=await (await fetch('/inspect-package',{method:'POST',body:captured})).json();
    const count=sceneLength(),fps=project.fps;
    check(!info.error && info.count===count && info.samples===Math.ceil(count*48000/fps),'ZIP opens with valid checksums, a numbered frame per pose and a full-length stereo WAV');
    const png=await new Promise(r=>exportCanvas(1080,1920,24).toBlob(r));
    check(info.pickup===await digest(await png.arrayBuffer()),'Packaged frame 25 matches the phone pickup at 1080 × 1920');
    const offline=new OfflineAudioContext(2,info.samples,48000);
    scheduleMix(offline,offline.destination,0,count/fps,0);
    const mix=await offline.startRendering(),pcm=new Int16Array(info.samples*2);
    for(let c=0;c<2;c++){
      const data=mix.getChannelData(c);
      for(let i=0;i<data.length;i++){
        const v=Math.max(-1,Math.min(1,data[i]));pcm[2*i+c]=Math.round(v*(v<0?32768:32767));
      }
    }
    check(info.pcm===await digest(pcm.buffer) && rms(mix,.3,1.7)>.005 && rms(mix,2,2.2)<.001,
      'Every packaged WAV sample matches the scene mix and the ring is silent at pickup');
    if(!$('exportMp4').hidden){
      captured=null;await $('exportMp4').onclick();
      check($('mp4Share').open && !captured,'Scene opens Share before saving');
      $('mp4Save').click();$('mp4ShareClose').click();
      check(filename.endsWith('.mp4')&&captured?.type.startsWith('video/mp4'),'Direct MP4 export produces an MP4 container');
      const bytes=await captured.arrayBuffer(),sound=await effectContext().decodeAudioData(bytes.slice(0));
      check(rms(sound,.35,1.6)>.005 && rms(sound,2.2,2.5)<.002,'Decoded MP4 contains the ring and subsequent silence');
      const video=document.createElement('video'),url=URL.createObjectURL(captured);
      try{
        video.muted=true;video.src=url;
        await new Promise((resolve,reject)=>{video.onloadeddata=resolve;video.onerror=()=>reject(Error('MP4 could not be played'));});
        check(video.videoWidth===1080 && video.videoHeight===1920,'MP4 decodes at the portrait export size');
        const seek=new Promise((resolve,reject)=>{video.onseeked=resolve;video.onerror=()=>reject(Error('MP4 seek failed'));});
        video.currentTime=5.2;await seek;
        const preview=exportCanvas(108,192,62),c=preview.getContext('2d');
        const expected=c.getImageData(0,0,108,192).data;
        c.drawImage(video,0,0,108,192);const actual=c.getImageData(0,0,108,192).data;
        const error=expected.reduce((sum,v,i)=>sum+Math.abs(v-actual[i]),0)/expected.length;
        check(error<12,'Decoded MP4 shows the close-up during the call');
      }finally{video.removeAttribute('src');video.load();URL.revokeObjectURL(url);}
    }else check(!mp4Mime,'Unsupported MP4 control is hidden');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  }catch(error){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:error.stack,status:$('exportInfo').textContent})});}
  finally{downloadBlob=originalDownload;}
})();
