'use strict';

const neutralFace={x:0,y:0,brow:'Relaxed'};
// Smile, resting mouth opening, eye aperture, tilt, brow style.
const facePresets={
  Neutral:   [0,0,1,0,'Relaxed'],
  Happy:     [.95,0,.82,-4,'Relaxed'],
  Sad:       [-.93,0,.73,8,'Worried'],
  Angry:     [-.52,.08,.62,-5,'Furrowed'],
  Surprised: [0,.94,1.32,0,'Raised'],
  Nervous:   [-.32,.14,1.08,4,'Worried'],
  Thinking:  [.07,0,.84,12,'One raised'],
  Laughing:  [1,.87,0,-8,'Raised']
};
function expressionPreset(name){
  const [smile,open,eyes,tilt]=facePresets[name];
  return {name,smile,open,eyes,tilt,intensity:1,ease:true};
}
function currentExpression(figure,frame){
  return figure.face?.findLast(c=>c.expression && c.frame<=frame)?.expression;
}
function browShape(name,side){
  if(name==='Worried')return [15,8,2];
  if(name==='Furrowed')return [6,14,0];
  if(name==='Raised'||(name==='One raised' && side<0))return [16,14,4];
  return [10,10,2];
}
function expressionShape(expr,brow){
  const k=expr.intensity,values=facePresets[expr.name]||facePresets.Neutral;
  const shape={smile:expr.smile*k,open:expr.open*k,eyes:1+(expr.eyes-1)*k,tilt:expr.tilt*k};
  for(const name of ['Thinking','Nervous','Laughing','Surprised','Angry','Happy','Sad'])
    shape[name]=expr.name===name?k:0;
  for(const side of [-1,1]){
    const base=browShape('Relaxed',side),automatic=brow==='Automatic';
    const target=browShape(automatic?values[4]:brow,side);
    target.forEach((v,i)=>shape['b'+side+i]=base[i]+(v-base[i])*(automatic?k:1));
  }
  return shape;
}
function easedExpression(cues,frame,fps,brow){
  const index=cues.findLastIndex(c=>c.expression && c.frame<=frame);
  const next=cues.find((c,i)=>i>index && c.expression);
  const current=cues[index];
  const blend=next?.expression.ease?Math.min(next.frame-(current?.frame??0),Math.max(1,Math.round(fps*.28))):0;
  const transitioning=blend && frame>next.frame-blend;
  if(!current && !transitioning)return null;
  const shape=expressionShape(current?.expression??expressionPreset('Neutral'),brow);
  if(transitioning){
    const to=expressionShape(next.expression,next.look?.brow??'Automatic');
    const t=easeInOut(1-(next.frame-frame)/blend);
    for(const key in shape)shape[key]+=(to[key]-shape[key])*t;
  }
  return shape;
}
function faceAt(figure,frame,fps=project.fps){
  const cues=figure.face||[];
  const look=cues.findLast(c=>c.look && c.frame<=frame)?.look||neutralFace;
  const shape=easedExpression(cues,frame,fps,look.brow);
  const blink=cues.findLast(c=>c.blink && c.frame<=frame);
  const nod=cues.findLast(c=>c.nod && c.frame<=frame);
  const dip=nod && frame-nod.frame<nod.nod?Math.sin(Math.PI*(frame-nod.frame)/nod.nod)**2:0;
  const age=blink?frame-blink.frame:Infinity;
  let closure=blink && age<blink.blink?Math.sin(Math.PI*(age+.5)/blink.blink):0;
  let dx=0,dy=0;
  // Frame-derived motion is repeatable in scrubbing, thumbnails and exports.
  if(figure.autoBlink||figure.eyeDrift){
    const seed=Array.from(figure.id||figure.name||'').reduce((n,ch)=>(n*31+ch.charCodeAt(0))%997,0);
    const seconds=frame/fps;
    if(figure.autoBlink && !cues.some(c=>c.blink && Math.abs(c.frame-frame)<fps*.65)){
      const period=Math.round((3.25+(seed%13)/10)*fps);
      const phase=(frame+Math.floor(period*(.18+(seed%31)/100)))%period;
      const length=2*Math.floor(fps*.12)+1;
      if(phase<length)closure=Math.sin(Math.PI*(phase+.5)/length);
    }
    if(figure.eyeDrift){
      const beat=Math.floor(seconds*1.45+seed);
      dx=.14*Math.sin(beat*13.9);dy=.085*Math.cos(beat*3.4);
    }
  }
  return {look,shape,closure,dip,dx,dy,seconds:frame/fps,speaking:!!figure.dialogue && !!dialogueAt(figure,frame)};
}
function visibleFace(figure,frame,fps=project.fps){
  if(!figure.face?.length && !figure.autoBlink && !figure.eyeDrift)return null;
  const face=faceAt(figure,frame,fps);
  return face.look!==neutralFace || face.shape || face.dip || face.closure || figure.eyeDrift || figure.autoBlink ? face : null;
}
function drawExpression(c,fx,fy,face){
  const {look,shape:s,closure}=face,ink=c.fillStyle;
  const x=Math.max(-1,Math.min(1,look.x+face.dx+(s?.Thinking||0)*.48));
  const y=Math.max(-1,Math.min(1,look.y+face.dy+face.dip*.55-(s?.Thinking||0)*.6));
  const h=5.8*(s?.eyes??1)*(1-closure);
  c.save();c.lineWidth=2;c.strokeStyle=ink;
  for(const side of [-1,1]){
    const cx=fx+side*10,cy=fy-1;
    c.beginPath();
    if(h<1.2){
      c.moveTo(cx-6,cy+1);c.quadraticCurveTo(cx,cy+3-10*(s?.Laughing||0),cx+6,cy+1);c.stroke();
    }else{
      c.ellipse(cx,cy,7,h,0,0,2*Math.PI);c.fillStyle='#fff9ed';c.fill();c.stroke();
      c.save();c.clip();c.fillStyle=ink;c.beginPath();
      c.arc(cx+x*4,cy+y*Math.min(3.2,h*.57),3-(s?.Surprised||0)*.65,0,2*Math.PI);c.fill();c.restore();
    }
    const [a,b,arch]=s?[s['b'+side+0],s['b'+side+1],s['b'+side+2]]:browShape(look.brow,side);
    const inner=cy-a,outer=cy-b;
    c.beginPath();c.lineWidth=3;c.moveTo(cx-6*side,inner);
    c.quadraticCurveTo(cx,(inner+outer)/2-arch,cx+6*side,outer);c.stroke();c.lineWidth=2;
  }
  c.restore();
}
function drawMoodMouth(c,fx,fy,face,pose){
  const s=face.shape;
  const speaking=face.speaking||pose.mouthDriven||pose.mouth>0;
  const amount=Math.min(1,Math.max(0,speaking?pose.mouth||0:s.open));
  const tremor=s.Nervous*Math.sin(face.seconds*25);
  const w=10+3*Math.abs(s.smile)-4*s.Surprised-3*s.Thinking;
  const bend=s.smile*(8-amount*3);
  const gap=amount*(14+4*s.Surprised);
  const y=fy+14-bend*.45;
  const slant=s.Thinking*3+tremor*1.3;
  const x=fx+4*s.Thinking;
  c.save();c.lineWidth=2.8;
  c.beginPath();c.moveTo(x-w,y+slant);
  const round=amount*(.36+.56*s.Surprised);
  const edge=w*round;
  c.bezierCurveTo(x-edge,y+(bend-gap)*.67+slant,x+edge,y+(bend-gap)*.67-slant,x+w,y-slant);
  if(amount>.045){
    c.bezierCurveTo(x+edge,y+(bend+gap)*.67-slant,x-edge,y+(bend+gap)*.67+slant,x-w,y+slant);
    c.closePath();c.fill();c.stroke();
    c.clip();
    if(amount>.34){
      c.fillStyle='#d87972';c.beginPath();c.ellipse(x,y+bend*.5+gap*.55,w*.65,3.6,0,0,Math.PI*2);c.fill();
      if(s.smile>.2||s.Angry>.3){
        c.strokeStyle='#fff6df';c.lineWidth=3.6;c.beginPath();
        c.moveTo(x-w,y+slant+1);c.quadraticCurveTo(x,y+bend-gap+1,x+w,y-slant+1);c.stroke();
      }
    }
  }else c.stroke();
  c.restore();
}
function putFaceCue(figure,frame,change){
  const cues=figure.face??=[];
  let cue=cues.find(c=>c.frame===frame);
  if(!cue){cue={frame};cues.push(cue);cues.sort((a,b)=>a.frame-b.frame);}
  Object.assign(cue,change);
}
function editFace(change,undo=true){
  if(playing)stop();
  if(undo)pushUndo();else markUnsaved();
  putFaceCue(curFig(),frameIndex,change);renderAll();
}
$('facePanel').ontoggle=()=>{if(!playing)renderAll();};
const expressionButtons=[];
for(const name of Object.keys(facePresets)){
  const button=document.createElement('button'),icon=document.createElement('canvas');
  icon.width=icon.height=110;icon.setAttribute('aria-hidden','true');
  const c=icon.getContext('2d');c.scale(1.45,1.45);c.translate(38,38);
  c.fillStyle='#ffdfb9';c.strokeStyle='#171e27';c.lineWidth=3;c.lineCap='round';
  c.beginPath();c.arc(0,0,34,0,Math.PI*2);c.fill();c.stroke();
  c.fillStyle=c.strokeStyle;
  const look={x:0,y:0,brow:'Automatic'};
  const face={look,shape:expressionShape(expressionPreset(name),'Automatic'),dx:0,dy:0,closure:0,dip:0,seconds:0};
  c.rotate(face.shape.tilt*DEG);drawExpression(c,0,-3,face);drawMoodMouth(c,0,-3,face,{});
  button.type='button';button.append(icon,name);button.dataset.expression=name;
  button.onclick=()=>{
    const look={...faceAt(curFig(),frameIndex).look,brow:'Automatic'};
    editFace({expression:{...expressionPreset(name),ease:$('faceEase').checked},look});
  };
  $('expressionGrid').append(button);expressionButtons.push(button);
}
const faceFields={faceIntensity:'intensity',faceOpen:'open',faceSmile:'smile',faceEyes:'eyes',faceTilt:'tilt'};
function refreshFace(){
  const actor=curFig(),face=faceAt(actor,frameIndex);
  const active=currentExpression(actor,frameIndex),settings=active||expressionPreset('Neutral');
  for(const b of expressionButtons)b.setAttribute('aria-pressed',String(b.dataset.expression===active?.name));
  for(const [id,key] of Object.entries(faceFields)){
    const value=Math.round(settings[key]*(key==='tilt'?1:100));
    $(id).value=value;$(id+'Value').textContent=value+(key==='tilt'?'°':'%');
  }
  $('faceEase').checked=settings.ease;
  $('gazeX').value=face.look.x;$('gazeY').value=face.look.y;$('browStyle').value=face.look.brow;
  $('autoBlink').checked=!!actor.autoBlink;$('eyeDrift').checked=!!actor.eyeDrift;
  $('removeFace').disabled=!actor.face?.some(c=>c.frame===frameIndex);
}
function editExpression(key,value,undo){
  const actor=curFig(),prior=currentExpression(actor,frameIndex);
  const expression={...(prior||expressionPreset('Neutral')),[key]:value};
  editFace({expression},undo);
}
for(const [id,key] of Object.entries(faceFields)){
  const input=$(id);
  let sliding=false;
  input.oninput=()=>{
    editExpression(key,+input.value/(key==='tilt'?1:100),!sliding);
    sliding=true;
  };
  input.onchange=input.onblur=()=>{sliding=false;};
}
$('faceEase').onchange=e=>editExpression('ease',e.target.checked,true);
for(const field of ['autoBlink','eyeDrift'])$(field).onchange=e=>{
  const enabled=e.target.checked;
  if(playing)stop();
  pushUndo();curFig()[field]=enabled;renderAll();
};
function setLook(){
  editFace({look:{x:+$('gazeX').value,y:+$('gazeY').value,brow:$('browStyle').value}});
}
for(const id of ['gazeX','gazeY','browStyle'])$(id).onchange=setLook;
$('blinkFace').onclick=()=>editFace({blink:Math.max(1,Math.round(project.fps*.24))});
$('nodFace').onclick=()=>editFace({nod:Math.max(3,Math.round(project.fps*.55))});
$('removeFace').onclick=()=>{
  if(playing)stop();
  const cues=curFig().face, index=cues?.findIndex(c=>c.frame===frameIndex);
  if(index==null||index<0)return;
  pushUndo();cues.splice(index,1);frameIndex=Math.min(frameIndex,sceneLength()-1);renderAll();
};
function drawFaceLane(figure,len){
  const lane=makeTrack(figure.name+' · Face');
  const cues=figure.face||[];
  function select(frame){
    if(playing)stop();figIndex=project.figures.indexOf(figure);
    rebuildFigureSel();gotoFrame(frame);
  }
  lane.onclick=e=>{
    if(e.target===lane)select(Math.min(len-1,Math.floor((e.clientX-lane.getBoundingClientRect().left)*len/lane.clientWidth)));
  };
  cues.forEach((cue,i)=>{
    const b=document.createElement('button');b.type='button';b.className='time-block face-cue';
    const label=[cue.expression?.name || (cue.look?.brow==='Automatic'?'Gaze':cue.look?.brow),cue.nod?'Nod':'',cue.blink?'Blink':''].filter(Boolean).join(' + ');
    b.dataset.actor=project.figures.indexOf(figure);b.dataset.frame=cue.frame;
    b.textContent=label;b.title=label+' · frame '+(cue.frame+1)+' · drag or use arrow keys to retime';
    b.setAttribute('aria-label',figure.name+' · '+b.title);
    const lo=(cues[i-1]?.frame??-1)+1,hi=(cues[i+1]?.frame??len)-1;
    function position(start){
      b.style.left=100*start/len+'%';
      const span=cue.look||cue.expression ? hi-start+1 : Math.min(Math.max(cue.blink||0,cue.nod||0),hi-start+1);
      b.style.width=100*span/len+'%';
    }
    function finish(start){
      if(playing)stop();
      if(start!==cue.frame){pushUndo();cue.frame=start;}
      select(start);
    }
    position(cue.frame);lane.append(b);
    b.onpointerdown=e=>{
      if(e.button!==0)return;
      const origin=e.clientX,width=lane.clientWidth;let start=cue.frame;
      b.setPointerCapture(e.pointerId);
      b.onpointermove=ev=>{start=Math.max(lo,Math.min(hi,cue.frame+Math.round((ev.clientX-origin)*len/width)));position(start);};
      b.onpointercancel=()=>{position(cue.frame);b.onpointermove=b.onpointerup=null;};
      b.onpointerup=()=>{b.onpointermove=b.onpointerup=null;finish(start);};
    };
    b.onclick=e=>{if(e.detail===0)select(cue.frame);};
    b.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();finish(Math.max(lo,Math.min(hi,cue.frame+(e.key==='ArrowLeft'?-1:1))));
      $('trackRows').querySelector('.face-cue[data-actor="'+figIndex+'"][data-frame="'+cue.frame+'"]')?.focus();
    };
  });
}
