'use strict';
(async()=>{
  const checks=[],download=downloadBlob;
  let file,name;
  const check=(ok,label)=>{
    if(!ok)throw Error([label,$('outputSummary').textContent,$('exportInfo').textContent].join(' / '));
    checks.push(label);
  };
  const click=id=>$(id).click();
  function input(id,value){
    $(id).value=value;
    $(id).dispatchEvent(new Event('input',{bubbles:true}));
  }
  function open(format){
    click('customExport');input('outputFormat',format);
  }
  function size(w,h){input('outputWidth',w);input('outputHeight',h);}
  async function save(){
    check(!$('outputStart').disabled,'Valid '+$('outputFormat').value+' settings');
    file=null;
    await $('outputStart').onclick();
    check(file?.size>0&&!recordingWebm&&$('exportProgress').hidden,'File created '+name);
  }
  async function pixels(blob,w,h){
    const img=await createImageBitmap(blob);
    check(img.width===w&&img.height===h,'PNG dimensions '+w+'×'+h);
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const c=canvas.getContext('2d');c.drawImage(img,0,0);img.close();
    return c.getImageData(0,0,w,h).data;
  }
  async function files(blob){
    const buffer=await blob.arrayBuffer(),data=new DataView(buffer),result=new Map();
    let i=0;
    while(data.getUint32(i,true)===0x04034b50){
      const bytes=data.getUint32(i+18,true),length=data.getUint16(i+26,true);
      const key=new TextDecoder().decode(new Uint8Array(buffer,i+30,length));
      i+=30+length+data.getUint16(i+28,true);
      result.set(key,new Blob([buffer.slice(i,i+bytes)]));i+=bytes;
    }
    check(data.getUint32(i,true)===0x02014b50&&data.getUint16(buffer.byteLength-12,true)===result.size,'ZIP central directory');
    return result;
  }
  async function decodeVideo(format){
    const player=document.createElement('video'),url=URL.createObjectURL(file);
    try{
      await new Promise((ok,fail)=>{
        player.onloadeddata=ok;player.onerror=()=>fail(Error('Decode '+format));player.muted=true;player.src=url;
      });
      check(player.videoWidth===320&&player.videoHeight===240,format+' custom dimensions');
      check(Math.abs(player.duration-.5)<.05,format+' range duration');
    }finally{player.removeAttribute('src');player.load();URL.revokeObjectURL(url);}
  }
  try{
    downloadBlob=(blob,filename)=>{file=blob;name=filename;};
    await $('newBtn').onclick();editorMode('advanced');
    curFig().frames=Array.from({length:12},(_,i)=>({...standingPose(),hipX:110+24*i}));
    project.rehearsal={start:6,end:11};project.scenery='meadow';
    voice.buffer=new AudioBuffer({length:48000,sampleRate:48000,numberOfChannels:1});
    voice.buffer.getChannelData(0).fill(.5,24000);voice.duration=1;
    gotoFrame(4);
    const original=snapshot(),depth=undoStack.length;
    click('openTools');input('toolQuery','Custom export');$('toolGroups').querySelector('button').click();
    check($('outputDialog').open&&$('outputSeek').value==='5','Find tools and current source frame');
    for(const preset of ['1080x1920','1080x1350','1080x1080','1920x1080']){
      input('outputPreset',preset);
      check($('outputWidth').value+'x'+$('outputHeight').value===preset,'Preset '+preset);
    }
    input('outputSeek',8);click('outputAlpha');await save();
    check(name.includes('frames-8-8'),'Still scrubber selects frame 8');
    const png=await pixels(file,1920,1080);
    check(!png[3]&&png.some((v,i)=>i%4===3&&v===255),'Transparent padding and visible actor');
    open('PNG');size(320,240);input('outputFit','fill');await save();
    const full=await pixels(file,320,240);
    check(full[3]===255&&full.at(-1)===255,'Opaque filled frame');
    open('ZIP');size(180,320);
    check($('outputFirst').value==='7'&&$('outputLast').value==='12','Uses rehearsal range');
    click('outputFull');check($('outputFirst').value==='1','Full scene');
    click('outputMarked');input('outputRate',24);click('outputAlpha');
    check($('outputSummary').textContent.includes('12 output frames'),'Frame count before export');
    await save();
    const zip=await files(file);
    check(zip.size===13&&zip.has('mix.wav')&&name.endsWith('24fps.zip'),'12 numbered frames plus mix');
    const a=await pixels(zip.get('frames/frame-01.png'),180,320);
    const b=await pixels(zip.get('frames/frame-02.png'),180,320);
    check(!a[3]&&!b[3]&&a.some((v,i)=>v!==b[i]),'Transparent interpolated PNGs');
    const ref=document.createElement('canvas');ref.width=180;ref.height=320;
    const ctx=ref.getContext('2d');
    drawScene(ctx,180,320,6,{noOnion:true,source:{scene:project,width:540,height:960,background:null,layers:{...layers,bg:false}}});
    const expected=ctx.getImageData(0,0,180,320).data;
    check(a.every((v,i)=>i%4!==3||v===expected[i]),'First PNG matches frame 7 alpha mask');
    const audio=new DataView(await zip.get('mix.wav').arrayBuffer());
    check(audio.byteLength===44+24000*4&&audio.getInt16(44,true)>15000,'WAV starts at half second and contains 24000 stereo samples');
    open('ZIP');size(160,160);click('outputWav');input('outputLast',7);
    await save();check((await files(file)).size===1,'One frame ZIP without audio');
    open('WebM');size(321,240);
    check($('outputStart').disabled&&$('outputAlphaLabel').hidden,'Odd video width rejected and alpha hidden');
    size(320,240);input('outputFirst',11);input('outputLast',8);
    check($('outputStart').disabled,'Reversed interval rejected');
    click('outputMarked');input('outputRate',61);check($('outputStart').disabled,'Invalid fps rejected');
    input('outputRate',20);await save();await decodeVideo('WebM');
    open('MP4');size(320,240);input('outputRate',24);await save();await decodeVideo('MP4');
    open('ZIP');size(240,320);file=null;
    const pending=$('outputStart').onclick();click('cancelExport');await pending;
    check(!file&&!recordingWebm&&!document.querySelector('main').inert,'Cancel ZIP releases editor');
    open('PNG');click('outputClose');
    check(snapshot()===original&&frameIndex===4&&undoStack.length===depth,'Scene settings, range, playhead and history unchanged');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  }catch(error){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:error.stack||String(error)})});}
  finally{downloadBlob=download;}
})();
