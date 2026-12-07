'use strict';

const timelineViewport=$('timelineViewport'),frameRuler=$('frameRuler');
let rulerSignature='';
function renderFrameRuler(){
  const frames=sceneLength(),width=frameRuler.clientWidth,signature=frames+'/'+width;
  if(signature===rulerSignature || !width)return;
  rulerSignature=signature;
  // Aim for one label per 60 pixels, with frame intervals easy to read.
  const minStep=Math.max(1,60*frames/width), unit=10**Math.floor(Math.log10(minStep));
  const step=unit*[1,2,5,10].find(n=>n*unit>=minStep);
  const labels=document.createDocumentFragment();
  for(let frame=0;frame<frames;frame+=step){
    const tick=document.createElement('span');
    tick.className='frame-tick';tick.textContent=frame+1;
    tick.style.left=(100*frame/frames)+'%';labels.append(tick);
  }
  frameRuler.replaceChildren(labels);
}
function centerTimeline(){
  const box=timelineViewport.getBoundingClientRect(),lane=frameRuler.getBoundingClientRect();
  const labelWidth=lane.left-box.left+timelineViewport.scrollLeft;
  const visibleWidth=timelineViewport.clientWidth-labelWidth;
  timelineViewport.scrollLeft=(frameIndex+.5)*lane.width/sceneLength()-visibleWidth/2;
}
function changeTimelineZoom(){
  const zoom=+$('timelineZoom').value;
  // Only the time axis scales. Track labels keep their original width.
  $('timelineContent').style.width='calc('+zoom*100+'% - '+(zoom-1)*90+'px)';
  renderFrameRuler();centerTimeline();
}
$('timelineZoom').onchange=changeTimelineZoom;
$('centerTimeline').onclick=centerTimeline;
function seekFromLane(e){
  if(playing)stop();
  const r=e.currentTarget.getBoundingClientRect();
  seekFrame(Math.floor((e.clientX-r.left)*sceneLength()/r.width));
}
frameRuler.onclick=seekFromLane;
$('waveform').onclick=seekFromLane;
// Wait for studio.js to define sceneLength before the initial resize callback.
document.addEventListener('DOMContentLoaded',()=>{
  new ResizeObserver(renderFrameRuler).observe(frameRuler);
},{once:true});
