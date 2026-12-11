'use strict';
(async()=>{
  const checks=[];
  function check(ok,label){if(!ok)throw Error(label+' / '+speechHint.textContent);checks.push(label);}
  const change=(id,value)=>{$(id).value=value;$(id).dispatchEvent(new Event('change'));};
  const report=data=>fetch('/report',{method:'POST',body:JSON.stringify({...data,checks})});
  try{
    editorMode('advanced');await listTemplates('podcast');await $('templateStart').onclick();
    $('lineSpeaker').closest('details').open=true;
    change('speechLang','en-GB');$('lineText').value='After lunch, shall we walk through the park?';
    for(const profile of ['mina','hana','samir','osaka']){
      change('typedVoice',profile);await $('hearSpeech').onclick();
      check(spokenPreview?.buffer.duration>.5 && speechHint.textContent.includes('British English'),'Typed British preview for '+profile);
      stopSpeechPreview();
    }
    const lines=[
      [0,'en','mina','How do you say tomato?'],
      [1,'en-GB','samir','Tomato. How do you say it?'],
      [0,'en','mina','Tomato. Same soup, different vowels.']
    ];
    let next=7;project.camera[24*30]=null;
    for(const [who,lang,profile,text] of lines){
      change('lineSpeaker',who);change('speechLang',lang);change('typedVoice',profile);
      gotoFrame(next);$('lineText').value=text;await $('addSpeech').onclick();
      const cue=curFig().dialogue?.at(-1);
      check(cue?.subtitle===text && cue.speechLang===lang && cue.mouth.some(x=>x>.15),'Timed dialogue and lip-sync for '+text);
      next=cue.end+1+6;
    }
    project.camera.length=next+6;project.name='Same Soup';project.showDialogueSubs=true;
    const reply=project.figures[1].dialogue[0],last=project.figures[0].dialogue[1];
    check(project.figures.every(f=>f.face.some(c=>c.reaction?.podcastListener)) &&
      shotAt(reply.start).start===reply.start && shotAt(last.start).start===last.start,
      'Adding spoken lines in the studio automatically cuts to both replying speakers');
    const saved=snapshot();await $('saveBtn').onclick();await $('loadBtn').onclick();
    check(project.figures[1].speechLang==='en-GB' && project.figures[0].speechLang==='en','Independent accent choices reopen');
    const film=sceneFilm(0,sceneLength()-1,project.fps);
    const surface=Object.assign(document.createElement('canvas'),{width:960,height:540});
    const movie=await encodeTimedFilm(surface,film,true);
    const mix=await effectContext().decodeAudioData(await movie.arrayBuffer()),pcm=mix.getChannelData(0);
    for(const actor of project.figures)for(const cue of actor.dialogue){
      const at=f=>Math.floor(mix.sampleRate*f/project.fps);
      check(pcm.subarray(at(cue.start),at(cue.end+1)).some(v=>Math.abs(v)>.025),'Decoded MP4 contains '+actor.name+'’s line at frame '+(cue.start+1));
    }
    await report({ok:true,editableScene:saved,movie:(await encodeFile(movie)).data.split(',')[1]});
  }catch(e){await report({ok:false,error:String(e.stack||e)});}
})();
