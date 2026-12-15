'use strict';
(async()=>{
  const checks=[],nativeFetch=window.fetch,originalDownload=downloadBlob;
  const check=(ok,label)=>{
    if(!ok)throw Error([label,$('storyStatus').textContent,$('plannerStatus').textContent,$('sequenceStatus').textContent].join(' / '));
    checks.push(label);
  };
  const click=id=>$(id).click(),activate=id=>$(id).onclick();
  function input(id,value){$(id).value=value;$(id).dispatchEvent(new Event('input',{bubbles:true}));}
  const report=data=>nativeFetch('/report',{method:'POST',body:JSON.stringify(data)});
  let file;
  try{
    await $('newBtn').onclick();editorMode('advanced');
    const before=snapshot(),history=undoStack.length;
    const previous=(await readSequence()).state.entries;
    const story='Two friends arrive at a restaurant. One orders coffee while the other checks his phone. The waiter accidentally spills the coffee, and everyone starts laughing.';
    const names=['Alex','Mina','Waiter'];
    const original=directFilm(story,names,1);
    check(original.parts.length===2&&original.parts[1].scene.figures.length===3,'Original restaurant story');
    check(original.count>directFilm(story,names,1.5).count,'Brisk pace');
    click('sceneDirector');click('spillExample');click('draftStory');
    check(!$('storyReview').hidden&&$('storyScene').length===2,'Two scenes in preview');
    check($('filmMode').checked&&$('filmActions').hidden===false&&$('singleStory').hidden,'Film controls');
    const script=$('story').value;
    click('storyPlay');await new Promise(r=>setTimeout(r,340));click('storyPlay');
    check(+$('storyFrame').value>1,'Continuous preview advances');
    $('storyScene').selectedIndex=1;$('storyScene').onchange();
    check(+$('storyFrame').value===+$('storyScene').value+1,'Scene navigation');
    $('storyList').querySelector('button').click();
    check($('storyFrame').value==='1','Shot navigation');
    for(let i=1;i<=+$('storyFrame').max;i++)input('storyFrame',i);
    check($('storyScene').selectedIndex===1&&$('storyCanvas').toDataURL().length>5000,'Rendered preview through final frame');
    downloadBlob=(blob,name)=>{file=new File([blob],name,{type:blob.type});};
    click('downloadStory');
    const doc=JSON.parse(await file.text()),[outside,cafe]=doc.scenes.map(e=>e.scene);
    check(doc.format===filmFormat&&doc.scenes.length===2&&cafe.scenery==='cafe','Portable film structure');
    check(outside.figures[0].id===cafe.figures[0].id&&outside.figures[0].frames[0].hipX<0&&outside.figures[0].frames.at(-1).hipX>100,'Cast identity and entrance');
    const [a,b,c]=cafe.figures,phone=cafe.props.find(p=>p.kind==='phone'),cup=cafe.props.find(p=>p.kind==='cup');
    check(cafe.captions[0].speaker===a.id&&phone.keys[0].actor===b.id&&phone.keys[0].frame===cafe.captions[0].start,'Simultaneous order and phone');
    check(cafe.captions[1].text==='Is that our order?'&&cafe.captions[2].speaker===c.id,'Preserved friend and waiter lines');
    check(!actorOnStage(c,0)&&actorOnStage(c,cup.keys[0].frame),'Waiter entrance');
    check(cup.keys.some(k=>k.angle<-95)&&cafe.props.some(p=>p.kind==='coffeeSpill'&&p.keys.length>2),'Cup tilts and spill grows');
    check(cafe.figures.every(f=>f.face.at(-1).expression.name==='Laughing'&&f.frames.every(p=>p.key)),'Everyone laughs with editable poses');
    check(cafe.shots.some(s=>s.zoom>1)&&cafe.shots.at(-1).zoom===1,'Close-ups and group shot');
    const film=await sequenceFilm(doc.scenes,new AbortController().signal,()=>{});
    const surface=document.createElement('canvas');surface.width=surface.height=300;
    const sheet=document.createElement('canvas');sheet.width=900;sheet.height=600;
    const checkFrames=[Math.floor(outside.figures[0].frames.length*.6),
      ...[0,1,2,3,5].map(i=>{
        const start=cafe.shots[i].start,stop=cafe.shots[i+1]?.start||a.frames.length;
        return outside.figures[0].frames.length+Math.floor(start+(stop-start)*.6);
      })];
    for(const [index,frame] of checkFrames.entries()){
      film.draw(surface.getContext('2d'),300,300,frame);
      sheet.getContext('2d').drawImage(surface,index%3*300,Math.floor(index/3)*300);
    }
    for(let i=0;i<film.count;i++)film.draw(surface.getContext('2d'),300,300,i);
    check(Math.abs(film.duration-+$('storyFrame').max/12)<.001,'Sequence duration and rendering match preview');
    check(snapshot()===before&&undoStack.length===history,'Preview and download leave project unchanged');
    await activate('appendStory');
    check(sequenceState.entries.length===previous.length+2&&previous.every((e,i)=>sequenceState.entries[i].id===e.id),'Append preserves previous order');
    check(snapshot()===before&&undoStack.length===history,'Append leaves open project intact');
    await activate('undoStoryAppend');check(sequenceState.entries.length===previous.length,'Undo only appended scenes');
    input('story','Scene park\nLead waves while Friend nods\nScene beach\nWaiter: Coffee, anyone?\nEveryone cheers');
    check($('storyReview').hidden,'Edits invalidate the film');
    click('draftStory');check($('storyScene').length===2&&!$('storyReview').hidden,'Alternate locations and group action');
    input('story','Scene park\nLead teleports');click('draftStory');
    check($('storyReview').hidden&&$('storyStatus').textContent.includes('teleports'),'Reject unknown step');
    input('story','Scene park\nLead waves while Lead laughs');click('draftStory');
    check($('storyReview').hidden,'Conflicting simultaneous movements blocked');
    input('story',script);
    const model={name:'local:1',details:{format:'gguf'},capabilities:['completion']};
    let bad=true,request;
    window.fetch=async(url,options)=>{
      if(!String(url).startsWith('http://127.0.0.1:11434/'))return nativeFetch(url,options);
      if(url.endsWith('/tags'))return Response.json({models:[model]});
      if(url.endsWith('/show'))return Response.json(model);
      request=JSON.parse(options.body);
      const actions=['two friends arrive at a restaurant','order coffee while friend checks phone','dialoguecue0','waiter spills coffee','dialoguecue1','everyone laughs'];
      if(bad)actions.pop(),actions.pop();
      return Response.json({response:JSON.stringify({actions})});
    };
    $('localPlanner').open=true;await activate('findLocalModels');await activate('planLocalStory');
    check($('localReview').hidden&&$('plannerStatus').textContent.includes('missing dialogue'),'Reject incomplete model script');
    bad=false;await activate('planLocalStory');
    check(!request.prompt.includes('hipX')&&request.format.properties.actions.items.enum.includes('scene home'),'Film vocabulary and no project data');
    check($('localDraft').value.includes('waiter: Oops!')&&!$('localReview').hidden,'Preserve speaker and original punctuation');
    click('previewLocal');check(!$('storyReview').hidden,'Preview Ollama suggestion');
    await activate('appendStory');
    await readSequence('transition',sequenceState.entries.at(-1).id,'','fade');
    await activate('undoStoryAppend');
    check($('storyStatus').textContent.includes('changed')&&(await readSequence()).state.entries.length===previous.length+2,'Stale undo cannot discard sequence edits');
    click('cancelStory');window.fetch=nativeFetch;
    const dt=new DataTransfer();dt.items.add(file);$('filmFile').files=dt.files;
    await editSequence();click('filmOpen');await $('filmFile').onchange();
    check(sequenceState.entries.length===2&&sequenceState.entries[1].scene.figures.length===3,'Open film JSON in editor');
    $('sequenceOrder').selectedIndex=1;await activate('sequenceEdit');
    check(project.name===cafe.name&&project.props.some(p=>p.kind==='coffeeSpill'),'Editable film scene opens with prop keys');
    await report({ok:true,checks,inspection:sheet.toDataURL().split(',')[1]});
  }catch(e){await report({ok:false,checks,error:e.stack||String(e)});}
  finally{window.fetch=nativeFetch;downloadBlob=originalDownload;}
})();
