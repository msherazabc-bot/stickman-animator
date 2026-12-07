/* Browser benchmark entry point. Loaded after editor scripts by benchmark.py. */
(async()=>{
  const report={};
  const stats=values=>{
    const sorted=[...values].sort((a,b)=>a-b);
    return {medianMs:+sorted[Math.floor(sorted.length*.5)].toFixed(2),p95Ms:+sorted[Math.floor(sorted.length*.95)].toFixed(2)};
  };
  try{
    const scene=busStopDemo();
    for(const actor of scene.figures){
      const cycle=actor.frames;
      actor.frames=Array.from({length:720},(_,i)=>({...cycle[i%cycle.length]}));
    }
    await openProject(scene);
    const clip=getEffectBuffer('demo-question');
    const rate=16000, samples=rate*60, raw=new ArrayBuffer(44+2*samples), view=new DataView(raw);
    const tag=(offset,s)=>[...s].forEach((c,i)=>view.setUint8(offset+i,c.charCodeAt(0)));
    tag(0,'RIFF');view.setUint32(4,raw.byteLength-8,true);tag(8,'WAVEfmt ');view.setUint32(16,16,true);
    view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,rate,true);view.setUint32(28,rate*2,true);
    view.setUint16(32,2,true);view.setUint16(34,16,true);tag(36,'data');view.setUint32(40,samples*2,true);
    const speech=clip.getChannelData(0);
    for(let i=0;i<samples;i++){
      const pos=Math.floor((i%(2*rate))*clip.sampleRate/rate);
      view.setInt16(44+2*i,(speech[pos]||0)*32767,true);
    }
    await loadAudio(new File([raw],'narration.wav',{type:'audio/wav'}),'voice');
    $('bakeBtn').click();
    if(sceneLength()!==720 || voice.duration!==60)throw Error('Invalid benchmark fixture');
    await new Promise(r=>setTimeout(r,600));
    let painted=0;
    const original=drawScene;
    drawScene=function(c,w,h,...rest){if(h===48)painted++;return original(c,w,h,...rest);};
    const seek=$('seek'),scrubs=[];
    for(let pass=0;pass<4;pass++)for(let i=0;i<96;i++){
      const f=Math.floor(i/24)*180+(i%24);
      const t=performance.now();
      seek.value=f;seek.dispatchEvent(new Event('input'));
      $('timeline').getBoundingClientRect();
      if(pass>0)scrubs.push(performance.now()-t);
    }
    report.scrub={...stats(scrubs),thumbnailPaints:painted,inputs:384};
    gotoFrame(100);
    const hand=computeJoints(curPose(),curFig().look).haR;
    const rect=canvas.getBoundingClientRect(),x=rect.left+hand.x*rect.width/stageW,y=rect.top+hand.y*rect.height/stageH;
    const fire=(name,x,y)=>canvas.dispatchEvent(new PointerEvent(name,{pointerId:5,button:0,buttons:1,clientX:x,clientY:y,bubbles:true}));
    canvas.setPointerCapture=()=>{}; // Synthetic events have no OS pointer capture.
    const down=performance.now();fire('pointerdown',x,y);report.pointerDownMs=+(performance.now()-down).toFixed(2);
    if(!drag)throw Error('Joint drag missed the rig');
    const moves=[];painted=0;
    for(let i=0;i<120;i++){
      const t=performance.now();fire('pointermove',x+12*Math.sin(i/12),y+i/24);
      canvas.getBoundingClientRect();moves.push(performance.now()-t);
    }
    report.drag={...stats(moves),thumbnailPaints:painted};
    fire('pointerup',x,y);gotoFrame(0);$('loopChk').checked=false;
    const seen=new Set(),clockOnly=new Set([0]),renders=[],gaps=[],baseRender=renderAll;
    const baseRAF=window.requestAnimationFrame.bind(window);
    let previousTick=performance.now(),longestGap=0,sceneClockStart;
    window.requestAnimationFrame=callback=>baseRAF(timestamp=>{
      const now=performance.now(),gap=now-previousTick;
      if(playing){
        const due=Math.max(0,Math.floor((timestamp-sceneClockStart)*project.fps/1000));
        if(due<720)clockOnly.add(due);
        longestGap=Math.max(longestGap,gap);
        if(gap>=1000/project.fps)gaps.push({afterFrame:frameIndex+1,ms:Math.round(gap)});
      }
      previousTick=now;callback(timestamp);
    });
    if(frameIndex===0)seen.add(0); // The stage already shows the frame selected before Play.
    renderAll=function(...args){
      const t=performance.now();
      // The initial preview render immediately follows the preview clock start.
      if(playing && sceneClockStart===undefined)sceneClockStart=t;
      baseRender(...args);
      if(playing){seen.add(frameIndex);renders.push(performance.now()-t);}
    };
    const start=performance.now();play();
    while(playing)await new Promise(r=>setTimeout(r,50));
    report.playback={wallSeconds:+((performance.now()-start)/1000).toFixed(2),framesShown:seen.size,total:720,...stats(renders)};
    report.playback.skippedFrames=Array.from({length:720},(_,i)=>i).filter(i=>!seen.has(i)).map(i=>i+1);
    report.playback.longestCallbackGapMs=Math.round(longestGap);
    report.playback.clockOnlyFramesOnSameCallbacks=clockOnly.size;
    report.playback.lateCallbacks=gaps;
    window.requestAnimationFrame=baseRAF;
    renderAll=baseRender;drawScene=original;
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,report})});
  }catch(e){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,error:e.stack,report})});}
})();
