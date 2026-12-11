'use strict';

// Chair and sofa positions are in furniture-local units. The top of the
// cushion supports the hip, and the shoe soles meet the furniture's baseline.
const seatTypes=new Map([
  ['armchair',{cushion:0,floor:128,offset:0}],['bench',{cushion:4,floor:138,offset:0}],['chair',{cushion:65,floor:188,offset:26}],
  ['sofa',{cushion:65,floor:183,offset:18}]
]);

function seatControls(prop){
  const actor=curFig(),seated=held(actor.frames,frameIndex).seatedOn;
  const available=!playing && actorOnStage(actor,frameIndex) && seatTypes.has(prop?.kind) &&
    attachmentAt(prop,frameIndex)?.hand==='stage';
  $('sitDown').hidden=!available || !!seated;
  $('standUp').hidden=!available || !seated || seated!==prop.id;
}

function seatingMotion(actor,prop,key,rising,scene=project,first=frameIndex,width=stageW){
  const rig=rigFor(actor.look),start=held(actor.frames,first);
  const seat=seatTypes.get(prop.kind),leg=rig.thigh+rig.shin;
  const offset=splitArmchair(prop)?(prop.mirror?25:-25):seat.offset;
  const hipX=key.x+offset*key.size,hipY=key.y+seat.cushion*key.size-4;
  const floor=key.y+seat.floor*key.size-14;
  const stance=standingPose(),feet=computeJoints(stance,actor.look);
  const direction=rising?(start.seatDirection||1):(facingSign(start)||1);
  const standX=hipX+direction*.21*leg,standY=floor-(feet.ftR.y-stance.hipY);
  if(!rising && (floor-hipY<leg*.26 || floor-hipY>leg*.8 || standY<rig.torso+90 ||
    Math.hypot(standX-start.hipX,standY-start.hipY)>4*width))return null;
  const duration=Math.max(5,Math.round(scene.fps*.92));
  const walk=rising || Math.hypot(standX-start.hipX,standY-start.hipY)<3
    ?[{}]:walkingPoses(start,actor.look,standX,standY,scene.fps);
  const base={...start,...walk.at(-1)},j=computeJoints(base,actor.look);
  const target=rising?{hipX:(j.ftL.x+j.ftR.x)/2,hipY:Math.min(j.ftL.y,j.ftR.y)-leg*.985}:
    {hipX,hipY};
  const rest=direction===1?{uaL:-38,faL:39,uaR:0,faR:122,headA:7,torsoA:169}:
    {uaR:38,faR:-39,uaL:0,faL:-122,headA:-7,torsoA:191};
  const fields=['uaL','faL','uaR','faR','headA','torsoA'];
  const occupied=side=>scene.props.some(p=>{
    const k=attachmentAt(p,first);return k?.actor===actor.id && k.hand===side;
  });
  const free=fields.filter(f=>!f.endsWith('L')&&!f.endsWith('R')||!occupied(f.endsWith('L')?'left':'right'));
  const arrival=walk.length-1;
  for(let i=1;i<=duration;i++){
    const u=i/duration,t=easeInOut(u),lean=Math.sin(Math.PI*u)**2;
    const pose={key:i===duration,hipX:base.hipX+(target.hipX-base.hipX)*t,
      hipY:base.hipY+(target.hipY-base.hipY)*t,seatedOn:!rising && i===duration?prop.id:null};
    for(const f of free)pose[f]=base[f]+(((rising?stance:rest)[f]-base[f]+540)%360-180)*t;
    if(pose.seatedOn)pose.seatDirection=direction;
    else delete pose.seatDirection;
    pose.torsoA-=direction*14*lean;
    pose.headA+=direction*8*lean;
    // Keep the heels fixed throughout the weight transfer, with knees forward.
    for(const side of ['L','R']){
      const foot=j['ft'+side],rootX=pose.hipX+(side==='L'?-8:8);
      const ik=solveIK(rootX,pose.hipY,rig.thigh,rig.shin,foot.x,foot.y,direction,true);
      pose['th'+side]=ik.a1;pose['sh'+side]=ik.a2;
    }
    walk.push(pose);
  }
  return {poses:walk,arrival};
}

function changeSeat(rising){
  const actor=curFig(),prop=currentProp(),start=frameIndex,pose=held(actor.frames,start);
  if(playing || !seatTypes.has(prop?.kind) || !actorOnStage(actor,start))return;
  const key=attachmentAt(prop,start);
  if(key?.hand!=='stage' || (rising?pose.seatedOn!==prop.id:pose.seatedOn))return;
  if(!rising && prop.kind!=='bench' && project.figures.some(f=>f!==actor && held(f.frames,start).seatedOn===prop.id && actorOnStage(f,start)))
    return setStatus('This seat is occupied. Choose another seat.');
  let plan;
  if(prop.kind==='bench'){
    const places=[-102,102].map(x=>key.x+x*key.size).sort((a,b)=>Math.abs(a-pose.hipX)-Math.abs(b-pose.hipX));
    for(const x of rising?[pose.hipX]:places){
      const candidate=benchPlan(pose,actor.look,prop.id,x,key.y,key.y+138*key.size-14,project.fps,rising);
      if(!candidate)continue;
      const taken=!rising && project.figures.some(f=>f!==actor && candidate.poses.some((_,i)=>{
        const at=start+i,p=poseAt(f,at);
        return actorOnStage(f,at) && p.seatedOn===prop.id && Math.abs(p.hipX-x)<130;
      }));
      if(!taken){plan=candidate;break;}
    }
    if(plan)for(const hand of ['left','right']){
      const heldProp=project.props.some(p=>{
        const a=attachmentAt(p,start);return a?.actor===actor.id && a.hand===hand;
      });
      if(heldProp)for(const p of plan.poses)for(const field of ['ua','fa']){
        const k=field+(hand==='left'?'L':'R');p[k]=pose[k];
      }
    }
    if(!plan && benchPlan(pose,actor.look,prop.id,places[0],key.y,key.y+138*key.size-14,project.fps,rising))
      return setStatus('Both bench seats are occupied. Choose another seat.');
  }else plan=seatingMotion(actor,prop,key,rising);
  if(!plan)return setStatus('Adjust the seat height or scale to fit this character.');
  const end=start+plan.poses.length-1;
  const during=k=>k.frame>start && k.frame<=end;
  if(prop.keys.some(during))return setStatus('The seat moves during this action. Choose a clear interval.');
  if(actor.clips?.some(c=>c.start<=end && c.end>=start) ||
     actor.visibility?.some(k=>during(k)&&!k.visible) ||
     project.props.some(p=>p.keys.some(k=>during(k)&&k.hand!=='stage'&&k.actor===actor.id)))
    return setStatus('Another action, pickup or exit overlaps. Choose a clear interval.');
  pushUndo();
  const old=held(actor.frames,end),last=plan.poses.at(-1);
  const fields=['hipX','hipY',...motionFields];
  // Continue a held pose through duplicate frames. Leave later authored poses intact.
  let until=end+1;
  while(until<actor.frames.length && fields.every(f=>actor.frames[until][f]===old[f]))until++;
  while(actor.frames.length<=end)actor.frames.push({...actor.frames.at(-1),caption:'',key:false});
  plan.poses.forEach((p,i)=>Object.assign(actor.frames[start+i],p));
  for(let i=end+1;i<until;i++)for(const f of [...fields,'seatedOn','seatDirection','benchDepth','benchThigh'])if(f in last)actor.frames[i][f]=last[f];
  gotoFrame(end);
  setStatus(rising?'Standing on frame '+(end+1):'At seat on frame '+(start+plan.arrival+1)+' · seated on frame '+(end+1));
}
$('sitDown').onclick=()=>changeSeat(false);
$('standUp').onclick=()=>changeSeat(true);
