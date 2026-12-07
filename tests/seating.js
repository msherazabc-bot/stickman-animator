'use strict';
(async()=>{
  const checks=[];
  const check=(ok,label)=>{if(!ok)throw Error(label+' — '+$('status').textContent);checks.push(label);};
  const near=(a,b)=>Math.abs(a-b)<.001;
  const add=kind=>{$('propKind').value=kind;$('propAdd').click();};
  const select=i=>{$('propSelect').value=i;$('propSelect').dispatchEvent(new Event('change'));};
  const joints=i=>computeJoints(poseAt(curFig(),i),curFig().look);
  const still=i=>exportCanvas(270,480,i).toDataURL();
  async function office(long){
    await $('newBtn').onclick();$('bgChoose').click();document.querySelector('[data-location="study"]').click();
    if(long){
      document.querySelector('[data-outfit="Hoodie"]').click();
      const r=canvas.getBoundingClientRect(),capture=canvas.setPointerCapture;
      canvas.setPointerCapture=()=>{};
      try{
        for(const type of ['pointerdown','pointermove','pointerup']){
          const initial=type==='pointerdown';
          canvas.dispatchEvent(new PointerEvent(type,{button:0,pointerId:2,pointerType:'mouse',isPrimary:true,
            clientX:r.left+(initial?270:56)*r.width/stageW,clientY:r.top+(initial?640:611)*r.height/stageH}));
        }
      }finally{canvas.setPointerCapture=capture;}
    }
    $('propAdd').closest('details').open=true;
    add('chair');add('desk');add('cup');$('placeProp').click();
    check($('sitDown').hidden && $('standUp').hidden,'Cup stays free of seating controls');
    select(0);check($('sitDown').checkVisibility() && $('standUp').hidden,'Chair offers Sit down');
  }
  try{
    for(const longer of [false,true]){
      await office(longer);
      const original=snapshot(),first=curPose().hipX;
      $('sitDown').click();
      const end=frameIndex,arrival=end-11,seated=snapshot();
      check(end===(longer?29:20) && curPose().seatedOn===currentProp().id && $('standUp').checkVisibility(),'Sit down ends on the selected chair at frame '+(end+1));
      check(Math.abs(first-joints(arrival).hip.x)>40 && joints(end).hip.y===716 && joints(end).hip.x===177,
        'Walk reaches the chair and hips settle on the cushion');
      for(let i=arrival;i<=end;i++)for(const foot of ['ftL','ftR']){
        const a=joints(arrival)[foot],b=joints(i)[foot];
        if(!near(a.x,b.x)||!near(a.y,b.y))throw Error('Foot slide at '+i);
      }
      checks.push('Both feet remain planted during sitting');
      $('undoBtn').click();check(snapshot()===original,'One undo restores the whole approach');
      $('redoBtn').click();seekFrame(end);check(snapshot()===seated,'Redo restores seated pose');
      select(2);$('propTarget').value='right';$('propTarget').dispatchEvent(new Event('change'));$('pickUp').click();
      const last=frameIndex,lifted=snapshot(),cup=currentProp();
      check(last===end+15 && cup.keys[1].frame===end+6 && cup.keys[1].hand==='right','Pickup adds only the reach and lift');
      for(let i=0;i<=last;i++){
        const j=joints(i),k=attachmentAt(cup,i),p=propTransform(k,i);
        if(i>=end && ['hip','knL','knR','ftL','ftR'].some(n=>!near(j[n].x,joints(end)[n].x)||!near(j[n].y,joints(end)[n].y)))
          throw Error('Seated movement at '+i);
        if(!near(p.angle,0)||!near(p.x,361)||k.gripX!==24||k.gripY!==-3||
          (i<=end+8&&!near(p.y,613))||(i>=end+6&&(!k.lockAngle||!near(p.x,j.haR.x)||!near(p.y,j.haR.y))))
          throw Error('Cup drift at '+i);
      }
      check(near(joints(last).haR.y,523),'Upright cup rises 90 units with hips, knees and feet fixed');
      $('undoBtn').click();check(snapshot()===seated,'Undo pickup keeps sitting');
      $('redoBtn').click();check(snapshot()===lifted,'Redo restores the lift');
      $('stopBtn').click();$('playBtn').click();await new Promise(r=>setTimeout(r,370));
      check(playing && frameIndex>0,'Playback advances');$('stopBtn').click();
      const pictures=[0,arrival,end,end+6,last].map(still);
      await $('saveBtn').onclick();await $('newBtn').onclick();await $('loadBtn').onclick();
      check([0,arrival,end,end+6,last].every((i,n)=>still(i)===pictures[n]),'Reopened project matches exported frames');
      seekFrame(last);select(0);$('standUp').click();
      check(frameIndex===last+11 && !curPose().seatedOn && curPose().hipY<620 &&
        near(propTransform(attachmentAt(project.props[2],frameIndex),frameIndex).angle,0),'Stand up works with the upright cup in hand');
    }
    await office(false);$('sitDown').click();select(2);$('propX').value=510;$('propApply').click();
    const before=snapshot();$('pickUp').click();
    check(snapshot()===before && $('status').textContent.includes('seated reach'),'A distant cup cannot pull the actor out of the chair');
    await $('newBtn').onclick();add('sofa');$('sitDown').click();
    check(curPose().seatedOn===currentProp().id && frameIndex>0,'Sofa also supports sitting');
    $('propDelete').click();check(!curPose().seatedOn,'Deleted seat leaves editable poses without a stale link');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  }catch(error){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:String(error.stack||error)})});}
})();