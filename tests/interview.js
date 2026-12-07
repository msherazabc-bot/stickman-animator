'use strict';
(async()=>{
  editorMode('advanced');
  const checks=[];
  const check=(ok,label)=>{if(!ok)throw Error(label+' '+$('status').textContent);checks.push(label);};
  const change=(id,value)=>{$(id).value=value;$(id).dispatchEvent(new Event('change'));};
  const pixels=i=>exportCanvas(360,360,i).toDataURL();
  try{
    $('interviewDemo').closest('details').open=true;
    await $('interviewDemo').onclick();
    check(playing && project.name==='The Funniest Interview','Library plays the interview');
    stop();$('facePanel').open=true;seekFrame(168);
    check(sceneLength()===288 && project.stage==='1:1' && project.motionRate===30,'12 seconds, square, Smooth 30 fps');
    check(['Caller','Mina','Jules'].every(n=>castLibrary().has(n)),'Existing and new cast together');
    const [host,guest]=project.figures,book=project.props.find(p=>p.kind==='notebook');
    check(host.look.faceStyle==='Comic' && guest.look.faceStyle==='Comic' && !$('comicOptions').hidden,'Both actors use Comic');
    check(poseAt(guest,168).handL==='Point' && frameCaption(168).text==='Interrupting.','Interruption and pointing pose');
    check(!faceAt(host,209).laugh && faceAt(host,210).shape.Happy>.5,'Host smiles without a staged laugh');
    const lines=project.figures.flatMap(actor=>actor.dialogue);
    check(lines.length===6 && lines.every(line=>line.mouth.some(v=>v>.2) && getEffectBuffer(line.source)?.duration>0),'Six voiced lines');
    check(project.figures.every(f=>f.dialogue.every((line,i)=>!i||line.start>f.dialogue[i-1].end)),'Independent clips never overlap on one speaker');
    check(document.querySelectorAll('.time-block.dialogue').length===6,'All six clips editable on the timeline');
    const reaction=(f,name)=>f.face.find(c=>c.reaction?.name===name);
    check(!reaction(host,'Soft laugh') && !reaction(guest,'Soft laugh'),'No canned laugh cues');
    check(faceAt(host,174).shape.Surprised>.8 && faceAt(guest,199).flush>.5,'Shock and embarrassed glance');
    const at=(actor,frame)=>actingJoints(poseAt(actor,frame),actor.look,faceAt(actor,frame));
    for(const actor of [host,guest]){
      const base=at(actor,202),start=actor===guest?214:202; // Jules finishes his embarrassed glance first.
      let previous=base.headC;
      for(let i=202;i<=234;i++){
        const j=at(actor,i);
        if(Math.hypot(j.headC.x-previous.x,j.headC.y-previous.y)>8)throw Error('Head jump '+actor.name+' '+i);
        previous=j.headC;
        if(i>=start && Math.abs(j.headC.x-computeJoints(actor.frames[i],actor.look).headC.x)>16)
          throw Error('Head recoil '+actor.name+' '+i);
        for(const key of ['ftL','ftR'])if(Math.hypot(j[key].x-base[key].x,j[key].y-base[key].y)>.01)throw Error('Foot moved '+i);
      }
    }
    check(true,'Seated pause keeps both pairs of feet still and heads close to rest');
    const mix=new OfflineAudioContext(1,12*24000,24000);
    const sources=scheduleMix(mix,mix.destination,0,12,0);
    const pcm=(await mix.startRendering()).getChannelData(0);
    const peak=(a,b)=>pcm.subarray(Math.round(a*24000),Math.round(b*24000)).reduce((m,x)=>Math.max(m,Math.abs(x)),0);
    check(sources.length===6 && lines.every(l=>peak(l.start/24,(l.end+1)/24)>.06),'All six clips reach the playback mix');
    check(peak(0,12)<1 && !peak(0,.4) && !peak(8.1,8.6),'Mix has headroom and a deliberate pause');
    check(!peak(8.15,10.1),'Silent reaction before the next question');
    const baked=JSON.stringify(lines.map(l=>l.mouth));
    for(let i=0;i<360;i++){
      const pos=i*24/30,idx=Math.floor(pos),sample=motionSample(project,pos);
      const transform=propTransform(book.keys[0],idx,project,false,sample);
      const joints=project.figures.map(f=>computeJoints(sample?.actors.get(f)?.pose||poseAt(f,idx),f.look));
      if(Math.hypot(joints[0].haR.x-transform.x,joints[0].haR.y-transform.y)>.001 || transform.angle!==12)throw Error('Notebook slip '+i);
      for(const actor of [host,guest]){
        const a=sample?.actors.get(actor);
        const j=a?actingJoints(a.pose,actor.look,a.face):at(actor,idx);
        if(j.headC.x<75||j.headC.x>645)throw Error('Head near edge '+i+' '+j.headC.x);
        if(actor===host && Math.hypot(j.haR.x-transform.x,j.haR.y-transform.y)>.001)throw Error('Reacted grip slip '+i);
      }
      if(joints[1].ftL.x-joints[0].ftR.x<58)throw Error('Shoe contact '+i);
    }
    check(true,'Notebook follows the right wrist and shoes stay apart for all 360 samples');
    const original=pixels(168),poses=JSON.stringify(host.frames);
    change('faceStyle','Original');check($('comicOptions').hidden && original!==pixels(168),'Switch the host back to Original');
    change('faceStyle','Expressive');check($('comicOptions').hidden && guest.look.faceStyle==='Comic','Expressive is independent per actor');
    change('faceStyle','Comic');check(original===pixels(168) && poses===JSON.stringify(host.frames),'Restored without changing motion');
    for(const [key,val] of [['head','Oval'],['hat','Beanie'],['skin','#e0b48f'],['handL','Point'],['handR','Open']]){
      const before=pixels(168);change('comic-'+key,val);check(before!==pixels(168),'Visible change to '+key);
    }
    const custom=pixels(168);
    await openProject(JSON.parse(snapshot()));seekFrame(168);
    check(pixels(168)===custom && $('comic-hat').value==='Beanie','Custom options survive reopen');
    check(JSON.stringify(project.figures.flatMap(f=>f.dialogue.map(l=>l.mouth)))===baked,'Lip sync survives project reopen');
    seekFrame(0);
    change('reactionChoice','Big laugh');change('reactionPartner','1');
    const previous=snapshot();$('addReaction').click();
    check(snapshot()===previous && $('status').textContent.includes('already has'),'Preserve an existing reply');
    change('reactionPartner','');change('reactionChoice','Point');$('addReaction').click();
    check(curFig().face[0].reaction.side==='L' && poseAt(curFig(),12).handL==='Point','Point uses the hand free of the notebook');
    $('undoBtn').click();seekFrame(168);
    change('figureSel','1');check($('comic-hat').value==='Cap' && $('comic-head').value==='Square','Guest settings');
    $('castName').closest('details').open=true;change('castName','Interview guest');$('castSave').click();
    await $('newBtn').onclick();
    check($('faceStyle').value==='Original' && $('comicOptions').hidden,'Blank scenes still use Original');
    for(const name of ['Caller','Mina','Jules','Interview guest']){
      $('castLibrary').value=name;await $('castAdd').onclick();
      check(curFig().name===name && $('faceStyle').value===(name==='Caller'?'Original':'Comic'),'Add from cast '+name);
    }
    change('figureSel','2');seekFrame(0);$('facePanel').open=true;
    change('reactionChoice','Big laugh');change('reactionPartner','3');$('addReaction').click();
    const delay=Math.round(project.fps*.86);
    check(reaction(curFig(),'Big laugh').frame===0 && reaction(project.figures[3],'Big laugh').frame===delay,'Partner follows a big laugh');
    check($('reactionPartner').value==='' && project.figures.slice(0,2).every(f=>!f.face?.length),'Unselected actors untouched and Solo restored');
    $('undoBtn').click();check(project.figures.every(f=>!f.face?.length),'One Undo removes both cues');
    change('figureSel','2');seekFrame(0);change('reactionChoice','Soft laugh');change('reactionPartner','3');$('addReaction').click();
    const response=reaction(project.figures[3],'Soft laugh');
    check(response.frame===Math.round(.7*project.fps) && response.reaction.frames<reaction(curFig(),'Soft laugh').reaction.frames,'Partner answers with a shorter soft laugh');
    await openProject(JSON.parse(snapshot()));
    check(reaction(project.figures[3],'Soft laugh').reaction.reply,'Partner variation survives reopening');
    $('propKind').value='notebook';$('propAdd').click();
    check(currentProp().kind==='notebook','Add a separate notebook');
    $('bgChoose').click();document.querySelector('[data-location="interview"]').click();
    check(project.scenery==='interview','Reusable studio backdrop');
    await $('phoneDemo').onclick();stop();
    const old=pixels(18);
    change('faceStyle','Comic');check(pixels(18)!==old,'Comic works with the original body');
    change('faceStyle','Original');check(pixels(18)===old,'The Call renders identically after switching back');
    await openProject(JSON.parse(snapshot()));check(pixels(18)===old,'Original still matches on reopen');
    const copy=await prepareSequenceScene({demo:'interview'});
    check(copy.count===288 && copy.scene.figures[0].look.hat==='None','Fresh sequence copy retains the original cast');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  }catch(e){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:e.stack})});}
})();
