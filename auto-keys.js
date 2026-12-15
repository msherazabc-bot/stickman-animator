'use strict';

// Fit the actor's base track only. Dialogue, reactions and action clips are
// evaluated later by the same renderer used for playback and export.
function automaticKeys(scene, actor, range, tolerance, keep, protectedFrames) {
  const frames = actor.frames.slice();
  const start = range.start, end = Math.min(range.end, frames.length - 1);
  const anchors = new Set(), joints = new Map();
  const fields = ['hipX','hipY',...jointAngles];
  const distance = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);
  const tips = ['haL','haR','ftL','ftR'];
  const measured = [...tips,'hip','chest','headC','elL','elR','knL','knR'];
  const boundary = i => { anchors.add(i-1); anchors.add(i); };
  for (const shot of scene.shots || []) boundary(shot.start);
  for (const prop of scene.props || []) {
    for (const key of prop.keys) {
      boundary(key.frame);
      if (key.reach) for (const field of ['start','contact','lift','end']) {
        anchors.add(key.reach[field]);
      }
    }
  }
  for (let i=start; i<=end; i++) {
    const pose = frames[i];
    if (protectedFrames?.has(i) || !actorOnStage(actor,i) || shotAt(i,scene)?.cutaway || pose.onBicycle ||
        pose.climbing || actor.clips?.some(c => c.start<=i && i<=c.end)) {
      boundary(i);
      boundary(i+1);
      continue;
    }
    if (i===start || i===end || (keep && pose.key) || pose.transition) anchors.add(i);
    if (i>start && pose.facing!==frames[i-1].facing) boundary(i);
    const original = computeJoints(pose,actor.look);
    joints.set(i,original);
    // Preserve even moving hand-to-hand contacts, such as a handshake.
    for (const other of scene.figures) {
      if (other===actor || !actorOnStage(other,i)) continue;
      const partner = computeJoints(poseAt(other,i),other.look);
      if (['haL','haR'].some(hand => distance(original[hand],partner.haL)<1 ||
          distance(original[hand],partner.haR)<1)) anchors.add(i);
    }
  }

  // Split at the worst joint error until each span fits. Use a stack so a
  // long track with abrupt changes cannot overflow the browser call stack.
  const pending = [];
  let previous;
  for (const i of joints.keys()) {
    if (!joints.has(i-1)) previous=undefined;
    if (!anchors.has(i)) continue;
    if (previous!==undefined && i>previous+1) pending.push([previous,i]);
    previous=i;
  }
  let maxDrift=0;
  while (pending.length) {
    const [a,b]=pending.pop();
    let worst=tolerance, split, drift=0;
    const candidates=[];
    for (let i=a+1; i<b; i++) {
      const original=joints.get(i);
      const sample=tweenPose(frames[a],frames[b],(i-a)/(b-a),actor.look);
      const pose={...actor.frames[i],key:false};
      for (const field of fields) {
        if (Number.isFinite(sample[field]) && (field in pose || field in frames[a] || field in frames[b]))
          pose[field]=sample[field];
      }
      const fitted=computeJoints(pose,actor.look);
      let error=0;
      for (const wrist of ['wristL','wristR']) {
        const delta=(pose[wrist]??0)-(actor.frames[i][wrist]??0);
        error=Math.max(error,Math.abs(((delta%360+540)%360)-180));
      }
      for (const field of measured) {
        const delta=distance(original[field],fitted[field]);
        error=Math.max(error,delta);
        if (tips.includes(field)) {
          drift=Math.max(drift,delta);
          // A stationary hand or foot has a tighter tolerance than a free limb.
          if (delta>0.001 && (distance(original[field],joints.get(i-1)[field])<0.001 ||
              distance(original[field],joints.get(i+1)[field])<0.001)) error=Infinity;
        }
      }
      const nearerMiddle=split!==undefined && Math.abs(i-(a+b)/2)<Math.abs(split-(a+b)/2);
      if (error>worst || (error===worst && nearerMiddle)) {
        worst=error;
        split=i;
      }
      candidates.push(pose);
    }
    if (split!==undefined) {
      anchors.add(split);
      if (split>a+1) pending.push([a,split]);
      if (b>split+1) pending.push([split,b]);
    } else {
      maxDrift=Math.max(maxDrift,drift);
      candidates.forEach((pose,index)=>{ frames[a+1+index]=pose; });
    }
  }
  const keys=[];
  for (const i of joints.keys()) {
    if (!anchors.has(i)) continue;
    keys.push(i);
    frames[i]={...frames[i],key:true};
  }
  const figures=scene.figures.map(f=>f===actor ? {...actor,frames} : f);
  const changed=frames.some((pose,i)=>pose!==actor.frames[i] &&
    (pose.key!==actor.frames[i].key || fields.some(field=>pose[field]!==actor.frames[i][field])));
  return {scene:{...scene,figures},frames,keys,maxDrift,changed,skipped:range.end-range.start+1-joints.size};
}

const previewCapturedMotion=(() => {
  const dialog=$('keyPreview'), surface=$('keyCanvas'), seek=$('keySeek');
  let plan, range, actor, animation, capture;
  function pause() {
    cancelAnimationFrame(animation);
    animation=null;
    $('keyPlay').textContent='Play preview';
  }
  function draw(frame) {
    const scene=$('keyOriginal').checked ? project : plan.scene;
    const source={scene,width:stageW,height:stageH,background:bgImgEl,layers};
    drawScene(surface.getContext('2d'),surface.width,surface.height,frame,{source,noOnion:true});
    const i=Math.floor(frame);
    seek.value=i+1;
    const key=scene.figures[figIndex].frames[i]?.key;
    $('keyPosition').textContent='Frame '+(i+1)+(key?' · Key':'');
    $('keyPrev').disabled=!(plan.keys[0]<i);
    $('keyNext').disabled=!(plan.keys.at(-1)>i);
  }
  function refresh() {
    pause();
    plan=automaticKeys(capture?.scene||project,capture?.actor||actor,range,
      Number($('keyStrength').value),$('keepKeys').checked,capture?.protectedFrames);
    const skipped=plan.skipped ? ' · '+plan.skipped+' protected or unavailable frames skipped' : '';
    $('keyStats').textContent=plan.keys.length+' proposed keys · Max hand or foot shift '+
      plan.maxDrift.toFixed(2)+' stage units'+skipped;
    if (capture) $('keyStats').textContent+=' · '+capture.note;
    else if (!plan.changed && plan.keys.length) $('keyStats').textContent+=' · No changes at these settings.';
    $('keyApply').disabled=capture ? !plan.keys.length : !plan.changed;
    $('keyOriginal').checked=false;
    draw(seek.valueAsNumber-1);
  }
  function openPreview(input) {
    capture=input;
    range=capture?.range||savedRange();
    if (!range || (!capture && range.start===range.end) || recordingWebm) return;
    if (playing) stop();
    actor=curFig();
    $('keyHeading').textContent=capture?'Video to keyframes':'Auto keyframes';
    $('keepKeys').closest('label').hidden=!!capture;
    $('keyRange').textContent=actor.name+' · Frames '+(range.start+1)+'–'+(range.end+1);
    surface.width=stageW;
    surface.height=stageH;
    seek.min=range.start+1;
    seek.max=range.end+1;
    seek.value=seek.min;
    $('keepKeys').checked=true;
    $('keyStrength').value='4';
    refresh();
    dialog.showModal();
  }
  $('autoKeys').onclick=()=>openPreview(null);
  $('keyStrength').onchange=$('keepKeys').onchange=refresh;
  seek.oninput=$('keyOriginal').onchange=()=>{pause();draw(seek.valueAsNumber-1);};
  $('keyPrev').onclick=()=>{pause();draw(plan.keys.findLast(i=>i<seek.valueAsNumber-1));};
  $('keyNext').onclick=()=>{pause();draw(plan.keys.find(i=>i>seek.valueAsNumber-1));};
  $('keyPlay').onclick=()=>{
    if (animation!=null) return pause();
    const start=performance.now(), rate=motionRate(project);
    const offset=seek.valueAsNumber-1-range.start, count=range.end-range.start+1;
    $('keyPlay').textContent='Pause preview';
    let lastSample=-1;
    function tick(now) {
      if (!dialog.open) return pause();
      const sample=Math.max(0,Math.floor((now-start)*rate/1000));
      if (sample!==lastSample) {
        lastSample=sample;
        const elapsed=sample*project.fps/rate;
        draw(Math.min(range.end,range.start+(offset+elapsed)%count));
      }
      animation=requestAnimationFrame(tick);
    }
    animation=requestAnimationFrame(tick);
  };
  $('keyCancel').onclick=()=>dialog.close();
  dialog.onclose=()=>{
    if (dialog.open) return;
    pause();
    plan=actor=range=capture=null;
  };
  $('keyApply').onclick=()=>{
    if (actor!==curFig() || !plan.keys.length) return;
    pushUndo(true);
    actor.frames=plan.frames;
    selectedBlock=null;
    gotoFrame(plan.keys[0]);
    setStatus(actor.name+' · '+plan.keys.length+' key poses · Edit in Pose timing');
    dialog.close();
  };
  return openPreview;
})();
