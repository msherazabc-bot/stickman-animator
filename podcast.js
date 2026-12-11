'use strict';

function drawPodcastRoom(c,w,h){
  c.save();c.scale(w/960,h/540);
  const wall=c.createLinearGradient(0,0,0,435);
  wall.addColorStop(0,'#797a7c');wall.addColorStop(.62,'#9b9996');wall.addColorStop(1,'#868483');
  c.fillStyle=wall;c.fillRect(-960,-540,2880,980);
  const box=(x,y,width,height,r,color)=>{
    c.fillStyle=color;c.beginPath();c.roundRect(x,y,width,height,r);c.fill();
  };
  // Recessed side walls and a warm wall wash frame the quieter central panel.
  for(const x of [0,817]){
    box(x,-12,143,406,0,'#56575a');
    for(let i=2;i<140;i+=10){
      box(x+i,0,5,390,1,'#69696a');box(x+i+5,0,2,390,0,'#414347');
    }
  }
  for(const x of [144,816]){
    const light=c.createRadialGradient(x,167,3,x,167,155);
    light.addColorStop(0,'rgba(255,223,167,.32)');light.addColorStop(1,'rgba(255,223,167,0)');
    c.fillStyle=light;c.fillRect(x-155,0,310,335);
    box(x-2,35,4,164,2,'#eed4a7');
  }
  // Three felt panels carry a continuous low-relief wave across their seams.
  for(const x of [344,437,530]){
    box(x+2,45,86,104,6,'#777674');box(x,42,86,104,6,'#646969');
    c.save();c.beginPath();c.roundRect(x,42,86,104,6);c.clip();
    for(let j=0;j<13;j++){
      const y=46+j*8;
      c.strokeStyle=j%3===0?'#aaa69c':'#8e928d';c.lineWidth=1.4;
      c.beginPath();c.moveTo(336,y+28);c.bezierCurveTo(401,y+45,418,y-39,476,y-17);
      c.bezierCurveTo(530,y+12,545,y+40,628,y-2);c.stroke();
    }
    c.restore();
  }
  box(-960,389,2880,12,0,'#666466');box(-960,401,2880,680,0,'#817b77');
  c.fillStyle='#676260';c.beginPath();c.ellipse(480,473,445,45,0,0,2*Math.PI);c.fill();
  c.fillStyle='#51595a';c.beginPath();c.ellipse(480,470,446,45,0,0,2*Math.PI);c.fill();
  c.strokeStyle='#798180';c.lineWidth=2;c.beginPath();c.ellipse(480,470,435,40,0,0,2*Math.PI);c.stroke();
  c.restore();
}

// The low near arm is painted over the sitter's hip. The seat, far arm and
// angled back are painted behind them. Both halves share one movable prop.
function drawStudioChair(c,near){
  const fill=(d,col)=>{c.fillStyle=col;c.fill(new Path2D(d));};
  const seam=(d,col,width)=>{c.strokeStyle=col;c.lineWidth=width;c.lineCap='round';c.stroke(new Path2D(d));};
  if(near){
    fill('M-107 -49 Q-110 -64 -95 -66 Q-84 -68 -75 -59 Q-50 -31 11 -29 L50 -29 Q68 -29 68 -15 L68 44 Q66 63 44 68 L-70 63 Q-91 60 -95 38 Z','#325657');
    fill('M-104 -48 Q-107 -61 -95 -62 Q-84 -63 -77 -54 Q-48 -25 12 -24 L51 -24 Q61 -24 62 -15 L60 34 Q57 51 39 54 L-70 50 Q-84 48 -87 31 Z','#497372');
    seam('M-99 -54 Q-88 -61 -78 -49 Q-48 -19 11 -18 L49 -18 Q56 -18 57 -14','#709592',2);
    seam('M-76 44 Q-14 52 39 48','#3f6464',2);
    return;
  }
  fill('M-88 62 L-72 62 L-83 124 L-94 124 Z M51 67 L65 66 L74 124 L63 124 Z','#443a34');
  fill('M-133 -111 Q-141 -145 -116 -151 L-96 -154 Q-79 -155 -71 -136 L-32 -36 Q-28 -23 -6 -22 L68 -23 Q91 -23 91 -3 L87 41 Q84 61 60 63 L-79 61 Q-102 59 -110 32 Z','#355b5c');
  fill('M-126 -120 Q-132 -142 -115 -145 L-99 -148 Q-85 -149 -79 -134 L-42 -34 Q-37 -20 -51 -16 L-79 -11 Q-92 -9 -97 -25 Z','#648987');
  seam('M-120 -133 Q-116 -141 -104 -140 Q-94 -139 -89 -126 L-55 -39','#85a39a',3);
  fill('M-82 -11 Q-61 -15 -37 -10 Q1 -3 65 -12 Q81 -14 87 -3 L88 8 Q87 20 73 22 Q-11 30 -76 17 Q-88 14 -82 -11 Z','#86a39b');
  fill('M-93 17 Q-27 34 88 13 L85 53 Q83 73 59 78 L-72 74 Q-90 72 -94 55 Z','#3d6665');
  seam('M-74 22 Q-8 34 76 20','#b0bdb0',2);
}

function drawStudioTable(c){
  const oval=(x,y,rx,ry,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);c.fill();};
  oval(2,133,67,8,'#44494a');oval(0,129,53,7,'#30383a');
  c.fillStyle='#77523e';c.fill(new Path2D('M-28 7 L-23 124 Q0 133 23 124 L28 7 Z'));
  for(let i=-20;i<=21;i+=6){
    c.strokeStyle=i<0?'#a47554':'#624636';c.lineWidth=2.5;c.beginPath();c.moveTo(i,12);c.lineTo(i*.85,123);c.stroke();
  }
  oval(0,9,112,20,'#694936');c.fillStyle='#805a42';c.fillRect(-112,0,224,9);
  oval(0,0,112,19,'#bd8e66');oval(0,-2,109,16,'#c69a73');
  c.strokeStyle='#ad815e';c.lineWidth=1.5;
  c.stroke(new Path2D('M-85 5 Q-48 0 -17 6 T59 7 M-58 -9 Q-24 -4 5 -8 T64 -8 M32 0 Q58 -3 84 -1'));
}

function drawStudioMicStand(c){
  const line=(d,col,w)=>{c.lineCap=c.lineJoin='round';c.strokeStyle=col;c.lineWidth=w;c.stroke(new Path2D(d));};
  const oval=(x,y,rx,ry,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);c.fill();};
  oval(1,1,28,6,'#404747');oval(0,-2,26,6,'#252d30');oval(0,-5,24,5,'#4b5558');
  line('M0 -6 V-171','#293236',8);line('M-1 -10 V-164','#6e7b7d',2);
  line('M0 -168 V-211 L-94 -287','#2d373b',6);
  line('M4 -207 L-90 -289','#7b8887',2);line('M0 -207 L13 -195','#30393e',7);
  line('M4 -7 Q8 -50 5 -143 Q14 -195 -1 -205 L-92 -281','#363b40',2);
  oval(0,-210,7,7,'#262f33');oval(0,-210,3,3,'#ad977c');
  c.translate(-95,-287);c.rotate(.38);
  line('M9 3 Q7 13 -5 11 L-11 4','#354046',4);
  c.fillStyle='#252e34';c.beginPath();c.roundRect(-20,-8,36,16,8);c.fill();
  c.fillStyle='#536263';c.beginPath();c.roundRect(-23,-10,18,20,7);c.fill();
  for(let i=-18;i<-6;i+=4)line('M'+i+' -6 v12','#a2acab',1.5);
}

function drawBoomMic(c){
  // The origin is the clamp at the table edge. Mirror the arm for the other seat.
  const stroke=(path,color,width)=>{c.lineWidth=width;c.strokeStyle=color;c.stroke(new Path2D(path));};
  c.lineCap=c.lineJoin='round';
  stroke('M-10 0 H8 V14 H-6','#282f35',6);
  stroke('M0 0 V-19 L18 -103 L-51 -155 L-61 -149','#272e35',8);
  stroke('M-5 -19 L11 -100 L-54 -148','#647078',3);
  stroke('M5 -5 Q19 -50 22 -91 Q25 -104 15 -113 L-46 -159','#454953',2);
  for(const [x,y] of [[0,-19],[17,-103],[-51,-155]]){
    c.fillStyle='#252c31';c.beginPath();c.arc(x,y,6,0,2*Math.PI);c.fill();
    c.fillStyle='#b5b6af';c.fillRect(x-2,y-2,4,4);
  }
  c.translate(-68,-150);c.rotate(.25);
  c.fillStyle='#252c30';c.beginPath();c.roundRect(-19,-9,37,18,8);c.fill();
  c.fillStyle='#465059';c.beginPath();c.roundRect(-23,-12,22,24,8);c.fill();
  for(const x of [-18,-14,-10,-6])stroke('M'+x+' -7 v14','#79858a',1.4);
}

function podcastCloseUp(scene,actor,start){
  const [width,height]=PRESETS[scene.stage];
  const pose=poseAt(actor,start),rig=rigFor(actor.look);
  const zoom=Math.max(1,Math.min(2.4,height/(rig.torso+rig.neck+rig.headR*3.5)));
  const direction=pose.facing==='left'?-1:pose.facing==='right'?1:0;
  const pan=frameSubject(pose,actor.look,zoom,false,scene,direction*width*.12/zoom);
  const base=sceneCameraAt(start,scene);
  return {name:'Close-up · '+actor.name,start,zoom:zoom/base.camZoom,
    panX:pan.x-base.camX,panY:pan.y-base.camY,podcastCut:true};
}

function podcastListenerCue(scene,listener,line,nextStart){
  const fps=scene.fps,length=line.end-line.start+1;
  const start=line.start+Math.round(Math.min(length*.54,fps*1.2));
  const name=/[?？؟]["'”’»）)]*$/u.test(subtitleText(line))?'Brow lift':'Small smile';
  const reaction=reactionCue(name,fps);
  // Use a little of the pause, without extending the scene or crossing the next turn.
  const tail=Math.min(nextStart,Math.max(line.end+1,scene.camera.length),line.end+1+Math.round(fps*.42));
  reaction.frames=Math.min(reaction.frames,tail-start);
  if(reaction.frames<Math.ceil(fps*.38) || !actorOnStage(listener,start))return;
  const end=start+reaction.frames-1;
  if(listener.dialogue?.some(l=>l.start<=end && l.end>=start) ||
    listener.face?.some(c=>c.reaction && c.frame<=end && c.frame+c.reaction.frames>start))return;
  putFaceCue(listener,start,{reaction:{...reaction,podcastListener:true}});
  return start;
}

function syncPodcastDialogue(scene){
  if(scene.scenery!=='podcast')return;
  for(const actor of scene.figures){
    if(!actor.face?.some(c=>c.reaction?.podcastListener))continue;
    actor.face=actor.face.filter(cue=>{
      if(!cue.reaction?.podcastListener)return true;
      delete cue.reaction;
      return Object.keys(cue).length>1;
    });
  }
  const shots=(scene.shots||[firstShot()]).filter(shot=>!scene.autoSpeakerCuts || !shot.podcastCut);
  const turns=scene.figures.flatMap(actor=>(actor.dialogue||[]).map(line=>({actor,line})))
    .filter(({actor,line})=>actorOnStage(actor,line.start)).sort((a,b)=>a.line.start-b.line.start);
  let previousSpeaker,previousStart;
  for(const [i,{actor,line}] of turns.entries()){
    const start=line.start,listener=previousSpeaker;
    if(start===previousStart)continue;
    previousStart=start;previousSpeaker=actor;
    if(!listener || listener===actor)continue;
    const next=turns[i+1]?.line.start??Infinity;
    const beat=scene.autoListenerReactions?podcastListenerCue(scene,listener,line,next):undefined;
    if(!scene.autoSpeakerCuts || shots.some(shot=>shot.start===start))continue;
    shots.push(podcastCloseUp(scene,actor,start));
    // Hold shorter replies on their speaker. A shared shot leads into the next
    // turn; the last listener gets the closing shot.
    if(beat===undefined || beat-start<scene.fps*.65 || shots.some(s=>s.start>start && s.start<next))continue;
    const view=Number.isFinite(next)?firstShot():podcastCloseUp(scene,listener,beat);
    shots.push({...view,name:'Reaction · '+listener.name,start:beat,podcastCut:true});
  }
  if(scene.autoSpeakerCuts)scene.shots=shots.sort((a,b)=>a.start-b.start);
}

function podcastSetup(){
  const table={kind:'table',profile:'round',id:'studio-table',name:'Podcast table',keys:[stageKey(0,480,346)]};
  const scene={stage:'16:9',fps:24,motionRate:30,scenery:'podcast',bgColor:'#898d91',
    figures:[],props:[],camera:[{...neutralCamera}],shots:[{...firstShot(),name:'Studio two-shot'}],
    autoSpeakerCuts:true,autoListenerReactions:true,captions:[]};
  for(const [i,template] of interviewCast.entries()){
    const dir=i?-1:1,seatX=i?741:219,x=seatX-dir*25,seatId='studio-seat-'+i;
    const actor=makeCastActor(template,x,352);
    const pose={...standingPose(),hipX:x,hipY:352,facing:i?'left':'right',seatedOn:seatId,seatDirection:dir,
      torsoA:180+dir*6,headA:-dir*5};
    for(const side of ['L','R']){
      const hip=x+(side==='L'?-8:8),rig=rigFor(actor.look);
      const leg=solveIK(hip,pose.hipY,rig.thigh,rig.shin,hip+dir*(side==='R'?112:79),473,dir,true);
      pose['th'+side]=leg.a1;pose['sh'+side]=leg.a2;
      const shoulder=computeJoints(pose,actor.look)['sh'+side],near=side===(i?'L':'R');
      const gesture=!i && !near;
      const arm=solveIK(shoulder.x,shoulder.y,rig.upperArm,rig.forearm,
        x+dir*(gesture?100:near?72:44),gesture?252:near?319:313,-dir,true);
      pose['ua'+side]=arm.a1;pose['fa'+side]=arm.a2;
      pose['hand'+side]=gesture?'Open':'Relaxed';
    }
    actor.frames=[pose];
    putFaceCue(actor,0,{look:{x:dir*.8,y:0,brow:'Automatic'}});
    scene.figures.push(actor);
    scene.props.push({kind:'armchair',profile:'lounge',id:seatId,name:actor.name+'’s armchair',mirror:!!i,
      keys:[stageKey(0,seatX,355)]});
  }
  scene.props.push(table);
  for(const [i,actor] of scene.figures.entries()){
    scene.props.push({kind:'boomMic',mount:'floor',name:actor.name+'’s microphone',mirror:!!i,
      keys:[stageKey(0,i?602:358,474)]});
  }
  return scene;
}

let fridayEpisodeReady;
async function loadFridayEpisode(){
  if(typeof buildFridayEpisode!=='function'){
    fridayEpisodeReady??=new Promise((resolve,reject)=>{
      const tag=document.createElement('script');
      tag.src='media/friday-episode.js';
      tag.onload=()=>{tag.remove();resolve();};
      tag.onerror=()=>{tag.remove();fridayEpisodeReady=null;reject(Error('The interview could not load. Try opening it again.'));};
      document.head.append(tag);
    });
    await fridayEpisodeReady;
  }
  return buildFridayEpisode();
}

function sameSoupDemo(){
  const scene=podcastSetup();
  scene.name='Same Soup';scene.showDialogueSubs=true;scene.dialogueAssets={};
  for(const {speaker,cue,audio} of sameSoupTakes){
    const actor=scene.figures[speaker];
    actor.speechVoice=cue.speechVoice;actor.speechLang=cue.speechLang;
    (actor.dialogue??=[]).push(structuredClone(cue));
    scene.dialogueAssets[cue.source]=audio;
    putFaceCue(actor,cue.start,{look:{x:speaker?-.8:.8,y:0,brow:'One raised'}});
    putFaceCue(actor,cue.end,{look:{x:speaker?-.8:.8,y:0,brow:'Automatic'}});
  }
  const last=sameSoupTakes.at(-1).cue;
  scene.camera[last.end+12]=null;
  syncPodcastDialogue(scene);
  return scene;
}
