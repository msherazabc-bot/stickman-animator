'use strict';

(async()=>{
  const checks=[];
  function check(ok,message){if(!ok)throw Error(message);checks.push(message);}
  const click=id=>$(id).onclick();
  const order=$('sequenceOrder');
  async function downloaded(name){
    for(let i=0;i<100;i++){
      const r=await fetch('/'+name,{cache:'no-store'});
      if(r.ok)return r.blob();
      await new Promise(ok=>setTimeout(ok,100));
    }
    throw Error('Download missing: '+name);
  }
  async function openFile(blob){
    await click('filmOpen');
    const transfer=new DataTransfer();transfer.items.add(new File([blob],'stickman-film.json',{type:'application/json'}));
    $('filmFile').files=transfer.files;await $('filmFile').onchange();
  }
  // Move only the stage handles. The pickup key keeps the cup upright.
  function liftCup(){
    $('stageView').value='4';$('stageView').dispatchEvent(new Event('change'));
    const capture=canvas.setPointerCapture;canvas.setPointerCapture=()=>{};
    try{
      for(let i=52;i<=66;i++){
        seekFrame(i);const hand=computeJoints(curPose(),curFig().look).haR;
        const weight=easeInOut(Math.min(1,(i-51)/7,(66-i)/5));
        const cam=cameraAt(i),r=canvas.getBoundingClientRect();
        const client=(x,y)=>({clientX:r.left+(stageW/2+(x-stageW/2-cam.camX)*cam.camZoom)*r.width/stageW,
          clientY:r.top+(stageH/2+(y-stageH/2-cam.camY)*cam.camZoom)*r.height/stageH});
        if(weight>0){
          for(const [type,dy] of [['pointerdown',0],['pointermove',-20*weight],['pointerup',-20*weight]]){
            canvas.dispatchEvent(new PointerEvent(type,{pointerId:1,isPrimary:true,pointerType:'mouse',button:0,bubbles:true,...client(hand.x,hand.y+dy)}));
          }
        }
        const key=attachmentAt(currentProp(),i);
        if(!key.lockAngle || key.frame!==50 || propTransform(key,i).angle!==0)
          throw Error('Cup tilted or needed an extra key at frame '+(i+1));
      }
    }finally{canvas.setPointerCapture=capture;}
  }
  function pixels(source){
    const c=document.createElement('canvas');c.width=135;c.height=240;
    const ctx=c.getContext('2d');ctx.drawImage(source,0,0,135,240);return ctx.getImageData(0,0,135,240).data;
  }
  const phase=await (await fetch('/film-phase')).text();
  try{
    $('sequencePanel').closest('.panel').open=true;$('sequencePanel').parentElement.open=true;$('sequencePanel').open=true;
    await new Promise(ok=>setTimeout(ok,80));while(sequenceBusy)await new Promise(ok=>setTimeout(ok,20));
    if(phase==='save'){
      localStorage.setItem('film-profile','save');
      for(let i=0;i<2;i++){order.selectedIndex=0;await click('sequenceRemove');}
      for(const source of ['phone','bus']){$('sequenceSource').value=source;await click('sequenceAdd');}
      await click('filmSave');
      const f=JSON.parse(await (await downloaded('stickman-film.json')).text());
      check(f.scenes.map(e=>e.name).join('|')==='The Call|Right on Time' && f.scenes.every(e=>e.scene.figures[0].frames.length===96 && !e.demo),'Saved file contains the ordered editable projects');
      const bus=f.scenes[1].scene;
      check(Object.values(bus.dialogueAssets).every(a=>a.data.startsWith('data:')) && bus.figures.every(a=>a.dialogue[0].mouth.length),
        'Saved demo includes dialogue audio and baked mouth timing');
    }else{
      check(localStorage.getItem('film-profile')===null && (await readSequence()).state.revision==='starter' && !$('libraryList').length,'Second Edge profile starts with no saved scenes or sequence');
      const film=await downloaded('original-film');await openFile(film);
      check(sequenceState.entries.length===2 && sequenceState.entries.every(e=>e.scene&&!e.demo) && $('sequenceStatus').textContent.includes('16 s'),'Open film restores both snapshots and timing in the fresh browser');
      const rows=$('sequenceTimeline').querySelectorAll('.scene-tile');
      check(rows.length===2 && rows[0].textContent.includes('The Call') && rows[1].textContent.includes('Right on Time') &&
        rows[1].textContent.includes('0:08') && [...rows].every(row=>row.querySelector('canvas').height===200),
        'Reopened film rebuilds both previews and the eight-second join');
      const importedRevision=sequenceState.revision;
      const bad=JSON.parse(await film.text());bad.scenes[1].scene.dialogueAssets={};
      await openFile(new Blob([JSON.stringify(bad)]));
      check((await readSequence()).state.revision===importedRevision && $('sequenceStatus').textContent.includes('recording'),'Incomplete film leaves the previous sequence intact');

      order.selectedIndex=0;await click('sequenceEdit');
      const beforeCut=pixels(exportCanvas(540,960,95));
      order.selectedIndex=1;await click('sequenceEdit');
      check(project.name==='Right on Time' && $('sequenceEdit').textContent==='Update scene','Imported bus-stop entry opens in the normal scene editor');
      const afterCut=pixels(exportCanvas(540,960,0)),cup=currentProp();
      const original=propTransform(attachmentAt(cup,58),58),oldImage=pixels(exportCanvas(540,960,58));
      liftCup();const higher=propTransform(attachmentAt(cup,58),58);
      check(Math.abs(original.y-491)<.01 && Math.abs(higher.y-471)<2 && Math.abs(higher.angle)<.01,'Changed the commuter’s cup lift by 20 stage units and kept it upright');
      const edited=pixels(exportCanvas(540,960,58));
      await click('sequenceExport');
      check(sequenceState.entries[1].editRevision && sequenceMovie?.seconds===16,'Export includes the current film scene edit');
      const movie=await downloaded('stickman-sequence.webm'),url=URL.createObjectURL(movie),video=document.createElement('video');
      try{
        video.muted=true;
        const ready=new Promise((ok,fail)=>{video.onloadeddata=ok;video.onerror=fail;});video.src=url;await ready;
        check(Math.abs(video.duration-16)<.001 && video.videoHeight===1920,'Exported film decodes as a 16-second portrait WebM');
        for(const [seconds,reference] of [[7.96,beforeCut],[8.01,afterCut],[8+58.5/12,edited]]){
          const seek=new Promise(ok=>video.onseeked=ok);video.currentTime=seconds;await seek;
          const got=pixels(video);let sum=0,editErr=0,oldErr=0;
          for(let i=0;i<got.length;i++){
            sum+=Math.abs(got[i]-reference[i]);
            if(reference===edited && Math.abs(edited[i]-oldImage[i])>40){editErr+=Math.abs(got[i]-edited[i]);oldErr+=Math.abs(got[i]-oldImage[i]);}
          }
          check(sum/got.length<5 && (reference!==edited || editErr<oldErr*.3),'Decoded frame matches at '+seconds.toFixed(3)+' seconds');
        }
      }finally{video.removeAttribute('src');video.load();URL.revokeObjectURL(url);}
      const audio=await new OfflineAudioContext(2,48000,48000).decodeAudioData(await movie.arrayBuffer());
      const data=audio.getChannelData(0),peak=(a,b)=>data.subarray(a*48000,b*48000).reduce((m,v)=>Math.max(m,Math.abs(v)),0);
      check(Math.abs(audio.duration-16)<.025 && peak(.3,1.7)>.01 && peak(7.9,8.1)<.002 && peak(13.3,14)>.01 && peak(14.8,15.3)>.01,'Ring and both dialogue lines survive the portable round trip');
      const prior=sequenceState.entries[1].scene.figures[0].frames[58].faR;
      await click('filmSave');const revised=await downloaded('stickman-film.json');
      const revisedDoc=JSON.parse(await revised.text());
      const revisedScene=revisedDoc.scenes[1].scene;
      check(revisedScene.figures[0].frames[58].faR===prior && revisedScene.props[0].keys.length===3 &&
        attachmentAt(revisedScene.props[0],58).lockAngle,'Saved revised film carries the edited arm pose and one locked pickup');
      await click('filmOpen');await click('filmExample');order.selectedIndex=1;await click('sequenceEdit');
      const preset=propTransform(attachmentAt(currentProp(),58),58);
      check(sequenceState.entries[0].name==='The Call' && Math.abs(preset.y-471)<.01,'Built-in two-scene example opens with its higher cup lift and no file');
      check($('sequenceTimeline').querySelector('.sequence-join select').value==='dissolve','Built-in example uses a dissolve');
      const fixture=JSON.parse(await film.text()),scene=fixture.scenes[1].scene;
      fixture.scenes[1].transition='dissolve';
      const art=document.createElement('canvas');art.width=art.height=16;
      art.getContext('2d').fillRect(2,2,12,12);
      const image=art.toDataURL();
      scene.bgImage=image;scene.props.push({name:'Sign',kind:'png',image,keys:[stageKey(0,300,350)]});
      const [voice,music]=Object.values(scene.dialogueAssets);
      scene.media={voice,music};scene.effectAssets={'test-sound':voice};
      scene.effects=[{name:'Sound',source:'test-sound',start:1,end:4,offset:0,volume:.4}];
      await openFile(new Blob([JSON.stringify(fixture)]));
      let resaved;const download=downloadBlob;
      try{downloadBlob=blob=>{resaved=blob;};await click('filmSave');}finally{downloadBlob=download;}
      const entry=JSON.parse(await resaved.text()).scenes[1],restored=entry.scene;
      check(entry.transition==='dissolve','Dissolve survives opening and resaving a film');
      check(restored.bgImage===image && restored.props.at(-1).image===image && restored.media.voice.data===voice.data &&
        restored.media.music.data===music.data && restored.effectAssets['test-sound'].data===voice.data,
        'Imported artwork, voice, music and custom effect survive opening and resaving');
    }
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,phase,checks})});
  }catch(err){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,phase,checks,error:String(err.stack||err),status:$('sequenceStatus').textContent})});}
})();
