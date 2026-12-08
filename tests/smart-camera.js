'use strict';
(async()=>{
  const checks=[],check=(ok,label)=>{if(!ok)throw Error(label+' / '+$('status').textContent);checks.push(label);};
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const change=(id,value)=>{$(id).value=value;$(id).dispatchEvent(new Event(id==='camX'?'input':'change'));};
  const views=()=>Array.from({length:sceneLength()},(_,i)=>cameraAt(i));
  try{
    await $('benchDemo').onclick();stop();$('smartFrame').closest('details').open=true;
    const original=snapshot(),all=views();
    check(all.length===672 && project.shots.length===7 && project.shots.every(s=>s.smart?.length),'Seven smart shots');
    let speed=0,zoomStep=0;
    for(let i=0;i<672;i++){
      const {camX:x,camY:y,camZoom:z}=all[i],w=270/z,h=480/z;
      if(!(z>=.999999 && Math.abs(x)+w<=270.001 && Math.abs(y)+h<=480.001))throw Error('Set edge '+i);
      const cast=stageCast(project,i);
      for(const {box} of cast){
        if(Math.max(0,box.l)<270+x-w-.001||Math.min(540,box.r)>270+x+w+.001||
           Math.max(0,box.t)<480+y-h-.001||Math.min(960,box.b)>480+y+h+.001)
          throw Error('Actor clipped '+i);
        if(frameCaption(i)?.text && 480+(box.b-480-y)*z>796.81)throw Error('Subtitle overlap '+i);
      }
      if(i && shotAt(i)===shotAt(i-1)){
        speed=Math.max(speed,Math.hypot(x-all[i-1].camX,y-all[i-1].camY));
        zoomStep=Math.max(zoomStep,Math.abs(z-all[i-1].camZoom));
      }
    }
    check(speed<7 && zoomStep<.025,'No jump on entry or exit, max pan '+speed.toFixed(2));
    check(true,'Full on-stage silhouettes, captions and set edges checked for 672 frames');
    check(all[252].camX<-10 && all[301].camX>10 && all[360].camX<-10 && all[413].camX>10,'Camera eases to all four speakers');
    for(const shot of project.shots){
      seekFrame(shot.start);$('checkSpacing').click();
      check($('status').textContent.includes('Spacing clear') && $('fixSpacing').hidden,shot.name+' clear');
    }
    check(original===snapshot(),'Checking all shots preserves poses and handshake');
    seekFrame(240);document.querySelector('[data-camera-preset="wide"]').click();
    check($('smartFrame').textContent==='Smart frame' && cameraAt(240).camZoom===1,'Wide resets the Salam shot');
    $('smartFrame').click();
    check($('smartFrame').textContent==='Reframe shot' && same(views(),all),'Guide restores the group view after Wide');
    seekFrame(251);$('smartFrame').click();
    check(same(views(),all),'Reframe reproducible from mid-shot');
    change('camX',10);check(Math.abs(cameraAt(251).camX-10)<.01,'Manual pan still works');
    $('smartFrame').click();check(same(views(),all),'Smart frame replaces manual pan');
    $('splitShot').click();check(same(views(),all),'Split preserves every camera sample');
    $('undoBtn').click();
    await openProject(JSON.parse(original));check(same(views(),all),'Project round trip');
    change('figureSel',1);seekFrame(240);
    const osaka=curFig();
    for(let i=270;i<283;i++)osaka.frames[i].hipX-=108;
    const crowded=snapshot();
    $('checkSpacing').click();
    check(frameIndex===270 && !$('fixSpacing').hidden && $('fixSpacing').textContent==='Space Osaka','Find first crowded frame and offer Osaka’s spare place');
    $('fixSpacing').click();
    check(same(project.figures,JSON.parse(original).figures) && same(views(),all),'Restore bench position and recompute camera without changing other shots');
    $('undoBtn').click();check(snapshot()===crowded,'Undo restores crowded poses and camera in one step');
    $('redoBtn').click();check(same(views(),all),'Redo restores corrected view');
    await openProject(JSON.parse(original));seekFrame(480);
    project.figures[1].frames[511].hipX=project.figures[0].frames[511].hipX;
    const protectedScene=snapshot();$('checkSpacing').click();
    check($('fixSpacing').hidden && frameIndex===511 && snapshot()===protectedScene,'Protect later handshake in same shot');
    await $('newBtn').onclick();$('addFigureBtn').click();$('checkSpacing').click();
    check(!$('fixSpacing').hidden,'Offer space for coincident standing figures');$('fixSpacing').click();
    check(!firstCrowd(project,shotRange(project,0,sceneLength())),'Standing pair separated');
    $('smartFrame').click();check(shotAt(0)?.smart?.length===1,'Create smart camera without a shot track');
    for(const f of project.figures)f.visibility=[{frame:0,visible:false}];
    const empty=snapshot();$('smartFrame').click();
    check(empty===snapshot() && $('status').textContent.includes('No visible'),'Empty shot stays unchanged');
    const plain=JSON.parse(original);
    for(const stage of ['16:9','1:1']){
      const [w,h]=PRESETS[stage];
      const actor={...plain.figures[0],frames:[{...standingPose(),hipX:w*.4,hipY:h*.55}],face:[],dialogue:[]};
      await openProject({name:stage,stage,figures:[actor],fps:24});
      $('smartFrame').click();
      const v=cameraAt(0),box=stageCast(project,0)[0].box;
      check(box.l>=w/2+v.camX-w/(2*v.camZoom)-.01 && box.r<=w/2+v.camX+w/(2*v.camZoom)+.01 &&
        Math.abs(v.camY)+h/(2*v.camZoom)<=h/2+.01,'Fit '+stage);
    }
    await $('sampleBtn').onclick();stop();seekFrame(0);
    const before=JSON.stringify(project.figures);
    $('smartFrame').click();
    check(JSON.stringify(project.figures)===before && shotAt(0).smart,'Recorded dialogue stays editable');
    await openProject(JSON.parse(original));
    const film=await sequenceFilm([{scene:JSON.parse(original)}],new AbortController().signal,()=>{});
    const tile=document.createElement('canvas');tile.width=270;tile.height=480;
    for(const i of [0,72,108,231,252,301,361,405,453,547,620,671]){
      const sample=film.frameAt(i/project.fps);
      film.draw(tile.getContext('2d'),270,480,sample);
      if(tile.toDataURL()!==exportCanvas(270,480,film.time(sample)*project.fps).toDataURL())throw Error('Sequence mismatch '+i);
    }
    check(true,'Sequence matches the scene export at twelve frames across seven shots');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  }catch(e){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:e.stack})});}
})();