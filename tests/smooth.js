'use strict';
(async()=>{
  const checks=[];
  const check=(ok,name)=>{if(!ok)throw Error(name+' / '+$('status').textContent);checks.push(name);};
  const rate=value=>{$('motionRate').value=String(value);$('motionRate').dispatchEvent(new Event('change'));};
  const film=()=>sceneFilm(0,sceneLength()-1,project.fps);
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  try{
    await $('benchDemo').onclick();stop();
    $('motionRate').closest('details').open=true;
    check(project.name==='Two Strangers, One Bench' && project.fps===24 && $('motionRate').value==='30','Bench loads at 24 with Smooth 30 fps');
    const raw=JSON.stringify([project.figures,project.shots,project.captions]);
    rate(0);check(film().count===672 && !project.motionRate,'Source timing available');
    rate(24);check(film().count===672 && film().duration===28,'24 fps preserves timing');
    rate(30);
    const movie=film();
    const originalDraw=drawScene,originalRAF=window.requestAnimationFrame;
    let next,preview;
    try{
      seekFrame(120);
      Object.defineProperty(performance,'now',{value:()=>1000,configurable:true});
      window.requestAnimationFrame=cb=>{next=cb;return 0;};
      drawScene=(c,w,h,pos,opts)=>{
        if(c===ctx)preview=pos;
        return originalDraw(c,w,h,pos,opts);
      };
      $('playBtn').click();
      next(1035);
      check(Math.abs(preview-120.8)<.001 && frameIndex===120,'Preview draws an intermediate pose while the timeline stays on the source frame');
      next(1070);
      check(Math.abs(preview-121.6)<.001 && frameIndex===121,'Preview advances at the selected 30 fps');
      next(3000);
      check(preview===168 && shotAt(frameIndex)===project.shots[2],'Preview lands on the seven-second cut');
    }finally{
      delete performance.now;
      window.requestAnimationFrame=originalRAF;drawScene=originalDraw;
      stop();seekFrame(0);
    }
    check(movie.count===840 && movie.duration===28 && movie.time(840)===28 && movie.fps===30,'840 samples at 30 fps');
    check(JSON.stringify([project.figures,project.shots,project.captions])===raw,'No retimed poses, captions or camera keys');
    const [samir,osaka]=project.figures;
    let sampled=0,plantError=0,gripError=0;
    for(let n=0;n<840;n++){
      const pos=n*24/30,i=Math.floor(pos),sample=motionSample(project,pos);
      if(i%24===23 && shotAt(i)!==shotAt(i+1) && sample)throw Error('Blended cut '+n);
      if(!sample)continue;
      sampled++;
      for(const f of [samir,osaka]){
        const pose=sample.actors.get(f).pose,j=computeJoints(pose,f.look);
        if(!Object.values(j).every(pt=>Number.isFinite(pt.x+pt.y)))throw Error('Invalid joints '+n);
        const before=computeJoints(poseAt(f,i),f.look),after=computeJoints(poseAt(f,i+1),f.look);
        for(const k of ['ftL','ftR'])if(distance(before[k],after[k])<.0001)
          plantError=Math.max(plantError,distance(j[k],before[k]));
      }
      if(i>=542&&i<560){
        const a=computeJoints(sample.actors.get(samir).pose,samir.look);
        const b=computeJoints(sample.actors.get(osaka).pose,osaka.look);
        gripError=Math.max(gripError,distance(a.haR,b.haR));
      }
    }
    check(sampled>650,'Calculated intermediate poses');
    check(plantError<.05 && gripError<.01,'Contact accuracy '+plantError+' / '+gripError);
    for(const shot of project.shots){
      const frame=shot.start*30/24;
      if(!movie.cutAt(frame) || shotAt(Math.floor(movie.time(frame)*24))!==shot)throw Error('Cut shifted '+shot.start);
    }
    check(true,'All seven cuts start on time');
    const t=110.4,s=motionSample(project,t),x=s.actors.get(osaka).pose.hipX;
    check(x!==osaka.frames[110].hipX && x!==osaka.frames[111].hipX,'Actual intermediate walking pose');
    const still=exportCanvas(270,480,t).toDataURL();
    check(still!==exportCanvas(270,480,110).toDataURL() && still!==exportCanvas(270,480,111).toDataURL(),'Intermediate image differs from both source frames');
    const canvas=document.createElement('canvas');canvas.width=270;canvas.height=480;
    movie.draw(canvas.getContext('2d'),270,480,138);
    check(canvas.toDataURL()===still,'Movie and editor interpolation agree');
    const sub=sceneFilm(240,335,24);
    check(sub.count===120 && sub.duration===4 && sub.time(120)===4,'Rehearsal range keeps duration');
    await openProject(JSON.parse(snapshot()));
    check(project.motionRate===30 && sceneLength()===672,'Project reopens with 30 fps motion and 672 source frames');
    const seq=await sequenceFilm([{scene:JSON.parse(snapshot())}],new AbortController().signal,()=>{});
    seq.draw(canvas.getContext('2d'),270,480,138);
    check(seq.count===840 && seq.duration===28 && canvas.toDataURL()===still,'Sequence produces the same 30 fps movement');
    await $('phoneDemo').onclick();stop();rate(24);
    check(film().count===192 && film().duration===8,'12 fps project plays smoothly at 24');
    const prop=project.props[0],key=attachmentAt(prop,36),sample=motionSample(project,36.5);
    const grip=propTransform(key,36,project,false,sample);
    const contact=computeJoints(sample.actors.get(curFig()).pose,curFig().look).haR;
    check(distance(grip,contact)<.0001,'Phone follows the sampled hand');
    $('fps').value='30';$('fps').dispatchEvent(new Event('change'));
    await openProject(JSON.parse(snapshot()));
    check(project.fps===30,'Native 30 fps timeline round trip');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  }catch(error){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:String(error.stack||error)})});}
})();