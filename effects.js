'use strict';
const effectBuffers=new Map();
function effectContext(){
  if(!window.AudioContext&&!window.webkitAudioContext)throw Error('Audio is unavailable in this browser. Open a silent project or try Edge or Chrome.');
  audioCtx??=new (window.AudioContext||window.webkitAudioContext)();
  return audioCtx;
}
const soundPresets={
  ring:['Phone ring',3],tap:['Bench tap',.18],steps:['Footsteps',.76],
  knock:['Door knock',.52],sweep:['Whoosh',.55],glass:['Cup clink',.68],bell:['Chime',1.2]
};
function builtinEffect(id){
  const cached=effectBuffers.get(id);
  if(cached)return cached;
  const ring=id==='ring', rate=24000, duration=soundPresets[id][1];
  let seed=17,noise=0;
  const tone=(hz,t)=>Math.sin(2*Math.PI*hz*t);
  const buffer=effectContext().createBuffer(1,Math.ceil(rate*duration),rate);
  const data=buffer.getChannelData(0);
  for(let i=0;i<data.length;i++){
    const t=i/rate,phase=t%0.55;
    if(ring){
      const envelope=Math.min(1,phase/.009)*Math.exp(-phase*5)*Math.min(1,Math.max(0,(.49-phase)/.035));
      const f=(Math.floor(t/.55)%2===0)?740:880;
      data[i]=envelope*(.28*Math.sin(2*Math.PI*f*t)+.10*Math.sin(4*Math.PI*f*t));
    }else if(id==='tap'){
      data[i]=Math.min(1,t/.002)*Math.exp(-t*38)*(.55*Math.sin(2*Math.PI*275*t)+.24*Math.sin(2*Math.PI*1020*t));
    }else{
      seed=Math.imul(1664525,seed)+1013904223>>>0;
      const white=seed/2147483648-1;
      noise+=(white-noise)*(.08+.22*t);
      const beat=t%(duration/2),fade=Math.min(1,t/.003,(duration-t)/.025);
      if(id==='steps')data[i]=Math.min(1,beat/.01)*Math.exp(-beat*18)*(.38*tone(95,beat)+noise+.09*white);
      if(id==='knock')data[i]=Math.exp(-beat*24)*(.42*tone(192,beat)+.21*tone(330,beat)+.14*white);
      if(id==='sweep')data[i]=noise*tone(.5/duration,t)**2;
      if(id==='glass')data[i]=Math.exp(-t*9)*(.25*tone(1650,t)+.15*tone(2820,t)+.08*tone(4140,t));
      if(id==='bell')data[i]=.27*Math.exp(-t*4)*tone(660,t)+(t>.19 ? .26*Math.exp(-4*(t-.19))*tone(990,t-.19) : 0);
      data[i]*=fade;
    }
  }
  effectBuffers.set(id,buffer);return buffer;
}
// These local samples have a standard 44-byte WAV header. Decode only on first use.
function recordedEffect(id,buffers=effectBuffers){
  const asset=recordedLaughs[id],cached=buffers.get(id);
  if(cached?.asset===asset.data)return cached;
  const binary=atob(asset.data.split(',')[1]);
  const buffer=effectContext().createBuffer(1,(binary.length-44)/2,24000),samples=buffer.getChannelData(0);
  for(let i=0,k=44;i<samples.length;i++,k+=2){
    const value=binary.charCodeAt(k)|(binary.charCodeAt(k+1)<<8);
    samples[i]=(value>=32768?value-65536:value)/32768;
  }
  buffer.asset=asset.data;buffers.set(id,buffer);return buffer;
}
function getEffectBuffer(source){
  if(Object.hasOwn(recordedLaughs,source)&&!effectBuffers.has(source))return recordedEffect(source);
  return Object.hasOwn(soundPresets,source)?builtinEffect(source):effectBuffers.get(source);
}
async function prepareEffects(scene,buffers=effectBuffers){
  const assets={...scene.effectAssets,...scene.dialogueAssets};
  await Promise.all(Object.entries(assets).map(async ([id,asset])=>{
    if(buffers.get(id)?.asset===asset.data)return;
    if(!asset.data?.startsWith('data:'))throw Error('Expected embedded sound effect');
    const response=await fetch(asset.data);
    const buffer=await effectContext().decodeAudioData(await response.arrayBuffer());
    buffer.asset=asset.data;buffers.set(id,buffer);
  }));
}
function effectLibrary(){
  const select=$('effectChoice'),previous=select.value;
  select.replaceChildren(...Object.entries(soundPresets).map(([id,[name]])=>new Option(name,id)));
  for(const [id,asset] of Object.entries({...recordedLaughs,...project.effectAssets}))select.add(new Option(asset.name,id));
  if([...select.options].some(o=>o.value===previous))select.value=previous;
}
let effectPreview=null;
function stopEffectPreview(){
  if(effectPreview){effectPreview.stop();effectPreview=null;}
  $('listenEffect').textContent='Preview sound';
}
$('listenEffect').onclick=()=>{
  if(effectPreview)return stopEffectPreview();
  if(playing)stop();
  stopSpeechPreview();
  try{
    const ctx=effectContext(),buffer=getEffectBuffer($('effectChoice').value);
    if(!buffer)return setStatus('Sound is still loading');
    if(ctx.state==='suspended')ctx.resume();
    const node=effectPreview=ctx.createBufferSource();
    node.buffer=buffer;node.connect(ctx.destination);
    node.onended=()=>{node.disconnect();if(effectPreview===node)stopEffectPreview();};
    node.start();$('listenEffect').textContent='Stop preview';
  }catch(err){stopEffectPreview();setStatus('Could not preview sound: '+err.message);}
};
$('effectChoice').onchange=stopEffectPreview;
for(const id of ['stopBtn','recordVoice','recordLine','hearSpeech','addSpeech'])
  $(id).addEventListener('click',stopEffectPreview);
function placeEffect(start){
  stopEffectPreview();
  if(playing)stop();
  const source=$('effectChoice').value,buffer=getEffectBuffer(source);
  if(!buffer)return setStatus('Sound is still loading');
  const end=start+Math.ceil(buffer.duration*project.fps)-1;
  const clips=project.effects??=[];
  if(conflicts(clips,null,start,end))return setStatus('Choose an empty range on Sound effects');
  pushUndo();
  // Embed the recording once per project so saved scenes and films remain portable.
  if(Object.hasOwn(recordedLaughs,source))(project.effectAssets??={})[source]??={...recordedLaughs[source]};
  selectedBlock={name:$('effectChoice').selectedOptions[0].text,source,start,end,offset:0,volume:0.8};
  clips.push(selectedBlock);gotoFrame(start);
}
$('addEffect').onclick=()=>placeEffect(frameIndex);
$('addEffect').ondragstart=e=>e.dataTransfer.setData('application/x-stickman-effect','selected');
$('importEffect').onchange=async e=>{
  const file=e.target.files[0],scene=project;if(!file)return;
  try{
    const buffer=await effectContext().decodeAudioData(await file.arrayBuffer());
    const asset=await encodeFile(file);if(project!==scene)return;
    pushUndo();const id=crypto.randomUUID();buffer.asset=asset.data;effectBuffers.set(id,buffer);
    project.effectAssets??={};project.effectAssets[id]=asset;effectLibrary();$('effectChoice').value=id;
    setStatus('Imported '+file.name+' · choose Add at playhead to place it');
  }catch(err){setStatus('Could not import sound: '+err.message);}finally{e.target.value='';}
};
$('effectVolume').onchange=e=>{
  if(!project.effects?.includes(selectedBlock))return;
  pushUndo();selectedBlock.volume=+e.target.value;renderAll();
};
function refreshDucking(){
  $('duckMusic').checked=project.duckLevel!=null;
  $('duckLevel').disabled=!$('duckMusic').checked;
  $('duckLevel').value=project.duckLevel??30;
  $('duckLevel').oninput();
}
$('duckLevel').oninput=()=>{$('duckValue').textContent=$('duckLevel').value+'%';};
$('duckMusic').onchange=$('duckLevel').onchange=()=>{
  const level=$('duckMusic').checked?+$('duckLevel').value:null;
  if(playing)stop();
  pushUndo();
  if(level==null)delete project.duckLevel;else project.duckLevel=level;
  refreshDucking();
};
function duckTrack(param,scene,audio,from,when){
  const spans=[];
  for(const actor of scene.figures)for(const line of actor.dialogue||[]){
    if(!(line.volume>0))continue;
    const start=line.start/scene.fps,buffer=audio.effect(line.source);
    if(!buffer)continue;
    const end=Math.min((line.end+1)/scene.fps,start+buffer.duration-line.offset);
    if(end>start)spans.push([start,end]);
  }
  // Merge short gaps to avoid pumping between speakers.
  const groups=[];
  for(const [start,end] of spans.sort((a,b)=>a[0]-b[0])){
    const previous=groups.at(-1);
    if(previous&&start<=previous[1]+.32)previous[1]=Math.max(previous[1],end);
    else groups.push([start,end]);
  }
  const full=audio.volume,low=full*Math.max(0,Math.min(100,scene.duckLevel))/100;
  for(const [start,end] of groups){
    if(end+.24<=from)continue;
    // Start a seek or an export chunk at the exact gain on its envelope.
    const at=t=>when+Math.max(0,t-from);
    if(from<start){
      param.setValueAtTime(low+(full-low)*Math.min(1,(start-from)/.08),at(start-.08));
      param.linearRampToValueAtTime(low,at(start));
    }else param.setValueAtTime(low+(full-low)*Math.max(0,from-end)/.24,when);
    if(end>from)param.setValueAtTime(low,at(end));
    param.linearRampToValueAtTime(full,at(end+.24));
  }
}
// Use the same source offsets, gains and range intersections in preview and export.
function scheduleMix(context,destination,from,to,when=context.currentTime,media=null){
  const scene=media?.scene??project, audio=media??{voice:voice.buffer,music:music.buffer,volume:music.volume,effect:getEffectBuffer};
  const sources=[];
  function queue(buffer,start,end,offset,volume,isMusic=false){
    if(!buffer)return;
    const first=Math.max(from,start),last=Math.min(to,end,start+buffer.duration-offset);
    if(last<=first)return;
    const source=context.createBufferSource(),gain=context.createGain();
    source.buffer=buffer;gain.gain.value=volume;
    if(isMusic&&Number.isFinite(scene.duckLevel))duckTrack(gain.gain,scene,audio,from,when);
    source.connect(gain);gain.connect(destination);
    source.onended=()=>{source.disconnect();gain.disconnect();};
    source.start(when+first-from,offset+first-start,last-first);sources.push(source);
  }
  queue(audio.voice,0,Infinity,0,1);queue(audio.music,0,Infinity,0,audio.volume,true);
  for(const effect of scene.effects||[]){
    queue(audio.effect(effect.source),effect.start/scene.fps,(effect.end+1)/scene.fps,effect.offset,effect.volume);
  }
  for(const actor of scene.figures)for(const line of actor.dialogue||[]){
    queue(audio.effect(line.source),line.start/scene.fps,(line.end+1)/scene.fps,line.offset,line.volume);
  }
  return sources;
}
