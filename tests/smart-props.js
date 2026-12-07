'use strict';
(async()=>{
  const checks=[];
  function check(ok,msg){if(!ok)throw Error(msg+' ('+$('status').textContent+')');checks.push(msg);}
  const near=(a,b)=>Math.abs(a-b)<.001;
  const choose=id=>{$('bgChoose').click();document.querySelector('[data-location="'+id+'"]').click();};
  const add=kind=>{$('propKind').value=kind;$('propAdd').click();};
  const place=$('placeProp');
  try{
    await $('newBtn').onclick();$('propAdd').closest('details').open=true;
    choose('study');check(place.hidden,'No placement without a prop');
    add('cup');
    const before=snapshot();
    check(place.checkVisibility() && place.textContent==='Place on desk','Office shows one desk button');
    place.click();
    const placed=snapshot(),cup=currentProp().keys[0];
    check(cup.hand==='stage' && cup.x===361 && cup.y===613 && cup.angle===0 &&
      cup.y+(19-cup.gripY)*cup.size===635,'Bottom of cup touches desk with no gap');
    $('undoBtn').click();check(snapshot()===before,'Undo placement');
    $('redoBtn').click();check(snapshot()===placed,'Redo placement');
    $('propTarget').value='right';$('propTarget').dispatchEvent(new Event('change'));$('pickUp').click();
    const lifted=snapshot();
    check(place.hidden && frameIndex===15 && currentProp().keys[1].frame===6,'Frames 7 and 16 give contact and final hold');
    $('undoBtn').click();check(snapshot()===placed,'Pickup undoes independently');
    $('redoBtn').click();check(snapshot()===lifted,'Redo restores pickup');
    $('stopBtn').click();$('playBtn').click();
    check(playing && place.hidden,'Placement hidden during playback');
    await new Promise(r=>setTimeout(r,350));
    check(frameIndex>0,'Play advances the office scene');$('stopBtn').click();
    const picture=i=>exportCanvas(270,480,i).toDataURL();
    const frames=Array.from({length:16},(_,i)=>picture(i));
    await $('saveBtn').onclick();await $('newBtn').onclick();await $('loadBtn').onclick();
    check(project.scenery==='study' && frames.every((v,i)=>v===picture(i)),'Reopened export frames match');
    let last=613;
    for(let i=0;i<16;i++){
      seekFrame(i);
      const key=attachmentAt(currentProp(),i),pos=propTransform(key,i),j=computeJoints(curPose(),curFig().look);
      if(key.gripX!==24 || key.gripY!==-3 || !near(pos.x,361) || !near(pos.angle,0) ||
        (i<6?key.hand!=='stage':key.hand!=='right'||!key.lockAngle||!near(j.haR.x,pos.x)||!near(j.haR.y,pos.y)) ||
        (i<=8?!near(pos.y,613):pos.y>=last) || (i===15&&!near(pos.y,523)))throw Error('Cup drift at frame '+(i+1));
      last=pos.y;
    }
    checks.push('Handle follows the right hand on every lift frame with an upright 90-unit lift');
    await $('newBtn').onclick();add('cup');check(place.hidden,'Plain colour has no surface');
    for(const [id,label,y] of [['kitchen','counter',558],['park-bench','bench',635],['route18','shelf',602],['study','desk',635]]){
      choose(id);$('propSize').value=1.25;place.click();
      const key=currentProp().keys[0];
      check(place.textContent==='Place on '+label && key.size===1.25 && near(key.y+22*key.size,y),'Scaled cup sits on '+label);
    }
    choose('beach');check(place.hidden,'Beach hides placement');
    choose('kitchen');place.click();const first=currentProp().keys[0];
    add('envelope');place.click();
    check(Math.abs(currentProp().keys[0].x-(first.x-24*first.size))>45,'Another prop uses a free gap');
    $('propSize').value=10;const prior=snapshot();place.click();
    check(snapshot()===prior && $('status').textContent.includes('No room'),'Oversize rejected without editing');
    await $('newBtn').onclick();choose('study');add('phone');place.click();
    check(currentProp().keys[0].angle===90 && currentProp().keys[0].y===620,'Phone lies flat');
    for(const preset of ['1:1','16:9']){
      $('presetSel').value=preset;$('presetSel').dispatchEvent(new Event('change'));place.click();
      const key=currentProp().keys[0];
      check(near(key.y+15,635*stageH/960) && near(key.x,stageW/2+Math.min(67*stageH/960,103*stageH/960-28)) &&
        key.x-28>=stageW/2-stageH/960,'Desktop alignment at '+preset);
    }
    await $('newBtn').onclick();choose('study');
    const tile=document.createElement('canvas');tile.width=tile.height=80;
    tile.getContext('2d').fillRect(20,10,40,60);
    const file=new File([await new Promise(r=>tile.toBlob(r))],'box.png',{type:'image/png'});
    await $('propImport').onchange({target:{files:[file]}});
    await loadPropImage(currentProp()).decode();place.click();
    check(near(currentProp().keys[0].y,605),'Transparent padding is excluded from the desk contact');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  }catch(error){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:String(error.stack||error)})});}
})();