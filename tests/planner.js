'use strict';
(async()=>{
  const checks=[],nativeFetch=window.fetch,calls=[];
  const check=(ok,label)=>{
    if(!ok)throw Error(label+' / '+$('plannerStatus').textContent+' / '+$('storyStatus').textContent);
    checks.push(label);
  };
  const click=id=>$(id).click();
  const asyncClick=id=>$(id).onclick();
  const input=(id,text)=>{$(id).value=text;$(id).dispatchEvent(new Event('input'));};
  const report=body=>nativeFetch('/report',{method:'POST',body:JSON.stringify(body)});
  let mode='offline',finish;
  const local={name:'test:7b',details:{format:'gguf'},capabilities:['completion']};
  const actions=['notice a friend','dialoguecue0','dialoguecue1','nod'];
  const answer=value=>Response.json({response:JSON.stringify({actions:value})});
  try{
    await $('newBtn').onclick();editorMode('advanced');
    window.fetch=async(url,options)=>{
      if(!String(url).startsWith('http://127.0.0.1:11434/'))return nativeFetch(url,options);
      calls.push({url,options});
      if(mode==='offline')throw Error('not running');
      if(url.endsWith('/tags'))return Response.json({models:[local,{...local,name:'test:cloud'},
        {...local,name:'remote',remote_host:'https://example.invalid'}, {...local,name:'empty',details:{}}]});
      if(url.endsWith('/show'))return Response.json(mode==='remote'?{...local,remote_model:'hosted'}:local);
      if(mode==='delay')return new Promise(resolve=>{finish=()=>resolve(answer(actions));});
      return answer(mode==='bad'?['unrecognised command']:mode==='drop'?['nod']:actions);
    };
    const original=snapshot(),depth=undoStack.length;
    click('sceneDirector');click('scriptExample');const story=$('story').value;
    click('draftStory');check(!calls.length&&$('storyList').children.length===4,'Offline example needs no service');
    const simple=directStory('Notice a friend\nAlex: Coffee, please!\nMina: Yes.','Alex','Mina',1);
    check(simple.scene.scenery==='meadow'&&simple.scene.captions[0].text==='Coffee, please!','Dialogue punctuation and scene isolation');
    $('localPlanner').open=true;
    await asyncClick('findLocalModels');
    check($('plannerStatus').textContent.includes('Cannot reach')&&$('story').value===story,'Offline fallback retains script');
    mode='local';await asyncClick('findLocalModels');
    check($('localModel').length===1&&!$('planLocalStory').disabled,'Filter cloud and unknown formats');
    mode='remote';await asyncClick('planLocalStory');
    check(calls.at(-1).url.endsWith('/show')&&!calls.at(-1).options.body.includes('Ready'),'Check metadata before sending script');
    for(mode of ['bad','drop']){
      await asyncClick('planLocalStory');
      check($('localReview').hidden&&snapshot()===original,'Reject '+mode+' with no edits');
    }
    mode='delay';const pending=asyncClick('planLocalStory');
    await new Promise(r=>setTimeout(r,80));click('stopLocalPlan');finish();await pending;
    check($('localReview').hidden&&calls.at(-1).options.signal.aborted,'Stop cancels stale response');
    mode='local';await asyncClick('planLocalStory');
    const payload=JSON.parse(calls.at(-1).options.body);
    check(payload.model==='test:7b'&&!payload.stream&&payload.format.properties.actions.items.enum.includes('wave')&&
      payload.prompt.includes('Ready')&&!payload.prompt.includes('hipX')&&calls.every(c=>c.options.redirect==='error'&&c.options.credentials==='omit'),'Structured local request without project or credentials');
    check(!$('localReview').hidden&&$('story').value===story&&snapshot()===original&&undoStack.length===depth,'Review without replacing story');
    click('previewLocal');check($('storyList').children.length===4,'Suggested scene preview');
    input('localDraft',$('localDraft').value+'\nsmile');
    check($('storyReview').hidden,'Edit invalidates preview');
    click('useLocal');click('draftStory');
    check($('storyList').children.length===5,'Use edited suggestion in Story');
    await asyncClick('createStory');
    check(project.captions.length===2&&project.captions[1].speaker===project.figures[1].id&&project.figures[1].frames.some(p=>p.mouth>0),'Second speaker caption and mouth keys');
    for(let i=0;i<sceneLength();i++)gotoFrame(i);
    const copy=JSON.parse(snapshot());click('undoBtn');
    check(project.name===JSON.parse(original).name&&undoStack.length===depth,'Undo generated scene');
    await openProject(copy);
    check(project.captions[0].text==='Ready for a walk?'&&project.captions[1].text==='Yes, let’s go!','Reopen both original lines');
    await report({ok:true,checks});
  }catch(e){await report({ok:false,checks,error:e.stack||String(e)});}
  finally{window.fetch=nativeFetch;}
})();
