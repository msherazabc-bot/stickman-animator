'use strict';

(async()=>{
  const checks=[];
  function check(ok,label){if(!ok)throw Error(label);checks.push(label);}
  const movieFrame=i=>exportCanvas(540,960,i).toDataURL();
  function mouth(value){
    $('mouth').value=value;
    $('mouth').dispatchEvent(new Event('input'));
    $('mouth').dispatchEvent(new Event('change'));
  }
  function choose(value){
    $('actions').value=value;$('actions').dispatchEvent(new Event('change'));
  }
  try{
    await $('sampleBtn').onclick();stop();
    let actor=curFig(),line=actor.dialogue[0];
    document.querySelectorAll('.dialogue')[0].click();stop();
    let frame=line.start+1;
    for(let i=frame;i<=line.end;i++)if(speakingPose(actor,i).mouth>speakingPose(actor,frame).mouth)frame=i;
    seekFrame(frame);
    const base=JSON.stringify(actor.frames),original=speakingPose(actor,frame).mouth,originalPixels=movieFrame(frame);
    check(original>0 && $('dialogueMouth').contains($('mouth')),'Selected reply exposes its mouth control');
    const neighbor=speakingPose(actor,frame-1).mouth;
    mouth(0);
    check(speakingPose(actor,frame).mouth===0 && speakingPose(actor,frame-1).mouth===neighbor &&
      JSON.stringify(actor.frames)===base && movieFrame(frame)!==originalPixels,'One correction changes the exported mouth on the intended frame only');
    $('bakeLine').click();
    check(speakingPose(actor,frame).mouth===0,'Rebaking preserves manual correction');
    document.querySelector('.dialogue.selected').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));
    frame++;seekFrame(frame);
    check(speakingPose(actor,frame).mouth===0 && !$('resetMouth').hidden,'Correction follows a moved line');
    const block=document.querySelector('.dialogue.selected'),width=block.parentElement.clientWidth;
    block.setPointerCapture=()=>{};
    const pointer=(name,x)=>new PointerEvent(name,{pointerId:1,button:0,clientX:x,bubbles:true});
    block.firstElementChild.dispatchEvent(pointer('pointerdown',0));
    block.dispatchEvent(pointer('pointermove',width/sceneLength()));block.dispatchEvent(pointer('pointerup',width/sceneLength()));
    seekFrame(frame);
    check(line.offset>0 && speakingPose(actor,frame).mouth===0 && !$('resetMouth').hidden,'Trimming keeps the correction anchored to the audio');
    await openProject(JSON.parse(snapshot()));actor=curFig();line=actor.dialogue[0];selectBlock(line,actor);seekFrame(frame);
    check(speakingPose(actor,frame).mouth===0 && !$('resetMouth').hidden,'Dialogue correction survives project reopen');
    $('resetMouth').click();
    check(speakingPose(actor,frame).mouth===original,'Reset restores baked mouth');
    $('undoBtn').click();actor=curFig();
    check(speakingPose(actor,frame).mouth===0,'Reset can be undone');
    line=actor.dialogue[0];selectBlock(line,actor);seekFrame(frame);
    $('lineSpeaker').value=1;$('lineSpeaker').dispatchEvent(new Event('change'));$('assignLine').click();
    check(curFig().dialogue.includes(line) && speakingPose(curFig(),frame).mouth===0 &&
      !actor.dialogue.includes(line),'Reassigning the line carries its correction to the new speaker');
    seekFrame(0);mouth(.45);
    check(curPose().mouth===.45 && $('voiceMouth').contains($('mouth')),'Frame edits outside dialogue still work');
    $('figureSel').value='1';$('figureSel').dispatchEvent(new Event('change'));seekFrame(26);
    $('actionLength').value='28';$('actionName').value='Caller hello';$('storeAction').click();
    const gesture=project.actions.at(-1);
    $('shareAction').click();
    check($('actions').value==='browser/Caller hello','Custom action saved to the browser library');
    $('actionLength').value='1';$('storeAction').click();$('shareAction').click();
    check(JSON.parse(localStorage.getItem(actionPrefix+gesture.name)).frames.length===28 &&
      $('actions').value.startsWith('project/'),'A second gesture with the same name keeps the original shared gesture intact');
    await $('phoneDemo').onclick();stop();seekFrame(0);
    choose('browser/Caller hello');$('actionLength').value='28';$('applyAction').click();
    check(selectedBlock.name===gesture.name && curFig().clips.includes(selectedBlock) &&
      poseAt(curFig(),6).faL===gesture.frames[6].faL,'Gesture placed in a second scene');
    seekFrame(60);$('applyAction').click();
    check(project.actions.filter(a=>a.name===gesture.name).length===1,'Repeated placement keeps one portable library copy');
    const portable=snapshot(),pixels=movieFrame(6);
    choose('browser/Caller hello');$('shareAction').click();
    await openProject(JSON.parse(portable));
    choose('project/0');
    check(selectedAction().name==='Caller hello' && movieFrame(6)===pixels &&
      !Array.from($('actions').options).some(o=>o.value==='browser/Caller hello'),'Portable action and exported pose survive shared-library removal');
    // Use the file input handler so a failure exercises the same error path as Open project.
    async function importFile(data){
      const input=$('projectInput'),files=new DataTransfer();
      files.items.add(new File([JSON.stringify(data)],'test.json',{type:'application/json'}));
      input.files=files.files;await input.onchange({target:input});
    }
    seekFrame(6);pushUndo();
    const originalScene=snapshot(),history=undoStack.length;
    for(const [label,damage] of [
      ['unreadable voice',s=>{s.media={voice:{name:'broken.wav',data:'data:audio/wav;base64,AAAA'}};}],
      ['unreadable background',s=>{s.bgImage='data:image/png;base64,AAAA';}],
      ['missing prop keys',s=>{s.props=[{kind:'cup',keys:[]}];}],
      ['missing dialogue',s=>{s.dialogueAssets={};}]
    ]){
      const broken=busStopDemo();damage(broken);await importFile(broken);
      check(snapshot()===originalScene && frameIndex===6 && undoStack.length===history &&
        movieFrame(6)===pixels && !$('projectInput').value && !$('status').textContent.startsWith('Opened '),
        'Open project preserves the scene, frame and history with '+label);
    }
    const good=busStopDemo();
    good.media={voice:good.dialogueAssets['demo-question']};
    await importFile(good);
    check(project.name===good.name && voice.duration>0 && getEffectBuffer('demo-question') &&
      !undoStack.length && $('status').textContent==='Opened test.json','A valid project with embedded speech still opens after failed imports');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  }catch(e){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,error:e.stack,checks})});}
})();
