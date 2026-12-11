'use strict';

// A reaction is a temporary layer on a Face cue. Its timing is stored in
// frames so scrubbing, playback, saved films and thumbnails agree.
const reactions={
  Notice:{duration:.8,mood:'Happy'},
  'Shoulder drop':{duration:1.35,mood:'Sad'},
  Listen:{duration:1.24,mood:'Happy'},
  Hesitate:{duration:1.5,mood:'Nervous'},
  Emphasise:{duration:.85,mood:'Surprised'},
  'Soft laugh':{duration:1.5,mood:'Happy'},
  'Big laugh':{duration:2.35,mood:'Laughing'},
  'Lean back':{duration:1.35,mood:'Thinking'},
  Shock:{duration:1.05,mood:'Surprised'},
  Embarrassed:{duration:1.56,mood:'Nervous'},
  Disbelief:{duration:1.31,mood:'Thinking'},
  Sarcasm:{duration:1.46,mood:'Thinking'},
  'Brow lift':{duration:1,mood:'Thinking'},
  'Small smile':{duration:1.2,mood:'Happy'},
  Point:{duration:1.28,mood:'Happy'},
  Chuckle:{duration:1.45,mood:'Laughing'}
};
function reactionCue(name,fps){
  return {name,frames:Math.max(4,Math.round(fps*reactions[name].duration))};
}
function reactionAt(actor,frame,face){
  const cue=actor.face?.findLast(c=>c.reaction && c.frame<=frame);
  if(!cue || !Object.hasOwn(reactions,cue.reaction.name))return face;
  const {name,frames}=cue.reaction,u=(frame-cue.frame)/(frames-1);
  if(!(u>0 && u<1))return face;
  const ramp=(a,b)=>easeInOut(Math.max(0,Math.min(1,(u-a)/(b-a))));
  const beat=(a,b,c,d)=>ramp(a,b)*(1-ramp(c,d));
  const strength=beat(0,.23,.68,1);
  if(name==='Brow lift'||name==='Small smile'){
    const shape=face.shape||expressionShape(expressionPreset('Neutral'),face.look.brow);
    const direction=facingSign(poseAt(actor,frame))||Math.sign(face.look.x)||1;
    if(name==='Brow lift'){
      // Lift the brow nearest the other chair, clear of the trailing hair.
      const brow=browShape('One raised',-1);
      brow.forEach((value,i)=>{const key='b'+direction+i;shape[key]+=(value-shape[key])*strength;});
    }else{
      shape.smile+=(.72-shape.smile)*strength;
      shape.eyes*=1-.09*strength;
    }
    face.motion={lean:0,tilt:direction*(name==='Brow lift'?-2:1.5)*strength,lift:0};
    face.shape=shape;
    return face;
  }
  const isBeat=name==='Notice'||name==='Shoulder drop';
  const facing=facingSign(poseAt(actor,frame));
  const dir=isBeat?(Math.sign(face.look.x)||facing||1):(facing||Math.sign(face.look.x)||1);
  let lean=0,tilt=0,lift=0,mix=0;
  if(name==='Notice'){
    lean=18*strength;tilt=-5*strength;lift=-4*strength;
    mix=face.shape?0:.6*strength;
  }else if(name==='Shoulder drop'){
    const sag=beat(.04,.28,.74,1);
    lean=10*sag;tilt=13*sag;lift=17*sag;
    mix=face.shape?0:.9*sag;
  }else if(name==='Listen'){
    const nod=beat(.14,.34,.36,.62)+.42*beat(.48,.63,.66,.86);
    lean=3*strength;tilt=7*nod-2*strength;lift=5*nod;mix=.34*strength;
    face.dy+=nod*.38;
  }else if(name==='Hesitate'){
    const away=beat(.04,.16,.54,.72);
    lean=-3*strength;tilt=6*strength;lift=3*away;mix=.78*strength;
    face.dx+=(-dir*.6-face.look.x)*away;face.dy+=(.91-face.look.y)*away;
    face.closure=Math.max(face.closure,beat(.5,.56,.58,.66));
  }else if(name==='Emphasise'){
    const accent=beat(.1,.32,.4,.78);
    lean=4*accent-1.05*strength;tilt=-4*strength;lift=-3*accent;mix=.3*accent;
  }else if(name==='Soft laugh'){
    // A smile leads a small exhale. The answering character gives a shorter nod.
    const reply=cue.reaction.reply;
    const breath=beat(.015,.1,.13,.21);
    const first=beat(.11,.19,.22,.32),second=beat(.29,.35,.39,.49);
    const pulse=reply ? .65*first+.25*second:first+.6*second+.24*beat(.47,.54,.57,.69);
    lean=(reply?1.9:-1.2)*strength+.95*pulse;
    tilt=(reply?3.4:-2.1)*pulse+1.2*strength;
    lift=-1.8*breath+2.2*pulse;
    face.closure=Math.max(face.closure,(reply ? .3:.58)*first+.13*second);
    face.laugh=pulse;mix=beat(0,.16,.63,1);
  }else if(name==='Big laugh'){
    // A short inhale, a large throw back, then smaller, uneven exhales.
    const inhale=beat(0,.065,.08,.16),release=beat(.08,.19,.78,1);
    const pulse=beat(.09,.17,.2,.29)+.82*beat(.26,.34,.36,.44)+.66*beat(.41,.49,.5,.6)
      +.54*beat(.58,.66,.68,.76)+.36*beat(.73,.8,.82,.94);
    lean=5*inhale-12*release-7*pulse;tilt=3*inhale-14*release-7*pulse;
    lift=4*inhale-7*pulse+2*release;mix=release;
    face.closure=Math.max(face.closure,release);
    face.laugh=pulse;face.flush=release*.6;
  }else if(name==='Lean back'){
    const recoil=beat(.05,.29,.36,.6);
    lean=-13*strength-5*recoil;tilt=-8*strength;lift=-3*recoil;mix=.4*strength;
  }else if(name==='Shock'){
    const jump=beat(0,.14,.17,.4);
    lean=-6*strength-7*jump;tilt=-7*jump;lift=-10*jump;mix=Math.min(1,strength+jump);
  }else if(name==='Embarrassed'){
    lean=4*strength;tilt=13*strength;lift=4*strength;mix=.86*strength;
    face.flush=strength;face.dx+=(-dir*.7-face.look.x)*strength;face.dy+=(.8-face.look.y)*strength;
    face.closure=Math.max(face.closure,beat(.1,.17,.22,.29));
  }else if(name==='Disbelief'){
    const shake=Math.sin(5*Math.PI*u)*strength;
    lean=-5*strength;tilt=8*shake;lift=-2*strength;mix=strength;
    face.dx+=shake*.45;face.closure=Math.max(face.closure,beat(.22,.28,.33,.42));
  }else if(name==='Sarcasm'){
    lean=3*strength;tilt=-8*strength;mix=strength;
    face.dy+=(-.9-face.look.y)*beat(.04,.23,.5,.75);
  }else if(name==='Point'){
    lean=4*strength;tilt=3*strength;mix=.45*strength;
  }else{
    const bounce=beat(.07,.21,.25,.39)+.8*beat(.36,.48,.51,.67)+.42*beat(.64,.75,.77,.9);
    lean=1.7*strength-4*bounce;tilt=-4*bounce;lift=-6*bounce;
    mix=.85*strength+.15*bounce;
    face.closure=Math.max(face.closure,strength);
    face.laugh=bounce;
  }
  const shape=face.shape||expressionShape(expressionPreset('Neutral'),face.look.brow);
  const target=expressionShape(expressionPreset(reactions[name].mood),'Automatic');
  if(name==='Soft laugh'){
    target.smile=.94;target.eyes=.74-.22*face.laugh;
    target.open=.035+.37*face.laugh;target.tilt=dir*(1.4+2*face.laugh);
  }
  if(name==='Big laugh')target.open=.38+.62*face.laugh;
  if(name==='Sarcasm'){target.eyes=.47;target.smile=.56;target.tilt=dir*7;}
  if(name==='Disbelief'){target.eyes=.68;target.smile=-.37;target.tilt=-dir*6;}
  for(const k of Object.keys(shape))shape[k]+=(target[k]-shape[k])*mix;
  face.shape=shape;face.motion={lean:lean*dir,tilt:tilt*dir,lift};
  if(!['Listen','Hesitate','Emphasise','Chuckle'].includes(name)){
    face.motion.body=lean*dir;
    if(name==='Big laugh')shape.tilt-=dir*11*mix;
  }
  return face;
}

// Partner responses are ordinary, independently editable Face cues.
function partnerResponse(name,fps){
  if(name==='Soft laugh'){
    const reaction=reactionCue(name,fps);
    reaction.frames=Math.max(4,Math.round(fps*1.08));reaction.reply=true;
    return {delay:Math.max(1,Math.round(.7*fps)),reaction};
  }
  const reply=({'Brow lift':'Small smile','Small smile':'Small smile',Notice:'Shoulder drop','Shoulder drop':'Listen',Listen:'Emphasise',Hesitate:'Listen',Emphasise:'Listen',Chuckle:'Chuckle',
    'Big laugh':'Big laugh','Lean back':'Disbelief',Shock:'Embarrassed',
    Embarrassed:'Listen',Disbelief:'Sarcasm',Sarcasm:'Disbelief',Point:'Shock'})[name];
  return {delay:Math.max(1,Math.round(fps*(name==='Big laugh' ? .86:.38))),reaction:reactionCue(reply,fps)};
}

function refreshBeatCast(){
  const lead=$('beatLead'), partner=$('beatPartner'), cast=project.figures;
  const signature=JSON.stringify(cast.map(actor=>[actor.id,actor.name]));
  if(lead.dataset.cast!==signature){
    lead.replaceChildren(...cast.map((actor,i)=>new Option(actor.name,i)));
    lead.value=String(figIndex);
    lead.dataset.cast=signature;
    $('beatFeedback').textContent='';
  }
  const previous=partner.value;
  partner.replaceChildren(...cast.flatMap((actor,i)=>i===+lead.value?[]:[new Option(actor.name,i)]));
  if([...partner.options].some(option=>option.value===previous))partner.value=previous;
  $('placeBeat').disabled=!partner.options.length;
  if(!partner.options.length)$('beatFeedback').textContent='Add a second character to place a reaction beat.';
}
$('reactionBeat').ontoggle=()=>{if($('reactionBeat').open)refreshBeatCast();};
$('beatLead').onchange=refreshBeatCast;

// Write ordinary Face cues so the pose, gaze and expression can be edited in
// the timeline. Restore each channel only if another authored cue hasn't taken over.
function putBeatChannel(actor,start,end,field,value,fallback){
  const cues=actor.face||[];
  const original=cues.findLast(c=>c.frame<=start && c[field])?.[field]??fallback;
  const hasLaterCue=cues.some(c=>c.frame>start && c.frame<=end && c[field]);
  putFaceCue(actor,start,{[field]:value});
  if(!hasLaterCue)putFaceCue(actor,end,{[field]:{...original}});
}
$('placeBeat').onclick=()=>{
  const lead=project.figures[$('beatLead').value], partner=project.figures[$('beatPartner').value];
  if(!lead || !partner || lead===partner)return;
  if(playing)stop();
  const start=frameIndex, fps=project.fps, direction=+$('beatDirection').value;
  const notice=reactionCue('Notice',fps),drop=reactionCue('Shoulder drop',fps);
  const respond=start+notice.frames+Math.round(fps*+$('beatPause').value);
  const finish=respond+drop.frames;
  for(const [actor,from,end] of [[lead,start,start+notice.frames],[partner,start,finish]]){
    if(actor.face?.some(c=>c.reaction && c.frame<end && c.frame+c.reaction.frames>from)){
      $('beatFeedback').textContent=actor.name+' already has a reaction here. Choose a different frame.';
      return;
    }
  }
  const passing=shotAt(start)?.cutaway?.motion==='pass';
  const toward={x:direction*.9,y:0,brow:'Automatic'};
  pushUndo();
  putBeatChannel(lead,start,start+notice.frames,'look',toward,neutralFace);
  putBeatChannel(lead,start,start+notice.frames,'expression',expressionPreset('Happy'),expressionPreset('Neutral'));
  putFaceCue(lead,start,{reaction:notice});
  putBeatChannel(partner,respond,finish,'look',{...toward,x:passing?-toward.x:toward.x,y:.7},neutralFace);
  putBeatChannel(partner,start,respond,'look',{...toward},neutralFace);
  if(passing && respond>start+1){
    const follow=start+Math.floor((respond-start)*.65);
    if(!partner.face.some(c=>c.frame===follow && c.look))
      putFaceCue(partner,follow,{look:{...toward,x:-toward.x}});
  }
  putBeatChannel(partner,respond,finish,'expression',expressionPreset('Sad'),expressionPreset('Neutral'));
  putFaceCue(partner,respond,{reaction:drop});
  renderAll();
  $('beatFeedback').textContent=lead.name+' notices at frame '+(start+1)+'. '+partner.name+' reacts at frame '+(respond+1)+'.';
};

function pointOverlay(actor,pose,frame){
  const cue=actor.face?.findLast(c=>c.reaction && c.frame<=frame);
  if(cue?.reaction.name!=='Point')return pose;
  const u=(frame-cue.frame)/(cue.reaction.frames-1);
  if(!(u>0 && u<1))return pose;
  const d=facingSign(pose)||Math.sign(cue.look?.x)||1,side=cue.reaction.side||(d>0?'R':'L');
  const weight=easeInOut(Math.min(1,u/.24,(1-u)/.27));
  const out={...pose};
  for(const [key,target] of [['ua'+side,d*47],['fa'+side,d*(119+5*Math.sin(u*10))]]){
    out[key]+=((target-out[key]+540)%360-180)*weight;
  }
  if(weight>.5)out['hand'+side]='Point';
  return out;
}

// The shoulders and head take the weight shift. Keep each authored wrist
// fixed, including during a handover or when an attached object is held.
function actingJoints(p,look,face){
  const j=computeJoints(p,look),m=face?.motion;
  if(!m || p.sipping)return j;
  const rig=rigFor(look),moved=computeJoints({...p,torsoA:p.torsoA-m.lean,headA:p.headA-m.tilt},look);
  for(const key of ['chest','neckBase','headBase','headC','shL','shR']){
    j[key]={x:moved[key].x,y:moved[key].y+m.lift};
  }
  for(const side of ['L','R']){
    const a=j['sh'+side],h=j['ha'+side],old=j['el'+side];
    const solve=bend=>solveIK(a.x,a.y,rig.upperArm,rig.forearm,h.x,h.y,bend,true).mid;
    const plus=solve(1),minus=solve(-1);
    const dist=q=>Math.hypot(old.x-q.x,old.y-q.y);
    j['el'+side]=dist(plus)<dist(minus)?plus:minus;
  }
  return j;
}

function expressiveFace(c,p,face,ink){
  const s=face?.shape,look=face?.look||neutralFace,dir=facingSign(p);
  const clamp=v=>Math.max(-1,Math.min(1,v));
  const dx=clamp(look.x+(face?.dx||0)),dy=clamp(look.y+(face?.dy||0));
  const smile=s?.smile||0,laugh=s?.Laughing||0,worry=(s?.Sad||0)+(s?.Nervous||0);
  const surprise=s?.Surprised||0,thinking=s?.Thinking||0;
  const blink=Math.max(face?.closure||0,p.sipping||0);
  const eyes=(s?.eyes??1)*(1-blink);
  function ellipse(x,y,w,h,fill){
    c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=fill;c.fill();
  }
  function stroke(d,width=3.5,color=ink){
    c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(d));
  }
  c.save();
  c.translate(11*dir+clamp(p.gaze||0)*7+3*dx,3*dy+(p.dip||0));
  for(const side of [-1,1]){
    c.save();c.translate(16*side,-7+side*thinking*1.5);
    const h=10*eyes,w=5+surprise*1.6;
    if(eyes<.22){
      if(laugh>.5){c.save();c.scale(side,1);stroke('M10 -5 L-8 1 L10 5',4);c.restore();}
      else stroke('M-11 2 Q0 '+(smile>.35?-12:9)+' 11 2',4);
    }else{
      const rim=Math.min(1,worry+surprise);
      const x=dx*5.7,y=dy*4.8;
      if(rim>0){
        c.save();c.globalAlpha*=rim;
        ellipse(0,0,11.8,h+3,'white');c.strokeStyle=ink;c.lineWidth=2.3;c.stroke();
        c.restore();
      }
      const ph=h*(1-.26*rim),py=y*(1-.4*rim);
      ellipse(x,py,w-rim,ph,ink);ellipse(x-1.3,py-ph*.48,1.55,Math.min(2,ph*.25),'white');
      if(worry>.35)stroke('M-8 '+(h+5)+' q6 4 13 1',1.7,'#9d7670');
    }
    c.scale(side,1);
    const [inner,outer,arch]=s?[s['b'+side+0],s['b'+side+1],s['b'+side+2]]:browShape(look.brow,side);
    const rise=side*(thinking*5+(s?.Nervous||0)*4)-laugh*2;
    stroke('M-10 '+(-inner*1.55+rise)+' Q-2 '+(-.8*(inner+outer)-arch*2-5+rise)+' 11 '+(-outer*1.55+rise),3.6);
    if(smile>.45){
      c.globalAlpha*=Math.min(1,(smile-.45)*1.8);
      ellipse(8,15,7,3.6,'#ef8c7655');
      if(laugh>.5)stroke('M7 10 q5 -2 7 -5',1.8);
    }
    c.restore();
  }
  const speech=face?.speaking||p.talking;
  const amount=Math.min(1,speech?p.mouth||0:Math.max(p.mouth||0,(s?.open||0)*(1-.35*laugh)+.3*(face?.laugh||0)));
  const round=speech?(p.roundLip||0):surprise;
  const w=(16+9*Math.abs(smile)+4*laugh-5*thinking)*(1-.61*round);
  const curve=smile*17,slant=thinking*3+(s?.Nervous||0)*2;
  c.translate(2*thinking,18-9*smile-3*amount);
  if(p.sipping)ellipse(0,1,6,4,ink);
  else{
    const gap=amount*31+(speech?0:Math.max(0,smile)*8);
    const top='M'+(-w)+' '+slant+' Q0 '+(curve-gap*.32)+' '+w+' '+(-slant);
    if(gap<1.6)stroke(top,4);
    else{
      const outline=new Path2D(top+' C'+(w*.72)+' '+(curve*.53+gap)+' '+(-w*.72)+' '+(curve*.53+gap)+' '+(-w)+' '+slant+'Z');
      c.save();c.fillStyle='#472033';c.fill(outline);c.clip(outline);
      if(round<.55 && smile>0)stroke(top,Math.min(13,6+gap*.45),'#fffdf7');
      if(gap>11)ellipse(3,curve*.48+gap*.76,w*.73,gap*.29,'#ff797d');
      c.restore();c.strokeStyle=ink;c.lineWidth=3.4;c.stroke(outline);
    }
    if(smile>.6 && round<.3)stroke('M'+(-w-2)+' '+(slant+2)+' l4 -5',2.5);
  }
  c.restore();
}
