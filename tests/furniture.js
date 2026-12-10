'use strict';

(async()=>{
  const checks=[];
  function check(ok,msg){if(!ok)throw Error(msg+' ('+$('status').textContent+')');checks.push(msg);}
  const near=(a,b)=>Math.abs(a-b)<.001;
  const add=kind=>{$('propKind').value=kind;$('propAdd').click();};
  const select=i=>{$('propSelect').value=i;$('propSelect').dispatchEvent(new Event('change'));};
  const office=async()=>{
    await $('newBtn').onclick();$('bgChoose').click();document.querySelector('[data-location="study"]').click();
    $('propAdd').closest('details').open=true;
  };
  const cupAt=i=>propTransform(attachmentAt(project.props[2],i),i);
  const still=i=>exportCanvas(270,480,i).toDataURL();
  function move(x,y,dx,dy){
    const r=canvas.getBoundingClientRect(),capture=canvas.setPointerCapture;
    canvas.setPointerCapture=()=>{};
    try{
      for(const type of ['pointerdown','pointermove','pointerup']){
        const start=type==='pointerdown';
        canvas.dispatchEvent(new PointerEvent(type,{pointerId:1,button:0,pointerType:'mouse',isPrimary:true,
          clientX:r.left+(x+(start?0:dx))*r.width/stageW,clientY:r.top+(y+(start?0:dy))*r.height/stageH}));
      }
    }finally{canvas.setPointerCapture=capture;}
  }
  try{
    await office();
    const furnishings=[...$('propKind').querySelectorAll('optgroup[label="Furniture"] option')].map(o=>o.value);
    check([...furnitureTypes.keys(),'door','lamp'].every(kind=>furnishings.includes(kind)),'Furniture library groups seats, desks, boards and room furnishings together');
    add('chair');const chairOnly=still(0);
    check(!$('gripX').checkVisibility() && !$('propTarget').checkVisibility() && $('pickUp').hidden &&
      $('propApply').textContent==='Set position','Furniture shows position and scale without hand controls');
    move(130,512,-15,3);
    check(currentProp().kind==='chair' && currentProp().keys[0].x<140,'Chair drags independently');
    $('undoBtn').click();check(still(0)===chairOnly,'Chair drag undoes cleanly');
    add('desk');add('cup');
    check($('placeProp').textContent==='Place on desk' && !$('surfaceChoice').checkVisibility(),'Movable desk replaces painted desk as the only target');
    $('placeProp').click();
    const placed=still(0),desk=project.props[1],start=cupAt(0);
    check(start.x===361 && start.y+22===635 && currentProp().keys[0].support.id===desk.id,'Upright cup sits on the movable desk');
    move(465,680,-16,-12);
    const shifted=cupAt(0),key=desk.keys[0];
    check(currentProp()===desk && key.x<380 && key.y<630 && shifted.x===key.x-29 && shifted.y+22===key.y,
      'Desk drag carries the cup and preserves contact');
    $('propSize').value=.85;$('propApply').click();
    check(near(cupAt(0).x,key.x-29*.85) && near(cupAt(0).y,key.y-22),'Scaling the desk keeps the cup upright and the same size');
    $('undoBtn').click();$('undoBtn').click();
    check(still(0)===placed,'Undo restores desk and cup together');
    select(1);$('propDelete').click();
    check(!project.props[1].keys[0].support && still(0)!==placed && hasOfficeDesk(project,0)===false,'Removing a desk releases the cup and restores the painted desk');
    $('undoBtn').click();move(337,616,-40,-38);
    check(currentProp().kind==='cup' && !currentProp().keys[0].support && cupAt(0).y<585,'Dragging the cup releases it from the desk');
    $('undoBtn').click();select(2);
    $('propTarget').value='right';$('propTarget').dispatchEvent(new Event('change'));$('pickUp').click();
    check(frameIndex===15 && currentProp().keys[1].frame===6 && currentProp().keys[1].hand==='right','Right hand takes the cup on frame 7');
    for(let i=6;i<=15;i++){
      const pos=cupAt(i),j=computeJoints(poseAt(curFig(),i),curFig().look);
      if(!near(pos.x,j.haR.x)||!near(pos.y,j.haR.y)||!near(pos.angle,0)||!near(pos.x,361))throw Error('Grip drift at '+i);
    }
    check(near(cupAt(15).y,523) && still(0)===placed,'The handle stays in the right hand and the cup lifts upright');
    const end=still(15);
    await $('saveBtn').onclick();await $('newBtn').onclick();await $('loadBtn').onclick();
    check(still(0)===placed && still(15)===end,'Save and reopen preserve exported frames');
    const part=await prepareSequenceScene({scene:structuredClone(project)});
    const out=document.createElement('canvas');out.width=270;out.height=480;
    drawFilmPart(out.getContext('2d'),270,480,part,0);
    check(out.toDataURL()===placed,'Sequence uses the same furniture and cup positions');
    const setup=sceneTemplate(project);
    check(setup.props[2].keys[0].support.id===setup.props[1].id,'Scene template retains the supported cup');
    await office();add('chair');add('desk');add('cup');add('table');select(2);
    const target=$('surfaceChoice');check(target.checkVisibility() && target.length===2,'Surface selector appears for a desk and a table');
    target.value=project.props[3].id;target.dispatchEvent(new Event('change'));$('placeProp').click();
    check(currentProp().keys[0].support.id===project.props[3].id && $('placeProp').textContent==='Place on table','Chosen table takes the cup');
    const before=still(0);add('sofa');const sofa=still(0);add('bed');
    check(sofa!==before && still(0)!==sofa,'Sofa and bed render in exported frames');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  }catch(error){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:String(error.stack||error)})});}
})();
