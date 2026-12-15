'use strict';

// A separate output clock never renumbers authored frames or audio cues.
function motionRate(scene){
  return [24,30].includes(scene.motionRate)?scene.motionRate:scene.fps;
}
function outputFrames(seconds,rate){return Math.ceil(seconds*rate-1e-8);}
$('motionRate').onchange=e=>{
  const rate=Number(e.target.value);
  if(playing)stop();
  pushUndo();
  if(rate)project.motionRate=rate;else delete project.motionRate;
  renderAll();
  setStatus(rate?'Smooth motion · '+rate+' fps · timing unchanged':'Timeline motion restored');
};

const blendNumber=(a,b,t)=>a+(b-a)*t;
const jointAngles=new Set(['torsoA','headA','uaL','uaR','faL','faR','thL','thR','shL','shR','wristL','wristR','twist']);
function tweenPose(a,b,t,look){
  const p={...a},rig=rigFor(look);
  if(a.onBicycle && b.onBicycle){
    p.bikeWheel=blendNumber(a.bikeWheel,b.bikeWheel,t);
    p.bikeCrank=blendNumber(a.bikeCrank,b.bikeCrank,t);
  }
  for(const key of [...jointAngles,'hipX','hipY','mouth','roundLip','gaze','dip','sipping','benchDepth','rollL','rollR','lionStride','lionLook','lionPace','palmL','palmR','flickL','flickR','fabricSwing']){
    if(!Number.isFinite(a[key])&&!Number.isFinite(b[key]))continue;
    const start=a[key]??0,delta=(b[key]??0)-start;
    p[key]=start+t*(jointAngles.has(key)?((delta%360+540)%360)-180:delta);
  }
  if(a.benchThigh||b.benchThigh)p.benchThigh=blendNumber(a.benchThigh||rig.thigh,b.benchThigh||rig.thigh,t);
  // Angle interpolation alone makes a planted shoe slide, and pulls joined
  // hands apart. Interpolate nearby contacts in stage coordinates, then
  // solve the two bones on the bend closest to the animated elbow or knee.
  const from=computeJoints(a,look),to=computeJoints(b,look),now=computeJoints(p,look);
  for(const side of ['L','R'])for(const leg of [true,false]){
    const tip=(leg?'ft':'ha')+side,u=from[tip],v=to[tip];
    if(Math.hypot(u.x-v.x,u.y-v.y)>(leg?1:22))continue;
    const root=leg?legRoot(p,side):now['sh'+side];
    const l1=leg?p.benchThigh||rig.thigh:rig.upperArm,l2=leg?rig.shin:rig.forearm;
    const mid=now[(leg?'kn':'el')+side];
    const x=blendNumber(u.x,v.x,t),y=blendNumber(u.y,v.y,t);
    const cross=(mid.x-root.x)*(y-root.y)-(mid.y-root.y)*(x-root.x);
    const ik=solveIK(root.x,root.y,l1,l2,x,y,cross<0?-1:1,true);
    const lower=(leg?'sh':'fa')+side,upper=(leg?'th':'ua')+side;
    if(!leg && Number.isFinite(p['wrist'+side]))p['wrist'+side]+=p[lower]-ik.a2;
    p[upper]=ik.a1;p[lower]=ik.a2;
  }
  return p;
}
function blendFields(a,b,t){
  const out={...a};
  for(const k of Object.keys(a))if(Number.isFinite(a[k])&&Number.isFinite(b[k]))out[k]=blendNumber(a[k],b[k],t);
  return out;
}
function tweenFace(a,b,t){
  if(!a||!b)return a;
  const out=blendFields(a,b,t);
  out.flush=blendNumber(a.flush||0,b.flush||0,t);
  out.look=blendFields(a.look,b.look,t);
  if(a.shape||b.shape){
    const neutral=expressionShape(expressionPreset('Neutral'),'Automatic');
    out.shape=blendFields(a.shape||neutral,b.shape||neutral,t);
  }
  if(a.motion||b.motion){
    const rest={lean:0,lift:0,tilt:0};
    out.motion=blendFields(a.motion||rest,b.motion||rest,t);
    out.motion.body=blendNumber(a.motion?.body||0,b.motion?.body||0,t);
  }
  return out;
}
// Keep cuts, entrances, exits and visibility discrete. Caption and prop keys
// are read on the left frame. A held prop follows the very same sampled hand.
function motionSample(scene,position){
  const i=Math.floor(position+1e-8),t=position-i;
  if(t<1e-7||shotAt(i,scene)!==shotAt(i+1,scene))return null;
  const actors=new Map();
  for(const f of scene.figures){
    if(!actorOnStage(f,i)||!actorOnStage(f,i+1))continue;
    const a=speakingPose(f,i,scene.fps),b=speakingPose(f,i+1,scene.fps);
    const pose=constrainPose(f,tweenPose(a,b,t,f.look));
    const face=tweenFace(visibleFace(f,i,scene.fps),visibleFace(f,i+1,scene.fps),t);
    actors.set(f,{pose,face});
  }
  for(const prop of scene.props||[]){
    if(prop.kind!=='bike')continue;
    const key=attachmentAt(prop,i);
    if(!key?.cyclist)continue;
    const rider=scene.figures.find(f=>f.id===key.cyclist),pose=actors.get(rider)?.pose;
    if(pose?.onBicycle)fitBikeContacts(pose,rider.look,key);
  }
  return {actors,position,cam:blendFields(cameraAt(i,scene),cameraAt(i+1,scene),t)};
}

function groundShadow(c,j,p){
  const floor=Math.max(j.ftL.y,j.ftR.y)+13;
  function shade(x,y,w,h,alpha){
    c.save();c.translate(x,y);c.scale(w,h);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,'rgba(56,32,36,'+alpha+')');g.addColorStop(1,'rgba(56,32,36,0)');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  shade(j.hip.x,floor,87,14,.2);
  for(const side of ['L','R']){
    const foot=j['ft'+side],height=floor-13-foot.y;
    const dir=p.benchDepth>.5?(side==='L'?-1:1):facingSign(p)||(side==='L'?-1:1);
    shade(foot.x+dir*9,floor,30+height*.2,5+height*.12,.34/(1+height*.13));
  }
}
