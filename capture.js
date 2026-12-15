'use strict';

// Classic scripts and a local Blob URL also work when index.html is opened
// directly from disk. Load the model only after the user starts analysis.
let poseAssets;
async function createPoseTracker() {
  const folder='models/mediapipe/';
  function load(name) {
    return new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src=folder+name+'.js';
      script.onload=()=>{script.remove();resolve();};
      script.onerror=()=>{script.remove();reject(Error('Missing MediaPipe file: '+script.src));};
      document.head.append(script);
    });
  }
  if (!poseAssets) {
    poseAssets=Promise.all(['vision','poseModel','poseWasm'].map(load)).catch(error=>{
      poseAssets=null;
      throw error;
    });
  }
  // MediaPipe clears ModuleFactory after creating a tracker. Restore it with
  // a classic script on each import so local files need no CORS-enabled host.
  await Promise.all([poseAssets,load('vision_wasm_internal')]);
  function bytes(data) {
    if (Uint8Array.fromBase64) return Uint8Array.fromBase64(data);
    const binary=atob(data), buffer=new Uint8Array(binary.length);
    for (let i=0;i<binary.length;i++) buffer[i]=binary.charCodeAt(i);
    return buffer;
  }
  const wasm=URL.createObjectURL(new Blob([bytes(window.poseWasm)],{type:'application/wasm'}));
  try {
    return await window.poseVision.PoseLandmarker.createFromOptions({
      wasmBinaryPath:wasm
    },{
      baseOptions:{modelAssetBuffer:bytes(window.poseModel),delegate:'CPU'},
      runningMode:'VIDEO',numPoses:1
    });
  } finally {
    URL.revokeObjectURL(wasm);
  }
}

function videoPose(points,width,height,base,origin,look) {
  const visible=i=>Number.isFinite(points?.[i]?.x) && Number.isFinite(points[i].y) &&
    points[i].visibility>=0.6 && (points[i].presence??1)>=0.6;
  if (![11,12,23,24].every(visible)) return null;
  const point=i=>({x:points[i].x*width,y:points[i].y*height});
  function middle(i,j) {
    const a=point(i),b=point(j);
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2};
  }
  const hip=middle(23,24), chest=middle(11,12);
  const length=Math.hypot(hip.x-chest.x,hip.y-chest.y);
  if (length<5) return null;
  if (!origin.hip) {
    origin.hip=hip;
    origin.scale=rigFor(look).torso/length;
    origin.x=base.hipX;
    origin.y=base.hipY;
  }
  const pose={...base,hipX:origin.x+(hip.x-origin.hip.x)*origin.scale,
    hipY:origin.y+(hip.y-origin.hip.y)*origin.scale,torsoA:angleTo(hip.x,hip.y,chest.x,chest.y)};
  let uncertain=false;
  // The editor's L is screen left. Map a front-facing performer's right to L.
  for (const [a,b,c,upper,lower] of [[12,14,16,'uaL','faL'],[11,13,15,'uaR','faR'],
      [24,26,28,'thL','shL'],[23,25,27,'thR','shR']]) {
    if (![a,b,c].every(visible)) {uncertain=true;continue;}
    const root=point(a),mid=point(b),end=point(c);
    pose[upper]=angleTo(root.x,root.y,mid.x,mid.y);
    pose[lower]=angleTo(mid.x,mid.y,end.x,end.y);
  }
  if (visible(0)) {
    const nose=point(0);
    pose.headA=(angleTo(chest.x,chest.y,nose.x,nose.y)-pose.torsoA+540)%360-180;
  } else uncertain=true;
  pose.key=uncertain;
  delete pose.transition;
  return {pose,uncertain};
}

function seekVideo(video,time,signal) {
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>finish(Error('Video seek timed out. Try another video.')),15000);
    function finish(error) {
      clearTimeout(timer);
      video.removeEventListener('seeked',ready);
      video.removeEventListener('error',failed);
      signal.removeEventListener('abort',failed);
      if (error) reject(error);
      else resolve();
    }
    const ready=()=>finish(), failed=()=>finish(Error('Could not decode this video frame.'));
    video.addEventListener('seeked',ready);
    video.addEventListener('error',failed);
    signal.addEventListener('abort',failed);
    video.currentTime=time;
  });
}

async function captureTrack(video,tracker,actor,start,count,signal,progress) {
  const frames=actor.frames.slice(),origin={},protectedFrames=new Set();
  let detected=0,partial=0;
  for (let offset=0;offset<count;offset++) {
    const i=start+offset, base=held(actor.frames,i);
    signal.throwIfAborted();
    while (frames.length<=i) frames.push({...actor.frames.at(-1),key:false});
    if (!actorOnStage(actor,i) || shotAt(i)?.cutaway || base.onBicycle || base.climbing ||
        actor.clips?.some(clip=>i>=clip.start && i<=clip.end)) {
      protectedFrames.add(i);
      continue;
    }
    const time=offset/project.fps;
    await seekVideo(video,time,signal);
    signal.throwIfAborted();
    const result=tracker.detectForVideo(video,time*1000);
    const sample=videoPose(result.landmarks[0],video.videoWidth,video.videoHeight,base,origin,actor.look);
    if (!sample) protectedFrames.add(i);
    else {
      frames[i]=sample.pose;
      detected++;
      if (sample.uncertain) partial++;
    }
    progress(offset+1);
  }
  if (!detected) throw Error('No usable poses. Choose a clear full-body video and an editable section of the track.');
  // A short actor track holds its last pose while the rest of the scene runs.
  // Resume that hold immediately after a bounded capture.
  if (frames.length===start+count && frames.length<sceneLength()) {
    frames.push({...actor.frames.at(-1),key:false});
  }
  const captured={...actor,frames};
  const scene={...project,figures:project.figures.map(f=>f===actor?captured:f)};
  return {scene,actor:captured,protectedFrames,range:{start,end:start+count-1},
    note:detected+' captured · '+partial+' with uncertain joints kept from the original'};
}

(() => {
  const dialog=$('captureDialog'), video=$('captureSource'), file=$('captureFile');
  const status=$('captureStatus'), run=$('captureRun');
  let controller, start, range, actor, url;
  function release() {
    video.pause();
    video.removeAttribute('src');
    video.load();
    if (url) URL.revokeObjectURL(url);
    url=null;
  }
  $('captureVideo').onclick=()=>{
    if (recordingWebm || controller) return;
    if (playing) stop();
    actor=curFig();
    if (actor.look?.species==='lion') return setStatus('Select a human actor for video capture.');
    range=savedRange();
    start=range?.start??frameIndex;
    $('captureRange').textContent=actor.name+' · '+(range?'Frames '+(start+1)+'–'+(range.end+1):
      'From frame '+(start+1)+' · Extends the track as needed')+' · '+project.fps+' fps';
    file.value='';
    status.textContent='Playback starts at the beginning of the file. Applying replaces captured body poses.';
    run.disabled=true;
    dialog.showModal();
  };
  file.onchange=()=>{
    release();
    run.disabled=true;
    if (!file.files.length) return;
    url=URL.createObjectURL(file.files[0]);
    video.src=url;
    status.textContent='Reading video…';
  };
  function frameCount() {
    return Math.min(outputFrames(video.duration,project.fps),range?range.end-start+1:Infinity);
  }
  video.onloadedmetadata=()=>{
    if (!Number.isFinite(video.duration) || video.duration<=0 || !Number.isSafeInteger(frameCount()) || frameCount()<1) {
      status.textContent='Choose a video with a known duration.';
      return;
    }
    status.textContent=frameCount()+' frames from the beginning of the video.';
    run.disabled=!!controller;
  };
  video.onerror=()=>{run.disabled=true;status.textContent='Unable to read this video. Try an MP4 or WebM.';};
  $('captureCancel').onclick=()=>dialog.close();
  dialog.onclose=()=>{
    if (dialog.open) return;
    controller?.abort();
    release();
  };
  run.onclick=async()=>{
    if (controller || !url || run.disabled) return;
    controller=new AbortController();
    const signal=controller.signal,count=frameCount();
    run.disabled=file.disabled=true;
    video.pause();
    video.controls=false;
    status.textContent='Loading local MediaPipe model…';
    let tracker;
    try {
      tracker=await createPoseTracker();
      signal.throwIfAborted();
      const result=await captureTrack(video,tracker,actor,start,count,signal,
        n=>{status.textContent='Analysing frame '+n+' of '+count;});
      if (dialog.open && !signal.aborted && actor===curFig()) {
        dialog.close();
        previewCapturedMotion(result);
      }
    } catch(error) {
      if (!signal.aborted) status.textContent='Capture failed. '+(error.message||'Check browser support for WebGL and WebAssembly SIMD.');
    } finally {
      tracker?.close();
      controller=null;
      video.controls=true;
      file.disabled=false;
      run.disabled=!url;
    }
  };
})();
