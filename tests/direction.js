'use strict';
(async()=>{
  const checks=[];
  const near=(a,b)=>Math.abs(a-b)<.001;
  const check=(ok,msg)=>{if(!ok)throw Error(msg+' — '+$('status').textContent);checks.push(msg);};
  const choose=(id,value)=>{$(id).value=value;$(id).dispatchEvent(new Event('change'));};
  const still=i=>exportCanvas(270,480,i).toDataURL();
  const add=kind=>{$('propKind').value=kind;$('propAdd').click();};
  const face=d=>choose('facing',d);
  const joints=i=>computeJoints(poseAt(curFig(),i),curFig().look);
  try{
    await $('newBtn').onclick();$('facing').closest('details').open=true;
    const front=still(0);face('left');const left=still(0);face('right');
    check(new Set([front,left,still(0)]).size===3,'Front, left and right export distinct views');
    $('dupFrameBtn').click();$('dupFrameBtn').click();face('left');seekFrame(0);face('front');
    check(curFig().frames.map(p=>p.facing).join()==='front,front,left','Changing direction stops at the next turn');
    $('undoBtn').click();check($('facing').value==='right','Undo restores the direction control');
    for(const longer of [false,true]){
      await $('newBtn').onclick();face('right');
      if(longer){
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
      $('bgChoose').click();document.querySelector('[data-location="study"]').click();
      $('propAdd').closest('details').open=true;
      add('chair');add('desk');add('cup');$('placeProp').click();
      check($('drinkCup').hidden,'Drink hidden on the desk');
      choose('propSelect',0);$('sitDown').click();
      const seat=frameIndex;
      choose('propSelect',2);choose('propTarget','right');$('pickUp').click();
      const lift=frameIndex,before=snapshot(),start=still(lift);
      check($('drinkCup').checkVisibility() && lift===(longer?44:35),'Drink available after right-hand pickup');
      seekFrame(lift-5);$('drinkCup').click();
      check(snapshot()===before && $('status').textContent.includes('still hold'),'Starting mid-lift preserves the original movement');
      seekFrame(lift);$('drinkCup').click();
      const last=frameIndex,cup=currentProp(),after=snapshot();
      check(last===lift+26 && still(last)===start,'Cup returns to identical upright starting hold');
      for(let i=0;i<=last;i++){
        const p=poseAt(curFig(),i),j=joints(i),key=attachmentAt(cup,i),t=propTransform(key,i);
        if(p.facing!=='right')throw Error('Turned on frame '+i);
        if(i>=seat && ['hip','knL','knR','ftL','ftR'].some(n=>!near(j[n].x,joints(seat)[n].x)||!near(j[n].y,joints(seat)[n].y)))
          throw Error('Seat drift at '+i);
        if(i>=seat+6 && (key.hand!=='right'||!near(t.x,j.haR.x)||!near(t.y,j.haR.y)))throw Error('Hand drift at '+i);
        if(i>=lift+8 && i<=lift+18){
          const a=t.angle*DEG,rx=t.x-39*Math.cos(a)+14*Math.sin(a),ry=t.y-39*Math.sin(a)-14*Math.cos(a);
          if(!near(rx,j.headC.x+32)||!near(ry,j.headC.y+11))throw Error('Lip drift at '+i);
        }
        if(i===lift+13)check(near(t.angle,-34) && p.sipping>.99,'Cup tips at lips and eyes relax');
      }
      checks.push('Every frame faces right, feet stay planted and the rim meets the lips throughout the sip');
      $('undoBtn').click();check(snapshot()===before,'Undo removes just the drink');
      $('redoBtn').click();check(snapshot()===after,'Redo restores the complete sip');
      const frames=[0,seat,lift,lift+13,last],images=frames.map(still);
      await $('saveBtn').onclick();await $('newBtn').onclick();await $('loadBtn').onclick();
      check(frames.every((f,i)=>still(f)===images[i]),'Reopened scene matches exported frames');
      const part=await prepareSequenceScene({scene:structuredClone(project)});
      const out=document.createElement('canvas');out.width=270;out.height=480;
      drawFilmPart(out.getContext('2d'),270,480,part,lift+13);
      check(out.toDataURL()===images[3],'Sequence render matches the sip');
      $('stopBtn').click();$('playBtn').click();await new Promise(r=>setTimeout(r,400));
      check(playing && frameIndex>0 && $('drinkCup').hidden,'Playback advances without editing controls');$('stopBtn').click();
    }
    for(const direction of ['front','left']){
      await $('newBtn').onclick();face(direction);add('cup');
      $('propX').value=185;$('propY').value=590;$('propApply').click();choose('propTarget','left');$('pickUp').click();
      const at=frameIndex;$('drinkCup').click();
      const mid=at+13,key=attachmentAt(currentProp(),mid),cup=propTransform(key,mid);
      check(frameIndex===at+26 && key.hand==='left' && near(cup.x,joints(mid).haL.x) && cup.angle>0,
        direction+' view supports a left-hand sip');
    }
    await $('newBtn').onclick();face('left');add('chair');$('sitDown').click();
    check(joints(frameIndex).knL.x<curPose().hipX,'Left-facing seated knees point left');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  }catch(error){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:String(error.stack||error)})});}
})();