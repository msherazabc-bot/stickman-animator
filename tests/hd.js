'use strict';
(async()=>{
  const checks=[];
  function check(ok,label){
    if(!ok)throw Error(label+' / '+$('exportInfo').textContent);
    checks.push(label);
  }
  function change(id,value){
    $(id).value=value;
    $(id).dispatchEvent(new Event('change'));
  }
  const originalDownload=downloadBlob,originalEncoder=encodeTimedFilm,picker=window.showSaveFilePicker;
  let file;
  downloadBlob=blob=>{file=blob;};
  async function inspect(width,height,seconds){
    const player=document.createElement('video'),url=URL.createObjectURL(file);
    try{
      player.muted=true;
      await new Promise((resolve,reject)=>{
        player.onloadeddata=resolve;
        player.onerror=()=>reject(Error('Video decode failed'));
        player.src=url;
      });
      check(player.videoWidth===width && player.videoHeight===height,'Decoded '+file.type+' '+width+' × '+height);
      if(seconds)check(Math.abs(player.duration-seconds)<0.05,'Video duration '+seconds);
    }finally{
      player.removeAttribute('src');player.load();URL.revokeObjectURL(url);
    }
  }
  try{
    await $('phoneDemo').onclick();stop();seekFrame(6);
    const before=snapshot(),history=undoStack.length;
    check($('videoSize').value==='1080','Full HD default');
    const task=$('exportWebmBtn').onclick();
    check(!$('exportProgress').hidden && document.querySelector('main').inert,'Progress and editing guard');
    $('cancelExport').click();
    await task;
    check(!file && !recordingWebm && $('exportProgress').hidden && !document.querySelector('main').inert &&
      $('exportInfo').textContent==='Export cancelled','Cancel releases editor without download');
    change('videoSize','720');
    check(before===snapshot() && frameIndex===6 && history===undoStack.length,'Resolution leaves project and history intact');
    check($('exportSize').textContent==='720 × 1280','Portrait label');
    const range={start:0,end:11};
    await exportScene(range);
    await inspect(720,1280,1);
    const audio=await effectContext().decodeAudioData(await file.arrayBuffer());
    check(Math.abs(audio.duration-1)<0.05 && audio.getChannelData(0).some(v=>Math.abs(v)>0.01),'Ring and one-second audio decoded');
    change('presetSel','16:9');
    await exportScene(range,'MP4',true);
    await inspect(1280,720,1);
    change('videoSize','1080');
    await exportScene(range,'MP4',true);
    await inspect(1920,1080,1);
    change('presetSel','1:1');
    change('videoSize','720');
    await exportScene(range);
    await inspect(720,720,1);
    const seq=await sequenceFilm([{scene:JSON.parse(snapshot())}],new AbortController().signal,()=>{});
    check(seq.width===720 && seq.height===720,'Sequence uses selected resolution');
    sequenceMovie={revision:1};
    change('videoSize','1080');
    check(sequenceMovie===null && $('exportSize').textContent==='1080 × 1080','Size invalidates sequence preview');
    change('videoSize','720');
    encodeTimedFilm=async()=>{throw new DOMException('Test failure','EncodingError');};
    await exportScene(range);
    check($('exportInfo').textContent.includes('real-time recording'),'Encoder failure retries through recorder');
    await inspect(720,720);
    encodeTimedFilm=originalEncoder;
    await $('newBtn').onclick();
    $('dupFrameBtn').click();
    $('dupFrameBtn').click();
    await $('exportBundle').onclick();
    const hash=async blob=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))).join();
    const expected=await hash(file);
    const parts=[];
    let closed=false,aborted=false;
    window.showSaveFilePicker=async()=>({createWritable:async()=>({
      write:async part=>parts.push(part),close:async()=>{closed=true;},abort:async()=>{aborted=true;}
    })});
    $('streamZip').checked=true;
    file=null;
    await $('exportBundle').onclick();
    check(!file && closed && parts.length===4 && await hash(new Blob(parts))===expected,'Streamed ZIP matches downloaded ZIP byte for byte');
    closed=false;
    const pending=$('exportBundle').onclick();
    $('cancelExport').click();
    await pending;
    check(aborted && !closed && !file && !recordingWebm,'Cancelled ZIP aborts writer');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  }catch(error){
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:String(error.stack||error),status:$('exportInfo').textContent})});
  }finally{
    downloadBlob=originalDownload;encodeTimedFilm=originalEncoder;window.showSaveFilePicker=picker;
  }
})();
