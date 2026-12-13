'use strict';

(async()=>{
  editorMode('advanced');
  const checks=[],measure={};
  function check(ok,message){if(!ok)throw Error(message);checks.push(message);}
  async function waitFor(test){
    const end=performance.now()+15000;
    while(!test()){if(performance.now()>end)throw Error('Timed out waiting for editor');await new Promise(r=>setTimeout(r,25));}
  }
  const order=$('sequenceOrder');
  const strip=$('sequenceTimeline'),tiles=()=>[...strip.querySelectorAll('.scene-tile')];
  const join=()=>strip.querySelector('.sequence-join select');
  async function drag(from,to,cancel=false){
    const tile=tiles()[from],target=tiles()[to];
    const middle=el=>el.getBoundingClientRect().top+el.offsetHeight/2;
    // Synthetic pointer events do not create a browser pointer capture.
    tile.setPointerCapture=()=>{};
    const fire=(type,y)=>tile.dispatchEvent(new PointerEvent(type,{pointerId:7,isPrimary:true,
      pointerType:'mouse',bubbles:true,clientY:y,clientX:tile.getBoundingClientRect().left+12}));
    fire('pointerdown',middle(tile));fire('pointermove',middle(target));
    check(target.classList.contains(from>to?'drop-before':'drop-after'),'Drag marks the destination');
    if(cancel)document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));
    fire('pointerup',middle(target));delete tile.setPointerCapture;
    await waitFor(()=>!sequenceBusy);
  }
  async function edit(id){await $(id).onclick();}
  function pixels(image){
    const canvas=document.createElement('canvas');canvas.width=135;canvas.height=240;
    const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,135,240);return ctx.getImageData(0,0,135,240).data;
  }
  async function sceneRef(button,frames){
    await $(button).onclick();stop();
    const duration=sceneLength()/project.fps,offline=new OfflineAudioContext(2,duration*48000,48000);
    scheduleMix(offline,offline.destination,0,duration,0);
    return {images:frames.map(i=>pixels(exportCanvas(540,960,i))),audio:(await offline.startRendering()).getChannelData(0)};
  }
  function envelope(data){
    const values=[];
    for(let k=0;k<data.length;k+=240){
      let energy=0;for(let j=k;j<Math.min(k+240,data.length);j++)energy+=data[j]**2;
      values.push(Math.sqrt(energy/240));
    }
    return values;
  }
  function dissolveSamples(phone,bus){
    const mix=(a,b,weight)=>a.map((value,i)=>Math.round(value*(1-weight)+b[i]*weight));
    return [[7.79,mix(phone.images[2],bus.images[0],.25)],
      [8.04,mix(phone.images[1],bus.images[0],.5)],
      [8.29,mix(phone.images[1],bus.images[3],.75)]];
  }
  async function checkMp4(phone,bus){
    if(!mp4Mime){
      check($('sequenceFormatLabel').hidden,'Unsupported MP4 selector stays hidden');
      return;
    }
    check(!$('sequenceFormatLabel').hidden && $('sequenceFormat').value==='WebM','WebM is the default with MP4 available');
    $('sequenceFormat').value='MP4';
    const original=downloadBlob;
    let movie,name;
    try{
      downloadBlob=(blob,filename)=>{movie=blob;name=filename;};
      await edit('sequenceExport');
      check($('mp4Share').open && !movie,'Sequence opens Share before saving');
      $('mp4Save').click();$('mp4ShareClose').click();
    }finally{downloadBlob=original;}
    check(name==='stickman-sequence.mp4' && movie.type.startsWith('video/mp4'),'Sequence exports an MP4 after WebM preview');
    const bytes=await movie.arrayBuffer();
    check(new TextDecoder().decode(bytes.slice(4,8))==='ftyp','Export has an MP4 file header');
    const video=document.createElement('video'),url=URL.createObjectURL(movie);
    try{
      video.muted=true;
      const loaded=new Promise((ok,fail)=>{video.onloadeddata=ok;video.onerror=()=>fail(Error('Cannot decode MP4'));});
      video.src=url;await loaded;
      measure.mp4={mime:movie.type,duration:video.duration};
      const audio=await new OfflineAudioContext(2,48000,48000).decodeAudioData(bytes);
      const sound=envelope(audio.getChannelData(0));
      measure.mp4.audio=audio.duration;
      const peak=(a,b)=>Math.max(...sound.slice(a*200,b*200));
      check(peak(.3,1.7)>.005 && peak(7.9,8.1)<.002 && peak(13.3,14)>.005 && peak(14.8,15.3)>.005,
        'MP4 contains the phone ring and both bus-stop lines with silence at the cut');
      for(const [seconds,expected] of dissolveSamples(phone,bus)){
        const seek=new Promise((ok,fail)=>{video.onseeked=ok;video.onerror=()=>fail(Error('MP4 seek failed'));});
        video.currentTime=seconds;await seek;
        const got=pixels(video);
        measure.mp4[seconds]=got.reduce((n,v,i)=>n+Math.abs(v-expected[i]),0)/got.length;
      }
      check(video.videoWidth===1080 && video.videoHeight===1920 && Math.abs(video.duration-16)<1/12 &&
        Math.abs(audio.duration-16)<1/12,'MP4 picture and sound last 16 seconds within one animation frame');
      check([7.79,8.04,8.29].every(t=>measure.mp4[t]<5),'MP4 dissolves from the caller to the bus stop around 8 seconds');
    }finally{video.removeAttribute('src');video.load();URL.revokeObjectURL(url);}
  }
  try{
    $('sequencePanel').closest('.panel').open=true;$('sequencePanel').parentElement.open=true;$('sequencePanel').open=true;
    await new Promise(r=>setTimeout(r,50));await waitFor(()=>!sequenceBusy);
    if(!sessionStorage.getItem('sequence-phase')){
      check(sequenceState.entries.map(e=>e.name).join('|')==='The Call|Right on Time','Starter sequence has both demos in story order');
      const stills=tiles().map(t=>t.querySelector('canvas'));
      await waitFor(()=>stills.length===2 && stills.every(c=>c.height===200));
      check(stills[0].toDataURL()!==stills[1].toDataURL() && tiles()[1].textContent.includes('0:08') && order.hidden,
        'Distinct scene thumbnails and second start time appear in the compact timeline');
      tiles()[1].click();
      check(order.value==='bus' && tiles()[1].getAttribute('aria-pressed')==='true','Clicking a thumbnail selects the scene');
      await drag(1,0,true);
      check(tiles()[0].dataset.id==='phone' && !strip.querySelector('.dragging,.drop-before'),'Escape cancels a drag');
      await drag(1,0);
      check(tiles()[0].dataset.id==='bus' && tiles()[0].textContent.includes('0:00') && join().value==='cut','Dragging up updates order, start time and join');
      await drag(0,1);
      check(tiles()[1].dataset.id==='bus' && join().value==='dissolve','Dragging back restores the incoming dissolve');
      await edit('sequencePlay');
      check(!$('sequenceVideo').paused && $('sequenceVideo').duration===16,'Starter film plays directly from a fresh library');
      $('sequenceClose').click();await waitFor(()=>$('sequenceVideo').hidden);
      for(const [button,name] of [['phoneDemo','Phone take'],['sampleBtn','Bus take']]){
        await $(button).onclick();stop();$('libraryName').value=name;await edit('libraryCreate');
        $('sequenceSource').value=libraryPrefix+name;await edit('sequenceAdd');
      }
      order.selectedIndex=0;order.onchange();
      check(!order.hidden && strip.scrollTop<1 && tiles()[0].getAttribute('aria-pressed')==='true','Jump to scene reveals the selection in a longer film');
      await edit('sequenceRemove');order.selectedIndex=0;await edit('sequenceRemove');
      order.selectedIndex=1;await edit('sequenceUp');
      check(order.options[0].text.endsWith('Bus take'),'Move up changes scene order');
      await edit('sequenceDown');
      check(sequenceState.entries.map(e=>e.name).join('|')==='Phone take|Bus take','Move down restores the requested cut');
      order.selectedIndex=1;order.onchange();
      const transition=join();
      check(!transition.disabled && transition.value==='cut','New scenes default to Cut');
      transition.value='dissolve';await transition.onchange();
      check(sequenceState.entries[1].transition==='dissolve','Dissolve is set on the incoming scene');
      // Verify that updating the library after adding a scene does not alter the film.
      project.titles=[];await edit('libraryUpdate');
      sessionStorage.setItem('sequence-phase',JSON.stringify(checks));location.reload();return;
    }
    checks.push(...JSON.parse(sessionStorage.getItem('sequence-phase')));
    check(order.length===2 && sequenceState.entries[1].scene.titles.length===1 && sequenceState.entries[1].transition==='dissolve' &&
      $('sequenceStatus').textContent.includes('16 s'),'Order, duration and captured library revisions survive reload');
    const phone=await sceneRef('phoneDemo',[0,95,93]),bus=await sceneRef('sampleBtn',[0,50,95,3]);
    seekFrame(36);const before=snapshot(),undos=undoStack.length;
    await edit('sequencePlay');
    const video=$('sequenceVideo');
    check(!video.hidden && !video.paused && video.videoWidth===1080 && video.videoHeight===1920 &&
      Math.abs(video.duration-16)<.001,'Native player starts one 16-second portrait film');
    const crossed=[];
    function sample(_,frame){
      if(frame.mediaTime>7.75 && frame.mediaTime<8.25)crossed.push(frame.mediaTime);
      if(!video.ended)video.requestVideoFrameCallback(sample);
    }
    video.requestVideoFrameCallback(sample);
    await new Promise((ok,fail)=>{video.onended=ok;video.onerror=fail;});
    check(crossed.some(t=>t<8)&&crossed.some(t=>t>=8)&&video.ended,'Preview plays across the dissolve and reaches the end');
    for(const [t,expected] of [[.04,phone.images[0]],...dissolveSamples(phone,bus),[12.20,bus.images[1]],[15.96,bus.images[2]]]){
      const seek=new Promise(ok=>video.onseeked=ok);video.currentTime=t;await seek;
      const got=pixels(video),error=got.reduce((n,v,i)=>n+Math.abs(v-expected[i]),0)/got.length;
      measure[t]=+error.toFixed(2);check(error<5,'Picture at '+t+' s matches the expected picture');
    }
    const previewMovie=await (await fetch(video.currentSrc)).blob();
    $('sequenceClose').click();await waitFor(()=>video.hidden);
    let movie,name;const original=downloadBlob;
    try{downloadBlob=(blob,n)=>{movie=blob;name=n;};await edit('sequenceExport');}finally{downloadBlob=original;}
    const bytes=await movie.arrayBuffer(),previewBytes=new Uint8Array(await previewMovie.arrayBuffer()),exportBytes=new Uint8Array(bytes);
    check(name==='stickman-sequence.webm' && exportBytes.length===previewBytes.length &&
      exportBytes.every((b,i)=>b===previewBytes[i]),'Export contains the exact movie played in the preview');
    const decoder=new OfflineAudioContext(2,48000,48000),audio=await decoder.decodeAudioData(bytes);
    const got=envelope(audio.getChannelData(0)),ref=[...envelope(phone.audio),...envelope(bus.audio)];
    check(Math.abs(audio.duration-16)<.025 && got.slice(1570,1630).every(v=>v<.001),'Soundtrack spans the film and stays silent across the cut');
    for(const [label,start,end] of [['Ring',.25,2],['Bench tap',6.08,6.35],['Question',13.25,14.5],['Yep',14.75,15.45]]){
      let best=0,shift=0;
      for(let d=-12;d<=12;d++){
        let xy=0,xx=0,yy=0;
        for(let i=Math.floor(start*200);i<Math.ceil(end*200);i++){
          const x=ref[i],y=got[i+d];xx+=x*x;yy+=y*y;xy+=x*y;
        }
        const score=xy/Math.sqrt(xx*yy);
        if(score>best){best=score;shift=d;}
      }
      measure[label]={correlation:+best.toFixed(3),offsetMs:shift*5};
      check(best>.92 && Math.abs(shift)<=4,label+' matches its source mix within 20 ms');
    }
    await checkMp4(phone,bus);
    check(snapshot()===before && frameIndex===36 && undoStack.length===undos,'Preview and export preserve the open scene, frame and undo history');
    const a=phonePickupDemo(),b=busStopDemo();a.fps=24;b.stage='16:9';b.fps=8;
    const film=await sequenceFilm([{scene:a},{scene:b}],new AbortController().signal,()=>{});
    const canvas=document.createElement('canvas');canvas.width=108;canvas.height=192;
    const c=canvas.getContext('2d');film.draw(c,108,192,96);
    check(film.time(96)===4 && film.time(97)===4.125 && film.duration===16 && film.frameAt(4)===96 &&
      c.getImageData(54,2,1,1).data[0]===0 && c.getImageData(54,80,1,1).data[0]>0,
      'Mixed frame rates keep source timing and landscape fits the portrait film');
    order.selectedIndex=1;order.onchange();
    const transition=join();
    transition.value='fade';await transition.onchange();
    check(!sequenceMovie,'Changing the transition clears the old preview');
    const fade=await sequenceFilm(sequenceState.entries,new AbortController().signal,()=>{});
    const brightness=t=>{
      fade.draw(c,108,192,fade.frameAt(t));
      return c.getImageData(0,0,108,192).data.reduce((n,v,i)=>n+(i%4===3?0:v),0);
    };
    check(brightness(8)===0 && brightness(7.75)>0 && brightness(7.75)<brightness(7.5) &&
      brightness(8.25)>0 && brightness(8.25)<brightness(8.5),'Fade through black darkens and restores the picture around 8 seconds');
    await edit('sequenceUp');
    check(order.selectedIndex===0 && strip.firstElementChild.matches('.scene-tile') && join().value==='cut','First scene has no incoming transition');
    await edit('sequenceDown');
    check(join().value==='fade','Transition follows its scene after reordering');
    order.selectedIndex=0;await edit('sequenceRemove');await edit('sequenceRemove');
    check($('sequencePlay').disabled && $('sequenceExport').disabled && $('sequenceFormat').disabled && !(await readSequence()).state.entries.length,'Empty sequence persists and disables play and export');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks,measure})});
  }catch(error){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,error:String(error.stack||error),checks,measure,message:$('sequenceProgress').textContent})});}
})();
