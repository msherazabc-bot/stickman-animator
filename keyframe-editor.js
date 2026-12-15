'use strict';

(()=>{
  const dialog=$('poseWorkshop'),strip=$('poseStrip'),map=$('poseMap'),band=$('poseBand');
  let range,drag,copied;
  const tell=s=>$('poseStatus').textContent=s;
  function select(start,end=start){
    range=boundedRange(start,end);
    const n=sceneLength(),length=range.end-range.start+1;
    $('poseFirst').value=range.start+1;$('poseLast').value=range.end+1;
    $('poseLength').value=length;
    band.style.left=100*range.start/n+'%';band.style.width=100*length/n+'%';
  }
  function refresh(){
    const n=sceneLength(),markers=project.markers||[];
    $('poseOwner').textContent=curFig().name+' · '+n+' frames';
    $('poseFirst').max=$('poseLast').max=n;
    $('posePaste').disabled=!copied;
    $('markerList').replaceChildren(...markers.map(m=>new Option((m.frame+1)+' · '+m.name,m.frame)));
    $('seekMarker').disabled=$('dropMarker').disabled=!markers.length;
    strip.style.width=(100*Number($('poseZoom').value))+'%';
    map.width=Math.min(8192,Math.max(1,strip.clientWidth));
    const c=map.getContext('2d'),dx=map.width/n,step=Math.max(1,Math.ceil(47/dx));
    c.fillStyle='#d6e4f1';c.font='12px system-ui';
    for(let i=0;i<n;i+=step)c.fillText(i+1,i*dx+2,15);
    c.fillStyle='#64e1d5';
    curFig().frames.forEach((p,i)=>{
      if(!p.key)return;
      const x=(i+.5)*dx,w=Math.max(1,Math.min(6,dx*.45));
      c.beginPath();c.moveTo(x,31);c.lineTo(x+w,39);c.lineTo(x,47);c.lineTo(x-w,39);c.fill();
    });
    c.fillStyle='#ffb658';
    for(const marker of markers)c.fillRect((marker.frame+.5)*dx,58,3,16);
    select(range.start,range.end);
  }
  $('poseEditor').onclick=()=>{
    if(recordingWebm)return;
    if(playing)stop();
    copied=null;drag=null;range=savedRange()||{start:frameIndex,end:frameIndex};
    $('poseAt').value=range.end+2;$('poseCurve').value='linear';tell('');
    dialog.showModal();refresh();
  };
  $('poseDone').onclick=()=>dialog.close();
  $('poseZoom').onchange=refresh;
  for(const id of ['poseFirst','poseLast'])$(id).onchange=()=>select(+$('poseFirst').value-1,+$('poseLast').value-1);
  function change(action,value){
    if(!Number.isInteger(value)||value<1||value>86400)return tell('Use a frame number from 1 to 86400.');
    try{
      const source=action==='copy'?copied:range;
      if(action==='retime' && value===1 && source.end>source.start)throw Error('Use at least two frames.');
      editActorRange(curFig(),source,action,value,$('poseCurve').value);
      range=savedRange();copied=null;refresh();tell('Updated frames '+(range.start+1)+'–'+(range.end+1)+'.');
    }catch(e){tell(e.message);}
  }
  $('poseCopy').onclick=()=>{
    copied={...range};$('posePaste').disabled=false;
    tell('Range ready. Choose Insert at and paste before another range edit.');
  };
  $('posePaste').onclick=()=>change('copy',+$('poseAt').value);
  $('poseMove').onclick=()=>change('move',+$('poseAt').value);
  $('poseRetime').onclick=()=>change('retime',+$('poseLength').value);
  function frame(e){
    const rect=strip.getBoundingClientRect();
    return Math.min(sceneLength()-1,Math.max(0,Math.floor((e.clientX-rect.left)*sceneLength()/rect.width)));
  }
  strip.onpointerdown=e=>{
    if(e.button!==0)return;
    const at=frame(e);
    if(e.shiftKey)return select(range.start,at);
    drag={range,at,mode:e.target===band?'move':e.target===band.firstElementChild?'retime':'select'};
    if(drag.mode==='select')select(at);
    if(e.isTrusted)strip.setPointerCapture(e.pointerId);
  };
  strip.onpointermove=e=>{
    if(!drag)return;
    const {start,end}=drag.range,at=frame(e);
    if(drag.mode==='select')select(drag.at,at);
    else if(drag.mode==='retime')select(start,Math.max(start,at));
    else{
      const delta=Math.max(-start,Math.min(sceneLength()-1-end,at-drag.at));
      select(start+delta,end+delta);
    }
  };
  strip.onpointercancel=()=>{if(drag)select(drag.range.start,drag.range.end);drag=null;};
  strip.onpointerup=e=>{
    if(!drag)return;
    strip.onpointermove(e);
    const {mode,range:prior}=drag;drag=null;
    if(mode==='select'||(prior.start===range.start&&prior.end===range.end))return;
    const next=range;select(prior.start,prior.end);
    change(mode,mode==='move'?next.start+1:next.end-next.start+1);
  };
  function setMarker(frame,name){
    const list=(project.markers||[]).filter(m=>m.frame!==frame);
    if(name)list.push({frame,name});
    pushUndo(true);project.markers=list.sort((a,b)=>a.frame-b.frame);
    renderAll();refresh();$('markerName').value='';tell(name?'Marker saved.':'Marker removed.');
  }
  $('placeMarker').onclick=()=>{
    const name=$('markerName').value.trim();
    if(name)setMarker(range.start,name);else tell('Enter a marker name.');
  };
  $('seekMarker').onclick=()=>{select(+$('markerList').value);gotoFrame(range.start);};
  $('dropMarker').onclick=()=>setMarker(+$('markerList').value,null);
})();
