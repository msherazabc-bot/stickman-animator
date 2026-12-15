'use strict';

const rangeLane=$('rehearsalLane');
let rangeDrag=null;

function boundedRange(start,end){
  const last=sceneLength()-1;
  const bound=f=>Math.max(0,Math.min(last,Math.round(f)));
  return {start:bound(Math.min(start,end)),end:bound(Math.max(start,end))};
}
function savedRange(){
  const r=project.rehearsal;
  return r && Number.isFinite(r.start) && Number.isFinite(r.end) ? boundedRange(r.start,r.end) : null;
}
function showRange(range=savedRange()){
  const length=sceneLength(), band=$('rehearsalBand');
  band.hidden=!range;
  if(range){
    band.style.left=100*range.start/length+'%';
    band.style.width=100*(range.end-range.start+1)/length+'%';
  }
  for(const [id,value] of [['rangeIn',range?.start],['rangeOut',range?.end]]){
    const input=$(id);input.max=length;input.value=value==null?'':value+1;
  }
  $('editRange').disabled=$('exportRange').disabled=!range||recordingWebm;
  $('autoKeys').disabled=!range||range.start===range.end||recordingWebm;
  $('loopRange').disabled=!range;$('clearRange').disabled=!range;
}
function commitRange(range){
  const before=savedRange();
  if(range?.start!==before?.start || range?.end!==before?.end){
    pushUndo();
    if(range)project.rehearsal=range;else delete project.rehearsal;
  }
  showRange();
}
function frameAtPointer(x){
  const r=rangeLane.getBoundingClientRect(),length=sceneLength();
  return Math.max(0,Math.min(length-1,Math.floor((x-r.left)*length/r.width)));
}
function dragRange(x){
  const {mode,base,anchor}=rangeDrag,frame=frameAtPointer(x),last=sceneLength()-1;
  if(mode==='start')return {start:Math.min(frame,base.end),end:base.end};
  if(mode==='end')return {start:base.start,end:Math.max(frame,base.start)};
  if(mode==='move'){
    const span=base.end-base.start;
    const start=Math.min(last-span,Math.max(0,base.start+frame-anchor));
    return {start,end:start+span};
  }
  return boundedRange(anchor,frame);
}
rangeLane.onpointerdown=e=>{
  if(e.button!==0 || rangeDrag)return;
  if(playing)stop();
  const base=savedRange(),anchor=frameAtPointer(e.clientX);
  const mode=base && e.target.closest('#rehearsalBand') ? (e.target.dataset.edge||'move') : 'draw';
  rangeDrag={mode,base,anchor,id:e.pointerId};
  rangeLane.setPointerCapture(e.pointerId);showRange(dragRange(e.clientX));
};
rangeLane.onpointermove=e=>{
  if(rangeDrag?.id===e.pointerId)showRange(dragRange(e.clientX));
};
rangeLane.onpointerup=e=>{
  if(rangeDrag?.id!==e.pointerId)return;
  const result=dragRange(e.clientX);
  rangeDrag=null;commitRange(result);
};
rangeLane.onpointercancel=rangeLane.onlostpointercapture=()=>{
  if(rangeDrag){rangeDrag=null;showRange();}
};
for(const [id,isStart] of [['rangeIn',true],['rangeOut',false]]){
  $(id).onchange=e=>{
    const value=e.target.valueAsNumber;
    if(!Number.isInteger(value)){showRange();return;}
    const range=savedRange()||{start:frameIndex,end:frameIndex},f=value-1;
    const updated=isStart?boundedRange(f,Math.max(f,range.end)):boundedRange(Math.min(f,range.start),f);
    if(playing)stop();
    commitRange(updated);
  };
}
$('loopRange').onclick=()=>{
  const range=savedRange();if(!range)return;
  stop();gotoFrame(range.start);play(range,true);
};
$('clearRange').onclick=()=>{if(playing)stop();commitRange(null);};
