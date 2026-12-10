'use strict';
(async()=>{
  const checks=[],report=data=>fetch('/report',{method:'POST',body:JSON.stringify({...data,checks})});
  const check=(ok,label)=>{if(!ok)throw Error(label+' / '+$('status').textContent);checks.push(label);};
  const select=i=>{$('propSelect').value=i;$('propSelect').dispatchEvent(new Event('change'));};
  try{
    $('openTools').click();$('toolQuery').value='evening living room';$('toolQuery').dispatchEvent(new Event('input'));
    $('toolGroups').querySelector('button').click();
    await new Promise(r=>setTimeout(r,120));while(libraryBusy)await new Promise(r=>setTimeout(r,20));
    $('templateList').value='evening';$('templateList').onchange();await $('templateStart').onclick();
    check(project.scenery==='evening'&&sceneLength()===1&&porchView(project,0)&&curFig().name==='Jules','Fresh template opens on the porch with Jules');
    select(2);$('switchLamp').click();check(currentProp().keys[0].lit===false&&$('switchLamp').textContent==='Switch lamp on','Floor lamp switches off');
    select(0);const dark=snapshot();$('enterRoom').click();
    check(snapshot()===dark&&$('status').textContent.includes('switch it on'),'Unlit lamp gives actionable feedback');
    select(2);$('switchLamp').click();select(0);const before=snapshot();
    $('enterRoom').click();
    const end=frameIndex,actor=curFig(),door=project.props[0],sofa=project.props[1];
    check(!!actor.frames[end].seatedOn&&actor.frames[end].seatedOn===sofa.id,'Open door and sit finishes on the selected sofa');
    const swing=door.keys.find(k=>k.swingFrames),reveal=swing.frame+swing.swingFrames,cut=project.shots[1].start;
    check(swing.frame>0&&reveal<cut&&cut<end&&actor.frames[0].hipX<door.keys[0].x&&actor.frames[cut].hipX>door.keys[0].x,'Exterior approach, reveal, crossing and interior sit occur in order');
    for(let i=swing.frame;i<=reveal;i++){
      const k=attachmentAt(door,i),knob=doorHandle(doorOpenness(k,i)),hand=computeJoints(actor.frames[i],actor.look).haR;
      if(Math.hypot(hand.x-k.x-knob.x*k.size,hand.y-k.y-knob.y*k.size)>.02)throw Error('Lost right-hand contact on frame '+i);
    }
    checks.push('Right hand follows the moving door handle throughout the swing');
    check(actor.face.find(c=>c.frame===reveal)?.look.x>.5&&porchView(project,cut-1)&&!porchView(project,cut),'Jules looks at the light before the interior cut');
    const seated=actor.frames[end],sk=sofa.keys[0];
    check(Math.abs(seated.hipY-(sk.y+65*sk.size-4))<.01,'Hips settle on the top of the sofa cushion');
    const after=snapshot(),last=exportCanvas(180,320,end).toDataURL();
    $('undoBtn').click();check(snapshot()===before,'One Undo removes the full entrance');
    $('redoBtn').click();check(snapshot()===after,'Redo restores the entrance and lamp reaction');
    await openProject(JSON.parse(after));check(exportCanvas(180,320,end).toDataURL()===last,'Reopen preserves final framing and lighting');
    gotoFrame(reveal);select(2);const glow=exportCanvas(180,320,reveal).toDataURL();$('switchLamp').click();
    check(exportCanvas(180,320,reveal).toDataURL()!==glow,'Lamp switch changes the rendered light through the open door');
    await $('templateStart').onclick();select(1);
    const newX=project.props[1].keys[0].x+28;
    $('propX').value=newX;$('propApply').click();select(0);$('enterRoom').click();
    check(frameIndex>cut&&curFig().frames[frameIndex].seatedOn===project.props[1].id&&
      Math.abs(curFig().frames[frameIndex].hipX-newX-18*project.props[1].keys[0].size)<.02,'Set position moves the sofa and the new entrance lands on its cushion');
    await showGallery('examples');
    await [...$('galleryGrid').querySelectorAll('.scene-card')].find(b=>b.textContent.includes('Welcome Home')).onclick();stop();
    check(project.name==='Welcome Home'&&sceneLength()===8*project.fps,'Gallery example plays for eight seconds ('+sceneLength()+' frames)');
    const surface=Object.assign(document.createElement('canvas'),{width:360,height:640});
    const film=sceneFilm(0,sceneLength()-1,project.fps),blob=await encodeTimedFilm(surface,film,true);
    const video=document.createElement('video'),url=URL.createObjectURL(blob);
    const ready=new Promise((ok,fail)=>{video.onloadeddata=ok;video.onerror=fail;});video.src=url;await ready;
    check(Math.abs(video.duration-8)<.05&&film.count===240,'Export decodes as an eight-second 30 fps MP4');
    const sheet=Object.assign(document.createElement('canvas'),{width:900,height:320});
    for(const [n,t] of [.15,(swing.frame+swing.swingFrames*.65)/24,(reveal+7)/24,(cut+13)/24,7.85].entries()){
      const seek=new Promise(ok=>video.onseeked=ok);video.currentTime=t;await seek;
      const ctx=sheet.getContext('2d');ctx.drawImage(video,n*180,0,180,320);
      const actual=ctx.getImageData(n*180,0,180,320).data,expected=exportCanvas(180,320,t*24).getContext('2d').getImageData(0,0,180,320).data;
      check(actual.reduce((sum,v,i)=>sum+Math.abs(v-expected[i]),0)/actual.length<8,'Decoded shot matches editor at '+t.toFixed(2)+'s');
    }
    URL.revokeObjectURL(url);await report({ok:true,movie:(await encodeFile(blob)).data.split(',')[1],inspection:sheet.toDataURL().split(',')[1]});
  }catch(e){await report({ok:false,error:String(e.stack||e)});}
})();
