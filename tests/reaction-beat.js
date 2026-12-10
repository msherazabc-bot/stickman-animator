'use strict';

(async()=>{
  const checks=[];
  function check(ok,label){
    if(!ok)throw Error(label+' / '+$('beatFeedback').textContent);
    checks.push(label);
  }
  const change=(id,value)=>{const el=$(id);el.value=value;el.dispatchEvent(new Event('change'));};
  const pixels=i=>exportCanvas(180,320,i).toDataURL();
  const report=data=>fetch('/report',{method:'POST',body:JSON.stringify({...data,checks})});
  try{
    const resource=await fetch('media/red-car-at-the-stop.json');
    const file=new File([await resource.blob()],'red-car-at-the-stop.json');
    await $('projectInput').onchange({target:{files:[file]}});
    const findBeat=async()=>{
      $('openTools').click();$('toolQuery').value='Reaction beat';$('toolQuery').dispatchEvent(new Event('input'));
      $('toolGroups').querySelector('button').click();
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    };
    const [mina,jules]=project.figures,car=project.shots.find(s=>s.cutaway);
    const start=car.start,reply=jules.dialogue[0].start;
    const carBlock=[...document.querySelectorAll('#shotTrack button,.shot-block')].find(b=>b.textContent.includes('Red car') || b.title.includes('Red car'));
    check(!!carBlock,'Car shot present on timeline');
    carBlock.click();check(frameIndex===start,'Timeline selects the first car frame');
    await findBeat();
    check($('reactionBeat').open && $('editorMode').value==='advanced','Find tools opens Reaction beat in the Action library');
    change('beatLead','1');check($('beatPartner').value==='0','Roles can be reversed');
    change('beatLead','0');change('beatPartner','1');change('beatDirection','-1');change('beatPause','0.5');
    const before=snapshot(),beforePose=pixels(start+4);
    $('placeBeat').click();
    const notice=mina.face.find(c=>c.reaction?.name==='Notice'),drop=jules.face.find(c=>c.reaction?.name==='Shoulder drop');
    check(notice?.frame===start && drop?.frame===start+notice.reaction.frames+Math.round(project.fps*.5),'Half-second pause separates the two actions');
    const peak=drop.frame+Math.round(drop.reaction.frames*.35);
    const lean=faceAt(mina,start+4),sag=faceAt(jules,peak);
    check(lean.motion.lean<-12 && lean.look.x<0 && lean.shape.Happy>.8 && beforePose!==pixels(start+4),'Mina visibly leans and looks toward the incoming car');
    check(sag.motion.lift>12 && sag.shape.Sad>.8 && sag.look.y>0 && faceAt(jules,drop.frame-1).look.x>0 && peak<reply,'Jules follows the car and drops his shoulders before speaking');
    const after=snapshot(),original=JSON.parse(before);
    check(JSON.stringify(project.captions)===JSON.stringify(original.captions) && JSON.stringify(project.shots)===JSON.stringify(original.shots) &&
      project.figures.every((f,i)=>JSON.stringify(f.dialogue)===JSON.stringify(original.figures[i].dialogue)),'The original recordings, caption frames and camera cuts are unchanged');
    $('placeBeat').click();check(after===snapshot() && $('beatFeedback').textContent.includes('already has a reaction'),'Overlapping beats leave both actors intact');
    $('undoBtn').click();check(snapshot()===before,'One Undo restores both characters');
    $('redoBtn').click();check(snapshot()===after,'Redo restores the paired beat');
    await openProject(JSON.parse(after));
    const fg=document.querySelector('[data-layer="fg"]');
    fg.click();check(!layers.fg,'Foreground and captions are hidden for silent review');
    const sheet=Object.assign(document.createElement('canvas'),{width:720,height:320});
    const ctx=sheet.getContext('2d');
    [start+4,drop.frame-2,peak,reply].forEach((n,i)=>{seekFrame(n);ctx.drawImage(exportCanvas(180,320,n),180*i,0);});
    fg.click();check(layers.fg,'Captions restored for the movie');
    const film=sceneFilm(0,sceneLength()-1,project.fps);
    const canvas=Object.assign(document.createElement('canvas'),{width:360,height:640});
    const blob=await encodeTimedFilm(canvas,film,true);
    const audio=await new OfflineAudioContext(1,1,48000).decodeAudioData(await blob.arrayBuffer());
    const energy=(a,b)=>audio.getChannelData(0).subarray(Math.ceil(a*audio.sampleRate),Math.floor(b*audio.sampleRate)).some(v=>Math.abs(v)>.015);
    check(!energy(start/project.fps+.1,reply/project.fps-.1) && energy(reply/project.fps+.1,(reply+6)/project.fps),'MP4 is quiet during the gesture and contains Jules’s recorded reply');
    const result=await encodeFile(blob);
    await report({ok:true,reply:reply/project.fps,inspection:sheet.toDataURL().split(',')[1],movie:result.data.split(',')[1],editableScene:after});
  }catch(e){await report({ok:false,error:String(e.stack||e)});}
})();
