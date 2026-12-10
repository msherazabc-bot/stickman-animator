'use strict';

(async()=>{
  const checks=[];
  const check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
  const choose=id=>{
    $('bgChoose').click();
    document.querySelector('[data-location="'+id+'"]').click();
  };
  const frame=()=>exportCanvas(135,240,0).toDataURL();
  const tracks=()=>JSON.stringify([project.figures,project.props,project.shots,project.camera,project.effects]);
  try{
    await $('phoneDemo').onclick();stop();seekFrame(0);
    const original=tracks(),park=frame();
    $('bgChoose').click();
    const ids=[...$('bgChoices').children].map(b=>b.dataset.location);
    check(ids.length===backgroundLocations.size && ids.includes('hill-road') && ids.includes('interview') && ids.includes('golden-park') && $('bgChoices').querySelector('[aria-pressed=true]').dataset.location==='park-bench','All locations with current picture highlighted');
    $('bgClose').click();
    check(frame()===park,'Close leaves the picture alone');
    choose('study');
    const office=frame();
    check(office!==park && project.scenery==='study' && !bgPicker.open,'Office is applied to the stage and exported frame');
    $('playBtn').click();
    await new Promise(resolve=>setTimeout(resolve,350));
    check(playing && frameIndex>0,'Play works in the new setting');stop();seekFrame(49);
    check(Math.abs(propTransform(attachmentAt(currentProp(),49),49).x-282)<.01,'Phone remains beside the ear');
    choose('park-bench');
    check(frame()===park && frameIndex===49 && tracks()===original,'Park bench restores the original picture with playhead and tracks intact');
    $('undoBtn').click();check(frame()===office,'Undo restores the office');
    await $('saveBtn').onclick();choose('lake');await $('loadBtn').onclick();
    check(frame()===office && sceneTemplate(project).scenery==='study','Browser save, reopen and template preserve the office');
    for(const preset of ['9:16','16:9','1:1']){
      $('presetSel').value=preset;$('presetSel').dispatchEvent(new Event('change'));
      const images=new Set();
      for(const id of ids){
        choose(id);
        const out=exportCanvas(stageW/3,stageH/3,0);
        const pixels=out.getContext('2d').getImageData(0,0,out.width,out.height).data;
        if(!pixels.every((v,k)=>k%4!==3||v===255))throw Error('Transparent edge in '+id+' '+preset);
        images.add(out.toDataURL());
      }
      check(images.size===ids.length,'All locations export distinct, opaque frames at '+preset);
    }
    $('bgChoose').click();$('bgColor').value='#f79640';$('bgSolid').click();
    check(!project.scenery && project.bgColor==='#f79640','Solid colour replaces illustration');
    const tile=document.createElement('canvas');tile.width=tile.height=5;
    tile.getContext('2d').fillRect(0,0,5,5);
    const files=new DataTransfer();
    files.items.add(new File([await new Promise(r=>tile.toBlob(r))],'test.png',{type:'image/png'}));
    $('bgChoose').click();$('bgImgInput').files=files.files;await $('bgImgInput').onchange({target:$('bgImgInput')});
    check(bgImgEl?.naturalWidth===5 && !project.scenery && !bgPicker.open,'Imported image loads');
    choose('front-door');check(!bgImgEl && !project.bgImage && project.scenery==='front-door','Illustration replaces imported image');
    $('bgChoose').click();$('bgClearBtn').click();
    check(!project.scenery && !project.bgImage && project.bgColor==='#ffffff','Clear returns to white');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  }catch(error){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:String(error.stack||error)})});}
})();
