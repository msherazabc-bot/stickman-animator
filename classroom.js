'use strict';

// Points are in board coordinates. Gaps are pen lifts between separate strokes.
const abcStrokes=[
  [[-79,34],[-65,-9],[-61,-9],[-47,34]], [[-73,18],[-53,18]],
  [[-33,34],[-33,-9],[-17,-9],[-10,-6],[-7,-1],[-8,5],[-13,10],[-31,11]],
  [[-31,11],[-16,11],[-9,14],[-6,20],[-7,27],[-13,32],[-20,34],[-33,34]],
  [[41,-4],[35,-9],[25,-10],[17,-7],[11,0],[8,11],[9,21],[14,30],[23,34],[33,34],[41,29]]
];
const legacyBoardTrace=chalkTrace(abcStrokes,[35]);
function boardLetters(board,key,frame){
  if(!key.writing)return key.letters||0;
  const end=board.keys.find(k=>k.frame>key.frame);
  if(!end)return key.letters||0;
  return (key.letters||0)+((end.letters||0)-(key.letters||0))*Math.min(1,(frame-key.frame)/(end.frame-key.frame));
}
function chalkPoint(progress,trace=legacyBoardTrace){
  const distance=Math.max(0,Math.min(1,progress))*trace.length;
  const edge=trace.segments.find(e=>distance<=e.start+e.length)??trace.segments.at(-1);
  const t=(distance-edge.start)/edge.length;
  return {x:edge.from[0]+(edge.to[0]-edge.from[0])*t,
    y:edge.from[1]+(edge.to[1]-edge.from[1])*t-(edge.ink?0:4*Math.sin(t*Math.PI))};
}
function drawChalk(c){
  c.strokeStyle='#d8c687';c.lineWidth=6;c.lineCap='round';
  c.beginPath();c.moveTo(-2,2);c.lineTo(10,-7);c.stroke();
  c.strokeStyle='#fff6c4';c.lineWidth=3;c.stroke();
}
function drawChalkboard(c,progress,message){
  const trace=message?boardTextTrace(message):legacyBoardTrace;
  const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  box(-160,-114,325,236,'#b7aa8f');box(-164,-118,325,236,'#865e40');
  box(-160,-114,317,228,'#ca955d');
  const surface=c.createLinearGradient(-155,-108,152,103);
  surface.addColorStop(0,'#345b52');surface.addColorStop(1,'#21423f');box(-154,-108,305,213,surface);
  c.fillStyle='#d9e5cc';c.textAlign='left';c.font='italic 20px Georgia';if(!message)c.fillText('Alphabet',-24,-61);
  if(!message)box(-25,-50,83,1,'#97aca0');
  for(const y of message?trace.baselines:[-9,12,35])box(-92,y,202,1,'#68877a');
  c.beginPath();
  for(const edge of trace.segments){
    const t=Math.min(1,(progress*trace.length-edge.start)/edge.length);
    if(t<=0)break;
    if(edge.ink){c.moveTo(...edge.from);c.lineTo(edge.from[0]+(edge.to[0]-edge.from[0])*t,edge.from[1]+(edge.to[1]-edge.from[1])*t);}
  }
  c.strokeStyle='#fff1b8';c.lineWidth=trace.strokeWidth??4;c.lineJoin=c.lineCap='round';c.stroke();
  box(-169,106,335,9,'#e1b782');box(-165,115,328,5,'#835a42');
  box(76,99,26,6,'#e5e3c2');box(108,92,31,13,'#98745e');box(109,100,29,5,'#5f655a');
}
function drawClassroom(c,w,h){
  c.save();c.translate(w/2,h/2);c.scale(h/540,h/540);c.translate(-480,-270);
  const box=(x,y,width,height,color)=>{c.fillStyle=color;c.fillRect(x,y,width,height);};
  const wall=c.createLinearGradient(0,-80,0,412);wall.addColorStop(0,'#f6ead0');wall.addColorStop(1,'#e3d7ad');
  box(-2200,-1600,5500,3600,wall);box(-2200,313,5500,104,'#9cbbad');
  box(-2200,307,5500,7,'#6d958d');box(-2200,411,5500,13,'#658781');
  box(-2200,424,5500,1600,'#c49e75');
  for(const y of [446,477,519,576,654])box(-2200,y,5500,2,'#b18d6a');
  // The open doorway shows the corridor beyond the student aisle.
  box(-111,27,170,445,'#82725a');box(-104,34,156,429,'#a7c9ca');box(-98,41,145,421,'#e7d6af');
  box(-98,274,145,116,'#86a7ac');box(-98,388,145,6,'#647f83');box(-98,394,145,68,'#b59677');
  for(const x of [-80,-37,6]){box(x,130,36,91,'#f3ead4');box(x+4,134,28,83,'#aacdd1');box(x+4,174,28,4,'#f3ead4');}
  box(-114,462,177,7,'#876f5d');
  // Tall daylight windows and a wall clock make the wide shot readable.
  box(173,49,230,137,'#9b9880');box(177,52,222,131,'#fff2d0');box(183,59,210,117,'#a4d4dd');
  c.save();c.beginPath();c.rect(183,59,210,117);c.clip();
  for(const [x,y,r] of [[182,178,43],[222,190,45],[276,188,29],[348,190,56],[401,181,41]]){
    c.fillStyle='#82ac92';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  c.restore();
  for(const x of [250,321])box(x,57,5,122,'#fff0ce');
  box(183,108,210,5,'#fff0ce');box(169,182,237,8,'#a77f56');
  c.fillStyle='#516e70';c.beginPath();c.arc(490,100,26,0,Math.PI*2);c.fill();
  c.fillStyle='#fff4d9';c.beginPath();c.arc(490,100,22,0,Math.PI*2);c.fill();
  c.strokeStyle='#486265';c.lineWidth=3;c.lineCap='round';c.beginPath();c.moveTo(490,84);c.lineTo(490,100);c.lineTo(478,98);c.stroke();
  c.restore();
}
function classroomSetup(){
  const jules=cartoonJules('class-jules',-50,0),mina={...interviewCast[0],id:'class-mina',look:{...interviewCast[0].look},
    frames:[{...standingPose(),hipX:641,hipY:0,facing:'right'}]};
  for(const [actor,floor] of [[jules,478],[mina,482]]){
    const p=actor.frames[0],j=computeJoints(p,actor.look);
    p.hipY=floor-7-Math.max(j.ftR.y,j.ftL.y);
  }
  function item(kind,id,name,x,y,size,foreground=false){
    return {kind,id,name,foreground,keys:[{...stageKey(0,x,y),size}]};
  }
  return {name:'School classroom',stage:'16:9',fps:24,motionRate:30,bgColor:'#f6ead0',scenery:'classroom',
    figures:[jules,mina],props:[
      item('board','class-board','Chalkboard',765,165,1),
      item('chair','back-chair','Back chair',101,334,.55),item('schooldesk','back-desk','Back desk',196,346,.65),
      item('chair','front-chair','Front chair',267,334,.85),item('schooldesk','front-desk','Front desk',408,354,.9,true)
    ],camera:[{camX:-34,camY:-8,camZoom:.81}],shots:[{...firstShot(),name:'Classroom wide'}],captions:[]};
}

const boardDrafts=new WeakMap();
function refreshBoardText(board,key){
  const writing=board.keys.find(k=>k.writing);
  $('boardText').value=boardDrafts.get(board)??key.boardText??writing?.boardText??(writing?'ABC':'Good morning');
  $('writeBoard').textContent=writing?.writer?'Update writing':'Write on board';
}
function planBoardWriting(scene,actor,board,first,text){
  const message=text.trim(),trace=boardTextTrace(message);
  const key=attachmentAt(board,first),fps=scene.fps;
  if(!key||key.hand!=='stage'||key.angle||board.mirror||key.gripX||key.gripY)
    throw Error('Set the chalkboard upright on stage.');
  const previous=board.keys.find(k=>k.writing&&k.writer);
  if(previous && previous.writer!==actor.id)throw Error('Select the character who wrote on this board.');
  if(!previous && (boardLetters(board,key,first)>0 || key.writing))throw Error('Start on a blank chalkboard.');
  const reach=previous?.lead??Math.max(3,Math.round(.48*fps));
  const contact=previous?.frame??first+reach;
  first=contact-reach;
  const finish=previous?board.keys.find(k=>k.frame>contact && k.letters===1)?.frame:
    contact+Math.max(20,Math.round(trace.length/145*fps));
  if(first<0||!Number.isFinite(finish))throw Error('Choose a complete writing action to update.');
  const end=finish+reach;
  const inside=k=>k.frame>first && k.frame<=end;
  if(actor.look?.species==='lion'||!actorOnStage(actor,first)||actor.visibility?.some(k=>inside(k)&&!k.visible)||
    actor.clips?.some(c=>c.start<=end&&c.end>=first)||(!previous&&board.keys.some(inside))||
    scene.props.some(p=>!(previous&&p.chalkboard===board.id)&&[attachmentAt(p,first),...p.keys.filter(inside)].some(k=>k&&actor.id&&k.actor===actor.id&&k.hand==='right')))
    throw Error('Choose a clear interval with the writer on stage and their right hand free.');
  const poses=[];
  for(let frame=first;frame<=end;frame++){
    const pose=poseAt(actor,frame),placement=attachmentAt(board,frame);
    const t=previous?boardLetters(board,placement,frame):(frame-contact)/(finish-contact),tip=chalkPoint(t,trace);
    const target={x:placement.x+tip.x*placement.size-10,y:placement.y+tip.y*placement.size+7};
    const arm=matchedArm({...pose,...poses.at(-1)},actor.look,'right',target);
    if(!arm)throw Error('Move the writer closer to the lettering guides on the left side of the chalkboard.');
    const weight=easeInOut(Math.min(1,(frame-first)/reach,(end-frame)/reach));
    const p={};
    for(const f of ['uaR','faR'])p[f]=pose[f]+((arm[f]-pose[f]+540)%360-180)*weight;
    poses.push(p);
  }
  return {poses,first,contact,finish,end,message,updating:!!previous};
}
function applyBoardWriting(scene,actor,board,plan){
  const first=plan.first;
  const key=attachmentAt(board,first);
  actor.id??=crypto.randomUUID();
  if(plan.updating){
    for(const k of board.keys)if(k.frame>=first)k.boardText=plan.message;
  }else{
    board.id??=crypto.randomUUID();
    putKey(board,{...key,frame:first,boardText:plan.message});
    putKey(board,{...key,boardText:plan.message,frame:plan.contact,letters:0,writing:true,writer:actor.id,lead:plan.contact-first});
    putKey(board,{...key,boardText:plan.message,frame:plan.finish,letters:1,writing:false});
  }
  if(!scene.props.some(p=>p.chalkboard===board.id))
    scene.props.push({kind:'chalk',name:'Chalk',chalkboard:board.id,keys:[{...stageKey(first,0,0),actor:actor.id,hand:'right',lockAngle:true}]});
  while(actor.frames.length<=plan.end)actor.frames.push({...actor.frames.at(-1),key:false,caption:''});
  plan.poses.forEach((arm,i)=>{
    const p=actor.frames[first+i];Object.assign(p,arm);
    if(first+i===plan.contact||first+i===plan.finish||first+i===plan.end)p.key=true;
  });
  if(!plan.updating){
    putFaceCue(actor,first,{look:{x:.85,y:.26,brow:'Relaxed'}});
    putFaceCue(actor,plan.end,{look:{x:-.8,y:.22,brow:'Relaxed'},expression:{...expressionPreset('Happy'),intensity:.5}});
  }
}
function writeOnBoard(){
  const actor=curFig(),board=currentProp(),first=frameIndex;
  if(playing||board?.kind!=='board')return;
  let plan;
  try{plan=planBoardWriting(project,actor,board,first,$('boardText').value);}catch(e){return setStatus(e.message);}
  pushUndo();applyBoardWriting(project,actor,board,plan);gotoFrame(plan.end);
  setStatus(actor.name+' finished writing “'+plan.message+'”.');
}
function classroomDemoScene(){
  const scene=classroomSetup(),[student,teacher]=scene.figures,[board,,,chair]=scene.props;
  const sit=seatingMotion(student,chair,chair.keys[0],false,scene,0,960);
  applyWalk(student,0,sit.poses);
  putFaceCue(student,sit.poses.length-1,{look:{x:.9,y:-.48,brow:'Relaxed'}});
  applyBoardWriting(scene,teacher,board,planBoardWriting(scene,teacher,board,0,'Good morning'));
  scene.shots.push({...firstShot(),name:'At the chalkboard',start:sit.poses.length+10,panX:266,panY:-140,zoom:2});
  while(student.frames.length<scene.fps*8)student.frames.push({...student.frames.at(-1),key:false});
  scene.name='First Lesson';
  return scene;
}
