'use strict';
(async()=>{
  const checks=[];
  function check(ok,label){if(!ok)throw Error(label);checks.push(label);}
  const report=data=>fetch('/report',{method:'POST',body:JSON.stringify({...data,checks})});
  try{
    $('openTools').click();$('toolQuery').value='podcast';$('toolQuery').dispatchEvent(new Event('input'));
    $('toolGroups').querySelector('button').click();
    await new Promise(r=>setTimeout(r,120));while(libraryBusy)await new Promise(r=>setTimeout(r,20));
    $('templateList').value='podcast';$('templateList').onchange();await $('templateStart').onclick();
    check(project.scenery==='podcast' && stageW===960 && project.figures.length===2 && project.props.length===5,'Find tools opens a wide two-speaker set with five editable props');
    check(project.figures.every((f,i)=>f.frames[0].seatedOn===project.props[i].id && f.frames[0].facing===(i?'left':'right')),'Both speakers sit in their own armchairs facing each other');
    for(const [i,actor] of project.figures.entries()){
      const chair=project.props[i],seat=chair.keys[0],pose=actor.frames[0],dir=i?-1:1;
      check((seat.x-pose.hipX)*dir===25 && stagePropAt({x:seat.x-dir*40,y:seat.y+23})?.prop===chair,
        actor.name+' sits back in the cushion with a selectable armrest in front');
      const feet=computeJoints(pose,actor.look),stand=project.props[3+i].keys[0];
      check([feet.ftL,feet.ftR].every(foot=>(stand.x-foot.x)*dir>35),'Microphone base clears both shoes');
    }
    const still=()=>exportCanvas(960,540,0).toDataURL();
    const before=still(),micPositions=()=>project.props.slice(3).map(p=>propTransform(p.keys[0],0).x);
    const original=micPositions();$('propSelect').value=2;$('propSelect').onchange({target:$('propSelect')});
    $('propX').value=500;$('propApply').click();
    check(currentProp().keys[0].x===500 && micPositions().every((x,i)=>x===original[i]),'Moving the centre table leaves the side stands in place');
    $('undoBtn').click();check(still()===before,'Undo restores the set');
    const mic=project.props[3],clamp=propTransform(mic.keys[0],0);
    const bounds=canvas.getBoundingClientRect(),capture=canvas.setPointerCapture;canvas.setPointerCapture=()=>{};
    try{
      for(const type of ['pointerdown','pointermove','pointerup']){
        const dx=type==='pointerdown'?0:32;
        canvas.dispatchEvent(new PointerEvent(type,{pointerId:1,isPrimary:true,pointerType:'mouse',button:0,
          clientX:bounds.left+(clamp.x+dx)*bounds.width/stageW,clientY:bounds.top+clamp.y*bounds.height/stageH}));
      }
    }finally{canvas.setPointerCapture=capture;}
    check(currentProp().kind==='boomMic' && Math.abs(micPositions()[0]-original[0]-32)<1 && micPositions()[1]===original[1],'Dragging a stand moves only its microphone');
    $('undoBtn').click();check(still()===before,'Undo restores the side microphone');
    await $('saveBtn').onclick();await $('loadBtn').onclick();
    check(still()===before && project.props[4].mirror,'Save and reopen preserve the wide shot and mirrored microphone');
    check([...$('lineSpeaker').options].map(o=>o.textContent).join(' ').includes('Mina') &&
          [...$('lineSpeaker').options].some(o=>o.textContent.includes('Jules')),'Both speakers are available for dialogue');
    check($('podcastCuts').checked && !$('podcastCutsRow').hidden,'Automatic speaker cuts start enabled in the fresh studio');
    check($('podcastReactions').checked,'Automatic listener reactions start enabled in the fresh studio');
    await showGallery('examples');
    await [...$('galleryGrid').querySelectorAll('.scene-card')].find(b=>b.textContent.includes('Same Soup')).onclick();
    check(playing && project.name==='Same Soup' && hasSceneAudio(),'Gallery starts the voiced podcast example');
    $('stopBtn').click();
    const turns=project.figures.flatMap(f=>f.dialogue).sort((a,b)=>a.start-b.start);
    check(turns.length===3 && turns.map(t=>t.speechLang).join(',')==='en,en-GB,en' &&
      turns.every((t,i)=>getEffectBuffer(t.source)?.duration>.4 && t.mouth.some(x=>x>.15) && (!i || t.start>turns[i-1].end)),
      'The three embedded turns alternate accents with separate lip-sync and space for replies');
    const reply=turns[1].start,last=turns[2].start;
    const cutStarts=()=>project.shots.map(s=>s.start).join(',');
    const listenerCues=()=>project.figures.map(actor=>actor.face.find(c=>c.reaction?.podcastListener));
    const [brow,smile]=listenerCues().map(c=>c.frame);
    const expected=[0,reply,brow,last,smile].join(',');
    check(listenerCues().map(c=>c.reaction.name).join(',')==='Brow lift,Small smile' &&
      brow>reply && brow<turns[1].end && smile>last && smile<turns[2].end,'Question and closing line cue the two listeners while the other actor is speaking');
    check(cutStarts()===expected && cameraAt(reply-1).camZoom===1 && cameraAt(reply).camX>0 &&
      cameraAt(brow).camZoom===1 && cameraAt(last).camX<0 && cameraAt(smile).camX>0,'Wide opening, speaker close-ups and listener shots follow the exchange');
    const browFace=faceAt(project.figures[0],brow+9),smileFace=faceAt(project.figures[1],smile+9);
    check(browFace.shape.b10>15 && browFace.shape['b-10']===10 && !browFace.speaking &&
      smileFace.shape.smile>.65 && !smileFace.speaking,'Mina lifts one brow and Jules smiles without either listener speaking');
    for(const [i,start] of [reply,last].entries()){
      document.querySelectorAll('.shot-block')[i*2+1].click();
      check(frameIndex===start && cameraAt(start).camZoom>1.6,'Shots row seeks to the close-up at frame '+(start+1));
    }
    for(const [i,start] of [brow,smile].entries()){
      const name='Reaction · '+project.figures[i].name;
      [...document.querySelectorAll('.shot-block')].find(b=>b.textContent===name).click();
      check(frameIndex===start,name+' opens on the listener cue');
      $('playBtn').click();check(playing,'Play previews '+name);$('stopBtn').click();
    }
    const nudgeReply=()=>[...document.querySelectorAll('.time-block.dialogue')].find(b=>b.textContent===turns[1].name)
      .dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));
    nudgeReply();
    check(listenerCues()[0].frame===brow+1,'Nudging a reply moves the listener reaction with it');
    check(project.figures[1].dialogue[0].start===reply+1 && shotAt(reply+1).start===reply+1 && shotAt(reply).start===0,'Moving a reply moves its cut');
    $('undoBtn').click();check(cutStarts()===expected && project.figures[1].dialogue[0].start===reply,'Undo restores the dialogue and its cut together');
    $('podcastReactions').click();
    check(listenerCues().every(c=>!c) && cutStarts()===[0,reply,last].join(',') && project.figures[0].face.some(c=>c.look),
      'Switching off listener reactions preserves speaker close-ups and authored gaze');
    $('undoBtn').click();check(listenerCues()[0].frame===brow && cutStarts()===expected,'Undo restores listener reactions and their shots');
    $('podcastCuts').click();nudgeReply();
    check(!project.autoSpeakerCuts && cutStarts()===expected,'Turning off automatic cuts holds the existing shot timing');
    $('podcastCuts').click();check(shotAt(reply+1).start===reply+1,'Re-enabling automatic cuts picks up the edited reply');
    await showGallery('examples');await [...$('galleryGrid').querySelectorAll('.scene-card')].find(b=>b.textContent.includes('Same Soup')).onclick();
    $('stopBtn').click();await $('saveBtn').onclick();await $('loadBtn').onclick();
    check(cutStarts()===expected && $('podcastCuts').checked,'Save and reopen preserve automatic cuts and their exact frames');
    check($('podcastReactions').checked && listenerCues()[1].frame===smile,'Listener reactions reopen with the scene');
    const edited=structuredClone(project),[host,guest]=edited.figures;
    guest.dialogue[0].subtitle='I say tomato.';
    syncPodcastDialogue(edited);
    check(host.face.find(c=>c.frame===brow).reaction.name==='Small smile','Editing a question into a statement changes the listener cue');
    putFaceCue(host,brow,{reaction:reactionCue('Hesitate',edited.fps)});
    syncPodcastDialogue(edited);
    check(host.face.find(c=>c.frame===brow).reaction.name==='Hesitate' && !host.face.some(c=>c.reaction?.podcastListener),
      'An overlapping hand-authored reaction takes priority');
    const film=sceneFilm(0,sceneLength()-1,project.fps);
    const movie=await encodeTimedFilm(Object.assign(document.createElement('canvas'),{width:960,height:540}),film,true);
    const video=document.createElement('video'),url=URL.createObjectURL(movie);
    const sheet=document.createElement('canvas');sheet.width=960;sheet.height=270;
    try{
      await new Promise((ok,fail)=>{video.onloadeddata=ok;video.onerror=fail;video.src=url;});
      const sample=document.createElement('canvas');sample.width=160;sample.height=90;
      const context=sample.getContext('2d',{willReadFrequently:true});
      const output=f=>Math.ceil(f*film.fps/project.fps);
      const portraits=[output(brow+9),output(smile+9)];
      for(const [frame,mina,jules] of [[0,true,true],[output(reply)-1,true,true],[output(reply),false,true],
        [output(brow)-1,false,true],[output(brow),true,true],[portraits[0],true,true],
        [output(last)-1,true,true],[output(last),true,false],[output(smile)-1,true,false],
        [output(smile),false,true],[portraits[1],false,true]]){
        const seek=new Promise(ok=>video.onseeked=ok);video.currentTime=(frame+.4)/film.fps;await seek;
        context.drawImage(video,0,0,160,90);
        const pixels=context.getImageData(0,0,160,90).data;
        const drawing=exportCanvas(960,540,frame*project.fps/film.fps);
        context.drawImage(drawing,0,0,160,90);
        const preview=context.getImageData(0,0,160,90).data;
        const difference=pixels.reduce((sum,v,i)=>sum+Math.abs(v-preview[i]),0)/pixels.length;
        let dress=0,coat=0;
        for(let i=0;i<pixels.length;i+=4){
          const [r,g,b]=pixels.subarray(i,i+3);
          if(r>120 && g<90 && b>g+27 && r>b+35)dress++;
          if(r>150 && g<115 && r>g+95 && g>b+7 && b<85)coat++;
        }
        check(difference<5 && (dress>35)===mina && (coat>35)===jules,'Editor and decoded MP4 show the expected speakers at output frame '+(frame+1));
        if(portraits.includes(frame))sheet.getContext('2d').drawImage(video,portraits.indexOf(frame)*480,0,480,270);
      }
    }finally{video.removeAttribute('src');video.load();URL.revokeObjectURL(url);}
    const sound=await effectContext().decodeAudioData(await movie.arrayBuffer());
    const pcm=sound.getChannelData(0),at=f=>Math.floor(sound.sampleRate*f/project.fps);
    check(turns.every(t=>pcm.subarray(at(t.start),at(t.end+1)).some(v=>Math.abs(v)>.025)),'The exported example includes all three spoken turns');
    await report({ok:true,inspection:sheet.toDataURL().split(',')[1],movie:(await encodeFile(movie)).data.split(',')[1],editableScene:snapshot()});
  }catch(e){await report({ok:false,error:String(e.stack||e)});}
})();
