'use strict';
(async()=>{
  const checks=[],check=(ok,name)=>{if(!ok)throw Error(name+' / '+$('status').textContent);checks.push(name);};
  try{
    await $('newBtn').onclick();$('effectChoice').closest('details').open=true;
    for(const [id,start,duration] of [['laugh1',0,5.05],['laugh2',72,3.94]]){
      const select=$('effectChoice');select.value=id;select.dispatchEvent(new Event('change'));
      const original=snapshot();$('listenEffect').click();
      check(effectPreview && Math.abs(effectPreview.buffer.duration-duration)<.02 && original===snapshot(),id+' plays without changing project');
      $('listenEffect').click();check(!effectPreview,'Preview stops');
      placeEffect(start);
      check(selectedBlock.source===id && project.effectAssets[id].data.startsWith('data:audio/wav'),'Place and embed '+id);
      $('effectVolume').value=.6;$('effectVolume').onchange({target:$('effectVolume')});
      check(selectedBlock.volume===.6,'Volume editable');
    }
    placeEffect(72);check(project.effects.length===2,'No overlapping sounds');
    const saved=snapshot();effectBuffers.clear();await openProject(JSON.parse(saved));
    check($('effectChoice').options.length===4 && project.effects.length===2,'Reopen without duplicate choices');
    const copy=await prepareSequenceScene({scene:JSON.parse(saved)});
    check(copy.media.effect('laugh1') && copy.media.effect('laugh2'),'Both laughs in sequence');
    const ctx=new OfflineAudioContext(1,240000,24000);scheduleMix(ctx,ctx.destination,0,10,0);
    const data=(await ctx.startRendering()).getChannelData(0);
    check([0,6].every(s=>data.subarray(s*24000,(s+3)*24000).some(v=>Math.abs(v)>.05)),'Both laughs in export mix');
    check(!data.subarray(130000,143000).some(v=>Math.abs(v)>.001),'Silent gap between recordings');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  }catch(e){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:e.stack})});}
})();
