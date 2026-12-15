'use strict';
(async()=>{
  const checks=[];
  function check(ok,name){
    if(!ok)throw Error(name+' '+$('storyStatus').textContent+' '+$('motionMessage').textContent);
    checks.push(name);
  }
  function input(id,value){$(id).value=value;$(id).dispatchEvent(new Event('input',{bubbles:true}));}
  const click=id=>$(id).click();
  try{
    await $('newBtn').onclick();editorMode('advanced');
    const original=snapshot(),history=undoStack.length;
    click('sceneDirector');const script=$('story').value;
    click('draftStory');
    check($('storyList').children.length===6,'Six coffee beats');
    const normal=+$('storyFrame').max;
    click('storyPlay');await new Promise(r=>setTimeout(r,400));click('storyPlay');
    check(+$('storyFrame').value>1,'Preview advances');
    input('storyFrame',normal);click('cancelStory');
    check(snapshot()===original&&undoStack.length===history,'Cancel leaves original intact');
    await new Promise(r=>setTimeout(r,40));
    click('sceneDirector');input('story','Run right in the park, jump, smile and wave');click('draftStory');
    check($('storyList').children.length===4,'Park example');
    input('story','Jump then teleport');
    check($('storyReview').hidden,'Editing invalidates review');
    click('draftStory');check($('storyStatus').textContent.includes('teleport'),'Unknown action blocked');
    input('story',script);input('storyPace','1.5');input('leadName','Lou');click('draftStory');
    check(+$('storyFrame').max<normal,'Brisk pace retimes scene');
    await $('createStory').onclick();
    const [lead,guest]=project.figures,cup=project.props.find(p=>p.kind==='cup');
    check(project.scenery==='cafe'&&lead.name==='Lou'&&project.shots.length>=3,'Café shots and name');
    check(!actorOnStage(guest,0)&&actorOnStage(guest,lead.frames.length-1),'Friend entrance');
    check(cup.keys.length===4&&lead.frames[cup.keys[1].frame].seatedOn&&lead.frames.some(p=>p.sipping>.9),'Seated pickup and sip');
    check(lead.frames.every(p=>p.key)&&lead.face.at(-1).expression.name==='Happy','Editable keys and smile');
    const output=document.createElement('canvas');output.width=540;output.height=960;
    for(let i=0;i<lead.frames.length;i++)drawScene(output.getContext('2d'),540,960,i,{noOnion:true});
    check(output.toDataURL().length>10000,'Rendered scene through final frame');
    click('undoBtn');check(project.name==='Untitled'&&project.figures.length===1,'Undo scene');
    click('redoBtn');check(curFig().name==='Lou','Redo scene');
    await $('newBtn').onclick();editorMode('advanced');
    const old=computeJoints(curPose(),curFig().look);
    click('characterDesigner');input('designHeight',112);click('cancelDesign');
    check(!curFig().look?.design,'Cancel design');
    click('characterDesigner');
    for(const [field,value] of Object.entries({Height:110,Arms:115,Legs:109,Width:120,Hair:'Bun',Detail:'Glasses',Print:'Star',Skin:'#c08654',Ink:'#103050'}))input('design'+field,value);
    click('applyDesign');
    const look=curFig().look;
    check(look.design.width===120&&look.hair==='Bun'&&rigFor(look).upperArm>115,'Design and rig');
    check(Math.abs(computeJoints(curPose(),look).ftL.y-old.ftL.y)<.01,'Feet stay grounded');
    click('undoBtn');check(!curFig().look?.design,'Undo design');click('redoBtn');
    click('castSave');await $('castAdd').onclick();
    check(curFig().look.design.detail==='Glasses'&&curFig().look.skin==='#c08654','Saved cast reuse');
    click('undoBtn');
    click('textMotion');input('motionText','Run left, jump right, fall and recover');click('planMotion');
    check($('motionSteps').children.length===3,'Athletic sequence');
    click('applyMotion');
    const [run,jump,fall]=curFig().clips;
    check(run.frames.some(p=>p.twist)&&jump.frames.some(p=>p.hipY<jump.frames[0].hipY-90),'Run swing and airborne jump');
    check(fall.frames.some(p=>p.hipY>fall.frames[0].hipY+110)&&fall.frames.at(-1).hipY===fall.frames[0].hipY,'Drop and recovery');
    const copy=upgrade(JSON.parse(snapshot()));
    for(let i=0;i<=fall.end;i++){
      const p=poseAt(copy.figures[0],i);
      if(!Object.values(computeJoints(p,look)).every(v=>Number.isFinite(v.x+v.y)))throw Error('Invalid joints '+i);
      drawScene(output.getContext('2d'),540,960,i,{noOnion:true});
    }
    check(copy.figures[0].look.design.print==='Star','Reload and render every action frame');
    click('undoBtn');check(!curFig().clips?.length,'Undo motion');
    click('characterDesigner');
    const art=document.createElement('canvas');art.width=art.height=64;
    const brush=art.getContext('2d');brush.fillStyle='#946ef0';brush.fillRect(2,4,60,56);
    const file=new File([await new Promise(r=>art.toBlob(r))],'portrait.png',{type:'image/png'});
    const dt=new DataTransfer();dt.items.add(file);$('portraitFile').files=dt.files;
    await $('portraitFile').onchange({target:$('portraitFile')});
    click('applyDesign');
    check(curFig().look.portrait?.name==='portrait.png','Imported portrait');
    const scene=JSON.parse(snapshot());costumeCache.clear();await openProject(scene);
    check(costumeImage(curFig().look.portrait).naturalWidth===60,'Reopened cropped portrait');
    click('castSave');await $('castAdd').onclick();
    check(curFig().look.portrait.name==='portrait.png','Cast preserves portrait');
    click('characterDesigner');click('clearPortrait');click('applyDesign');
    check(!curFig().look.portrait&&project.figures[0].look.portrait,'Remove only selected portrait');
    const relaxed=directStory('Take a sip, nod, take a sip','A','B',.75);
    check(relaxed.scene.props[2].keys.length===6,'Relaxed repeated sip with automatic setup');
    const park=directStory('Walk left, run right, jump, fall and recover','A','B',1);
    check(park.beats.length===4&&park.scene.props.length===0,'Park movement sequence');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  }catch(e){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:e.stack||String(e)})});}
})();
