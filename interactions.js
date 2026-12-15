'use strict';

// Both arms use the same contact point and clock. Build the edits first so an
// unreachable frame never leaves one actor moving without the other.
function interactionTiming(start,fps,kind){
  const reach=Math.max(2,Math.round(fps*.4));
  const hold=Math.max(1,Math.round(fps*(kind==='shake'?.35:.17)));
  const touch=start+reach,transfer=touch+hold;
  return {start,touch,transfer,end:transfer+reach};
}

function interactionArm(actor,hand,timing,meeting,kind,receives){
  const {start,touch,transfer,end}=timing;
  const side=hand==='left'?'L':'R',upper='ua'+side,lower='fa'+side;
  const frames=actor.frames.slice();
  while(frames.length<=end)frames.push({...frames.at(-1),caption:'',key:false});
  const rest=frames[end];
  let previous=frames[start];
  for(let i=start+1;i<=end;i++){
    const pose=frames[i],target={...meeting};
    if(kind==='shake' && i>=touch && i<=transfer){
      target.y+=14*Math.sin(2*Math.PI*(i-touch)/(transfer-touch));
    }
    const returning=i>transfer;
    const t=returning?easeInOut((i-transfer)/(end-transfer)):easeInOut(Math.min(1,(i-start)/(touch-start)));
    if(receives && returning){
      const shoulder=computeJoints(pose,actor.look)['sh'+side];
      target.x+=(shoulder.x-meeting.x)*.45*t;
      target.y-=15*t;
    }
    const reference={...pose,[upper]:previous[upper],[lower]:previous[lower]};
    const solution=matchedArm(reference,actor.look,hand,target);
    if(!solution)throw Error('Move the actors closer together so both hands can reach.');
    const next={...pose};
    for(const field of [upper,lower]){
      const from=returning?frames[transfer][field]:frames[start][field];
      const to=returning?rest[field]:solution[field];
      const delta=((to-from)%360+540)%360-180;
      next[field]=returning && receives ? solution[field] : from+delta*t;
    }
    if(i===touch || i===transfer || i===end)next.key=true;
    frames[i]=previous=next;
  }
  if(receives){
    for(let i=end+1;i<frames.length;i++){
      const pose=frames[i];
      if(pose[upper]!==rest[upper] || pose[lower]!==rest[lower])break;
      frames[i]={...pose,[upper]:previous[upper],[lower]:previous[lower]};
    }
  }
  return frames;
}

function planInteraction(scene,actor,partner,start,kind,prop){
  if(!partner || actor===partner)throw Error('Choose another actor.');
  if(kind==='hug')return planHug(scene,actor,partner,start);
  const timing=interactionTiming(start,scene.fps,kind);
  const {touch,transfer,end}=timing;
  const passing=kind==='pass';
  const heldKey=passing && prop && attachmentAt(prop,start);
  if(passing && (!heldKey || heldKey.hand==='stage' || heldKey.actor!==actor.id))
    throw Error('Select the actor holding the prop.');
  const leftToRight=poseAt(actor,start).hipX<=poseAt(partner,start).hipX;
  const give=passing?heldKey.hand:(leftToRight?'right':'left');
  const receive=leftToRight?'left':'right';
  const actors=[[actor,give],[partner,receive]];
  for(const [person,hand] of actors){
    if(!actorOnStage(person,start) || person.visibility?.some(c=>c.frame>start && c.frame<=end && !c.visible))
      throw Error('Both actors need to stay on stage throughout the interaction.');
    const action=person.clips?.find(c=>c.start<=end && c.end>=start && (!armFieldsFor(c)||c.scope===hand));
    if(action)throw Error(person.name+' is performing “'+action.name+'”. Choose a free interval.');
    const busy=key=>key?.actor===person.id && key.hand===hand;
    if(scene.props?.some(p=>p!==prop && (busy(attachmentAt(p,start)) ||
      p.keys.some(k=>k.frame>start && k.frame<=end && busy(k)))))
      throw Error(person.name+' needs a free '+hand+' hand.');
  }
  const shoulders=actors.map(([person,hand])=>{
    const joints=computeJoints(poseAt(person,touch),person.look);
    return hand==='left'?joints.shL:joints.shR;
  });
  const meeting={x:(shoulders[0].x+shoulders[1].x)/2,
    y:(shoulders[0].y+shoulders[1].y)/2+(kind==='five'?-54:kind==='shake'?82:50)};
  let keys;
  if(passing){
    const upcoming=prop.keys.filter(k=>k.frame>start && k.frame<=end);
    if(upcoming.length>1 || upcoming.some(k=>k.hand!=='stage'))
      throw Error('Choose an interval without another prop attachment.');
    const position=propTransform(heldKey,start,scene);
    // Keep the same local grip, scale and stage angle on both sides of the exchange.
    meeting.x+=(shoulders[1].x-shoulders[0].x)*.13;
    const grip={size:heldKey.size,gripX:heldKey.gripX,gripY:heldKey.gripY,angle:position.angle,lockAngle:true};
    keys=prop.keys.filter(k=>k.frame<=start || k.frame>end);
    if(!heldKey.lockAngle){
      keys=keys.filter(k=>k.frame!==start);
      keys.push({...grip,...position,frame:start,actor:actor.id,hand:give});
    }
    keys.push({...grip,...meeting,frame:transfer,hand:receive,actor:partner.id});
    keys.sort((a,b)=>a.frame-b.frame);
  }
  const giverFrames=interactionArm(actor,give,timing,meeting,kind,false);
  const partnerFrames=interactionArm(partner,receive,timing,meeting,kind,passing);
  return ()=>{
    actor.frames=giverFrames;partner.frames=partnerFrames;
    if(passing)prop.keys=keys;
    return timing;
  };
}

function cupHandoverDemo(){
  const scene=busStopDemo();
  scene.name='Cup handover';
  planInteraction(scene,scene.figures[0],scene.figures[1],58,'pass',scene.props[0])();
  return scene;
}

const interactionChoice=$('interactionChoice'),interactionPartner=$('interactionPartner');
function interactionHint(){
  const prop=project.props?.[interactionChoice.value];
  const end=interactionTiming(frameIndex,project.fps,'pass').end;
  const release=prop?.keys.find(k=>k.hand==='stage' && k.frame>frameIndex && k.frame<=end);
  $('interactionHint').textContent=release?'Replaces the release on frame '+(release.frame+1)+'.':'';
}
function refreshInteractions(){
  const actor=curFig(),partners=project.figures.filter(f=>f!==actor && actorOnStage(f,frameIndex));
  const available=partners.length>0 && actorOnStage(actor,frameIndex);
  $('interactionControls').hidden=!available;
  $('interactionEmpty').hidden=available;
  if(!available)return;
  const partner=interactionPartner.value,choice=interactionChoice.value;
  interactionPartner.replaceChildren(...partners.map(f=>new Option(f.name,f.id)));
  if(partners.some(f=>f.id===partner))interactionPartner.value=partner;
  const options=[];
  for(const [i,prop] of (project.props||[]).entries()){
    const key=attachmentAt(prop,frameIndex);
    if(key?.actor===actor.id && key.hand!=='stage')options.push(new Option('Pass '+prop.name,i));
  }
  options.push(new Option('Handshake','shake'),new Option('High-five','five'),new Option('Hug','hug'));
  interactionChoice.replaceChildren(...options);
  if(options.some(option=>option.value===choice))interactionChoice.value=choice;
  interactionHint();
}
$('interactionPanel').ontoggle=()=>{if($('interactionPanel').open)refreshInteractions();};
interactionChoice.onchange=interactionHint;
$('applyInteraction').onclick=()=>{
  if(playing){
    stop();
    return setStatus('Paused. Check the interaction at this frame before applying.');
  }
  const actor=curFig(),partner=project.figures.find(f=>f.id===interactionPartner.value);
  const prop=project.props?.[interactionChoice.value];
  const kind=prop?'pass':interactionChoice.value;
  try{
    const apply=planInteraction(project,actor,partner,frameIndex,kind,prop);
    pushUndo();
    const {touch,transfer,end}=apply();
    if(prop)propIndex=project.props.indexOf(prop);
    gotoFrame(end);
    setStatus(prop?partner.name+' takes '+prop.name+' on frame '+(transfer+1):(kind==='hug'?'Hug':'Hands meet')+' on frame '+(touch+1));
  }catch(error){setStatus(error.message);}
};
