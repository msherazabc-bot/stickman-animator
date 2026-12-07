'use strict';

function jointTrail(actor, joint, frame, radius, length){
  const points=[];
  const shot=shotAt(frame);
  for(const direction of [-1,1]){
    const side=[];
    for(let distance=1;distance<=radius;distance++){
      const index=frame+direction*distance;
      if(index<0||index>=length||shotAt(index)!==shot||!actorOnStage(actor,index))break;
      side.push(computeJoints(poseAt(actor,index),actor.look)[joint]);
    }
    points.push(side);
  }
  return points;
}
function drawMotionPath(c,actor,frame){
  const joint=$('pathJoint').value;
  if(!joint)return;
  const [before,after]=jointTrail(actor,joint,frame,+$('pathSpan').value,sceneLength());
  const current=computeJoints(poseAt(actor,frame),actor.look)[joint];
  const zoom=cameraAt(frame).camZoom;
  c.save();c.lineCap='round';c.lineJoin='round';
  function trail(points,color,dashed){
    if(!points.length)return;
    c.beginPath();c.moveTo(current.x,current.y);
    for(const p of points)c.lineTo(p.x,p.y);
    c.strokeStyle='#fff';c.lineWidth=4.5/zoom;c.stroke();
    c.strokeStyle=color;c.lineWidth=2.5/zoom;
    if(dashed)c.setLineDash([5/zoom,3/zoom]);c.stroke();c.setLineDash([]);
    c.fillStyle=color;
    for(const p of points){
      c.beginPath();c.arc(p.x,p.y,2.4/zoom,0,Math.PI*2);c.fill();
    }
  }
  trail(before,'#a23d14',false);trail(after,'#1f5fb5',true);
  c.beginPath();c.arc(current.x,current.y,9+3/zoom,0,2*Math.PI);
  c.strokeStyle='#fff';c.lineWidth=4/zoom;c.stroke();c.strokeStyle='#222';c.lineWidth=1.5/zoom;c.stroke();
  c.restore();
}
function refreshMotionPath(){
  const enabled=!!$('pathJoint').value;
  $('pathSpan').disabled=!enabled;$('pathLegend').hidden=!enabled;
  renderAll();
}
$('pathJoint').onchange=refreshMotionPath;
$('pathSpan').onchange=refreshMotionPath;
