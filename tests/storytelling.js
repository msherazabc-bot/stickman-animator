'use strict';
(async()=>{
  editorMode('advanced');
  const checks=[];
  const check=(ok,name)=>{if(!ok)throw Error(name+' / '+$('status').textContent);checks.push(name);};
  const change=(id,value)=>{$(id).value=value;$(id).dispatchEvent(new Event('change'));};
  const pixels=i=>exportCanvas(360,360,i).toDataURL();
  try{
    await $('interviewDemo').onclick();stop();
    const scene=project;
    check(scene.name==='The Funniest Interview' && scene.bgBlur===3,'Interview launches with Soft blur');
    check(scene.captions.length===6 && scene.titles.length===3,'Six speech bubbles, a banner and two reactions');
    const scratch=document.createElement('canvas'),c=scratch.getContext('2d');
    scratch.width=scratch.height=360;
    const spans=new Map();
    for(let n=0;n<360;n++){
      const pos=n*24/30,i=Math.floor(pos+1e-8),cap=frameCaption(i);
      if(!cap)continue;
      const sample=motionSample(scene,pos),cam=sample?.cam||cameraAt(i);
      const b=speechLayout(c,cap,scene,i,sample,cam,720,720);
      if(!(b.tail && b.above && b.x>0 && b.x+b.bw<720 && b.y>0 && b.y+b.bh<b.tip))
        throw Error('Bubble placement at '+n+' '+JSON.stringify(b));
      const actor=scene.figures.find(f=>f.id===cap.speaker),a=sample?.actors.get(actor);
      const head=a?actingJoints(a.pose,actor.look,a.face).headC:editorJoints(actor,i).headC;
      if(Math.abs(head.x-b.tx)>.01 || (head.x<360)!==(actor===scene.figures[0]))throw Error('Speaker at '+n);
      if(!spans.has(cap))spans.set(cap,new Set());
      spans.get(cap).add(b.lh);
    }
    check(spans.size===6,'Every visible bubble follows its speaker and clears both heads');
    check([...spans.values()].every(s=>s.size===1),'No text resizing within a line');
    check(popScale(scene.captions[0],11,24)<popScale(scene.captions[0],13.4,24) &&
      popScale(scene.titles[1],211,24)>1 && popScale(scene.titles[1],216,24)===1,'Timed pop, overshoot and settle');
    const intro=pixels(25),laugh=pixels(216),end=pixels(281);
    const copy=await prepareSequenceScene({demo:'interview'});
    for(const i of [25,167.2,216,241,281]){
      drawFilmPart(c,360,360,copy,i);
      check(scratch.toDataURL()===pixels(i),'Sequence matches export at '+i);
    }
    check(copy.hasAudio && copy.count===288 && copy.scene.figures.every(f=>f.dialogue.length===3),'Sequence retains speech and scene timing');
    const cap=scene.captions[0],speaker=cap.speaker;
    const close=speechLayout(c,cap,scene,25,null,{camX:-150,camY:-42,camZoom:2},720,720);
    check(!close.above && close.y+close.bh<=720,'Tight camera switches to lower bubble');
    const missing=speechLayout(c,{...cap,speaker:'missing'},scene,25,null,cameraAt(25),720,720);
    check(!missing.tail && missing.y>500,'Missing speaker falls back to readable text');
    const audio=JSON.stringify(scene.figures.map(f=>f.dialogue));
    $('titleEditor').closest('.panel').open=true;$('titleEditor').open=true;$('phraseEditor').open=true;
    await new Promise(r=>requestAnimationFrame(r));
    change('phrase','3');
    check(frameIndex===167 && $('phraseSpeaker').value==='1' && $('phraseStyle').value==='speech','Select Interrupting and Jules');
    change('phraseSpeaker','0');$('phraseText').value='Wait!';$('retime').click();
    check(scene.captions[3].speaker===speaker && frameCaption(170).text==='Wait!','Reassign and edit a bubble');
    change('phraseStyle','box');$('retime').click();
    check(!scene.captions[3].speaker && frameCaption(170).bubble,'Return to caption box');
    change('phrase','new');$('phraseText').value='Really?';$('cueStart').value=115;$('cueEnd').value=128;
    change('phraseSpeaker','0');$('retime').click();
    check(frameCaption(114)?.text==='Really?' && frameCaption(127).speaker===speaker && !frameCaption(128),'New timed phrase with inclusive range');
    change('titleList','intro');check($('titleStyle').value==='banner','Opening title style');
    change('titleStyle','plain');$('saveTitle').click();check(pixels(25)!==intro,'Plain title choice');
    change('titleList','pause');$('titleText').value='WOW!';$('saveTitle').click();
    check(pixels(216)!==laugh && selectedTitle().style==='reaction','Change the pause lettering');
    change('titleList','');change('titleStyle','banner');$('titleText').value='On air';$('titleFrom').value=63;$('titleThrough').value=69;$('saveTitle').click();
    check(titlesAt(62)[0].style==='banner' && !titlesAt(69).length,'Create a banner');
    const soft=pixels(281);
    $('bgChoose').click();change('bgBlur','0');const sharp=pixels(281);
    check(soft===end && soft!==sharp && !bgPicker.open,'Turn off blur independently');
    $('bgChoose').click();change('bgBlur','6');
    check(pixels(281)!==sharp && pixels(281)!==soft && sceneTemplate(project).bgBlur===6,'Medium blur and template preservation');
    check(JSON.stringify(project.figures.map(f=>f.dialogue))===audio,'Text edits leave the audio intact');
    const expected=[pixels(114),pixels(216),pixels(281)];
    await openProject(JSON.parse(snapshot()));
    check(expected.every((p,i)=>p===pixels([114,216,281][i])),'Edited comic effects survive reopening');
    await $('newBtn').onclick();
    check(!project.bgBlur && !$('titleStyle').value.includes('banner'),'New projects retain plain defaults');
    $('addFigureBtn').click();change('phrase','new');$('phraseText').value='Hello';change('phraseSpeaker','1');$('retime').click();
    check(!!project.figures[1].id && frameCaption(0)?.speaker===project.figures[1].id,'New speaker has a stable ID');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  }catch(error){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:error.stack})});}
})();