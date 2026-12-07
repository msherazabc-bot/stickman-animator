'use strict';

(async()=>{
  const log=JSON.parse(sessionStorage.getItem('review-log')||'[]'),measure={};
  let sheet;
  function check(ok,label){if(!ok)throw Error(label);log.push(label);}
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  async function until(test,description,timeout=20000){
    const deadline=performance.now()+timeout;
    while(performance.now()<deadline){if(test())return;await wait(50);}
    throw Error('Timed out: '+description+' ('+$('exportInfo').textContent+')');
  }
  function input(id,value,event='change'){
    $(id).value=value;$(id).dispatchEvent(new Event(event,{bubbles:true}));
  }
  function seek(i){input('seek',i,'input');}
  function selectActor(i){input('figureSel',i);}
  function dragPhone(dx,ending='pointerup'){
    const phone=project.props[0],key=attachmentAt(phone,frameIndex);
    const rect=canvas.getBoundingClientRect(),cam=cameraAt(frameIndex);
    const capture=canvas.setPointerCapture;canvas.setPointerCapture=()=>{};
    try{
      for(const [type,offset] of [['pointerdown',0],['pointermove',dx],[ending,dx]]){
        const x=stageW/2+(key.x+7+offset-stageW/2-cam.camX)*cam.camZoom;
        const y=stageH/2+(key.y-stageH/2-cam.camY)*cam.camZoom;
        canvas.dispatchEvent(new PointerEvent(type,{pointerId:1,pointerType:'mouse',button:0,isPrimary:true,
          clientX:rect.left+x*rect.width/stageW,clientY:rect.top+y*rect.height/stageH,bubbles:true}));
      }
    }finally{canvas.setPointerCapture=capture;}
  }
  async function download(key){
    for(let i=0;i<150;i++){
      const response=await fetch('/review-file/'+key,{cache:'no-store'});
      if(response.ok)return await response.blob();
      await wait(100);
    }
    throw Error('Download did not reach disk: '+key);
  }
  async function reopen(key){
    const blob=await download(key),file=new File([blob],key,{type:'application/json'});
    const transfer=new DataTransfer();transfer.items.add(file);
    $('projectInput').files=transfer.files;
    $('projectInput').dispatchEvent(new Event('change',{bubbles:true}));
    await until(()=>$('status').textContent.includes('Opened '+key),'Open project');
    return JSON.parse(await blob.text());
  }
  async function save(title,key){
    input('projectName',title);$('downloadBtn').click();return await download(key);
  }
  async function demo(id,name){
    $(id).click();await until(()=>project.name===name && playing,'open '+name);
    $('playBtn').click();
  }
  function expose(id){$(id).closest('details.panel').open=true;}
  const finish=result=>fetch('/report',{method:'POST',body:JSON.stringify({...result,log,measure})});
  try{
    if(!sessionStorage.getItem('review-ready')){
      await demo('sampleBtn','Right on Time');
      const actor=curFig(),line=actor.dialogue.find(l=>l.name.includes('Yep'));
      const block=()=>Array.from(document.querySelectorAll('.time-block.dialogue')).find(b=>b.textContent===line.name);
      block().click();await until(()=>!playing,'audition reply');
      let i=line.end;
      while(i>line.start && speakingPose(actor,i).mouth<.15)i--;
      seek(i);expose('bakeLine');
      check(speakingPose(actor,i).mouth>=.15 && $('dialogueMouth').contains($('mouth')),'Selected an audible frame near the end of Yep');
      input('mouth',0,'input');$('mouth').dispatchEvent(new Event('change'));
      const oldStart=line.start;
      for(let n=0;n<6;n++)block().dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));
      seek(i+6);
      check(line.start===oldStart+6 && speakingPose(actor,i+6).mouth===0 && !$('resetMouth').hidden,'Moved Yep from frame 82 to 88 with the mouth correction');
      selectActor(1);seek(26);expose('storeAction');
      input('actionLength',28);input('actionName','Caller hello');$('storeAction').click();$('shareAction').click();
      await save('Right on Time - Yep edit','bus.json');
      await demo('phoneDemo','The Call');expose('applyAction');
      seek(0);
      const original=project.props[0].keys[0].x,undoCount=undoStack.length;
      dragPhone(0);dragPhone(-12,'pointercancel');
      check(project.props[0].keys[0].x===original && undoStack.length===undoCount,'Click and cancelled prop drag leave the bench placement intact');
      dragPhone(-12);
      const moved=project.props[0].keys[0].x;
      measure.benchDrag={original,moved,stageWidth:canvas.getBoundingClientRect().width,keys:project.props[0].keys.length,undoSteps:undoStack.length-undoCount};
      const unitsPerPixel=stageW/canvas.getBoundingClientRect().width;
      check(moved<original && Math.abs(moved-original+12)<=unitsPerPixel+.5 && project.props[0].keys.length===3 && undoStack.length===undoCount+1,
        'Dragging the phone on the bench updates its first placement in one undo step');
      seek(18);input('stageView','2');dragPhone(15);
      const phone=project.props[0],grip=propTransform(attachmentAt(phone,24),24);
      check(phone.keys.length===4 && attachmentAt(phone,17).x===moved && Math.abs(attachmentAt(phone,18).x-moved-15)<=1 &&
        Math.hypot(grip.x-attachmentAt(phone,18).x,grip.y-attachmentAt(phone,18).y)<.01,
        'Dragging inside a zoomed close-up sets a playhead key and the right hand meets it');
      $('undoBtn').click();seek(0);
      check(project.props[0].keys.length===3 && project.props[0].keys[0].x===moved,'Undo reverses the later drag and restores the earlier placement');
      sessionStorage.setItem('bench-x',moved);
      const actorBlock=()=>document.querySelector('.time-block.motion');
      check($('actionScopeLabel').hidden && $('blendEdgesLabel').hidden,'Gesture controls are hidden until a block is selected');
      actorBlock().click();
      check(selectedBlock.name==='Caller hello' && $('actionScope').value==='left' && $('blendEdges').checked,'Demo opens with the blended left-arm gesture');
      $('removeBlock').click();seek(40);
      input('actions','browser/Caller hello');input('actionLength',19);$('applyAction').click();
      check(selectedBlock.start===40 && selectedBlock.end===58 && $('actionScope').value==='whole','Placed action starts as Whole body');
      input('actionScope','left');
      check(!$('blendEdges').checked,'New gestures start with their authored timing');
      $('blendEdges').click();
      $('loopBlock').click();await until(()=>frameIndex>=43,'rehearse blended entrance');$('playBtn').click();
      await save('The Call - Caller hello','phone.json');
      sessionStorage.setItem('review-frame',i+6);sessionStorage.setItem('review-log',JSON.stringify(log));
      sessionStorage.setItem('review-ready','1');location.reload();return;
    }
    await reopen('bus.json');
    const corrected=+sessionStorage.getItem('review-frame');
    check(curFig().dialogue[0].start===87 && speakingPose(curFig(),corrected).mouth===0 &&
      Object.keys(curFig().dialogue[0].mouthEdits).length>0,'Reopened bus-stop file retains the shifted reply and corrected pose');
    Array.from(document.querySelectorAll('.time-block.dialogue')).find(b=>b.textContent.includes('Yep')).click();
    check(playing && frameIndex===87,'Auditioned the edited reply at frame 88');
    await until(()=>!playing,'audition edited line');
    const saved=await reopen('phone.json');
    check(project.name===saved.name && sceneLength()===96 && project.actions.some(a=>a.name==='Caller hello') &&
      curFig().clips[0].scope==='left' && curFig().clips[0].blendEdges,'Reopened portable project with blended edges');
    const actor=curFig(),clip=actor.clips[0],phone=project.props[0];
    const bench=attachmentAt(phone,23),pickup=attachmentAt(phone,24),grip=propTransform(pickup,24);
    check(bench.x===Number(sessionStorage.getItem('bench-x')) && pickup.hand==='right' &&
      Math.hypot(bench.x-grip.x,bench.y-grip.y)<.01 && Math.abs(bench.angle-grip.angle)<.01,
      'Reopened moved phone meets the right hand on frame 25 without a position or rotation jump');
    let waveMin=Infinity,waveMax=-Infinity;
    for(let i=clip.start;i<=clip.end;i++){
      const base=actor.frames[i],p=poseAt(actor,i),j=computeJoints(p,actor.look),original=computeJoints(base,actor.look);
      const hand=propTransform(attachmentAt(phone,i),i),cam=cameraAt(i);
      if(hand.x!==original.haR.x || hand.y!==original.haR.y || Math.hypot(hand.x-282,hand.y-429)>.01 ||
        hand.angle!==attachmentAt(phone,i).angle+handRotation(base,false) ||
        Object.keys(base).some(k=>!armFields.left.includes(k) && p[k]!==base[k]))throw Error('Phone or body drift at '+(i+1));
      for(const pt of [j.haL,j.elL,j.haR,j.elR,j.headC]){
        const x=stageW/2+(pt.x-stageW/2-cam.camX)*cam.camZoom;
        if(x<12 || x>stageW-12)throw Error('Close-up crops the gesture on frame '+(i+1));
      }
      waveMin=Math.min(waveMin,j.haL.y);waveMax=Math.max(waveMax,j.haL.y);
      if(i===clip.start || i===clip.end){
        check(Math.hypot(j.haL.x-(base.hipX-23),j.haL.y-(base.hipY-8))<.01,'Hand rests on the hip at frame '+(i+1));
      }
    }
    check(waveMax-waveMin>80,'Left hand waves in shot while the phone stays at the right ear for all 19 frames');
    expose('exportWebmBtn');$('exportWebmBtn').click();
    await until(()=>!recordingWebm,'full WebM export',180000);
    const blob=await download('stickman-9x16.webm');
    const url=URL.createObjectURL(blob),video=document.createElement('video');
    const loaded=new Promise((resolve,reject)=>{video.onloadeddata=resolve;video.onerror=()=>reject(Error(video.error?.message));});
    video.muted=true;video.src=url;document.body.append(video);await loaded;
    const duration=sceneLength()/project.fps;
    measure.duration=String(video.duration);measure.bytes=blob.size;
    check(video.videoWidth===1080 && video.videoHeight===1920,'Decoded portrait WebM at 1080 × 1920');
    check(Number.isFinite(video.duration) && Math.abs(video.duration-duration)<1/project.fps,'WebM exposes the edited scene duration and can be scrubbed');
    const W=180,H=320;
    function pixels(source){
      const c=document.createElement('canvas');c.width=W;c.height=H;
      const ctx=c.getContext('2d');ctx.drawImage(source,0,0,W,H);return ctx.getImageData(0,0,W,H).data;
    }
    function difference(a,b,mask){
      let error=0,n=0;
      for(let i=0;i<a.length;i+=4){
        if(mask && Math.max(...[0,1,2].map(k=>Math.abs(b[i+k]-mask[i+k])))<50)continue;
        for(let k=0;k<3;k++)error+=Math.abs(a[i+k]-b[i+k]);
        n++;
      }
      return n?error/(3*n):Infinity;
    }
    const visual=measure.pixelErrors={},shots=[40,42,46,58];
    sheet=document.createElement('canvas');sheet.width=W*shots.length;sheet.height=H*2;
    for(const i of [0,17,18,24,40,41,42,46,51,56,57,58,67,68,76,95]){
      const positioned=new Promise(resolve=>video.onseeked=resolve);
      video.currentTime=(i+.5)/project.fps;await positioned;
      const preview=exportCanvas(stageW,stageH,i),expected=pixels(preview),decoded=pixels(video);
      if(shots.includes(i)){
        const left=W*shots.indexOf(i),ctx=sheet.getContext('2d');
        ctx.drawImage(preview,left,0,W,H);ctx.drawImage(video,left,H,W,H);
      }
      visual[i+1]=+difference(decoded,expected).toFixed(2);
      if(i===46){
        const clips=curFig().clips;curFig().clips=[];
        let still;
        try{still=pixels(exportCanvas(stageW,stageH,i));}finally{curFig().clips=clips;}
        const waveError=difference(decoded,expected,still),idleError=difference(decoded,still,expected);
        measure.waveError=[waveError,idleError].map(v=>+v.toFixed(2));
        check(waveError<idleError*.45,'Decoded waving arm matches the transferred gesture');
      }
    }
    check(Object.values(visual).every(v=>v<5),'Decoded pictures match the staged poses and both camera cuts');
    const audio=await effectContext().decodeAudioData(await blob.arrayBuffer()),rate=audio.sampleRate;
    const offline=new OfflineAudioContext(2,Math.ceil(duration*rate),rate);
    scheduleMix(offline,offline.destination,0,duration,0);
    const expected=(await offline.startRendering()).getChannelData(0),actual=audio.getChannelData(0);
    function envelope(samples){
      const out=[],step=Math.round(rate*.005);
      for(let i=0;i<samples.length;i+=step){
        let sum=0;for(let k=i;k<Math.min(samples.length,i+step);k++)sum+=samples[k]**2;
        out.push(Math.sqrt(sum/step));
      }
      return out;
    }
    const ref=envelope(expected),got=envelope(actual);
    measure.audioSeconds=audio.duration;measure.cues={};
    check(Math.abs(audio.duration-duration)<.025,'Decoded soundtrack ends within one Opus packet of the picture');
    for(const cue of project.effects){
      const a=Math.floor(cue.start/project.fps*200),b=Math.ceil((cue.end+1)/project.fps*200);
      let best=-1,shift=0;
      for(let d=-24;d<=24;d++){
        let xy=0,xx=0,yy=0;
        for(let j=a-8;j<b+8;j++){const x=ref[j]||0,y=got[j+d]||0;xy+=x*y;xx+=x*x;yy+=y*y;}
        const score=xy/Math.sqrt(xx*yy);
        if(score>best){best=score;shift=d;}
      }
      measure.cues[cue.name]={envelopeMatch:+best.toFixed(3),offsetMs:shift*5};
      check(best>.92 && Math.abs(shift)*.005<=.020,'Decoded '+cue.name+' matches the preview audio within 20 ms');
    }
    check(got.slice(1500).every(v=>v<.001),'Ending is silent after the tap');
    video.currentTime=0;const ended=new Promise(resolve=>video.onended=resolve);
    await video.play();await ended;
    check(video.ended,'Export plays through to the end');URL.revokeObjectURL(url);
    await finish({ok:true,inspection:sheet.toDataURL('image/png').split(',')[1]});
  }catch(e){await finish({ok:false,error:e.stack,inspection:sheet?.toDataURL('image/png').split(',')[1]});}
})();
