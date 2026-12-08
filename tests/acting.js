'use strict';
(async()=>{
  const checks=[];
  const check=(ok,label)=>{if(!ok)throw Error(label+' '+$('status').textContent);checks.push(label);};
  const change=(id,value)=>{$(id).value=value;$(id).dispatchEvent(new Event('change'));};
  const pixels=i=>exportCanvas(270,480,i).toDataURL();
  const joints=(f,i)=>actingJoints(poseAt(f,i),f.look,faceAt(f,i));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  try{
    await $('benchDemo').onclick();stop();seekFrame(240);$('facePanel').open=true;
    const [samir,osaka]=project.figures;
    check($('faceStyle').value==='Expressive' && sceneLength()===672,'Expressive demo');
    let minimum=999,closest='';
    for(let i=0;i<672;i++){
      const js=[joints(samir,i),joints(osaka,i)];
      for(const [n,f] of [samir,osaka].entries()){
        const p=poseAt(f,i),base=computeJoints(p,f.look),j=js[n];
        if(!Object.values(j).every(pt=>Number.isFinite(pt.x+pt.y)))throw Error('Invalid joint '+i);
        for(const k of ['haL','haR','ftL','ftR'])if(dist(j[k],base[k])>.001)throw Error('Contact moved '+i);
        if(i>=154&&i<482){
          const cam=cameraAt(i);
          if(Math.abs(j.headC.x-270-cam.camX)+63>270/cam.camZoom)throw Error('Cropped head '+i);
        }
        if(p.palmR===undefined)continue;
        if(j.elR.y<j.shR.y)throw Error('Elbow raised above shoulder '+i);
        for(const [x,y] of [[0,0],[-14,-19],[-3,-26],[9,-22],[18,-12]]){
          const a=p.flickR*.48;
          const tip={x:j.haR.x+p.palmR*(x*Math.cos(a)-y*Math.sin(a)),y:j.haR.y+p.palmR*(x*Math.sin(a)+y*Math.cos(a))};
          js.forEach((other,k)=>{
            const clearance=dist(tip,other.headC)-65-(x===0?11:3.5*p.palmR);
            if(clearance<minimum){minimum=clearance;closest=[i,k,x,y].join('/');}
          });
        }
      }
    }
    check(minimum>1,'Wave clearance '+minimum.toFixed(1)+' at '+closest);
    check(true,'Contact anchors and actual head positions across 672 frames');
    check(faceAt(samir,442).closure>.8 && faceAt(osaka,442).closure<.4 && faceAt(osaka,455).closure>.8,'Laughter is staggered');
    for(const [speaker,listener] of [[samir,osaka],[osaka,samir]]){
      const {start,end}=speaker.dialogue[0];
      let open=0;
      for(let i=start;i<=end;i++){
        if(speakingPose(listener,i).mouth)throw Error('Listener speaks at '+i);
        if(speakingPose(speaker,i).mouth>.2)open++;
      }
      check(open>=10 && !speakingPose(speaker,end+1).mouth,'Greeting moves and closes '+speaker.name+'’s mouth');
    }
    check(faceAt(osaka,257).motion && faceAt(samir,301).motion,'Listeners respond during both greetings');
    const live=editorJoints(samir,442);
    check(dist(live.headC,joints(samir,442).headC)<.001 && nearestJoint(live.headC,live)==='head','Stage handles track the reaction');
    seekFrame(442);
    check($('reactionChoice').value==='Chuckle','Current reaction displayed mid-gesture');
    seekFrame(240);
    const icon=()=>$('expressionGrid').querySelector('canvas').toDataURL();
    const expressiveIcon=icon(),cartoon=pixels(240),poses=JSON.stringify(samir.frames);
    change('faceStyle','Original');
    check(pixels(240)!==cartoon && curFig().look.style==='Cartoon' && JSON.stringify(curFig().frames)===poses && osaka.look.faceStyle==='Expressive','Per-actor old face with unchanged body');
    check(expressiveIcon!==icon(),'Preset previews follow face style');
    const old=pixels(240);
    await openProject(JSON.parse(snapshot()));seekFrame(240);
    check(pixels(240)===old && $('faceStyle').value==='Original','Old face reopens');
    change('faceStyle','Expressive');check(pixels(240)===cartoon,'New face restores exactly');
    $('castSave').click();check(castLibrary().get('Samir').look.faceStyle==='Expressive','Cast remembers face');
    seekFrame(37);
    for(const name of Object.keys(reactions)){
      change('reactionChoice',name);$('addReaction').click();
      const f=curFig(),c=f.face.find(c=>c.frame===37);
      check(c.reaction.name===name && faceAt(f,44).motion && !faceAt(f,37+c.reaction.frames).motion,'Timed '+name);
    }

    const block=document.querySelector('.face-cue[data-frame="37"][data-actor="0"]');
    block.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));
    check(frameIndex===38 && curFig().face.find(c=>c.frame===38).reaction.name==='Chuckle','Retime');
    $('removeFace').click();check(!faceAt(curFig(),46).motion,'Remove');
    $('undoBtn').click();seekFrame(38);check(!!faceAt(curFig(),46).motion,'Undo');
    const stamp=pixels(47);
    await openProject(JSON.parse(snapshot()));seekFrame(38);
    check($('reactionChoice').value==='Chuckle' && pixels(47)===stamp,'Reaction round trip');
    await $('newBtn').onclick();
    check($('faceStyle').value==='Original','Untouched projects use old face');
    const first=pixels(0);change('faceStyle','Expressive');check(first!==pixels(0),'Expressive on original body');
    change('reactionChoice','Listen');$('addReaction').click();
    check(sceneLength()===reactionCue('Listen',project.fps).frames,'Reaction extends a one-frame scene');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  }catch(e){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:e.stack})});}
})();