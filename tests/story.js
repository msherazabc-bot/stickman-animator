'use strict';

(async()=>{
  const checks=[],measure={};
  function check(ok,message){if(!ok)throw Error(message);checks.push(message);}
  const click=id=>$(id).onclick();
  const report=result=>fetch('/report',{method:'POST',body:JSON.stringify({...result,checks,measure})});
  const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d');
  sheet.width=6*180;sheet.height=4*320;
  const inspection=()=>sheet.toDataURL().split(',')[1];
  try{
    $('sequencePanel').closest('.panel').open=true;
    $('sequencePanel').parentElement.open=true;$('sequencePanel').open=true;
    await new Promise(resolve=>setTimeout(resolve,80));
    while(sequenceBusy)await new Promise(r=>setTimeout(r,20));
    await click('filmOpen');await click('filmStory');
    check(sequenceState.entries.length===6,'Open film loads Under Pressure: '+$('sequenceStatus').textContent);
    const entries=sequenceState.entries;
    const parts=await Promise.all(entries.map(prepareSequenceScene));
    measure.frames=parts.map(p=>p.count);
    check(measure.frames.join(',')==='96,120,120,120,144,120' && $('sequenceStatus').textContent.includes('60 s'),
      'Six editable scenes total 720 frames at 12 fps');
    const reactions=parts[3].scene.figures[1];
    check(currentExpression(reactions,54).name==='Surprised' && currentExpression(reactions,85).name==='Sad'
      && currentExpression(parts[5].scene.figures[0],99).name==='Laughing','Missed bus and ending use editable expressions');
    const film=await sequenceFilm(entries,new AbortController().signal,()=>{});
    const views=[1,4.1,6.9,9.6,11.7,13.7,16,19.5,22.2,24.6,27,29,31.6,32.4,34.5,36.5,40,43,45.5,48,52.4,55,57,59.5];
    for(const [i,time] of views.entries()){
      ctx.save();ctx.translate(i%6*180,Math.floor(i/6)*320);film.draw(ctx,180,320,film.frameAt(time));ctx.restore();
    }
    let maxWidth=0;
    for(const {scene} of parts){
      for(const cap of scene.captions){
        ctx.font='700 '+cap.size+'px system-ui, sans-serif';
        maxWidth=Math.max(maxWidth,ctx.measureText(cap.text).width+36);
      }
    }
    measure.widestBubble=maxWidth;
    check(maxWidth<520,'All speech bubbles fit the portrait frame');
    const handoff=parts[3].scene,prop=handoff.props[0];
    let last,maxJump=0;
    for(const {scene,count} of parts.slice(2)){
      const cup=scene.props[0];
      for(let i=0;i<count;i++){
        const grip=attachmentAt(cup,i),p=propTransform(grip,i,scene);
        if(p.angle!==0||!Number.isFinite(p.x+p.y))throw Error('Invalid cup position in '+scene.name+' at '+i);
        if(last)maxJump=Math.max(maxJump,Math.hypot(p.x-last.x,p.y-last.y));
        last=p;
      }
    }
    measure.largestCupStep=maxJump;
    const transfer=prop.keys[1].frame;
    const [a,b]=handoff.figures.map(f=>computeJoints(f.frames[transfer],f.look));
    check(prop.keys[1].hand==='left' && Math.hypot(a.haR.x-b.haL.x,a.haR.y-b.haL.y)<.01 && maxJump<30,
      'The hands meet and the upright cup stays attached across scenes');
    if(document.body.dataset.stills)return report({ok:true,inspection:inspection()});
    const original=downloadBlob;
    let file,movie;
    downloadBlob=(blob,name)=>{if(name.endsWith('.json'))file=blob;else movie=blob;};
    await click('filmSave');
    const input=$('filmFile'),files=new DataTransfer();
    files.items.add(new File([file],'under-pressure.json',{type:'application/json'}));
    await click('filmOpen');input.files=files.files;await input.onchange();
    check(sequenceState.entries[0].id!==entries[0].id && sequenceState.entries.length===6,'Save film and Open film restore all six scenes');
    $('sequenceTimeline').querySelectorAll('.scene-tile')[3].click();await click('sequenceEdit');
    check(project.name===handoff.name && project.figures.every(f=>f.dialogue[0].mouth.length),'Edit scene restores both baked lines');
    check(JSON.stringify(project.figures[1].face)===JSON.stringify(reactions.face) && project.figures[1].autoBlink &&
      project.figures[1].eyeDrift,'Expression cues and automatic movement survive Save film and Open film');
    $('figureSel').selectedIndex=1;$('figureSel').dispatchEvent(new Event('change'));
    $('facePanel').open=true;
    seekFrame(54);
    check($('expressionGrid').querySelector('[aria-pressed=true]').textContent==='Surprised','Frame 55 shows the caller’s surprise');
    seekFrame(85);
    check($('expressionGrid').querySelector('[aria-pressed=true]').textContent==='Sad','Frame 86 shows the caller’s disappointment');
    seekFrame(44);$('prevFrameBtn').click();
    check(attachmentAt(currentProp(),frameIndex).hand==='right','Prev shows the giver holding the cup');
    $('nextFrameBtn').click();
    check(frameIndex===44 && attachmentAt(currentProp(),frameIndex).hand==='left','Next shows the recipient on frame 45');
    await click('sequenceEdit');
    const mp4=!!document.body.dataset.mp4;
    if(mp4){
      check(!!mp4Mime,'MP4 recorder available');
      $('sequenceFormat').value='MP4';
    }else{
      await click('sequencePlay');
      const video=$('sequenceVideo');
      check(!video.paused && video.duration===60 && video.videoWidth===1080 && video.videoHeight===1920,'Full portrait preview starts and lasts 60 seconds');
      await new Promise((ok,fail)=>{video.onended=ok;video.onerror=()=>fail(Error('Preview failed'));});
      check(video.ended,'Preview plays to the end');
      $('sequenceClose').click();await new Promise(r=>setTimeout(r,80));
    }
    await click('sequenceExport');
    if(mp4){$('mp4Save').click();$('mp4ShareClose').click();}
    downloadBlob=original;
    if(mp4)check(movie?.type.startsWith('video/mp4'),'MP4 export completed');
    else check(movie===sequenceMovie.blob && movie.type.startsWith('video/webm'),'WebM export uses the reviewed preview');
    const audio=await new OfflineAudioContext(2,48000,48000).decodeAudioData(await movie.arrayBuffer());
    measure.audio=audio.duration;
    function rms(start,end){
      const channel=audio.getChannelData(0).subarray(Math.round(start*audio.sampleRate),Math.round(end*audio.sampleRate));
      return Math.sqrt(channel.reduce((sum,v)=>sum+v*v,0)/channel.length);
    }
    measure.levels=[[.3,1.8],[31.9,33.4],[34,35.2],[36.1,36.75]].map(([a,b])=>rms(a,b));
    check(Math.abs(audio.duration-60)<(mp4?1/12:.025) && measure.levels.every(v=>v>.002),'Decoded audio contains the ring, bus and both voices');
    const player=document.createElement('video'),url=URL.createObjectURL(movie);
    player.muted=true;
    const ready=new Promise((ok,fail)=>{player.onloadeddata=ok;player.onerror=fail;});
    player.src=url;await ready;
    measure.duration=player.duration;
    check(Math.abs(player.duration-60)<1/12 && player.videoWidth===1080 && player.videoHeight===1920,
      'Portrait export lasts a minute within one animation frame');
    const small=document.createElement('canvas');small.width=180;small.height=320;
    const c=small.getContext('2d');let worst=0;
    const margin=mp4?.2:.04;
    for(const time of [1,...[8,18,28,38,50].flatMap(t=>[t-margin,t+margin]),31.71,32.4,34.54,36.5,48.6,57,58.5,60-margin]){
      const seek=new Promise(ok=>player.onseeked=ok);player.currentTime=time;await seek;
      film.draw(c,180,320,film.frameAt(time));
      const expected=c.getImageData(0,0,180,320).data;
      c.drawImage(player,0,0,180,320);
      const decoded=c.getImageData(0,0,180,320).data;
      worst=Math.max(worst,decoded.reduce((sum,v,i)=>sum+Math.abs(v-expected[i]),0)/decoded.length);
    }
    URL.revokeObjectURL(url);measure.maxPixelError=worst;
    check(worst<6,'Decoded video matches the editor across every transition and the ending');
    await report({ok:true,inspection:inspection()});
  }catch(e){await report({ok:false,error:String(e.stack||e),status:$('sequenceProgress').textContent,inspection:inspection()});}
})();
