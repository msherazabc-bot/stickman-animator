'use strict';

(async()=>{
  editorMode('advanced');
  const checks=[];
  function check(ok,label){if(!ok)throw Error(label);checks.push(label);}
  const preset=name=>document.querySelector('[data-expression="'+name+'"]').click();
  function slider(id,n){
    $(id).value=n;$(id).dispatchEvent(new Event('input'));$(id).dispatchEvent(new Event('change'));
  }
  const pixels=i=>exportCanvas(270,480,i).toDataURL();
  try{
    await $('phoneDemo').onclick();stop();seekFrame(46);
    $('facePanel').open=true;$('faceDetails').open=true;
    check($('expressionGrid').children.length===8 && $('faceEyes').checkVisibility(),'Eight presets and Fine-tune are available');
    const poses=JSON.stringify(curFig().frames);
    const styles=new Set();
    for(const name of Object.keys(facePresets)){
      preset(name);styles.add(pixels(46));
    }
    check(styles.size===8 && JSON.stringify(curFig().frames)===poses,'All eight expressions render distinctly without rewriting poses');
    preset('Happy');slider('faceIntensity',75);slider('faceOpen',35);slider('faceSmile',85);
    slider('faceEyes',90);slider('faceTilt',8);
    $('gazeX').value=-.5;$('gazeX').onchange();$('browStyle').value='Worried';$('browStyle').onchange();
    const face=faceAt(curFig(),46);
    check(face.look.x===-.5 && face.look.brow==='Worried' && face.shape.tilt===6 &&
      Math.abs(face.shape.open-.2625)<.001 && face.shape.eyes===.925 && face.shape.smile===.6375,'Sliders and gaze combine with intensity');
    seekFrame(55);preset('Sad');
    const sad=pixels(55);
    check(faceAt(curFig(),54).shape.smile>-.93 && faceAt(curFig(),55).shape.smile===-.93,'Easing arrives on the Sad cue');
    $('faceEase').click();
    check(faceAt(curFig(),54).shape.smile===.6375,'Turning Ease in off holds the previous expression');
    $('undoBtn').click();seekFrame(55);
    check(pixels(55)===sad && $('faceEase').checked,'Undo restores the eased expression');
    $('blinkFace').click();$('nodFace').click();
    check(faceAt(curFig(),56).closure>.95 && faceAt(curFig(),58).dip>.9,'A blink and nod share an expression cue');
    const block=document.querySelector('.face-cue[data-frame="55"]');
    block.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));
    check(frameIndex===56 && currentExpression(curFig(),56).name==='Sad' && faceAt(curFig(),57).closure>.95,'Arrow keys retime the whole cue');
    $('removeFace').click();
    check(currentExpression(curFig(),56).name==='Happy','Remove face cue reveals the previous expression');
    $('undoBtn').click();seekFrame(56);$('autoBlink').click();$('eyeDrift').click();
    const state=snapshot(),view=pixels(59);
    await openProject(JSON.parse(state));seekFrame(59);
    check(pixels(59)===view && $('autoBlink').checked && $('eyeDrift').checked,'Reopened project reproduces expression and motion');
    const test={...curFig(),face:[]};
    const auto=Array.from({length:96},(_,i)=>faceAt(test,i));
    check(auto.some(f=>f.closure>.99) && auto[0].dx!==auto[20].dx && JSON.stringify(auto[27])===JSON.stringify(faceAt(test,27)),
      'Automatic eye motion repeats deterministically');
    await $('sampleBtn').onclick();stop();
    const line=curFig().dialogue[0],original=JSON.stringify(line);
    seekFrame(line.start);preset('Laughing');
    const open=pixels(frameIndex);slider('mouth',0);
    check(speakingPose(curFig(),frameIndex).mouth===0 && !project.figures[1].autoBlink,'Mouth corrections stay local to the selected speaker');
    const closed=pixels(frameIndex);slider('mouth',1);
    check(closed!==pixels(frameIndex) && faceAt(curFig(),frameIndex).shape.smile===1,'A speaking smile opens and closes');
    $('resetMouth').click();
    check(pixels(frameIndex)===open && JSON.stringify(line.mouth)===JSON.stringify(JSON.parse(original).mouth),'Reset restores baked speech without losing expression');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  }catch(e){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,error:e.stack,checks})});}
})();