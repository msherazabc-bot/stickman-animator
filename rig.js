'use strict';

// Constraints are evaluated after action overlays and again at subframes.
// Keep the source pose intact so releasing a lock restores authored motion.
const lockTips=['haL','haR','ftL','ftR'];
function constrainPose(actor,source) {
  const settings=actor.constraints;
  if (!settings || source.onBicycle || source.climbing || actor.look?.species==='lion') return source;
  const pose={...source}, rig=rigFor(actor.look);
  const joints=computeJoints(source,actor.look);
  for (const tip of lockTips) {
    const leg=tip.startsWith('ft'), side=tip.at(-1);
    const upper=(leg?'th':'ua')+side, lower=(leg?'sh':'fa')+side;
    const limit=leg?145:150;
    const target=settings[tip];
    if (Number.isFinite(target?.x) && Number.isFinite(target?.y)) {
      const root=leg ? legRoot(pose,side) : joints['sh'+side];
      const first=leg ? pose.benchThigh||rig.thigh : rig.upperArm;
      const second=leg ? rig.shin : rig.forearm;
      const dx=target.x-root.x, dy=target.y-root.y;
      const distance=Math.hypot(dx,dy);
      const minimum=settings.limits ?
        Math.sqrt(first*first+second*second+2*first*second*Math.cos(limit*DEG)) : Math.abs(first-second);
      const reach=Math.min(first+second,Math.max(minimum,distance));
      const angle=distance ? Math.atan2(dx,dy) : pose[upper]*DEG;
      const solution=solveIK(root.x,root.y,first,second,root.x+reach*Math.sin(angle),
        root.y+reach*Math.cos(angle),target.bend===-1?-1:1,true);
      pose[upper]=solution.a1;
      pose[lower]=solution.a2;
    } else if (settings.limits) {
      const bend=(((pose[lower]-pose[upper])%360+540)%360)-180;
      if (Math.abs(bend)>limit) pose[lower]=pose[upper]+Math.sign(bend)*limit;
    }
  }
  return pose;
}

function refreshRigControls() {
  const actor=curFig(), settings=actor.constraints;
  const pose=curPose();
  const special=pose.onBicycle || pose.climbing || actor.look?.species==='lion';
  $('rigActor').textContent=actor.name+(special?' · Special pose uses its own rig':' · Entire track');
  $('limitJoints').checked=!!settings?.limits;
  $('limitJoints').disabled=playing || !!special;
  const joints=settings && computeJoints(pose,actor.look);
  let unreachable=false;
  for (const tip of lockTips) {
    const target=settings?.[tip],input=$('lock'+tip);
    input.checked=!!target;
    input.disabled=playing || !!special;
    if (target && Math.hypot(joints[tip].x-target.x,joints[tip].y-target.y)>0.01) unreachable=true;
  }
  $('lockHint').textContent=unreachable?'A target is outside reach. Move the actor closer or release the lock.':
    'Locks hold the current stage position across the actor’s track, within reach.';
}

function changeConstraint(field,enabled) {
  const actor=curFig(), settings={...actor.constraints};
  if (!enabled) delete settings[field];
  else if (field==='limits') settings.limits=true;
  else {
    const pose=curPose(), joints=computeJoints(pose,actor.look);
    const side=field.at(-1),leg=field.startsWith('ft');
    const upper=pose[(leg?'th':'ua')+side], lower=pose[(leg?'sh':'fa')+side];
    const bend=Math.sign(Math.sin((upper-lower)*DEG)) || (side==='L'?-1:1);
    settings[field]={...joints[field],bend};
  }
  pushUndo(true);
  if (Object.keys(settings).length) actor.constraints=settings;
  else delete actor.constraints;
  renderAll();
}
for (const tip of lockTips) {
  document.getElementById('lock'+tip).onchange=e=>changeConstraint(tip,e.target.checked);
}
document.getElementById('limitJoints').onchange=e=>changeConstraint('limits',e.target.checked);
