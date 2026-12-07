'use strict';

(async()=>{
  const checks=[];
  const assert=(ok,message)=>{if(!ok)throw Error(message);};
  const drawFresh=drawScene;
  let paints=0;
  drawScene=function(c,w,h,...args){
    if(h===48)paints++;
    return drawFresh(c,w,h,...args);
  };
  function checkStrip(label){
    const first=Math.floor(frameIndex/8)*8;
    for(const [i,button] of Array.from($('timeline').children).entries()){
      const canvas=button.querySelector('canvas'), fresh=document.createElement('canvas');
      fresh.width=canvas.width;fresh.height=canvas.height;
      drawFresh(fresh.getContext('2d'),fresh.width,fresh.height,first+i,{noOnion:true});
      assert(canvas.toDataURL()===fresh.toDataURL(),label+' at frame '+(first+i+1));
      assert(button.classList.contains('current')===(first+i===frameIndex),'Selection at '+(first+i+1));
    }
    checks.push(label);
  }
  try{
    await openProject(phonePickupDemo());
    gotoFrame(40);
    const button=$('timeline').firstElementChild;
    paints=0;seekFrame(41);button.click();
    assert(paints===0 && frameIndex===40 && button===$('timeline').firstElementChild,'Seek reuse');
    checkStrip('Repeated seeks');
    pushUndo();editablePose().hipX+=60;renderAll();
    assert(paints===1,'Expected one pose repaint, got '+paints);
    checkStrip('Single pose edit');
    const beforeDrag=poseAt(curFig(),frameIndex).hipX;
    drag={joint:'hip'};
    editablePose().hipX=beforeDrag+50;
    renderAll();
    canvas.dispatchEvent(new Event('lostpointercapture'));
    assert(!drag,'Interrupted drag was still active');
    checkStrip('Interrupted drag');
    seekFrame(48);seekFrame(40);project.shots[1].zoom=1.5;
    markUnsaved();seekFrame(48);
    checkStrip('Edited shot on a previously cached page');
    seekFrame(40);checkStrip('Return to edited shot');
    curFig().frames.length=41;renderAll();
    paints=0;editablePose().hipX+=90;renderAll();
    assert(paints===8,'Expected eight held poses to refresh');
    checkStrip('Held pose and attached prop');
    const toggle=document.querySelector('[data-layer="fig"]');toggle.click();
    checkStrip('Actor layer hidden');toggle.click();
    const tile=document.createElement('canvas');tile.width=tile.height=12;
    const brush=tile.getContext('2d');brush.fillStyle='#00aa77';brush.fillRect(0,0,12,12);
    project.bgImage=tile.toDataURL();syncBgImage();renderAll();await bgImgEl.decode();
    await new Promise(resolve=>requestAnimationFrame(resolve));
    checkStrip('Decoded background');
    await openProject(busStopDemo());
    checkStrip('Project replacement');
    project.captions.push({start:0,end:250,text:'Cache test'});renderAll();
    for(let i=0;i<200;i+=8)seekFrame(i);
    assert(thumbnailCache.size<=thumbnailCacheLimit && !thumbnailCache.has(0),'Cache bound');
    seekFrame(0);checkStrip('Eviction and revisit');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  }catch(e){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,error:e.stack,checks})});}
})();
