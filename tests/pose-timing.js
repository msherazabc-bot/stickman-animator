'use strict';

(async()=>{
  const checks=[];
  function check(ok,label){if(!ok)throw Error(label);checks.push(label);}
  function apply(frame,curve){
    $('poseEnd').value=frame;$('poseEnd').dispatchEvent(new Event('input'));
    $('curve').value=curve;$('inbetweenBtn').click();
  }
  try{
    const sidebar=document.querySelector('.side'),projectPanel=$('newBtn').closest('details.panel');
    check(sidebar.firstElementChild===projectPanel && projectPanel.open &&
      sidebar.querySelectorAll(':scope > details[open]').length===1,'Project is the only expanded sidebar section at startup');
    const library=$('libraryCreate').closest('details');
    library.querySelector('summary').click();
    check(library.open && $('libraryCreate').checkVisibility(),'Named copies are accessible from Project library');
    library.querySelector('summary').click();
    await $('newBtn').onclick();
    editorMode('advanced');
    check($('poseTiming').checkVisibility() && !$('poseTiming').open,'Timing starts collapsed');
    const posePanel=document.querySelector('[data-preset="point"]').closest('details');
    posePanel.querySelector('summary').click();
    check(document.querySelector('[data-preset="point"]').checkVisibility(),'Pose presets open from their sidebar heading');
    $('dupFrameBtn').click();document.querySelector('[data-preset="point"]').click();$('prevFrameBtn').click();
    $('poseTiming').querySelector('summary').click();
    await new Promise(resolve=>setTimeout(resolve,30));
    check(!$('timingControls').hidden && $('poseEnd').value==='2','Opening Pose timing finds both poses');
    const from=curFig().frames[0].uaR,to=curFig().frames[1].uaR;
    apply(13,'ease');
    let frames=curFig().frames;
    check(frames.length===13 && frames[12].key && frames[3].uaR===from+(to-from)*.125,'Guide creates a one-second eased point');
    apply(13,'linear');
    check(frames.length===13 && frames[3].uaR===from+(to-from)*.25,'Changing the curve in place');
    apply(13,'hold');
    check(frames[11].uaR===from && frames[12].uaR===to,'Hold switches on the endpoint');
    frames[9].caption='Now';frames[9].mouth=.75;frames.push({...frames[12],key:false},{...frames[12],key:true});
    project.camera[10]={camZoom:1.1,camX:0,camY:0};
    const other=makeCastActor(callerTemplate,90,300);
    project.figures.push(other);renderAll();
    check(+$('poseEnd').max===14,'Endpoint cannot cross the following key');
    seekFrame(4);apply(7,'ease');
    check(frames[6].key && !frames[12].key && frames[12].uaR===to && frames[14].key,'Earlier endpoint holds without shifting later keys');
    check(frames[9].caption==='Now' && frames[9].mouth===.75 && project.camera[10].camZoom===1.1 && other.frames.length===1,'Speech, captions, camera and second actor keep their timing');
    const pixels=exportCanvas(270,480,3).toDataURL();
    $('undoBtn').click();
    check(curFig().frames[12].key && !curFig().frames[6].key,'Undo restores the original timing');
    $('redoBtn').click();
    await openProject(JSON.parse(snapshot()));
    check(exportCanvas(270,480,3).toDataURL()===pixels && $('curve').value==='ease','Portable project and exported pose match the edit');
    seekFrame(14);
    check($('timingControls').hidden && !$('keyChk').disabled,'No subsequent key shows marking controls only');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  }catch(e){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,error:e.stack,checks})});}
})();
