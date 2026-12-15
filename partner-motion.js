'use strict';

function requireFreeMotion(scene,person,start,end,hands){
  if(person.look?.species==='lion'||person.clips?.some(c=>c.start<=end&&c.end>=start))
    throw Error('Choose a human actor and a gap between actions.');
  for(const hand of hands){
    const holds=k=>k?.actor===person.id&&k.hand===hand;
    if(person.constraints?.[hand==='left'?'haL':'haR']||scene.props?.some(p=>
      holds(attachmentAt(p,start))||p.keys.some(k=>k.frame>start&&k.frame<=end&&holds(k))))
      throw Error(person.name+' needs a free '+hand+' hand.');
  }
  for(let i=start;i<=end;i++){
    const p=held(person.frames,i);
    if(!actorOnStage(person,i)||p.seatedOn||p.onBicycle||p.climbing||shotAt(i,scene)?.cutaway)
      throw Error('Both feet must be on stage in a standing pose.');
  }
}
function poseTrackThrough(person,end){
  const frames=person.frames.slice();
  while(frames.length<=end)frames.push({...frames.at(-1),caption:'',key:false});
  return frames;
}
function planHug(scene,actor,partner,start){
  const people=[actor,partner].sort((a,b)=>poseAt(a,start).hipX-poseAt(b,start).hipX);
  const rest=people.map(a=>poseAt(a,start));
  const center=(rest[0].hipX+rest[1].hipX)/2,gap=people.reduce((n,a)=>n+portraitRadius(a.look),10);
  const travel=people.map((a,i)=>{
    if(a.constraints?.ftL||a.constraints?.ftR)throw Error('Release foot locks before a hug.');
    const p=rest[i],x=center+(i?1:-1)*gap/2;
    if(Math.abs(p.hipX-x)>360)throw Error('Move the actors closer first.');
    return walkingPoses({...p,dynamicWalk:true},a.look,x,p.hipY,scene.fps);
  });
  const approach=Math.max(...travel.map(t=>t.length))-1,reach=Math.max(3,Math.round(scene.fps*.32));
  const touch=start+approach+reach,transfer=touch+Math.max(2,Math.round(scene.fps*.6)),end=transfer+approach+reach;
  people.forEach(a=>requireFreeMotion(scene,a,start,end,['left','right']));
  const tracks=people.map(a=>poseTrackThrough(a,end));
  for(let frame=start;frame<=end;frame++){
    const elapsed=Math.min(frame-start,end-frame),t=Math.min(1,elapsed/approach);
    const blend=easeInOut(Math.max(0,Math.min(1,(elapsed-approach)/reach)));
    const poses=travel.map((path,i)=>({...rest[i],...path[Math.round(t*(path.length-1))]}));
    const joints=poses.map((p,i)=>computeJoints(p,people[i].look));
    if(Math.hypot(joints[0].headC.x-joints[1].headC.x,joints[0].headC.y-joints[1].headC.y)<gap-10)
      throw Error('Separate the heads or straighten the actors before hugging.');
    for(const [i,person] of people.entries()){
      const p=poses[i],other=joints[1-i],original=tracks[i][frame];
      for(const bystander of scene.figures){
        if(people.includes(bystander)||!actorOnStage(bystander,frame))continue;
        const b=poseAt(bystander,frame);
        if(Math.abs(p.hipX-b.hipX)<70&&Math.abs(p.hipY-b.hipY)<170)
          throw Error('Move '+bystander.name+' out of the approach path.');
      }
      if(blend)for(const hand of ['left','right']){
        const high=(hand==='left')===!!i;
        const target={x:other.chest.x+(i?-1:1)*10,y:other.chest.y+(high?34:85)};
        const solution=matchedArm(p,person.look,hand,target);
        if(!solution)throw Error('Match the actors’ height or arm reach for this hug.');
        for(const key in solution)p[key]+=(((solution[key]-p[key])%360+540)%360-180)*blend;
      }
      const base=trackBase(person,frame);
      const pose={...original,hipX:p.hipX-base.hipX+original.hipX,hipY:p.hipY-base.hipY+original.hipY,
        twist:p.twist||0,key:p.key||frame===touch||frame===transfer};
      for(const key of motionFields)pose[key]=p[key];
      tracks[i][frame]=pose;
    }
  }
  return ()=>{
    people.forEach((person,i)=>{
      person.frames=tracks[i];
      if(!person.face?.some(c=>c.frame===touch&&c.expression))
        putFaceCue(person,touch,{expression:expressionPreset('Happy')});
    });
    return {touch,transfer,end};
  };
}

function planDoor(scene,person,door,start){
  const key=door&&attachmentAt(door,start);
  if(!key||door.kind!=='door'||key.hand!=='stage'||doorOpenness(key,start)>0)
    throw Error('Select a closed door in Props.');
  const reach=Math.max(2,Math.round(.4*scene.fps)),touch=start+reach,swingFrames=Math.max(3,Math.round(.7*scene.fps));
  const release=touch+swingFrames,end=release+reach;
  if(door.keys.some(k=>k.frame>start&&k.frame<=end))throw Error('Choose a gap between door keys.');
  const handle=open=>{
    const knob=doorHandle(open);
    return gripOnStage(key,door.mirror?-knob.x:knob.x,knob.y);
  };
  const hand=handle(0).x<poseAt(person,start).hipX?'left':'right';
  requireFreeMotion(scene,person,start,end,[hand]);
  const frames=poseTrackThrough(person,end),swing={...key,frame:touch,swingFrames};
  for(let i=start;i<=end;i++){
    const p=poseAt(person,i),point=handle(doorOpenness(swing,i));
    const arm=matchedArm(p,person.look,hand,point);
    if(!arm)throw Error('Move closer to the door handle.');
    const weight=easeInOut(Math.min(1,(i-start)/reach,(end-i)/reach));
    const next={...frames[i],key:true};
    for(const field in arm)next[field]+=(((arm[field]-p[field])%360+540)%360-180)*weight;
    frames[i]=next;
  }
  return ()=>{
    person.frames=frames;
    door.keys.push(swing,{...key,frame:release,open:1,swingFrames:0});
    door.keys.sort((a,b)=>a.frame-b.frame);
    return end;
  };
}
$('swingDoor').onclick=()=>{
  if(recordingWebm)return;
  if(playing)stop();
  try{
    const apply=planDoor(project,curFig(),currentProp(),frameIndex);
    pushUndo(true);gotoFrame(apply());setStatus('Door opened');
  }catch(e){setStatus(e.message);}
};
