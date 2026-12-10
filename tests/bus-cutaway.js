'use strict';
(async () => {
  const checks = [];
  function check(ok,label) {
    if (!ok) throw Error(label + ' / ' + $('scriptPlanStatus').textContent);
    checks.push(label);
  }
  const report = result => fetch('/report',{method:'POST',body:JSON.stringify({...result,checks})});
  const surface = () => Object.assign(document.createElement('canvas'),{width:180,height:320});
  try {
    await $('newBtn').onclick();
    $('scriptStarter').open = true;
    check(!$('scriptCutaway').value && !document.querySelector('script[src*="sketch-rnn-bus"]'),'Default is off and model is unloaded');
    const arrival = document.body.dataset.busIdea === 'true';
    const car = document.body.dataset.carCutaway === 'true', typed=arrival||car;
    const timeline=document.body.dataset.timelineShot==='true';
    const idea = timeline?'A red car drives past at noon while they wait at the stop.':car?'A red car drives past while Mina and Jules wait at the bus stop.':'A blue bus arrives at the stop in the morning.';
    let start,reply,last,closeup;
    if(timeline){
      scriptField.value='Mina: Is that our ride?\nJules: Just a car. We’ll wait here.';
      scriptField.dispatchEvent(new Event('input'));
      await $('previewScript').onclick();await $('createScriptScene').onclick();
      const jules=project.figures[1], line=jules.dialogue[0];
      start=line.start;reply=start+2*project.fps;
      gotoFrame(start);
      const before=snapshot(), length=sceneLength(), history=undoStack.length;
      const originalCamera=cameraAt(start),originalPose=poseAt(jules,start),originalCaption={...frameCaption(start)};
      $('addTimelineShot').click();
      check($('shotInsertDialog').open && $('shotInsert').textContent==='Insert before Jules’s reply','Timeline suggests Jules’s reply');
      $('shotIdea').value='An owl flies';await previewTimelineShot();
      check($('shotInsert').disabled && $('shotMessage').textContent.includes('Choose one vehicle'),'Unsupported ideas leave Insert disabled');
      await $('shotCar').onclick();
      check(insertSession.shot.cutaway.light==='day','The red car example uses the daylight palette');
      check(!$('shotPreview').hidden && !$('shotInsert').disabled && snapshot()===before && undoStack.length===history,'One-click preview leaves the edit untouched');
      $('shotIdea').value=$('shotIdea').value.replace('at noon','at night');
      $('shotIdea').dispatchEvent(new Event('input'));
      for(let retry=0;retry<30 && $('shotInsert').disabled;retry++)await new Promise(resolve=>setTimeout(resolve,50));
      check(insertSession.shot?.cutaway.light==='night','Typing a new time of day updates the live preview');
      $('shotCancel').click();$('addTimelineShot').click();await $('shotCar').onclick();
      await $('shotInsert').onclick();
      check(!$('shotInsertDialog').open && sceneLength()===length+2*project.fps && project.shots.length===3,'Insert extends the existing scene by two seconds');
      const added=project.figures[1].dialogue[0];
      check(JSON.stringify({...added,start:line.start,end:line.end})===JSON.stringify(line) &&
        added.start===reply && added.end===line.end+reply-start,'Entire original voice cue moves with its recording');
      last=exportCanvas(stageW,stageH,reply-1).toDataURL();closeup=exportCanvas(stageW,stageH,reply).toDataURL();
      const caption=frameCaption(reply);
      check(JSON.stringify(cameraAt(reply))===JSON.stringify(originalCamera) && JSON.stringify(poseAt(project.figures[1],reply))===JSON.stringify(originalPose) &&
        caption.text===originalCaption.text && caption.speaker===originalCaption.speaker && caption.start===reply,'Jules’s framing, pose and caption resume together');
      const after=snapshot();
      $('undoBtn').click();
      check(snapshot()===before && frameIndex===start && undoStack.length===history,'One Undo restores the complete original scene and playhead');
      $('redoBtn').click();
      check(snapshot()===after,'Redo restores the complete edit');
      const gap=insertAudioGap([{start:2,end:12,offset:0.5}],8,6,12);
      check(gap[0].end===7 && gap[1].start===14 && gap[1].end===18 && gap[1].offset===1,'Audio spanning an insert resumes at its original source offset');
      const tone=new AudioBuffer({sampleRate:48000,length:48000,numberOfChannels:1});
      tone.getChannelData(0).fill(.25);
      const padded=await padShotRecording(tone,{name:'narration.wav'},.5,1);
      const decoded=await new OfflineAudioContext(1,1,48000).decodeAudioData(await (await fetch(padded.asset.data)).arrayBuffer());
      const samples=decoded.getChannelData(0);
      check(samples.length===96000 && samples[23999]===.25 && samples[24000]===0 && samples[71999]===0 && samples[72000]===.25,'Embedded narration reopens with a sample-accurate gap');
      const appendAt=sceneLength(), appended=sceneWithInsertedShot(project,{...shotAt(start),start:appendAt},appendAt);
      check(sceneLength(appended,0,0)===appendAt+2*project.fps,'Appending a cutaway keeps its full duration');
    }else{
      $('scriptCutaway').value=typed?'idea':'bus'; $('scriptCutaway').dispatchEvent(new Event('change'));
      check($('cutawayIdea').checkVisibility()===typed,'Idea field follows the selected mode');
      scriptField.value='Mina: Wait!'; await $('previewScript').onclick();
      check(!previewedScript && $('scriptPlanStatus').textContent.includes('second line'),'Single-line script requests a reply');
      scriptField.value='';
      $('openScriptIdea').click(); $('scriptPremise').value='Mina and Jules miss the last bus home.'; $('writeIdeaDraft').click();
      scriptField.value=scriptField.value.replace('How far is the walk?', 'Shall we walk home together?');
      if(typed){
        for(const [text,feedback] of [['','Type a shot idea'],['An owl flies past','Choose one vehicle'],['A bus arrives then leaves','Choose one vehicle movement']]){
          $('cutawayIdea').value=text;await $('previewScript').onclick();
          check(!previewedScript && $('scriptPlanStatus').textContent.includes(feedback) && !busModelLoad,'Helpful feedback before inference: '+feedback);
        }
        const passing=readVehicleIdea('A green coach drives past at midnight');
        check(passing.motion==='pass' && passing.light==='night' && passing.colour==='green' &&
          readVehicleIdea('The bus is leaving at noon').motion==='depart','Other phrasing, movements and appearance are recognised');
        scriptField.value=car?'Mina: Is that our ride?\nJules: Just a car. We’ll wait here.':'Mina: Here comes our bus!\nJules: Just in time. Let’s get on.';
        $('cutawayIdea').value=idea;$('cutawayIdea').dispatchEvent(new Event('input'));
        $('scriptVoices').checked=false;await $('previewScript').onclick();
        check(!!previewedScript,'Silent script accepts the idea');
        $('cutawayIdea').value='A red bus passes by.';$('cutawayIdea').dispatchEvent(new Event('input'));
        check(!previewedScript && $('createScriptScene').disabled,'Editing the idea invalidates the old plan');
        $('cutawayIdea').value=idea;$('cutawayIdea').dispatchEvent(new Event('input'));$('scriptVoices').checked=true;
      }
      scriptField.dispatchEvent(new Event('input'));
      await $('previewScript').onclick();
      const lines=typed?2:4;
      check(previewedScript && $('scriptPlanShots').children.length===lines+1,'Spoken lines and one cutaway in the shot plan');
      start=previewedScript.plan[0].cutawayAfter.start;reply=previewedScript.plan[1].start;
      check(reply-start===2*project.fps,'Cutaway is two seconds');
      await $('playScriptPreview').onclick();
      check(activeReview.sources.length===lines,'Preview plays each dialogue source');
      reviewPlay.click();
      function scrub(n) {reviewSeek.value=n;reviewSeek.dispatchEvent(new Event('input'));return reviewStage.toDataURL();}
      const first=scrub(start), moving=scrub(start+Math.floor((reply-start)/2));last=scrub(reply-1);closeup=scrub(reply);
      check(first!==moving && moving!==last && last!==closeup && $('scriptReviewStatus').textContent.includes('Jules'),'Vehicle moves and preview cuts to Jules');
      $('closeScriptReview').click(); await $('createScriptScene').onclick();
    }
    project.name=car?'Mina and Jules — Still Waiting':arrival?'Mina and Jules — Just in Time':'Mina and Jules — The Last Bus';
    const scene=JSON.parse(snapshot()), [mina,jules]=project.figures;
    const art=shotAt(start).cutaway;
    check((car?art.roof.length===17:art.strokes.length>=3) && !frameCaption(start) && mina.dialogue[0].end<start &&
      jules.dialogue[0].start===reply && frameCaption(reply).text===(car?'Just a car. We’ll wait here.':arrival?'Just in time. Let’s get on.':'Shall we walk home together?') && shotAt(reply).zoom>1,
      'Generated strokes, silent insert, reply caption, voice and camera align');
    await openProject(scene);
    if(car){
      const insert=shotAt(start).cutaway;
      check(insert.type==='car-profile-v1' && insert.idea===idea && insert.motion==='pass' && insert.colour==='red' &&
        !busModelLoad && insert.waiting.join(',')===[mina.id,jules.id].join(','),'Car profile and both cast references reopen without loading the bus model');
      const middle=start+Math.floor((reply-start)/2);
      const original=exportCanvas(180,320,middle).toDataURL(), ids=insert.waiting;
      for(const id of ids){
        insert.waiting=ids.filter(other=>other!==id);
        check(exportCanvas(180,320,middle).toDataURL()!==original,'Waiting actor is visible: '+project.figures.find(f=>f.id===id).name);
      }
      insert.waiting=ids;
      const centres=[0,.3,.5,.7,1].map(t=>{
        const pixels=exportCanvas(180,320,start+Math.round(t*(reply-start-1))).getContext('2d').getImageData(0,211,180,49).data;
        let x=0,n=0;
        for(let i=0;i<pixels.length;i+=4)if(pixels[i]===200 && pixels[i+1]===78 && pixels[i+2]===76){x+=(i/4)%180;n++;}
        return n?x/n:null;
      });
      check(centres[0]===null && centres[4]===null && centres[1]>0 && centres[1]<centres[2] && centres[2]<centres[3],
        'Red body enters, crosses in front of the stop and exits');
    }
    if(arrival){
      const insert=shotAt(start).cutaway;
      check(insert.idea===idea && insert.motion==='arrive' && insert.colour==='blue' && insert.light==='morning','Typed idea and resolved direction survive reopening');
      function bodyPixels(frame) {
        const image=exportCanvas(180,320,frame).getContext('2d').getImageData(0,0,180,320).data;
        let x=0,count=0;
        for(let i=0;i<image.length;i+=4) if(image[i]===85 && image[i+1]===134 && image[i+2]===186){x+=(i/4)%180;count++;}
        return {count,center:x/count};
      }
      const positions=[0,.25,.5,.79,.99].map(t=>bodyPixels(start+Math.round(t*(reply-start-1))));
      check(positions[0].count===0 && positions[1].count>0 && positions[1].center<positions[2].center &&
        positions[2].center<positions[3].center && Math.abs(positions[4].center-positions[3].center)<1 &&
        exportCanvas(180,320,reply-3).toDataURL()===exportCanvas(180,320,reply-1).toDataURL(),
        'Blue bus enters from the left, brakes and holds at the stop');
    }
    check(exportCanvas(stageW,stageH,reply-1).toDataURL()===last && exportCanvas(stageW,stageH,reply).toDataURL()===closeup,
      'Reopened scene matches reviewed cut exactly');
    const seq=await sequenceFilm([{scene}],new AbortController().signal,()=>{});
    const canvas=surface(), ctx=canvas.getContext('2d');
    seq.draw(ctx,180,320,seq.frameAt((start+.01)/project.fps));
    check(canvas.toDataURL()===exportCanvas(180,320,start).toDataURL(),'Sequence uses the same generated shot');
    const film=sceneFilm(0,sceneLength()-1,project.fps);
    const blob=await encodeTimedFilm(canvas,film,true);
    check(blob?.type.startsWith('video/mp4'),'Exported a 180 × 320 MP4');
    const video=document.createElement('video'), url=URL.createObjectURL(blob);
    const ready=new Promise((ok,fail)=>{video.onloadeddata=ok;video.onerror=fail;});
    video.src=url; await ready;
    const sheet=document.createElement('canvas');sheet.width=720;sheet.height=320;
    const stills=sheet.getContext('2d');
    for(const [index,n] of [start,car?start+Math.floor((reply-start)/2):arrival?start+6:reply-6,reply-1,reply].entries()){
      const seek=new Promise(ok=>video.onseeked=ok);
      video.currentTime=(n+.25)/project.fps;await seek;
      ctx.drawImage(video,0,0);
      const actual=ctx.getImageData(0,0,180,320).data;
      const expected=exportCanvas(180,320,n).getContext('2d').getImageData(0,0,180,320).data;
      const error=actual.reduce((sum,v,i)=>sum+Math.abs(v-expected[i]),0)/actual.length;
      check(error<6,'Decoded MP4 matches editor frame '+(n+1));
      stills.drawImage(canvas,index*180,0);
    }
    URL.revokeObjectURL(url);
    const mix=new OfflineAudioContext(1,1,48000);
    const audio=await mix.decodeAudioData(await blob.arrayBuffer()), samples=audio.getChannelData(0);
    const energy=(a,b)=>samples.subarray(Math.round(a*audio.sampleRate),Math.round(b*audio.sampleRate))
      .some(v=>Math.abs(v)>.015);
    check(!energy(start/project.fps+.1,reply/project.fps-.1) && energy(reply/project.fps+.1,reply/project.fps+.9),
      'Decoded MP4 is quiet through the cutaway and contains speech after the cut');
    check(performance.getEntriesByType('resource').every(r=>!/^https?:/.test(r.name)||new URL(r.name).origin===location.origin),
      'Generation, voices and playback use only local resources');
    const file=await encodeFile(blob);
    await report({ok:true,start:start/project.fps,reply:reply/project.fps,duration:film.duration,
      movie:file.data.split(',')[1],inspection:sheet.toDataURL().split(',')[1],editableScene:JSON.stringify(scene)});
  } catch(error) {await report({ok:false,error:String(error.stack||error)});}
})();
