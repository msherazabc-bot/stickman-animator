'use strict';

// Keep a bounded set of tiny canvases. Recheck a frame's resolved visual state
// after edits, including frames on a previously visited page.
const thumbnailCache=new Map();
const thumbnailCacheLimit=128;
const imageIds=new WeakMap();
let nextImageId=1, thumbnailProject, thumbnailRevision=0;
function imageStamp(image){
  if(!image)return null;
  if(!imageIds.has(image))imageIds.set(image,nextImageId++);
  return [imageIds.get(image),image.naturalWidth,image.naturalHeight];
}
function thumbnailLook(look){
  if(!look?.costume)return look;
  const {data,...fit}=look.costume;
  return {...look,costume:{...fit,stamp:imageStamp(costumeImage(look.costume))}};
}
function thumbnailSignature(frame){
  const actors=layers.fig?project.figures.map(f=>actorOnStage(f,frame)?
    [speakingPose(f,frame),visibleFace(f,frame),f.color,thumbnailLook(f.look)]:null):null;
  const props=layers.fig?(project.props||[]).map(prop=>{
    const key=attachmentAt(prop,frame);
    if(!key)return null;
    const owner=key.hand!=='stage' && project.figures.find(f=>f.id===key.actor);
    if(owner&&!actorOnStage(owner,frame))return null;
    return [prop.kind,key,propTransform(key,frame),prop.kind==='png'?imageStamp(loadPropImage(prop)):null];
  }):null;
  return JSON.stringify([stageW,stageH,project.sceneStyle,cameraAt(frame),layers.bg,layers.fig,layers.fg,
    layers.bg&&[project.scenery,project.bgColor,project.bgBlur,imageStamp(bgImgEl)],actors,props,
    layers.fg&&titlesAt(frame),layers.fg&&frameCaption(frame),layers.fg&&project.showDialogueSubs&&subtitleLines(frame)]);
}
function thumbnailFor(frame){
  let entry=thumbnailCache.get(frame);
  if(!entry){
    const button=document.createElement('button'),canvas=document.createElement('canvas');
    const label=document.createElement('span');label.textContent=frame+1;
    button.setAttribute('aria-label','Frame '+(frame+1));
    button.className='frameThumb';button.append(canvas,label);
    button.onclick=()=>seekFrame(frame);
    entry={button,canvas};
  }
  if(entry.revision!==thumbnailRevision){
    const signature=thumbnailSignature(frame);
    if(entry.signature!==signature){
      const canvas=entry.canvas;
      canvas.height=48;canvas.width=Math.round(48*stageW/stageH);
      drawScene(canvas.getContext('2d'),canvas.width,48,frame,{noOnion:true});
      entry.signature=signature;
    }
    entry.revision=thumbnailRevision;
  }
  thumbnailCache.delete(frame);thumbnailCache.set(frame,entry);
  if(thumbnailCache.size>thumbnailCacheLimit)thumbnailCache.delete(thumbnailCache.keys().next().value);
  entry.button.classList.toggle('current',frame===frameIndex);
  if(frame===frameIndex)entry.button.setAttribute('aria-current','true');
  else entry.button.removeAttribute('aria-current');
  return entry.button;
}
function refreshThumbnails(navigating){
  if(thumbnailProject!==project){thumbnailProject=project;thumbnailCache.clear();}
  if(!navigating)thumbnailRevision++;
  const strip=$('timeline'),start=Math.floor(frameIndex/8)*8,end=Math.min(start+8,sceneLength());
  const buttons=[];
  for(let frame=start;frame<end;frame++)buttons.push(thumbnailFor(frame));
  if(buttons.length!==strip.childElementCount || buttons[0]!==strip.firstElementChild)strip.replaceChildren(...buttons);
}
