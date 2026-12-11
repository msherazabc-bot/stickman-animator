'use strict';

const filmStrip=$('sequenceTimeline');
const filmStills=new Map();
let sceneDrag=null;

function filmTime(seconds){
  const ms=Math.round(seconds*1000);
  const minutes=Math.floor(ms/60000);
  const fraction=String(ms%1000).padStart(3,'0').replace(/0+$/,'');
  return minutes+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+(fraction?'.'+fraction:'');
}

// Use the saved scene, including its own art and camera, independently of the
// open editor. Decoding audio is only necessary for old copies without timing.
async function paintFilmStill(entry,canvas){
  let part;
  if(!Number.isFinite(entry.seconds)){
    part=await prepareSequenceScene(entry);
  }else{
    const scene=upgrade(entry.demo?await sequenceDemos[entry.demo].build(entry.cupHeight):entry.scene);
    const [width,height]=PRESETS[scene.stage];
    const background=scene.bgImage?new Image():null;
    if(background)background.src=scene.bgImage;
    const images=(scene.props||[]).filter(p=>p.kind==='png').map(p=>loadPropImage(p,false));
    if(background)images.push(background);
    await Promise.all([prepareCostumes(scene),...images.map(image=>image.decode())]);
    part={scene,width,height,background,layers:{bg:true,fig:true,fg:true},count:Math.round(entry.seconds*scene.fps)};
  }
  const {scene,width,height,count}=part;
  const middle=Math.max(0,Math.floor((count-1)/2));
  const shot=shotAt(middle,scene);
  const index=shot && Number.isInteger(shot.poster) && shot.poster<count &&
    shotAt(shot.poster,scene)===shot ? shot.poster : middle;
  const scale=200/Math.max(width,height);
  canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
  drawFilmPart(canvas.getContext('2d'),canvas.width,canvas.height,part,index);
  return count/scene.fps;
}

function filmStill(entry){
  let still=filmStills.get(entry.id);
  if(still && still.revision===entry.editRevision)return still.canvas;
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  still={canvas,revision:entry.editRevision,seconds:entry.seconds};
  filmStills.set(entry.id,still);
  paintFilmStill(entry,canvas).then(seconds=>{
    if(!Number.isFinite(still.seconds) && filmStills.get(entry.id)===still){
      still.seconds=seconds;updateFilmTimes();
    }
  }).catch(()=>{
    canvas.title='Preview unavailable';
    const c=canvas.getContext('2d');
    c.fillStyle='#bfc6d0';c.font='36px system-ui';c.textAlign='center';
    c.fillText('…',canvas.width/2,canvas.height/2);
  });
  return canvas;
}

function updateFilmTimes(){
  let start=0;
  const times=filmStrip.querySelectorAll('.scene-time');
  sequenceState.entries.forEach((entry,i)=>{
    const duration=entry.seconds??filmStills.get(entry.id)?.seconds;
    if(times[i])times[i].textContent=[Number.isFinite(start)?filmTime(start):'',Number.isFinite(duration)?sequenceSeconds(duration):'']
      .filter(Boolean).join('  ·  ');
    start+=duration;
  });
  const count=sequenceState.entries.length;
  const total=Number.isFinite(start)?' · '+sequenceSeconds(start):'';
  $('sequenceStatus').textContent=count?count+(count===1?' scene':' scenes')+total:'Add a scene to start.';
}

function selectFilmTile(id){
  if(sequenceBusy || sequenceRun || sceneDrag)return;
  $('sequenceOrder').value=id;
  refreshSequenceButtons();
  revealFilmTile();
}
function revealFilmTile(){
  const selected=filmStrip.querySelector('[aria-pressed="true"]');
  if(!selected)return;
  const box=filmStrip.getBoundingClientRect(),tile=selected.getBoundingClientRect();
  if(tile.top<box.top)filmStrip.scrollTop+=tile.top-box.top;
  else if(tile.bottom>box.bottom)filmStrip.scrollTop+=tile.bottom-box.bottom;
}

function refreshFilmTiles(busy){
  for(const tile of filmStrip.querySelectorAll('.scene-tile')){
    tile.disabled=busy;
    tile.setAttribute('aria-pressed',String(tile.dataset.id===$('sequenceOrder').value));
  }
  for(const field of filmStrip.querySelectorAll('select'))field.disabled=busy;
}

function displayFilmStrip(entries){
  cancelSceneDrag();
  const ids=new Set(entries.map(e=>e.id));
  for(const id of filmStills.keys())if(!ids.has(id))filmStills.delete(id);
  $('sequenceOrder').hidden=entries.length<=3;
  if(!$('sequencePanel').open)return;
  const content=document.createDocumentFragment();
  entries.forEach((entry,index)=>{
    if(index){
      const join=$('sequenceJoin').content.firstElementChild.cloneNode(true);
      const field=join.querySelector('select');
      field.value=entry.transition||'cut';
      field.setAttribute('aria-label','Transition in to '+entry.name);
      field.onchange=async()=>{
        const value=field.value;
        $('sequenceOrder').value=entry.id;
        await editSequence('transition',value);
        field.value=entry.transition||'cut';
        if(!field.isConnected)filmStrip.querySelectorAll('select')[index-1]?.focus({preventScroll:true});
      };
      content.append(join);
    }
    const tile=document.createElement('button');
    tile.type='button';tile.className='scene-tile';tile.dataset.id=entry.id;
    tile.title=entry.name+' · Drag to reorder';
    const grip=document.createElement('span');
    grip.className='scene-grip';grip.setAttribute('aria-hidden','true');
    const copy=document.createElement('span'),name=document.createElement('span'),time=document.createElement('span');
    copy.className='scene-copy';name.className='scene-name';name.textContent=entry.name;
    time.className='scene-time';copy.append(name,time);
    tile.append(grip,filmStill(entry),copy);
    tile.onclick=()=>selectFilmTile(entry.id);
    content.append(tile);
  });
  filmStrip.replaceChildren(content);
}

function cancelSceneDrag(){
  if(!sceneDrag)return;
  cancelAnimationFrame(sceneDrag.scroll);
  sceneDrag.tile.classList.remove('dragging');
  sceneDrag.target?.classList.remove('drop-before','drop-after');
  sceneDrag=null;
}

function markSceneDrop(){
  const drag=sceneDrag;
  const box=filmStrip.getBoundingClientRect();
  const y=Math.max(box.top,Math.min(box.bottom,drag.y));
  const tiles=filmStrip.querySelectorAll('.scene-tile');
  let target=drag.tile;
  const origin=drag.tile.getBoundingClientRect().top;
  for(const tile of tiles){
    if(tile===drag.tile)continue;
    const rect=tile.getBoundingClientRect();
    if(rect.top<origin && y<=rect.bottom-rect.height*.25){target=tile;break;}
    if(rect.top>origin && y>=rect.top+rect.height*.25)target=tile;
  }
  drag.target?.classList.remove('drop-before','drop-after');
  drag.target=target;
  if(target!==drag.tile)target.classList.add(target.getBoundingClientRect().top<origin?'drop-before':'drop-after');
  const speed=y<box.top+24?-8:y>box.bottom-24?8:0;
  cancelAnimationFrame(drag.scroll);
  if(speed)drag.scroll=requestAnimationFrame(()=>{
    const prev=filmStrip.scrollTop;
    filmStrip.scrollTop+=speed;
    if(prev!==filmStrip.scrollTop)markSceneDrop();
  });
}
filmStrip.onpointerdown=e=>{
  const tile=e.target.closest('.scene-tile');
  if(!tile || tile.disabled || e.button!==0 || sceneDrag || !e.isPrimary)return;
  if(e.pointerType==='touch' && !e.target.closest('.scene-grip,canvas'))return;
  tile.setPointerCapture(e.pointerId);
  sceneDrag={tile,pointer:e.pointerId,startY:e.clientY};
};
filmStrip.onpointermove=e=>{
  if(sceneDrag?.pointer!==e.pointerId)return;
  if(!sceneDrag.target && Math.abs(e.clientY-sceneDrag.startY)<5)return;
  sceneDrag.tile.classList.add('dragging');
  sceneDrag.y=e.clientY;markSceneDrop();
};
filmStrip.onpointerup=async e=>{
  if(sceneDrag?.pointer!==e.pointerId)return;
  const {tile,target}=sceneDrag;
  cancelSceneDrag();
  if(!target || target===tile)return;
  $('sequenceOrder').value=tile.dataset.id;
  await editSequence('move',target.dataset.id);
};
filmStrip.onpointercancel=filmStrip.onlostpointercapture=cancelSceneDrag;
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && sceneDrag){e.preventDefault();cancelSceneDrag();}
});
