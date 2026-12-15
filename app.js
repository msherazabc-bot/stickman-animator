/* Stickman Animator — Copyright (c) 2026 Agi (Agi Agents). See LICENSE.
   Standalone, no server, no build. Canvas rig, two-bone IK, frame strip,
   auto inbetweening, walk/point presets, loudness lip-sync, word captions,
   3 fixed layers, pan/zoom camera, WebM/GIF/PNG export, plain JSON projects.
   Ideas only borrowed from MIT tools (vargHQ stickman-video, nilbuild
   stick-scene); no GPL code copied. */
'use strict';
const $ = id => document.getElementById(id);
const canvas = $('stage'), ctx = canvas.getContext('2d');
const DEG = Math.PI / 180;
const PRESETS = { '9:16': [540, 960, 1080, 1920], '16:9': [960, 540, 1920, 1080], '1:1': [720, 720, 1080, 1080] };
const COLORS = ['#1a1a1a', '#e4572e', '#2563eb', '#16a34a', '#7c3aed', '#db2777'];

// ---- figure geometry (virtual stage units, stage is W x H below) ----
const GEO = { torso: 150, upperArm: 95, forearm: 85, thigh: 115, shin: 105, headR: 34, neck: 22 };
function defaultPose(x, y) {
  return {
    hipX: x || 270, hipY: y || 640, torsoA: 180, headA: -12,
    uaL: 15, faL: 10, uaR: -55, faR: -95, thL: 12, shL: -6, thR: -10, shR: 8,
    mouth: 0, camX: 0, camY: 0, camZoom: 1, caption: '', bubble: false, capSize: 28, key: true
  };
}
function standingPose() {
  return {...defaultPose(),headA:0,uaR:12,faR:-3,uaL:-12,faL:3,thL:-7,thR:7,shL:-3,shR:3};
}
function thinkPose() { const p = defaultPose(); p.uaR = -70; p.faR = -110; p.headA = -18; return p; }
function pointPose() { const p = defaultPose(); p.uaR = -170; p.faR = -5; p.uaL = 20; p.faL = 15; p.headA = -5; return p; }
function wavePose() { const p = defaultPose(); p.uaR = -175; p.faR = -30; p.uaL = 25; p.faL = 20; return p; }
function idlePose() { return defaultPose(); }
// 8-frame travelling walk, planted-foot approximation: hip advances, feet stay near ground
function walkCycle() {
  const frames = [];
  for (let i = 0; i < 8; i++) {
    const ph = i / 8 * Math.PI * 2, s = Math.sin(ph), c = Math.cos(ph);
    const p = defaultPose(200 + i * 22, 640 - Math.abs(c) * 8);
    p.thL = s * 38; p.shL = -Math.max(0, -c) * 45 - 8;
    p.thR = -s * 38; p.shR = -Math.max(0, c) * 45 - 8;
    p.uaL = -s * 28; p.faL = -12; p.uaR = s * 28; p.faR = -12;
    p.torsoA = 180 + s * 3; p.headA = -6; p.key = (i % 2 === 0);
    frames.push(p);
  }
  return frames;
}
// ---- joints from a pose (angles in degrees, 0 = down, 180 = up) ----
function seg(x, y, angDeg, len) { const a = angDeg * DEG; return { x: x + Math.sin(a) * len, y: y + Math.cos(a) * len }; }
function legRoot(p,side){
  const sign=side==='L'?-1:1;
  return {x:p.hipX+8*sign,y:p.hipY-3*sign*(p.twist||0)};
}
function computeJoints(p,look) {
  const rig=rigFor(look);
  const hip = { x: p.hipX, y: p.hipY };
  const chest = seg(hip.x, hip.y, p.torsoA, rig.torso);
  const neckBase = chest;
  const headDir = p.torsoA + p.headA;
  const headC = seg(neckBase.x, neckBase.y, headDir, rig.neck + rig.headR);
  // neck stops at head edge, not the centre (the face fix)
  const hb = seg(neckBase.x, neckBase.y, headDir, rig.neck);
  const tilt=4*(p.twist||0);
  const shL = { x: chest.x - 14, y: chest.y + 8-tilt }, shR = { x: chest.x + 14, y: chest.y + 8+tilt };
  const elL = seg(shL.x, shL.y, p.uaL, rig.upperArm), haL = seg(elL.x, elL.y, p.faL, rig.forearm);
  const elR = seg(shR.x, shR.y, p.uaR, rig.upperArm), haR = seg(elR.x, elR.y, p.faR, rig.forearm);
  // A front-facing sit projects the thighs toward the viewer.
  const thigh=p.benchThigh||rig.thigh;
  const knL = seg(hip.x - 8, legRoot(p,'L').y, p.thL, thigh), ftL = seg(knL.x, knL.y, p.shL, rig.shin);
  const knR = seg(hip.x + 8, legRoot(p,'R').y, p.thR, thigh), ftR = seg(knR.x, knR.y, p.shR, rig.shin);
  return { hip, chest, neckBase, headC, headBase: hb, shL, shR, elL, elR, haL, haR, knL, knR, ftL, ftR };
}
function angleTo(x1, y1, x2, y2) { return Math.atan2(x2 - x1, y2 - y1) / DEG; } // 0 = down
// two-bone IK: root -> mid -> end, lengths L1/L2, target tx,ty, bend +1/-1. Returns {mid, a1, a2}
function solveIK(rx, ry, L1, L2, tx, ty, bend, exactContact=false) {
  let dx = tx - rx, dy = ty - ry, d = Math.hypot(dx, dy);
  d = exactContact ? Math.max(Math.abs(L1-L2),Math.min(d,L1+L2)) : Math.max(10, Math.min(d, L1 + L2 - 1));
  const a = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))));
  const base = Math.atan2(dx, dy);
  const a1 = base + bend * a;
  const mx = rx + Math.sin(a1) * L1, my = ry + Math.cos(a1) * L1;
  const a2 = Math.atan2(tx - mx, ty - my);
  return { mid: { x: mx, y: my }, a1: a1 / DEG, a2: a2 / DEG };
}

// ---- state ----
let stagePreset = '9:16';
let stageW = 540, stageH = 960;
let project = {
  name: 'Untitled', fps: 12, bgColor: '#ffffff', bgImage: null, // data URL or null
  figures: [{ name: 'Stickman', color: '#1a1a1a', frames: [standingPose()] }],
  captions: [] // {text, start, end, bubble, size}
};
let figIndex = 0, frameIndex = 0, playing = false, playStart = 0, playFrame = 0;
let undoStack = [], redoStack = [], clipboard = null;
let layers = { bg: true, fig: true, fg: true };
let onionN = 1, drag = null, pinL = false, pinR = false;
let pinnedFoot = { L: null, R: null };
let voice = { buffer: null, name: '', duration: 0, peaks: [] };
let music = { buffer: null, name: '', volume: 0.4 };
let audioCtx = null;
let bgImgEl = null;

function curFig() { return project.figures[figIndex]; }
function curPose() { return poseAt(curFig(), frameIndex); }
function snapshot() { return JSON.stringify(project); }
function historyEntry(withPosition=false){
  return {data:snapshot(),draftId,...(withPosition?{frame:frameIndex,figure:figIndex}:{})};
}
function rememberUndo(withPosition=false){undoStack.push(historyEntry(withPosition));if(undoStack.length>60)undoStack.shift();redoStack=[];}
function pushUndo(withPosition=false){rememberUndo(withPosition);markUnsaved();}
function restore(entry){
  const next=upgrade(JSON.parse(entry.data));
  if(entry.draftId!==draftId){flushDraft();beginDraft(entry.draftId);}
  project=next;figIndex=entry.figure??0;frameIndex=entry.frame??0;
  applySettings();restoreSounds().then(renderAll).catch(e=>setStatus(e.message));
  scheduleSave();syncBgImage();rebuildFigureSel();renderAll();
}
let timelineDirty = true;
function markUnsaved() { timelineDirty = true; scheduleSave(); $('status').classList.add('unsaved'); }
function clearUnsaved() { $('status').classList.remove('unsaved'); }

// ---- drawing ----
function drawFigure(c, pose, color, scale, alpha, face, look) {
  if(look?.wardrobe && look.species!=='lion')return drawLayeredActor(c,pose,color,alpha,face,look);
  drawBaseFigure(c,pose,color,scale,alpha,face,look);
  if(look?.portrait || look?.design || ['Bun','Quiff'].includes(look?.hair))drawDesignDetails(c,pose,color,alpha,face,look);
}
function drawBaseFigure(c, pose, color, scale, alpha, face, look) {
  c.save(); c.globalAlpha = alpha == null ? 1 : alpha;
  c.strokeStyle = color; c.fillStyle = color; c.lineWidth = 7 * scale; c.lineCap = 'round'; c.lineJoin = 'round';
  if(look?.species==='lion'){drawForestLion(c,pose);c.restore();return;}
  if(!look?.portrait && look?.hair==='Long' && scarfFor(look)==='None')drawHairBack(c,pose,look,face,color);
  if(illustrated(look)){drawIllustration(c,pose,look,color,face);c.restore();return;}
  const J = actingJoints(pose,look,face),direction=facingSign(pose);
  const line = (a, b) => { c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); };
  c.save();c.lineWidth*=buildScale(look);line(J.hip, J.chest);c.restore();
  line(J.neckBase, J.headBase); // neck stops at head edge
  const coat=look ? look.outfit==='Coat' : pose.commuter;
  const styled=look && (look.outfit==='Custom' || (!coat && Object.hasOwn(outfits,look.outfit)));
  const legs=()=>{
    if(pose.seatedOn)line({x:J.hip.x-8,y:J.hip.y},{x:J.hip.x+8,y:J.hip.y});
    for(const side of ['L','R']){
      const hip={x:J.hip.x+(side==='L'?-8:8),y:J.hip.y+legRoot(pose,side).y-pose.hipY},knee=J['kn'+side],foot=J['ft'+side];
      line(hip,knee);line(knee,foot);
    }
  };
  if(styled){
    c.save();
    if(look.outfit==='Suit'||look.outfit==='Overalls'){
      c.lineWidth=20;legs();c.lineWidth=15;c.strokeStyle=look.coat;
    }
    legs();c.restore();
    costumeBody(c,J,look,direction);
  }else if(coat)drawCommuterCoat(c,J,look);
  line(J.shL, J.elL); line(J.elL, J.haL);
  line(J.shR, J.elR); line(J.elR, J.haR);
  if(coat && look){
    c.save();c.strokeStyle=look.coat;c.lineWidth=11;
    line(J.shL,J.elL);line(J.shR,J.elR);c.restore();
  }
  if(styled)costumeSleeves(c,J,look);
  else legs();
  // oval feet
  const toe=direction?direction*10:6;
  c.beginPath(); c.ellipse(J.ftL.x + toe, J.ftL.y + 4, 16 * scale, 7 * scale, 0, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.ellipse(J.ftR.x + toe, J.ftR.y + 4, 16 * scale, 7 * scale, 0, 0, Math.PI * 2); c.stroke();
  if(look?.faceStyle==='Comic'){
    for(const side of ['L','R'])comicHand(c,J,pose,look,side,color);
  }else{
  // fist hands
  c.beginPath(); c.arc(J.haL.x, J.haL.y, 7 * scale, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(J.haR.x, J.haR.y, 7 * scale, 0, Math.PI * 2); c.fill();
  }
  if (look ? look.watch : pose.commuter) {
    const wx=J.haR.x*0.86+J.elR.x*0.14, wy=J.haR.y*0.86+J.elR.y*0.14;
    c.save(); c.fillStyle='#ffe4a6';c.lineWidth=3;
    c.beginPath();c.arc(wx,wy,8,0,Math.PI*2);c.fill();c.stroke();
    c.beginPath();c.moveTo(wx,wy-5);c.lineTo(wx,wy);c.lineTo(wx+4,wy+1);c.stroke();c.restore();
  }
  // Keep the neck, hands and prop grips anchored during face animation.
  if(look?.portrait){c.restore();return;}
  if(face?.shape || face?.dip){
    c.translate(J.headC.x,J.headC.y+4*(face.dip||0));
    c.rotate((face.shape?.tilt||0)*DEG);c.translate(-J.headC.x,-J.headC.y);
  }
  if(look?.faceStyle==='Comic'){
    c.translate(J.headC.x,J.headC.y);c.scale(GEO.headR/60,GEO.headR/60);
    comicHead(c,pose,face,look,color);c.restore();return;
  }
  const scarf=scarfFor(look)!=='None';
  function scarfLayer(back){
    c.save();c.translate(J.headC.x,J.headC.y);c.scale(GEO.headR/60,GEO.headR/60);
    drawScarf(c,look,direction,back);c.restore();
  }
  if(scarf)scarfLayer(true);
  // head: bigger round head, face shifted up 3px (the neck fix)
  c.lineWidth = 6 * scale;
  c.beginPath(); c.arc(J.headC.x, J.headC.y, GEO.headR * scale, 0, Math.PI * 2);
  if(look?.design||coat||styled||scarf||look?.hair==='Long'||look?.faceStyle==='Expressive'){
    c.save();c.fillStyle=look?.design?look.skin:(coat||styled?"#ffdbb2":"white");c.fill();c.restore();
  }
  c.stroke();
  if(scarf)scarfLayer(false);
  else if(look?.hair==='Long'){
    c.save();c.translate(J.headC.x,J.headC.y);c.scale(GEO.headR/60,GEO.headR/60);
    drawHairFront(c,color,direction);c.restore();
  }else{
  // hair tufts
  c.save();c.translate(-direction*7,0);
  c.lineWidth = 4 * scale;
  if(look?.hair==='Curls'){
    for(const [dx,dy] of [[-24,-19],[-15,-29],[-4,-33],[9,-32],[20,-25]]){
      c.beginPath();c.arc(J.headC.x+dx,J.headC.y+dy,10,0,2*Math.PI);c.fill();
    }
  }else if(!['Bald','Quiff','Bun'].includes(look?.hair))[-14, 0, 14].forEach((dx, i) => {
    c.beginPath(); c.moveTo(J.headC.x + dx * scale, J.headC.y - GEO.headR * scale + 4);
    c.lineTo(J.headC.x + (dx + (i - 1) * 6) * scale, J.headC.y - (GEO.headR + 14) * scale); c.stroke();
  });
  c.restore();
  }
  if(look?.faceStyle==='Expressive'){
    c.translate(J.headC.x,J.headC.y);c.scale(GEO.headR/60,GEO.headR/60);
    expressiveFace(c,pose,face,color);c.restore();return;
  }
  if(direction){
    drawProfile(c,J.headC,pose,face,coat||styled);
    c.restore();return;
  }
  const fx = J.headC.x + (pose.gaze || 0)*13, fy = J.headC.y - 3 * scale + (pose.dip || 0); // face +3px up
  if(face){
    drawExpression(c,fx,fy,face);
  }else{
    // raised thinking eyebrows
    c.lineWidth = 3.5 * scale;
    c.beginPath(); c.moveTo(fx - 16 * scale, fy - 12 * scale); c.quadraticCurveTo(fx - 10 * scale, fy - 18 * scale, fx - 4 * scale, fy - 12 * scale); c.stroke();
    c.beginPath(); c.moveTo(fx + 4 * scale, fy - 12 * scale); c.quadraticCurveTo(fx + 10 * scale, fy - 18 * scale, fx + 16 * scale, fy - 12 * scale); c.stroke();
    // dot eyes
    c.beginPath(); c.arc(fx - 10 * scale, fy - 2 * scale, 2.8 * scale, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(fx + 10 * scale, fy - 2 * scale, 2.8 * scale, 0, Math.PI * 2); c.fill();
  }
  // mouth: 3 shapes by openness — wavy when closed, oval when talking
  const m = pose.mouth || 0;
  if(pose.sipping){c.beginPath();c.ellipse(fx,fy+13,4,3,0,0,Math.PI*2);c.fill();}
  else if(face?.shape)drawMoodMouth(c,fx,fy,face,pose);
  else if (m > 0.08) {
    c.beginPath(); c.ellipse(fx, fy + 12 * scale, (pose.roundedSpeech?4:7) * scale, (3 + m * 9) * scale, 0, 0, Math.PI * 2); c.fill();
  } else {
    c.lineWidth = 3.5 * scale;
    c.beginPath(); c.moveTo(fx - 10 * scale, fy + 12 * scale);
    c.quadraticCurveTo(fx - 5 * scale, fy + 8 * scale, fx, fy + 12 * scale);
    c.quadraticCurveTo(fx + 5 * scale, fy + 16 * scale, fx + 10 * scale, fy + 12 * scale); c.stroke();
  }
  c.restore();
}
function frameCaption(frame,scene=project){
  const p=scene.figures.map(f=>f.frames[frame]).find(p=>p?.caption);
  return p ? {text:p.caption,bubble:p.bubble,size:p.capSize||28} :
    scene.captions.find(c=>frame>=c.start && frame<=c.end);
}
function drawScene(c, W, H, frameIdx, opts) {
  const style = (opts?.source?.scene ?? project).sceneStyle;
  if (style && Object.hasOwn(sceneStyleFilters, style)) {
    drawStyledScene(c, W, H, frameIdx, opts || {}, style);
    return;
  }
  drawSceneArtwork(c, W, H, frameIdx, opts);
}
function drawSceneArtwork(c, W, H, frameIdx, opts) {
  opts = opts || {};
  const source=opts.source,scene=source?.scene??project;
  const width=source?.width??stageW,height=source?.height??stageH;
  const shot = shotAt(Math.floor(frameIdx+1e-8),scene);
  if (shot?.cutaway) {
    drawVehicleCutaway(c,W,H,shot,frameIdx,scene);
    return;
  }
  const background=source?source.background:bgImgEl,visible=source?source.layers:layers;
  c.save(); c.scale(W / width, H / height); W = width; H = height; const scale = 1;
  c.clearRect(0, 0, W, H);
  
  const position=frameIdx,sample=motionSample(scene,position);
  frameIdx=Math.floor(position+1e-8);
  const cam=sample?.cam||cameraAt(frameIdx,scene);
  const blurred=visible.bg && scene.bgBlur>0 && (background?.naturalWidth||scene.scenery);
  if(blurred)softBackdrop(c,scene,background,sample?position:frameIdx,W,H,cam);
  function applyCamera(){
    c.translate(W/2,H/2);c.scale(cam.camZoom||1,cam.camZoom||1);
    c.translate(-W/2-(cam.camX||0),-H/2-(cam.camY||0));
  }
  c.save();applyCamera();
  if(visible.bg&&!blurred)paintBackdrop(c,scene,background,sample?position:frameIdx,W,H);
  if(visible.bg && scene.environment)paintEnvironment(c,scene,'back',position,W,H);
  if(visible.fg && scene.titles?.some(t=>t.style==='reaction' && t.start<=frameIdx && frameIdx<=t.end)){
    c.restore();
    drawStageTitles(c,frameIdx,W,H,scene,position,true);
    c.save();applyCamera();
  }
  if (visible.fig) drawProps(c,frameIdx,opts.handles,scene,true,sample);
  if (visible.fig && !opts.hideOnion) {
    // onion skin: red = before, blue = after
    if (onionN > 0 && !opts.noOnion && actorOnStage(curFig(),frameIdx)) {
      for (let k = onionN; k >= 1; k--) {
        if (frameIdx - k >= 0 && actorOnStage(curFig(),frameIdx-k)) drawFigure(c, speakingPose(curFig(), frameIdx-k), '#e4572e', scale, 0.25, visibleFace(curFig(),frameIdx-k),curFig().look);
        if (frameIdx + k < sceneLength() && actorOnStage(curFig(),frameIdx+k)) drawFigure(c, speakingPose(curFig(),frameIdx+k), '#2563eb', scale, 0.25, visibleFace(curFig(),frameIdx+k),curFig().look);
      }
    }
    scene.figures.forEach(f => {
      if(!actorOnStage(f,frameIdx))return;
      const tween=sample?.actors.get(f);
      const fp=tween?.pose??speakingPose(f,frameIdx,scene.fps);
      const face=tween?tween.face:visibleFace(f,frameIdx,scene.fps);
      if(illustrated(f.look) && !fp.onBicycle && !fp.climbing){
        const j=computeJoints(fp,f.look);
        groundShadow(c,j,fp);
      }
      const acting=face || (illustrated(f.look)?{seconds:position/scene.fps}:null);
      drawFigure(c, fp, f.color, scale, 1, acting,f.look);
    });
  }
  if (visible.fig) drawProps(c,frameIdx,opts.handles,scene,false,sample);
  if(visible.bg && scene.scenery==='forest' && !scene.bgImage)drawForestForeground(c,W,H);
  if(visible.fg && scene.environment)paintEnvironment(c,scene,'front',position,W,H);
  if (opts.handles && !opts.separateHandles && visible.fig && actorOnStage(curFig(),frameIdx)){
    drawMotionPath(c,curFig(),frameIdx);
    drawHandles(c,editorJoints(curFig(),frameIdx),scale);
  }
  c.restore();
  if (visible.fg) {
    drawStageTitles(c,frameIdx,W,H,scene,position);
    const cap=frameCaption(frameIdx,scene);
    if(cap?.speaker && cap.text)drawSpeech(c,cap,scene,frameIdx,position,sample,cam,W,H);
    else if (cap && cap.text) {
      const fs = (cap.size || 28) * scale;
      c.font = '700 ' + fs + 'px system-ui, sans-serif'; c.textAlign = 'center';
      const y = H - 90 * scale;
      if (cap.bubble) {
        const w = c.measureText(cap.text).width + 36 * scale;
        c.fillStyle = '#fff'; c.strokeStyle = '#1a1a1a'; c.lineWidth = 3;
        c.beginPath(); c.roundRect((W - w) / 2, y - fs - 14 * scale, w, fs + 28 * scale, 12); c.fill(); c.stroke();
        c.fillStyle = '#1a1a1a'; c.fillText(cap.text, W / 2, y + 6 * scale);
      } else {
        c.lineWidth = 6; c.strokeStyle = 'rgba(0,0,0,0.65)';
        c.strokeText(cap.text, W / 2, y); c.fillStyle = '#fff'; c.fillText(cap.text, W / 2, y);
      }
    }
    if(scene.showDialogueSubs)drawDialogueSubtitles(c,frameIdx,W,H,cap?.text&&!cap.speaker?(cap.size||28):0,scene);
  }
  c.restore();
}
function editorJoints(actor,frame){
  if(actor.look?.species==='lion'){const p=poseAt(actor,frame);return {hip:{x:p.hipX,y:p.hipY+66*(1-lionScale)}};}
  return actingJoints(poseAt(actor,frame),actor.look,visibleFace(actor,frame));
}
function drawHandles(c, J, scale) {
  c.save();
  Object.values(J).forEach(pt => {
    if((pt===J.headC||pt===J.headBase) && $('facePanel').open)return;
    c.fillStyle = '#e4572e'; c.strokeStyle = '#fff'; c.lineWidth = 2;
    c.beginPath(); c.arc(pt.x * scale, pt.y * scale, 8, 0, Math.PI * 2); c.fill(); c.stroke();
  });
  c.restore();
}
function renderAll(mode,position=frameIndex) {
  if($('walkTo').getAttribute('aria-pressed')==='true' || !$('rideHint').hidden)cancelWalk();
  // stage canvas is in preview size; drawScene expects W/H in its own coords — use canvas size
  canvas.style.setProperty('--stage-ratio',stageW/stageH);
  if (canvas.width !== stageW || canvas.height !== stageH) { canvas.width = stageW; canvas.height = stageH; }
  drawScene(ctx, stageW, stageH, position, { handles: !playing, noOnion: playing });
  if(drag)return;
  if(!playing){renderTimeline(mode);refreshStageTools();}
  spacingHint();updateLabels();drawWaveform();
}
function updateLabels() {
  refreshRigControls();
  const frames=sceneLength(),position=100*frameIndex/frames+'%';
  $('trackPlayhead').style.left=position;
  $('frameRuler').style.setProperty('--playhead',position);
  $('removeCut').disabled=!shotAt(frameIndex)?.start;
  $('frameLabel').textContent = 'Frame ' + (frameIndex + 1) + ' / ' + frames;
  $('fps').value = project.fps;
  $('motionRate').value=String(project.motionRate||0);
  if($('poseTiming').open)refreshPoseTiming();
  $('captionText').value = curPose().caption || '';
  $('bubbleChk').checked = !!curPose().bubble;
  $('captionSize').value = curPose().capSize || 28;
  const cam=cameraAt(frameIndex);
  $('camZoom').value = cam.camZoom || 1; $('camZoomVal').textContent = (cam.camZoom || 1).toFixed(2) + '×';
  $('camX').value = cam.camX || 0; $('camY').value = cam.camY || 0;
  $('projectName').value = project.name;
  const [exportWidth,exportHeight]=videoDimensions(stagePreset);
  const size=exportWidth+' × '+exportHeight;
  if($('exportSize').textContent!==size)$('exportSize').textContent=size;
  $('seek').max = frames-1; $('seek').value = frameIndex;
  $('stageSeek').max=frames;
  $('stageSeek').value=frameIndex+1;
  $('stagePosition').value=frameIndex+1;
  $('stagePlay').textContent=playing?'Pause':'Play';
  $('stagePrev').disabled=frameIndex===0;
  $('stageNext').disabled=frameIndex===frames-1;
  $('undoLabel').textContent = undoStack.length ? undoStack.length + ' undo' : '';
}
function renderTimeline(mode) {
  drawPage(mode);
}

// ---- interaction: drag joints (FK + two-bone IK) ----
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  const cx = (e.clientX - r.left) * (stageW / r.width);
  const cy = (e.clientY - r.top) * (stageH / r.height);
  // undo camera for hit-testing (approx: ignore zoom for handles)
  const cam = cameraAt(frameIndex);
  return { x: (cx-stageW/2)/cam.camZoom+stageW/2+cam.camX, y: (cy-stageH/2)/cam.camZoom+stageH/2+cam.camY };
}
function nearestJoint(p, J, touch=false) {
  // A fingertip needs the same screen-space target on a scaled stage.
  let best=null,bd=touch?Math.max(26,21*stageW/canvas.getBoundingClientRect().width/cameraAt(frameIndex).camZoom):26;
  const names = { hip: 'hip', chest: 'chest', headC: 'head', shL: 'shL', shR: 'shR', elL: 'elL', elR: 'elR', haL: 'haL', haR: 'haR', knL: 'knL', knR: 'knR', ftL: 'ftL', ftR: 'ftR' };
  Object.keys(names).forEach(k => {
    if(!J[k])return;
    const d = Math.hypot(p.x - J[k].x, p.y - J[k].y);
    if (d < bd) { bd = d; best = names[k]; }
  });
  return best;
}
let stageTap=null;
function movedOnStage(e,start){
  return Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)>4;
}
canvas.addEventListener('pointerdown', e => {
  if(recordingWebm || shotAt(frameIndex)?.cutaway || !layers.fig || e.button!==0 || drag || propDrag || (e.pointerType==='touch' && !e.isPrimary))return;
  const p=canvasPos(e);
  const frontProp=stagePropAt(p,false,true),actor=frontProp?null:castActorAt(p);
  const hit=frontProp||(!actor && stagePropAt(p,true,true));
  const prop=hit?.prop;
  stageTap=actor||prop?{actor,prop,pointer:e.pointerId,frame:frameIndex,clientX:e.clientX,clientY:e.clientY}:null;
  if(playing){
    if(stageTap)stop();
    return;
  }
  if(beginPropDrag(e,p,hit) || !actorOnStage(curFig(),frameIndex))return;
  const pose = curPose(), J = editorJoints(curFig(),frameIndex);
  const joint = nearestJoint(p, J, e.pointerType==='touch');
  if (!joint) return;
  canvas.setPointerCapture(e.pointerId);
  drag = { pointer:e.pointerId, joint, start: p, clientX:e.clientX,clientY:e.clientY,moved:false,pose: JSON.parse(JSON.stringify(pose)), pinL: pinnedFoot.L, pinR: pinnedFoot.R };
  if (joint === 'hip') {
    if (pinL && J.ftL) pinnedFoot.L = { x: J.ftL.x, y: J.ftL.y };
    if (pinR && J.ftR) pinnedFoot.R = { x: J.ftR.x, y: J.ftR.y };
  }
});
canvas.addEventListener('pointermove', e => {
  if(stageTap?.pointer===e.pointerId && movedOnStage(e,stageTap))stageTap=null;
  if (!drag || e.pointerId!==drag.pointer) return;
  if(!drag.moved){
    if(!movedOnStage(e,drag))return;
    pushUndo();editablePose();drag.moved=true;
  }
  const p = canvasPos(e), pose = curFig().constraints ? actionPoseAt(curFig(),frameIndex) : curPose(), orig = drag.pose;
  const dx = p.x - drag.start.x, dy = p.y - drag.start.y;
  const rig=rigFor(curFig().look);
  const J0 = computeJoints(orig,curFig().look);
  if (drag.joint === 'hip') {
    pose.hipX = orig.hipX + dx; pose.hipY = orig.hipY + dy;
    // foot pin: re-solve the pinned leg so the foot stays planted
    [['L', 'ftL', 'knL', 'thL', 'shL', -1], ['R', 'ftR', 'knR', 'thR', 'shR', 1]].forEach(([side, ft, kn, th, sh, bend]) => {
      const pin = side === 'L' ? pinnedFoot.L : pinnedFoot.R;
      if (!pin) return;
      const hipPt = legRoot(pose,side);
      const sol = solveIK(hipPt.x, hipPt.y, pose.benchThigh||rig.thigh, rig.shin, pin.x, pin.y, bend);
      pose[th] = sol.a1; pose[sh] = sol.a2;
    });
  } else if (drag.joint === 'haL' || drag.joint === 'haR') {
    const isL = drag.joint === 'haL';
    const sh = isL ? J0.shL : J0.shR;
    // Keep the bend from pointer-down, including when the hand is above the shoulder.
    const elbow = isL ? J0.elL : J0.elR, hand = isL ? J0.haL : J0.haR;
    const turn = (elbow.x-sh.x)*(hand.y-sh.y) - (elbow.y-sh.y)*(hand.x-sh.x);
    const bend = Math.abs(turn) < 1e-6 ? (isL ? -1 : 1) : Math.sign(turn);
    const sol = solveIK(sh.x, sh.y, rig.upperArm, rig.forearm, p.x, p.y, bend, true);
    pose[isL ? 'uaL' : 'uaR'] = sol.a1; pose[isL ? 'faL' : 'faR'] = sol.a2;
  } else if (drag.joint === 'ftL' || drag.joint === 'ftR') {
    const isL = drag.joint === 'ftL';
    const hipPt = legRoot(orig,isL?'L':'R');
    const sol = solveIK(hipPt.x, hipPt.y, pose.benchThigh||rig.thigh, rig.shin, p.x, p.y, isL ? -1 : 1);
    pose[isL ? 'thL' : 'thR'] = sol.a1; pose[isL ? 'shL' : 'shR'] = sol.a2;
  } else if (drag.joint === 'elL' || drag.joint === 'elR' || drag.joint === 'knL' || drag.joint === 'knR') {
    // FK: rotate this segment, children follow by the same delta
    const map = { elL: ['uaL', J0.shL], elR: ['uaR', J0.shR], knL: ['thL',legRoot(orig,'L')], knR: ['thR',legRoot(orig,'R')] };
    const [field, root] = map[drag.joint];
    const a0 = angleTo(root.x, root.y, p.x, p.y);
    const aOrig = angleTo(root.x, root.y, drag.start.x, drag.start.y);
    const d = a0 - aOrig;
    pose[field] = orig[field] + d;
    if (drag.joint === 'elL') pose.faL = orig.faL + d;
    if (drag.joint === 'elR') pose.faR = orig.faR + d;
    if (drag.joint === 'knL') pose.shL = orig.shL + d;
    if (drag.joint === 'knR') pose.shR = orig.shR + d;
  } else if (drag.joint === 'chest' || drag.joint === 'head') {
    const a0 = angleTo(J0.hip.x, J0.hip.y, p.x, p.y);
    const aOrig = angleTo(J0.hip.x, J0.hip.y, drag.start.x, drag.start.y);
    pose.torsoA = orig.torsoA + (a0 - aOrig);
    if (drag.joint === 'head') pose.headA = orig.headA + (a0 - aOrig);
  }
  storeJointEdit(pose); renderAll();
});
function finishJointDrag(e) {
  if (!drag || (e?.pointerId!=null && drag.pointer!==e.pointerId)) return;
  const moved=drag.moved;
  drag = null;
  pinnedFoot = { L: null, R: null };
  if(moved)markUnsaved();
  renderAll();
}
canvas.addEventListener('pointerup',e=>{
  finishJointDrag(e);
  if(stageTap?.pointer!==e.pointerId)return;
  const tap=stageTap;stageTap=null;
  if(movedOnStage(e,tap) || frameIndex!==tap.frame || playing)return;
  if(tap.prop && project.props?.includes(tap.prop))openStageProp(tap.prop);
  else if(project.figures.includes(tap.actor))openStageCast(tap.actor);
});
for(const event of ['pointercancel','pointerleave','lostpointercapture'])canvas.addEventListener(event,e=>{
  if(stageTap?.pointer===e.pointerId)stageTap=null;
});
canvas.addEventListener('lostpointercapture', finishJointDrag);

// ---- playback ----
let raf = null, audioSources = [];
function stopAudio() { audioSources.forEach(s => { try { s.stop(); } catch (_) {} }); audioSources = []; }
function playAudioAt(offsetSec, endSec) {
  stopAudio();
  if(!hasSceneAudio())return;
  if(!window.AudioContext&&!window.webkitAudioContext){setStatus('This browser cannot play audio. Try Edge or Chrome.');return;}
  if(!audioCtx)audioCtx=effectContext();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  audioSources=scheduleMix(audioCtx,audioCtx.destination,offsetSec,endSec);
}
function play(range=null, repeat=false) {
  stopEffectPreview();
  if(typeof endMonitor==='function')endMonitor();
  if (playing) return; playing = true; $('playBtn').textContent = '⏸ Pause';
  $('placeProp').hidden=true;$('sitDown').hidden=true;$('standUp').hidden=true;$('drinkCup').hidden=true;
  const startFrame = frameIndex, fps = project.fps;
  const first=range?.start ?? 0, end=range ? range.end+1 : sceneLength();
  const length=end-first;
  // A short stall can hide an entire pose at 12 fps. Recover on successive
  // screen refreshes, bounded so a long stall cannot leave the picture behind.
  const recoveryFrames=.160*fps;
  let lastCycle=0,lastSample=-1;
  playAudioAt(startFrame/fps,end/fps);
  const t0=performance.now();
  renderAll();
  const step = timestamp => {
    if (!playing) return;
    const position=startFrame+Math.max(0,timestamp-t0)*fps/1000;
    const cycle=Math.floor((position-first)/length);
    if(cycle>0 && !(range ? repeat : $('loopChk').checked)){
      frameIndex=end-1;stop();return;
    }
    const withinCycle=position-cycle*length;
    let f=Math.floor(withinCycle);
    if(cycle!==lastCycle){
      playAudioAt(withinCycle/fps,end/fps);
      lastCycle=cycle;
    } else if(!project.motionRate && f>frameIndex+1 && f-frameIndex-1<=Math.ceil(recoveryFrames)){
      // If only part of the backlog fits the 160 ms window, keep those poses.
      f=Math.max(frameIndex+1,Math.ceil(withinCycle-recoveryFrames));
    }
    if(project.motionRate){
      const step=Math.floor((withinCycle-first)*project.motionRate/fps+1e-8);
      const pos=Math.min(end-1,first+step*fps/project.motionRate);
      if(step!==lastSample){
        frameIndex=Math.floor(pos+1e-8);lastSample=step;renderAll(null,pos);
      }
    }else if(frameIndex!==f){frameIndex=f;renderAll();}
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}
function stop() { playing = false; cancelAnimationFrame(raf); stopAudio(); $('playBtn').textContent = '▶ Play'; renderAll(); }
$('playBtn').onclick = () => playing ? stop() : play();
$('stopBtn').onclick = () => { stop(); frameIndex = 0; renderAll(); };
$('fps').onchange = e => {
  const fps=Math.max(1,Math.min(30,+e.target.value||12));
  if(playing)stop();
  pushUndo();project.fps=fps;gotoFrame(frameIndex);
};
$('loopChk').onchange = () => {};
$('onionSel').onchange = e => { onionN = +e.target.value; renderAll(); };

// ---- timeline actions ----
function gotoFrame(i,mode) { frameIndex = Math.max(0, Math.min(sceneLength() - 1, i)); renderAll(mode); }
function seekFrame(i){gotoFrame(i,'seek');}
$('addFrameBtn').onclick = () => { pushUndo(); editablePose(); curFig().frames.splice(frameIndex + 1, 0, JSON.parse(JSON.stringify(curPose()))); gotoFrame(frameIndex + 1); };
$('dupFrameBtn').onclick = () => { pushUndo(); editablePose(); curFig().frames.splice(frameIndex + 1, 0, JSON.parse(JSON.stringify(curPose()))); gotoFrame(frameIndex + 1); };
$('copyFrameBtn').onclick = () => copyAtPlayhead();
$('pasteFrameBtn').onclick = () => pasteAtPlayhead();
$('delFrameBtn').onclick = () => { if (curFig().frames.length <= 1) return setStatus('Cannot delete the last frame'); pushUndo(); curFig().frames.splice(frameIndex, 1); gotoFrame(Math.max(0, frameIndex - 1)); };
$('prevFrameBtn').onclick = () => seekFrame(frameIndex - 1);
$('nextFrameBtn').onclick = () => seekFrame(frameIndex + 1);
$('keyChk').onchange = e => { pushUndo(); editablePose().key = e.target.checked; renderAll(); };
$('undoBtn').onclick = () => { if (!undoStack.length) return; redoStack.push(historyEntry(undoStack.at(-1).frame!==undefined)); restore(undoStack.pop()); };
$('redoBtn').onclick = () => { if (!redoStack.length) return; undoStack.push(historyEntry(redoStack.at(-1).frame!==undefined)); restore(redoStack.pop()); };
function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
function poseSpanAt(frames,index){
  let start=Math.min(index,frames.length-1);
  while(start>=0 && !frames[start].key)start--;
  if(start<0)return null;
  let end=start+1;
  while(end<frames.length && !frames[end].key)end++;
  if(end===frames.length)return null;
  let following=end+1;
  while(following<frames.length && !frames[following].key)following++;
  const max=following<frames.length ? following-1 : Math.max(sceneLength()-1,end+2*project.fps);
  return {start,end,max};
}
function refreshPoseTiming(){
  const frames=curFig().frames;
  $('keyChk').checked=!!frames[frameIndex]?.key;
  $('keyChk').disabled=playing;
  const span=playing?null:poseSpanAt(frames,frameIndex);
  $('timingControls').hidden=!span;
  $('poseSpan').textContent=playing?'Pause to edit poses.':span?'From frame '+(span.start+1):
    'Mark two key poses, then seek to the first.';
  if(!span)return;
  const slider=$('poseEnd');
  slider.min=span.start+2;slider.max=span.max+1;slider.value=span.end+1;
  $('poseEndLabel').value=slider.value;
  $('curve').value=frames[span.start].transition||'ease';
}
$('poseTiming').ontoggle=()=>{if($('poseTiming').open)refreshPoseTiming();};
$('poseEnd').oninput=e=>{$('poseEndLabel').value=e.target.value;};
$('inbetweenBtn').onclick=()=>{
  const frames=curFig().frames,span=poseSpanAt(frames,frameIndex);
  if(playing || !span)return;
  const {start,end,max}=span,target=Number($('poseEnd').value)-1,curve=$('curve').value;
  if(!Number.isInteger(target)||target<=start||target>max)return;
  const first=frames[start],last={...frames[end]},lastAffected=Math.max(end,target);
  const fields=['hipX','hipY',...motionFields,'wristL','wristR','dip','gaze'];
  pushUndo();
  first.transition=curve;
  for(let i=start+1;i<=lastAffected;i++){
    const u=Math.min(1,(i-start)/(target-start));
    const weight=u===1?1:curve==='hold'?0:curve==='linear'?u:easeInOut(u);
    // Preserve captions, baked mouth shapes and other frame-local data at their scene times.
    const p=frames[i]??{...frames[i-1],caption:''};
    for(const field of fields){
      const a=first[field]??0,b=last[field]??0;
      p[field]=a+(b-a)*weight;
    }
    p.key=i===target;
    if(i===target && last.transition)p.transition=last.transition;else delete p.transition;
    frames[i]=p;
  }
  gotoFrame(start);
  setStatus('Pose moves from frame '+(start+1)+' to '+(target+1));
};

// ---- presets / library ----
document.querySelectorAll('[data-preset]').forEach(btn => {
  btn.onclick = () => {
    pushUndo(); editablePose();
    const kind = btn.dataset.preset;
    if (kind === 'walk') {
      const base = JSON.parse(JSON.stringify(curPose()));
      const cyc = walkCycle();
      for (const p of cyc) { p.hipX += base.hipX - 200; p.hipY += base.hipY - 632; }
      // keep current hip as the start, then append the cycle
      curFig().frames.splice(frameIndex + 1, 0, ...cyc);
      setStatus('Walk cycle inserted: 8 frames');
    } else {
      const p = kind === 'think' ? thinkPose() : kind === 'point' ? pointPose() : kind === 'wave' ? wavePose() : idlePose();
      p.hipX = curPose().hipX; p.hipY = curPose().hipY; p.caption = curPose().caption;
      if(curPose().facing)p.facing=curPose().facing;
      curFig().frames[frameIndex] = p;
    }
    renderAll();
  };
});
$('pinLeft').onchange = e => { pinL = e.target.checked; };
$('pinRight').onchange = e => { pinR = e.target.checked; };
$('addFigureBtn').onclick = () => { pushUndo(); project.figures.push({ name: 'Stickman ' + (project.figures.length + 1), color: COLORS[project.figures.length % COLORS.length], frames: project.figures[0].frames.map(f => JSON.parse(JSON.stringify(f))) }); figIndex = project.figures.length - 1; rebuildFigureSel(); renderAll(); };
function removeSceneFigure(actor){
  const figures=project.figures,index=figures.indexOf(actor);
  if(index<0 || figures.length<=1)return;
  if(playing)stop();
  const selected=curFig();
  pushUndo(true);
  detachActorProps(actor);
  figures.splice(index,1);
  syncPodcastDialogue(project);
  figIndex=Math.max(0,figures.indexOf(selected));
  frameIndex=Math.min(frameIndex,sceneLength()-1);
  rebuildFigureSel();renderAll();
  setStatus('Removed '+actor.name+' from the scene');
}
$('delFigureBtn').onclick=()=>removeSceneFigure(curFig());
$('figureSel').onchange = e => { figIndex = +e.target.value; rebuildFigureSel(); renderAll(); };
function rebuildFigureSel() {
  $('delFigureBtn').disabled=project.figures.length<=1;
  if($('reactionBeat').open)refreshBeatCast();
  refreshFollowActors();
  phraseSpeakers(project.captions[$('phrase').selectedIndex]?.speaker);
  const s = $('figureSel'); s.innerHTML = '';
  project.figures.forEach((f, i) => { const o = document.createElement('option'); o.value = i; o.textContent = f.name; s.appendChild(o); });
  s.value = figIndex;
  const sw = $('swatches'); sw.innerHTML = '';
  COLORS.forEach(c => {
    const b = document.createElement('button'); b.className = 'swatch' + (curFig().color === c ? ' selected' : ''); b.style.background = c;
    b.onclick = () => { pushUndo(); curFig().color = c; rebuildFigureSel(); renderAll(); };
    sw.appendChild(b);
  });
}
// camera
for (const field of ['camZoom','camX','camY']) {
  $(field).onpointerdown = () => {if(playing)stop();pushUndo();};
  $(field).onkeydown = e => {if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key) && !e.repeat)pushUndo();};
  $(field).oninput = e => editCamera(field,+e.target.value);
}
document.querySelectorAll('.layerChk').forEach(c => c.onchange = () => { layers[c.dataset.layer] = c.checked; renderAll(); });
// stage preset
$('presetSel').onchange = e => {
  pushUndo(); project.stage = stagePreset = e.target.value;
  const [w, h] = PRESETS[stagePreset];
  stageW = w; stageH = h; renderAll();
  setStatus('Stage: ' + stagePreset + ' — export will be ' + PRESETS[stagePreset][2] + '×' + PRESETS[stagePreset][3]);
};
// background
function syncBgImage() {
  if (!project.bgImage) { bgImgEl = null; return; }
  bgImgEl = new Image(); bgImgEl.onload = renderAll; bgImgEl.src = project.bgImage;
}
// captions
$('captionSetBtn').onclick = () => { pushUndo(); editablePose().caption = $('captionText').value; editablePose().bubble = $('bubbleChk').checked; editablePose().capSize = +$('captionSize').value || 28; renderAll(); };
$('captionClearBtn').onclick = () => { pushUndo(); editablePose().caption = ''; renderAll(); };
$('wordCaptionBtn').onclick = () => {
  const script = $('scriptText').value.trim();
  if (!script || !voice.buffer) return setStatus('Paste a script and load voice audio first');
  pushUndo();
  const words = script.split(/\s+/);
  const totalFrames = Math.ceil(voice.duration * project.fps);
  const per = Math.max(1, Math.floor(totalFrames / words.length));
  project.captions = [];
  words.forEach((w, i) => {
    const start = i * per;
    project.captions.push({ text: w, start, end: Math.min(totalFrames - 1, start + per - 1), bubble: false, size: 32 });
  });
  setStatus('Word-timed captions: ' + words.length + ' words across ' + totalFrames + ' frames');
  refreshPhrases(); renderAll();
};
function setStatus(s) { $('status').textContent = s; }

// ---- audio: voice + music, waveform, lip-sync ----
async function loadAudio(file, slot, remember = true, generation = mediaGeneration) {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  const buf = await file.arrayBuffer();
  const decoded = await audioCtx.decodeAudioData(buf);
  if (generation !== mediaGeneration) return;
  if (remember) {
    const asset=await encodeFile(file);
    if(generation!==mediaGeneration)return;
    pushUndo(); project.media[slot]=asset;
  }
  setDecodedAudio(slot,file.name,decoded);
  drawWaveform();renderAll();
}
function setDecodedAudio(slot,name,decoded) {
  if (slot === 'voice') {
    voice.buffer = decoded; voice.name = name; voice.duration = decoded.duration;
    // peaks for waveform
    const ch = decoded.getChannelData(0), n = 200; voice.peaks = [];
    for (let i = 0; i < n; i++) {
      const s = Math.floor(i * ch.length / n), e = Math.floor((i + 1) * ch.length / n);
      let m = 0; for (let j = s; j < e; j += 10) m = Math.max(m, Math.abs(ch[j]));
      voice.peaks.push(m);
    }
    $('audioInfo').textContent = 'Voice: ' + name + ' — ' + decoded.duration.toFixed(1) + 's. Now press “Bake lip-sync”.';
  } else {
    music.buffer = decoded; music.name = name; music.volume = +$('musicVol').value;
    $('audioInfo').textContent = 'Music: ' + name + ' loaded.';
  }
}
$('voiceBtn').onclick = () => $('voiceInput').click();
$('voiceInput').onchange = e => { if (e.target.files[0]) loadAudio(e.target.files[0], 'voice').catch(err => setStatus('Could not decode that audio: ' + err.message)); };
$('musicBtn').onclick = () => $('musicInput').click();
$('musicInput').onchange = e => { if (e.target.files[0]) loadAudio(e.target.files[0], 'music').catch(err => setStatus('Could not decode that audio: ' + err.message)); };
$('musicVol').oninput = e => { project.volume = music.volume = +e.target.value; markUnsaved(); };
let waveformState={};
function drawWaveform() {
  const c = $('waveform'), x = c.getContext('2d');
  const fraction=Math.min(1,voice.duration*project.fps/sceneLength());
  if(waveformState.peaks===voice.peaks && waveformState.fraction===fraction &&
     waveformState.width===c.width && waveformState.height===c.height)return;
  waveformState={peaks:voice.peaks,fraction,width:c.width,height:c.height};
  x.clearRect(0, 0, c.width, c.height); x.fillStyle = '#e4572e';
  c.hidden=!voice.peaks.length;
  if(c.hidden)return;
  const peakSpacing=c.width/voice.peaks.length*fraction;
  voice.peaks.forEach((p, i) => {
    const h = Math.max(2, p * 48);
    x.fillRect(i*peakSpacing, (56 - h) / 2, 2, h);
  });
}
$('bakeBtn').onclick = () => {
  if (!voice.buffer) return setStatus('Load voice audio first');
  pushUndo();
  const ch = voice.buffer.getChannelData(0), sr = voice.buffer.sampleRate, fps = project.fps;
  const frames = curFig().frames;
  // extend timeline with held poses if the voice is longer than the frames
  const need = Math.ceil(voice.duration * fps);
  while (frames.length < need) frames.push(JSON.parse(JSON.stringify(frames[frames.length - 1])));
  frames.forEach((f, i) => {
    const t0 = Math.floor(i / fps * sr), t1 = Math.floor((i + 1) / fps * sr);
    let sum = 0, n = 0;
    for (let j = t0; j < t1; j += 5) { sum += Math.abs(ch[j] || 0); n++; }
    const rms = n ? sum / n : 0;
    // 3 mouth shapes: closed <0.06, half, open — smoothed by loudness
    f.mouth = Math.max(0, Math.min(1, (rms - 0.04) / 0.22));
    f.mouthDriven=true;
  });
  setStatus('Lip-sync baked: ' + frames.length + ' frames from "' + voice.name + '"');
  renderAll();
};
$('clearLipBtn').onclick = () => { pushUndo(); curFig().frames.forEach(f => {f.mouth=0;delete f.mouthDriven;}); renderAll(); };

// ---- project: save / load / sample ----
function downloadBlob(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// ---- export ----
function exportCanvas(W, H, frameIdx) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  drawScene(c.getContext('2d'), W, H, frameIdx, { noOnion: true });
  return c;
}
$('exportPngBtn').onclick = () => {
  const [,, W, H] = PRESETS[stagePreset];
  exportCanvas(W, H, frameIndex).toBlob(b => downloadBlob(b, 'stickman-frame-' + (frameIndex + 1) + '.png'));
  setStatus('PNG frame exported at ' + W + '×' + H);
};
$('exportPngSeqBtn').onclick = () => {
  const [,, W, H] = PRESETS[stagePreset];
  Array.from({length: sceneLength()}).forEach((_, i) => {
    exportCanvas(W, H, i).toBlob(b => downloadBlob(b, 'frame-' + String(i + 1).padStart(3, '0') + '.png'));
  });
  setStatus('PNG sequence exporting (' + sceneLength() + ' files) — drop them in CapCut for MP4');
};
$('exportGifBtn').onclick = () => {
  const frames = Array.from({length:sceneLength()});
  const W = 270, H = Math.round(270 * stageH / stageW);
  const out = frames.map((_, i) => {
    const c = exportCanvas(W, H, i);
    return { rgba: c.getContext('2d').getImageData(0, 0, W, H).data, delayCs: Math.round((i+1)*100/project.fps)-Math.round(i*100/project.fps) };
  });
  const blob = GifEncoder.encode(W, H, out);
  downloadBlob(blob, 'stickman.gif');
  setStatus('GIF exported (' + frames.length + ' frames, ' + W + '×' + H + ')');
};
let recordingWebm = false;

async function recordFilm(stream,canvas,film,mime,format) {
  const {duration}=film;
  const context=canvas.getContext('2d');
  let destination,sources=[];
  if(film.hasAudio){
    await effectContext().resume();
    destination=audioCtx.createMediaStreamDestination();
    destination.stream.getAudioTracks().forEach(track=>stream.addTrack(track));
  }
  const recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:8_000_000});
  const chunks=[];
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  const stopped=new Promise(resolve=>{recorder.onstop=resolve;});
  let failure;recorder.onerror=e=>{failure=e.error||Error('Recorder failed');};
  const videoTrack=stream.getVideoTracks()[0];
  function draw(frame){
    film.draw(context,canvas.width,canvas.height,frame);
    videoTrack.requestFrame?.();
  }
  let startedRecording=false;
  recorder.onstart=()=>{startedRecording=true;};
  draw(0);
  recorder.start(200);
  try{
    // A cold recorder can spend longer starting its encoder than a short
    // range lasts. Feed the first frame before starting the scene clock.
    const deadline=performance.now()+5000;
    while(!startedRecording && performance.now()<deadline){
      film.signal?.throwIfAborted();
      if(failure)throw failure;
      draw(0);
      await new Promise(resolve=>setTimeout(resolve,32));
    }
    if(destination){
      const silence=audioCtx.createConstantSource(), when=audioCtx.currentTime;
      silence.offset.value=0;silence.connect(destination);
      silence.start(when);silence.stop(when+duration);silence.onended=()=>silence.disconnect();
      sources=film.schedule(audioCtx,destination,0,duration,when);sources.push(silence);
    }
    const started=performance.now();
    let previous=-1,percent=-1;
    for(;;){
      const elapsed=(performance.now()-started)/1000;
      if(failure)throw failure;
      film.signal?.throwIfAborted();
      // Avoid repainting a full-resolution pose on every monitor refresh.
      // Keep the last pose flowing to the recorder through the end of the film.
      const frame=film.frameAt(elapsed);
      if(frame!==previous || elapsed>=duration-0.1){
        draw(frame);previous=frame;
      }
      const progress=Math.min(100,Math.round(elapsed/duration*100));
      if(progress!==percent){
        film.progress('Recording '+format+'… '+progress+'%');percent=progress;
      }
      if(elapsed>=duration)break;
      await new Promise(requestAnimationFrame);
    }
  }finally{
    if(recorder.state!=='inactive')recorder.stop();
    for(const source of sources)source.stop();
    await stopped;
  }
  if(failure)throw failure;
  if(!chunks.some(chunk=>chunk.size))throw Error('Recorder produced no frames');
  return new Blob(chunks,{type:recorder.mimeType});
}

function videoDimensions(stage){
  const [,,width,height]=PRESETS[stage];
  const scale=Number($('videoSize').value)/1080;
  return [Math.round(width*scale),Math.round(height*scale)];
}
$('videoSize').onchange=()=>{
  sequenceMovie=null;
  for(const option of $('presetSel').options){
    const [width,height]=videoDimensions(option.value);
    option.textContent=option.textContent.replace(/\d+×\d+$/,width+'×'+height);
  }
  updateLabels();
};
const mp4Mime=['video/mp4;codecs=avc1,mp4a.40.2','video/mp4;codecs=vp9,opus','video/mp4'].find(mime=>window.MediaRecorder?.isTypeSupported(mime));
$('exportMp4').hidden=!mp4Mime;
async function renderVideo(canvas,film,format){
  const mp4=format==='MP4';
  const mime=mp4?mp4Mime:['video/webm;codecs=vp9,opus','video/webm'].find(type=>window.MediaRecorder?.isTypeSupported(type));
  let movie;
  try{
    movie=await encodeTimedFilm(canvas,film,mp4);
  }catch(error){
    film.signal?.throwIfAborted();
    if(!mime || !canvas.captureStream || !['EncodingError','NotSupportedError','OperationError','QuotaExceededError'].includes(error.name))throw error;
  }
  film.signal?.throwIfAborted();
  if(movie?.size)return {movie,realTime:false};
  if(!mime || !canvas.captureStream)throw Error('This browser cannot record '+format+'. Try another format.');
  film.progress('Recording '+format+' in real time. Keep this tab visible.');
  const stream=canvas.captureStream(Math.max(30,film.fps));
  try{
    movie=await recordFilm(stream,canvas,film,mime,format);
    return {movie,realTime:true};
  }finally{
    stream.getTracks().forEach(track=>track.stop());
  }
}
let sceneExport;
$('streamZipLabel').hidden=typeof window.showSaveFilePicker!=='function';
$('cancelExport').onclick=()=>{
  sceneExport?.abort();
  $('cancelExport').disabled=true;
  $('exportMessage').textContent='Cancelling…';
};
async function exportScene(range=null,format='WebM',saveDirect=false,output=null){
  if(recordingWebm)return;
  if(playing)stop();
  const first=range?.start??0, last=range?.end??sceneLength()-1;
  const [width,height]=output?[output.width,output.height]:videoDimensions(stagePreset);
  const suffix=range?'-frames-'+(first+1)+'-'+(last+1):'';
  const stem='stickman-'+(output?width+'x'+height:stagePreset.replace(':','x'))+suffix;
  const run=new AbortController();
  sceneExport=run;
  let writer,realTime=false;
  const film=sceneFilm(first,last,project.fps,output?.rate,output?.draw);
  film.signal=run.signal;
  film.progress=message=>{
    if(run.signal.aborted)return;
    $('exportInfo').textContent=message;
    $('exportMessage').textContent=width+' × '+height+' · '+message;
  };
  recordingWebm=true;
  $('exportProgress').hidden=false;
  $('cancelExport').disabled=false;
  $('exportWebmBtn').disabled=true;showRange();
  const panels=document.querySelectorAll('header,main,.timeline-dock');
  panels.forEach(panel=>panel.inert=true);
  try{
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    film.progress('Preparing '+format+'…');
    if(format==='PNG'){
      film.draw(canvas.getContext('2d'),width,height,0);
      const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      run.signal.throwIfAborted();
      if(!png)throw Error('Could not encode PNG.');
      downloadBlob(png,stem+'.png');
    }else if(format==='ZIP'){
      const name=stem+'-'+film.fps+'fps.zip';
      if($('streamZip').checked && window.showSaveFilePicker){
        const handle=await window.showSaveFilePicker({suggestedName:name,types:[{description:'ZIP archive',accept:{'application/zip':['.zip']}}]});
        writer=await handle.createWritable();
      }
      const bundle=await sceneFramePackage(canvas,film,writer,output?.includeAudio);
      run.signal.throwIfAborted();
      if(writer){
        $('cancelExport').disabled=true;
        await writer.close();
        writer=null;
      }else downloadBlob(bundle,name);
    }else{
      const result=await renderVideo(canvas,film,format);
      run.signal.throwIfAborted();
      const movie=result.movie;
      realTime=result.realTime;
      if(format==='MP4' && !saveDirect)presentMp4(movie,stem+'.mp4',project.name);
      else downloadBlob(movie,stem+'.'+format.toLowerCase());
      if(typeof animatorUsage!=='undefined')animatorUsage.count('video-exports');
    }
    $('exportInfo').textContent='Exported '+width+'×'+height+' · '+(format==='PNG'?'PNG':realTime?'real-time recording':film.fps+' fps')+' · frames '+(first+1)+'–'+(last+1);
    setStatus(output?'Custom export complete':range?'Rehearsal range exported':'Full scene exported');
  }catch(error){
    const cancelled=run.signal.aborted || error.name==='AbortError';
    const hint=width>=1080 && height>=1080?' Try HD · 720p under Video size.':'';
    $('exportInfo').textContent=cancelled?'Export cancelled':'Could not export '+format+': '+error.message+hint;
    setStatus(cancelled?'Export cancelled':format+' export failed'+hint);
  }finally{
    if(writer)await writer.abort().catch(()=>{});
    $('exportProgress').hidden=true;
    sceneExport=null;
    panels.forEach(panel=>panel.inert=false);
    recordingWebm=false;$('exportWebmBtn').disabled=false;showRange();
  }
}
$('exportWebmBtn').onclick=()=>exportScene();
$('exportMp4').onclick=()=>exportScene(null,'MP4');
$('exportBundle').onclick=()=>exportScene(null,'ZIP');
$('exportRange').onclick=()=>{const range=savedRange();if(range)return exportScene(range);};

window.StickmanAnimator = { project: () => project, renderAll, walkCycle, solveIK, defaultPose };
