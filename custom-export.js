'use strict';

// Keep the stage coordinate system and the existing camera. Only the output
// viewport changes. Preview and file export use this same drawing function.
function outputRenderer(alpha,fill){
  const visible={...layers,bg:!alpha&&layers.bg};
  const scene=alpha&&project.environment?
    {...project,environment:{...project.environment,light:'Day'}}:project;
  const source={scene,width:stageW,height:stageH,background:bgImgEl,layers:visible};
  return (c,w,h,position)=>{
    const scale=(fill?Math.max:Math.min)(w/source.width,h/source.height);
    const sw=source.width*scale,sh=source.height*scale;
    c.clearRect(0,0,w,h);
    c.save();
    c.translate((w-sw)/2,(h-sh)/2);
    c.beginPath();c.rect(0,0,sw,sh);c.clip();
    drawScene(c,sw,sh,position,{source,noOnion:true});
    c.restore();
    if(!alpha){
      c.save();c.globalCompositeOperation='destination-over';
      c.fillStyle=scene.bgColor||'#ffffff';c.fillRect(0,0,w,h);c.restore();
    }
  };
}

(()=>{
  const dialog=$('outputDialog'),preview=$('outputPreview'),seek=$('outputSeek');
  const format=$('outputFormat'),preset=$('outputPreset'),summary=$('outputSummary');
  const first=$('outputFirst'),last=$('outputLast'),width=$('outputWidth'),height=$('outputHeight');
  function settings(){
    const still=format.value==='PNG',zip=format.value==='ZIP',video=!still&&!zip;
    const w=width.valueAsNumber,h=height.valueAsNumber;
    const rate=still?project.fps:$('outputRate').valueAsNumber;
    const alpha=!video&&$('outputAlpha').checked;
    if(![w,h].every(n=>Number.isInteger(n)&&n>=16&&n<=4096))
      throw Error('Width and height must be whole pixels from 16 to 4096.');
    if(video&&(w%2||h%2))throw Error('Use even dimensions for video.');
    if(!Number.isInteger(rate)||rate<1||rate>60)throw Error('Use a whole output rate from 1 to 60 fps.');
    const start=Number(still?seek.value:first.value)-1,end=Number(still?seek.value:last.value)-1;
    if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end>=sceneLength()||end<start)
      throw Error('Choose an inclusive range within frames 1–'+sceneLength()+'.');
    if(alpha&&(shotAt(start)?.cutaway||project.shots?.some(s=>s.cutaway&&s.start>start&&s.start<=end)))
      throw Error('Vehicle cutaways have an opaque backdrop. Pick another range or turn off transparency.');
    const duration=(end-start+1)/project.fps,count=outputFrames(duration,rate);
    const includeAudio=$('outputWav').checked;
    if(zip&&count+Number(includeAudio)>65535)throw Error('Choose fewer frames for this ZIP.');
    return {width:w,height:h,rate,range:{start,end},count,duration,includeAudio,
      draw:outputRenderer(alpha,$('outputFit').value==='fill')};
  }
  function refresh(){
    const still=format.value==='PNG',zip=format.value==='ZIP';
    $('outputAlphaLabel').hidden=!still&&!zip;$('outputWavLabel').hidden=!zip;
    $('outputRange').hidden=still;$('outputRateLabel').hidden=still;
    if(still){seek.min=1;seek.max=sceneLength();}
    try{
      const out=settings(),{width:w,height:h,rate,range,count,duration}=out;
      seek.min=range.start+1;seek.max=range.end+1;
      if(still){seek.min=1;seek.max=sceneLength();seek.value=range.start+1;}
      $('outputPosition').textContent=seek.value;
      const scale=Math.min(460/w,310/h);
      preview.width=Math.max(1,Math.round(w*scale));preview.height=Math.max(1,Math.round(h*scale));
      out.draw(preview.getContext('2d'),preview.width,preview.height,+seek.value-1);
      preview.hidden=false;
      summary.textContent=w+' × '+h+' px · '+(still?'Frame '+seek.value:
        count+' output frames · '+rate+' fps · '+duration.toFixed(3)+' s')+
        (zip&&count!==duration*rate&&Math.abs(count-duration*rate)>1e-7?' · Last PNG covers a partial frame.':'');
      $('outputStart').disabled=false;
    }catch(error){
      preview.hidden=true;summary.textContent=error.message;$('outputStart').disabled=true;
    }
  }
  function setRange(range){
    first.value=range.start+1;last.value=range.end+1;
    seek.min=1;seek.max=sceneLength();seek.value=first.value;
  }
  function chooseSize(){
    if(preset.value==='custom')return;
    const size=preset.value==='stage'?videoDimensions(stagePreset):preset.value.split('x').map(Number);
    width.value=size[0];height.value=size[1];
  }
  $('customExport').onclick=()=>{
    if(recordingWebm)return;
    if(playing)stop();
    const range=savedRange();
    first.max=last.max=sceneLength();$('outputMarked').disabled=!range;
    setRange(range||{start:0,end:sceneLength()-1});
    preset.value='stage';chooseSize();format.value='PNG';$('outputFit').value='fit';
    $('outputAlpha').checked=false;$('outputWav').checked=true;
    $('outputRate').value=motionRate(project);seek.value=frameIndex+1;
    dialog.showModal();refresh();
  };
  $('outputFull').onclick=()=>{setRange({start:0,end:sceneLength()-1});refresh();};
  $('outputMarked').onclick=()=>{setRange(savedRange());refresh();};
  dialog.oninput=e=>{
    if(e.target===preset)chooseSize();
    if(e.target===width||e.target===height)preset.value='custom';
    refresh();
  };
  $('outputClose').onclick=()=>dialog.close();
  $('outputStart').onclick=async()=>{
    const output=settings();
    dialog.close();
    await exportScene(output.range,format.value,true,output);
  };
})();
