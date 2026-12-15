'use strict';
(async()=>{
 const checks=[],check=(ok,label)=>{if(!ok)throw Error(label+' / '+$('speechHint').textContent);checks.push(label);};
 const change=(id,v)=>{$(id).value=v;$(id).dispatchEvent(new Event('change'));};
 try{
  await $('benchDemo').onclick();stop();seekFrame(0);
  $('lineSpeaker').closest('details').open=true;
  check($('localSpeech').checked&&$('delivery').value==='Neutral'&&!$('phoneSync').checked,'Offline and original delivery defaults');
  const originalFetch=window.fetch,remote=[];
  window.fetch=(url,...rest)=>{
    if(/^https?:/.test(String(url))&&new URL(url).origin!==location.origin){remote.push(url);throw Error('External request');}
    return originalFetch(url,...rest);
  };
  speechFiles.missingTest=['https://invalid.example/missing',''];
  let blocked=false;
  try{await speechResource('missingTest');}catch(e){blocked=e.message.includes('Missing local');}
  delete speechFiles.missingTest;
  check(blocked&&!remote.length,'Missing voice pack does not download');
  const actor=curFig(),count=actor.dialogue.length;
  change('speechLang','en');change('typedVoice','mina');change('delivery','Auto');
  $('phoneSync').click();$('lineText').value='Mum, move over!';
  check(voiceDelivery({},0,'Hello!')==='Happy'&&voiceDelivery({face:[{frame:0,expression:expressionPreset('Sad')}]},0,'Hello!')==='Sad','Expression takes priority over punctuation');
  await $('hearSpeech').onclick();
  check(spokenPreview&&actor.dialogue.length===count&&!remote.length,'Local preview without inserting');
  const preview=spokenPreview.buffer;
  await $('addSpeech').onclick();
  const line=selectedBlock;
  check(actor.dialogue.length===count+1&&line.speechVoice==='mina'&&getEffectBuffer(line.source)===preview,'Same preview and recording');
  check(line.visemes.length===line.mouth.length&&line.visemes.includes('m')&&line.visemes.includes('o'),'Speech engine phonemes mapped to source ticks');
  const wav=await (await fetch(project.dialogueAssets[line.source].data)).arrayBuffer();
  check(line.delivery&&new DataView(wav).getUint32(24,true)!==22050,'Auto delivery baked into the saved WAV');
  const probe={...actor,dialogue:[{...line,visemes:'ooooo',mouth:[.5,.5,.5,.5,.5]}]};
  check(speakingPose(probe,0).roundedSpeech,'Rounded vowel');
  probe.dialogue[0].visemes='mmmmm';
  check(speakingPose(probe,0).mouth===0,'Lip closure');
  probe.dialogue[0].mouthEdits={[mouthTicks(line,0).mid]:.72};
  check(speakingPose(probe,0).mouth===.72,'Manual correction wins');
  check(!$('lineMix').hidden&&$('lineWave').getBoundingClientRect().width>0,'Waveform visible');
  const canvas=$('lineWave'),rect=canvas.getBoundingClientRect(),total=+$('lineLast').max;
  canvas.setPointerCapture=()=>{};
  const point=x=>({button:0,isPrimary:true,pointerId:7,clientX:rect.left+(Math.floor(total*x)+.5)*rect.width/total});
  canvas.onpointerdown(point(.8));canvas.onpointermove(point(.2));canvas.onlostpointercapture();
  check(+$('lineFirst').value===Math.floor(total*.2)+1&&+$('lineLast').value===Math.floor(total*.8)+1,'Reverse drag selects a range');
  $('lineFull').click();
  check(+$('lineFirst').value===1&&+$('lineLast').value===total,'Restore full range');
  $('lineFirst').value=3;$('lineFirst').oninput();$('lineGain').value=75;
  await $('lineListen').onclick();
  check(monitor&&line.offset===0&&line.volume===1,'Listen is non-destructive');
  await $('lineApply').onclick();
  check(line.offset===2/project.fps&&line.volume===.75&&line.end===total-3,'Apply trim and volume');
  $('undoBtn').click();
  check(curFig().dialogue.find(l=>l.source===line.source)?.offset===0,'Undo trim');
  $('redoBtn').click();
  editorMode('advanced');
  $('musicBtn').closest('details').open=true;
  $('effectChoice').closest('details').open=true;
  check($('duckMusic').checkVisibility()&&$('effectChoice').checkVisibility(),'Advanced mix controls visible');
  // Redo decodes all media asynchronously before replacing the old buffer cache.
  for(let n=0;n<500&&getEffectBuffer(line.source)===preview;n++)await new Promise(resolve=>setTimeout(resolve,20));
  check(getEffectBuffer(line.source)&&getEffectBuffer(line.source)!==preview,'Redo restored audio');
  const files=new DataTransfer();
  files.items.add(new File([wav],'music-test.wav',{type:'audio/wav'}));
  $('musicInput').files=files.files;
  $('musicInput').dispatchEvent(new Event('change'));
  for(let n=0;n<250&&music.name!=='music-test.wav';n++)await new Promise(resolve=>setTimeout(resolve,20));
  $('musicVol').value=.6;$('musicVol').dispatchEvent(new Event('input'));
  check(music.name==='music-test.wav'&&music.volume===.6,'Load local music and set base volume '+music.name+' '+music.volume+' '+$('status').textContent);
  $('duckMusic').click();change('duckLevel',25);
  check(project.duckLevel===25,'Ducking control');
  for(const id of ['steps','knock','sweep','glass','bell']){
    change('effectChoice',id);$('listenEffect').click();
    check(effectPreview?.buffer.getChannelData(0).some(v=>Math.abs(v)>.05),'Audition '+id);
    stopEffectPreview();
  }
  seekFrame(500);$('addEffect').click();
  check(selectedBlock?.source==='bell','Place chime');
  const saved=JSON.parse(snapshot());
  await openProject(saved);
  const restored=project.figures[0].dialogue.find(l=>l.source===line.source);
  check(restored.visemes===line.visemes&&restored.offset===2/project.fps&&getEffectBuffer(restored.source),'Reopen trimmed phoneme recording');
  check(project.duckLevel===25&&$('duckMusic').checked&&project.effects.some(e=>e.source==='bell'),'Reopen ducking and sounds');
  const part=await prepareSequenceScene({scene:JSON.parse(snapshot())});
  check(music.buffer&&part.media.music&&part.media.volume===.6&&part.scene.duckLevel===25,'Reopen music in editor and film');
  check(part.media.effect('bell').duration>1,'Film audio resolves preset');
  async function mix(from,level){
    const ctx=new OfflineAudioContext(1,48000,24000),music=ctx.createBuffer(1,96000,24000),silent=ctx.createBuffer(1,48000,24000);
    music.getChannelData(0).fill(.5);
    const actor=(start,end,volume=1)=>({dialogue:[{start,end,offset:0,volume}]});
    const scene={fps:100,duckLevel:level,figures:[actor(50,99),actor(80,119),actor(160,179,0)]};
    scheduleMix(ctx,ctx.destination,from,from+2,0,{scene,music,volume:.8,effect:()=>silent});
    const data=(await ctx.startRendering()).getChannelData(0);
    return t=>data[Math.round(t*24000)];
  }
  const full=await mix(0,25),partial=await mix(.9,25),original=await mix(0),near=(a,b)=>Math.abs(a-b)<.002;
  check(near(full(.1),.4)&&near(full(.46),.25)&&near(full(.9),.1)&&near(full(1.32),.25)&&near(full(1.7),.4),'Attack, overlapping lines, release and muted speaker');
  check(near(partial(0),full(.9))&&near(partial(.42),full(1.32))&&near((await mix(1.32,25))(0),.25),'Seek and export chunk envelope');
  check(near(original(.9),.4)&&near((await mix(0,0))(.9),0),'Legacy mix and fully ducked mix');
  change('speechLang','en-GB');change('delivery','Sad');
  $('lineText').value='Hello Mum.';
  const pos=sceneLength()-1;
  placeEffect(pos+10);
  await $('addSpeech').onclick();
  check(selectedBlock?.speechLang==='en-GB'&&selectedBlock.delivery==='Sad'&&selectedBlock.visemes?.includes('m'),'Kokoro keeps phonemes after tokenization');
  check(!remote.length,'No remote fetch');
  await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
 }catch(e){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:e.stack||String(e)})});}
})();
