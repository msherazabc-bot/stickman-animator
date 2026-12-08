'use strict';
(async()=>{
 const checks=[],check=(ok,label)=>{if(!ok)throw Error(label+' / '+$('speechHint').textContent);checks.push(label);};
 const change=(id,v)=>{$(id).value=v;$(id).dispatchEvent(new Event('change'));};
 try{
  await $('benchDemo').onclick();stop();seekFrame(0);
  $('lineSpeaker').closest('details').open=true;
  check($('typedVoice').checkVisibility() && $('typedVoice').value==='samir','Samir selectable in Beginner');
  const a=curFig(),n=a.dialogue.length;
  $('lineText').value='Assalamu Alaikum';
  await $('hearSpeech').onclick();
  check(!!spokenPreview && a.dialogue.length===n,'Audition without placing a clip');
  await $('addSpeech').onclick();
  check(a.dialogue.length===n+1 && selectedBlock.mouth.some(x=>x>.15) && selectedBlock.subtitle==='Assalamu Alaikum','Spoken line with lip-sync');
  await $('addSpeech').onclick();
  check(a.dialogue.length===n+1 && $('speechHint').textContent.includes('empty range'),'Overlap prevented');
  change('lineSpeaker',1);check($('typedVoice').value==='osaka','Osaka has a separate voice');
  seekFrame(72);$('lineText').value='مرحبا يا صديقي';
  await $('addSpeech').onclick();
  check(selectedBlock?.speechVoice==='osaka' && selectedBlock.start===72,'Arbitrary Arabic text');
  seekFrame(132);$('lineText').value='The bus is here.';
  await $('addSpeech').onclick();
  check(selectedBlock?.start===132 && selectedBlock.mouth.some(x=>x>.2),'English speech');
  change('typedVoice','samir');change('lineSpeaker',0);change('typedVoice','osaka');
  await openProject(JSON.parse(snapshot()));
  check(project.figures[0].speechVoice==='osaka' && project.figures[1].speechVoice==='samir','Independent preferences reopen');
  check(project.figures.every(f=>f.dialogue.every(l=>getEffectBuffer(l.source)?.duration>0)),'Audio reopens without regeneration');
  const ctx=new OfflineAudioContext(2,48000*9,48000);scheduleMix(ctx,ctx.destination,0,9,0);
  const samples=(await ctx.startRendering()).getChannelData(0);
  check([0,3,5.5].every(s=>samples.subarray(s*48000,(s+1.4)*48000).some(v=>Math.abs(v)>.01)),'All three lines in export mix');
  change('lineSpeaker',0);$('castSave').click();$('castLibrary').value='Samir';await $('castAdd').onclick();
  check(curFig().speechVoice==='osaka' && $('typedVoice').value==='osaka','Cast reuses chosen voice');
  await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
 }catch(e){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:e.stack})});}
})();
