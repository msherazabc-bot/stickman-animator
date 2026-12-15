'use strict';
(async()=>{
  const checks=[],download=downloadBlob;
  const check=(ok,label)=>{
    if(!ok)throw Error(label+' / '+$('labStatus').textContent+' / '+$('status').textContent);
    checks.push(label);
  };
  const click=id=>$(id).click();
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  function input(id,value){
    $(id).value=value;$(id).dispatchEvent(new Event('input',{bubbles:true}));
  }
  async function upload(id,file){
    const dt=new DataTransfer();dt.items.add(file);$(id).files=dt.files;
    await $(id).onchange({target:$(id)});
  }
  function drag(el,type,x,y){
    const r=el.getBoundingClientRect();
    el.dispatchEvent(new PointerEvent(type,{clientX:r.left+x*r.width,clientY:r.top+y*r.height,bubbles:true}));
  }
  function preview(){
    click('labPreview');
    if($('labApply').disabled)throw Error('Preview failed '+$('labStatus').textContent);
    input('labSeek',Math.floor((+$('labSeek').min + +$('labSeek').max)/2));
  }
  async function open(id){await wait(45);click(id);}
  const still=()=>exportCanvas(270,480,frameIndex).toDataURL();
  try{
    await $('newBtn').onclick();editorMode('advanced');
    const old=snapshot(),image=still();
    click('characterDesigner');click('layerMode');
    const views=new Set();
    for(const view of ['Front','Three-quarter','Side']){
      input('wearView',view);views.add($('designCanvas').toDataURL());
    }
    check(views.size===3,'Distinct views');
    input('wearShape','Broad shoulders');input('wearTop','Jacket');input('wearBottom','Skirt');
    input('wearShoes','Boots');input('wearHat','Cap');click('wearChain');click('wearEarrings');
    input('designHair','Long');
    $('artRig').open=true;
    const source=document.createElement('canvas');source.width=120;source.height=160;
    const brush=source.getContext('2d');brush.fillStyle='#18ac78';brush.fillRect(0,0,120,160);
    brush.fillStyle='#d12563';brush.fillRect(20,20,40,130);
    await upload('sheetFile',new File([await new Promise(r=>source.toBlob(r))],'actor.png',{type:'image/png'}));
    const art=$('sheetCanvas');
    check(art.width===120&&!art.hidden,'Artwork loaded');
    input('sheetPart','faR');drag(art,'pointerdown',.17,.13);drag(art,'pointerup',.5,.93);
    check($('sheetStatus').textContent.startsWith('1 of'),'Assigned forearm region');
    click('clearPart');check($('sheetStatus').textContent.startsWith('0 of'),'Cleared crop');
    drag(art,'pointerdown',.17,.13);drag(art,'pointerup',.5,.93);
    check(snapshot()===old,'Character preview is isolated');
    click('applyDesign');
    const dressed=still();
    check(image!==dressed&&curFig().look.wardrobe.regions.faR.length===4,'Applied design and artwork');
    click('undoBtn');check(still()===image,'Design undo');click('redoBtn');
    check(still()===dressed,'Design redo');
    const before=snapshot();costumeCache.clear();await openProject(JSON.parse(before));
    check(still()===dressed,'Project reload restores assigned art');
    click('castSave');await $('castAdd').onclick();
    check(curFig().look.wardrobe.Top==='Jacket','Cast restores layers');
    let file;downloadBlob=(b,n)=>{file=new File([b],n,{type:b.type});};
    click('saveCharacter');const count=project.figures.length;
    await upload('characterFile',file);
    check(project.figures.length===count+1&&curFig().look.wardrobe.sheet&&curFig().frames.length===1,'Template adds new actor');
    await upload('characterFile',new File(['{}'],'invalid.json'));
    check(project.figures.length===count+1,'Reject invalid template');
    const invalid=JSON.parse(await file.text());invalid.look.wardrobe.regions.faR=[0,0,9999,200];
    await upload('characterFile',new File([JSON.stringify(invalid)],'bad-crop.json'));
    check(project.figures.length===count+1,'Reject invalid crop');
    downloadBlob=download;
    await openProject(JSON.parse(before));
    await open('motionBrowser');
    check($('motionPick').length>=24,'Searchable movement list');
    const history=undoStack.length;
    for(const group of Object.keys(movementGroups)){
      input('motionCategory',group);
      for(const o of [...$('motionPick').options]){
        if(o.text.includes('Interactions')&&!o.text.startsWith('Greet'))continue;
        input('motionPick',o.value);preview();
        if(!$('labCanvas').width)throw Error(o.text);
      }
      check(true,group+' previews');
    }
    input('motionCategory','All');input('motionSearch','missing entry');
    check($('labPreview').disabled,'Empty search');
    input('motionSearch','Run');input('motionSpeed','1.5');input('motionDirection','Left');input('motionStrength',80);
    click('motionReflect');preview();
    const max=+$('labSeek').max;input('labSeek',0);click('labPlay');await wait(250);
    check(+$('labSeek').value>0,'Playback advances');
    input('motionSpeed','1');check($('labApply').disabled,'Editing clears plan');preview();
    check(+$('labSeek').max>max&&snapshot()===before&&undoStack.length===history,'Speed and isolated review');
    input('labSeek',4);const reviewed=$('labCanvas').toDataURL();
    click('labApply');gotoFrame(4);
    check(exportCanvas(540,960,4).toDataURL()===reviewed,'Preview matches export');
    const clip=curFig().clips[0];
    check(clip.frames.at(-1).hipX<clip.frames[0].hipX,'Left direction');
    await open('motionBrowser');click('labPreview');check($('labApply').disabled,'Overlap blocked');click('labCancel');
    gotoFrame(0);await open('physicsLab');input('simMode','Hair and clothing');input('simFrames',24);preview();click('labApply');
    check(curFig().frames.some(p=>Math.abs(p.fabricSwing)>1),'Secondary motion');
    click('undoBtn');check(!curFig().frames.some(p=>p.fabricSwing),'Physics undo');
    await openProject(JSON.parse(before));
    await open('physicsLab');input('simMode','Ragdoll fall');input('simFrames',36);input('simSpeed',175);preview();click('labApply');
    const poses=curFig().frames;
    check(poses.length===36&&poses.at(-1).hipY>poses[0].hipY+60,'Ragdoll drops');
    check(poses.every(p=>Object.values(computeJoints(p,curFig().look)).every(v=>Number.isFinite(v.x+v.y))),'Finite ragdoll joints');
    click('undoBtn');
    const a=curFig();a.frames=Array.from({length:12},(_,i)=>({...standingPose(),hipX:230+i*2}));
    renderAll();await open('physicsLab');input('simMode','Plant feet');input('simFrames',12);preview();click('labApply');
    const planted=a.frames.map(p=>computeJoints(p,a.look).ftL);
    check(planted.every(f=>Math.hypot(f.x-planted[0].x,f.y-planted[0].y)<.01),'Planted foot stationary');
    const scene={...JSON.parse(before),props:['phone','phone'].map((kind,i)=>({kind,name:'Phone '+i,keys:[stageKey(0,100+120*i,280)]}))};
    await openProject(scene);propIndex=0;
    await open('physicsLab');input('simMode','Loose props');input('simFrames',36);input('simSpeed',210);
    input('simGravity',900);input('simFloor',800);input('simBounce',70);input('simFriction',15);preview();
    const state=snapshot();click('labCancel');check(snapshot()===state,'Cancel simulation');
    await open('physicsLab');input('simFloor',800);preview();click('labApply');
    const [left,right]=project.props;
    check(left.keys.length===36&&right.keys.some(k=>k.x>225),'Collision transfers momentum');
    check(left.keys.some((k,i)=>i&&k.y<left.keys[i-1].y)&&left.keys.every(k=>k.y<=772.001),'Bounce and floor bounds');
    click('undoBtn');check(project.props.every(p=>p.keys.length===1),'Undo prop keys');
    const person=curFig();person.frames[0].hipX=175;
    const partner=makeCastActor(callerTemplate,365,640);partner.frames=[{...standingPose(),hipX:365}];
    project.figures.push(partner);rebuildFigureSel();renderAll();
    await open('motionBrowser');input('motionSearch','Handshake');preview();click('labApply');
    check(partner.frames.length>1&&person.frames.length===partner.frames.length,'Two-person handshake');
    await openProject(JSON.parse(before));gotoFrame(0);
    $('actionName').value='Test pose';$('actionLength').value=8;click('storeAction');
    await open('motionBrowser');input('motionCategory','Saved');input('motionSearch','Test pose');
    check($('motionPick').length===1,'Saved motion search');
    preview();click('labCancel');
    await open('motionBrowser');input('motionSearch','Laugh');preview();click('labApply');
    check(visibleFace(curFig(),3).shape.Laughing>0,'Emotional motion expression');
    check(!visibleFace(curFig(),curFig().clips[0].end+1)?.shape,'Expression ends with block');
    click('undoBtn');
    const bench={...JSON.parse(before),props:[{kind:'phone',name:'Held',keys:[{...stageKey(0,0,0),hand:'right',actor:curFig().id}]}]};
    await openProject(bench);await open('physicsLab');input('simMode','Loose props');
    const unchanged=snapshot();click('labPreview');
    check($('labApply').disabled&&snapshot()===unchanged,'Held item is never launched');
    input('simMode','Ragdoll fall');input('simFrames',721);click('labPreview');
    check($('labApply').disabled,'Guard frame limit');
    click('labCancel');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  }catch(error){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:error.stack||String(error)})});}
  finally{downloadBlob=download;}
})();
