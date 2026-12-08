'use strict';
(async()=>{
  const checks=[];
  const check=(ok,label)=>{if(!ok)throw Error(label+' '+$('status').textContent);checks.push(label);};
  const change=(id,v)=>{$(id).value=v;$(id).dispatchEvent(new Event('change'));};
  const still=i=>exportCanvas(270,480,i).toDataURL();
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const joints=(actor,i)=>computeJoints(poseAt(actor,i),actor.look);
  try{
    $('benchDemo').closest('details').open=true;
    await $('benchDemo').onclick();
    check(playing && project.name==='Two Strangers, One Bench' && project.fps===24 && sceneLength()===672,'28 seconds at 24 fps');
    $('stopBtn').click();
    const [a,b]=project.figures;
    check(a.name==='Samir' && b.name==='Osaka','Samir sits on the left and Osaka on the right');
    check(a.look.outfit==='Jubbah' && scarfFor(a.look)==='Shemagh' &&
      b.look.outfit==='Kurta' && scarfFor(b.look)==='None','Jubbah with red shemagh and kurta with shalwar');
    for(const [actor,i,text] of [[a,250,'Assalamu Alaikum'],[b,300,'Wa Alaikum Salam']]){
      const greeting=dialogueAt(actor,i);
      check(greeting?.name===text && frameCaption(i)?.text===text && !dialogueAt(actor===a?b:a,i),
        actor.name+' greets the other speaker alone');
    }
    check([a,b].every(actor=>actor.dialogue.length===2 && actor.dialogue.every(line=>
      getEffectBuffer(line.source)?.duration>0 && line.mouth.some(v=>v>.2) &&
      frameCaption(line.start)?.text===line.name && frameCaption(line.end)?.text===line.name)),
      'Four audible lines with matching captions and lip sync');
    for(let i=0;i<672;i++){
      const l=joints(a,i),r=joints(b,i);
      if(![l,r].every(j=>Object.values(j).every(q=>Number.isFinite(q.x+q.y))))throw Error('Invalid pose '+i);
      if(i>=155 && i<482){
        const cam=cameraAt(i);
        for(const j of [l,r]){
          if(Math.abs(j.headC.x-270-cam.camX)+63>270/cam.camZoom)throw Error('Head cropped '+i);
          if(j.knL.x>=j.knR.x||j.ftL.x>=j.ftR.x)throw Error('Crossed legs '+i);
        }
        if(Math.max(l.knR.x,l.ftR.x)+50>=Math.min(r.knL.x,r.ftL.x))throw Error('Overlap '+i);
      }
      if(i>=542&&i<=560&&(dist(l.haR,r.haR)>.001 || dist(l.haL,r.haR)<60 || dist(r.haL,l.haR)<60))throw Error('Hands separate '+i);
    }
    check(true,'Every pose is finite, seated faces and knees clear, right hands locked and left hands clear');
    for(const [actor,start,end] of [[b,128,154],[a,482,508],[b,494,520]]){
      const origin=joints(actor,start);
      for(let i=start;i<=end;i++)for(const k of ['ftL','ftR'])
        if(dist(origin[k],joints(actor,i)[k])>.01)throw Error('Slide '+actor.name+' '+i);
    }
    for(const [actor,start,end] of [[b,83,128],[a,579,647],[b,587,652]]){
      let planted=0;
      for(let i=start+1;i<=end;i++){
        const before=joints(actor,i-1),now=joints(actor,i);
        if(['ftL','ftR'].some(k=>dist(before[k],now[k])<.01))planted++;
      }
      check(planted===end-start,'Support foot planted on every step starting at '+start);
    }
    check(true,'Both shoes stay planted during the sit and both rises');
    seekFrame(240);
    check($('spacingHint').hidden,'Clear bench gives no warnings');
    const originalX=b.frames[240].hipX;
    b.frames[240].hipX=a.frames[240].hipX;spacingHint();
    check(!$('spacingHint').hidden && $('spacingHint').textContent.includes('heads'),'Overlapping heads detected');
    b.frames[240].hipX=originalX;spacingHint();
    const leg=(x,y)=>({hip:{x,y:0},knL:{x,y:70},knR:{x:x+4,y:70},ftL:{x:y,y:160},ftR:{x:y+4,y:160}});
    check(crossedLegs(leg(30,100),leg(100,30)) && !crossedLegs(leg(30,30),leg(100,100)),'Crossing shins detected even when knees and feet are clear');
    $('cast-style').closest('details').open=true;
    const variants=new Set();
    for(const name of ['Original','Modern','Classic','Cartoon']){
      change('cast-style',name);variants.add(still(240));
    }
    check(variants.size===4,'Four distinct looks');
    const frame=still(240);
    await openProject(JSON.parse(JSON.stringify(project)));seekFrame(240);
    check(still(240)===frame && $('cast-style').value==='Cartoon','Project round trip');
    $('castSave').click();check(castLibrary().get('Samir').look.style==='Cartoon','Cast remembers style');
    const copy=await prepareSequenceScene({demo:'bench'});
    check(copy.count===672,'Sequence builds a fresh scene');
    await $('newBtn').onclick();
    change('cast-style','Modern');
    $('bgChoose').click();document.querySelector('[data-location="golden-park"]').click();
    check(project.scenery==='golden-park','Autumn park is available separately');
    $('walkTo').click();
    const rect=canvas.getBoundingClientRect();
    canvas.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,isPrimary:true,button:0,
      clientX:rect.left+rect.width*.3,clientY:rect.top+rect.height*.8}));
    check(frameIndex>0 && curFig().frames.some(p=>Math.abs(p.rollL)>1),'Walk to generates rolling steps');
    change('propKind','bench');$('propAdd').click();
    $('sitDown').click();const first=curPose().hipX;
    check(!!curPose().seatedOn,'First seat');
    $('castLibrary').value='Samir';await $('castAdd').onclick();$('sitDown').click();
    check(curPose().seatedOn && Math.abs(curPose().hipX-first)>190,'Second seat');
    const feet=joints(curFig(),frameIndex);
    check(feet.ftR.x-feet.ftL.x>45 && Math.abs(feet.ftR.y-feet.ftL.y)<.01,'New cast member lands with separated level feet');
    const last=frameIndex;
    await $('castAdd').onclick();$('sitDown').click();
    check(frameIndex===last && $('status').textContent.includes('occupied'),'Third actor cannot take an occupied place');
    change('figureSel',1);$('standUp').click();
    check(!curPose().seatedOn && frameIndex>last,'Stand up from the bench');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  }catch(error){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:String(error.stack||error)})});}
})();
