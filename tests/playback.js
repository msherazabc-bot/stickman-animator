'use strict';

// Drive the preview through its controls with reproducible browser refresh gaps.
(async()=>{
  const passed=[];
  function check(condition,message){
    if(!condition)throw Error(message);
    passed.push(message);
  }
  try{
    await openProject(phonePickupDemo());
    const key=(key,shiftKey=false,target=canvas)=>target.dispatchEvent(
      new KeyboardEvent('keydown',{key,shiftKey,bubbles:true,cancelable:true}));
    canvas.focus();key('Home');key('ArrowRight',true);
    check(frameIndex===18,'Shift + Right jumps to the close-up on frame 19');
    key('i');for(let i=0;i<6;i++)key('ArrowRight');key('o');
    check(savedRange().start===18 && savedRange().end===24,'I and O mark the inclusive range through the pickup');
    key('l');check(playing && frameIndex===18,'L starts at the marked In frame');
    key(' ');check(!playing,'Space pauses the rehearsal');
    key('End',false,$('scriptText'));key('ArrowRight',false,$('seek'));
    check(frameIndex===18,'Text and slider input keep their navigation keys');
    key('?',true);key('End');
    check($('keyHelp').open && frameIndex===18,'Shortcut help blocks background editing');
    $('closeKeyHelp').click();key('End');key('ArrowLeft',true);
    check(frameIndex===project.shots.at(-1).start,'Shift + Left jumps back to the last cut');
    key('Home');
    voice.peaks=[0,.5,1,.25];voice.duration=2;
    gotoFrame(30);
    const originalWaveform=$('waveform').toDataURL();
    $('timelineZoom').value='4';$('timelineZoom').dispatchEvent(new Event('change'));
    seekFrame(48);
    const ruler=$('frameRuler').getBoundingClientRect(),marker=$('trackPlayhead').getBoundingClientRect();
    check(Math.abs(marker.left-ruler.left-ruler.width*48/sceneLength())<1,
      'Zoomed timeline marker stays aligned with the ruler');
    check($('waveform').toDataURL()===originalWaveform,'Seeking preserves the voice waveform');
    voice.peaks=[1,1,.5,.5];drawWaveform();
    check($('waveform').toDataURL()!==originalWaveform,'Replacing the recording refreshes the waveform');
    gotoFrame(0);
    const pending=new Map(),starts=[];
    let id=0,now=0;
    window.requestAnimationFrame=callback=>{pending.set(++id,callback);return id;};
    window.cancelAnimationFrame=key=>pending.delete(key);
    Object.defineProperty(performance,'now',{value:()=>now});
    playAudioAt=(from,to)=>starts.push([from,to]);
    function tick(ms){
      now+=ms;
      const callbacks=[...pending.values()];
      pending.clear();
      for(const callback of callbacks)callback(now);
    }
    $('loopChk').checked=false;
    $('playBtn').click();
    tick(180);
    check(frameIndex===1,'Brief stall shows the missed pose');
    tick(17);
    check(frameIndex===2 && starts.length===1,'Preview catches up on a separate refresh with continuous audio');
    tick(243);
    check(frameIndex===4,'A late refresh keeps the oldest pose still inside the recovery window');
    tick(657);
    check(frameIndex===13,'Long stall rejoins the scene clock');
    $('playBtn').click();
    tick(500);
    check(!playing && frameIndex===13 && !pending.size,'Pause cancels pending refreshes');
    $('playBtn').click();tick(90);
    check(frameIndex===14 && starts.at(-1)[0]===13/12,'Resume starts sound at the paused pose');
    tick(8000);
    check(!playing && frameIndex===sceneLength()-1,'Natural completion lands on the final pose');
    $('stopBtn').click();
    check(frameIndex===0,'Stop rewinds to the first pose');
    commitRange({start:18,end:23});
    $('loopRange').click();tick(525);
    const [from,to]=starts.at(-1);
    check(playing && frameIndex===18 && Math.abs(from-(18/12+.025))<.001 && to===24/12,
      'Rehearsal loop restarts picture and sound at the elapsed range position');
    $('fps').value='24';$('fps').dispatchEvent(new Event('change'));
    check(!playing && project.fps===24 && frameIndex===18,'Changing fps pauses at the displayed pose');
    $('loopChk').checked=true;gotoFrame(sceneLength()-1);
    $('playBtn').click();tick(50);
    check(playing && frameIndex===0,'Full-scene loop wraps at the selected fps');
    $('stopBtn').click();
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,passed})});
  }catch(e){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,error:e.stack,passed})});}
})();
