'use strict';
const effectBuffers=new Map();
function effectContext(){
  if(!window.AudioContext&&!window.webkitAudioContext)throw Error('Audio is unavailable in this browser. Open a silent project or try Edge or Chrome.');
  audioCtx??=new (window.AudioContext||window.webkitAudioContext)();
  return audioCtx;
}
function builtinEffect(id){
  const cached=effectBuffers.get(id);
  if(cached)return cached;
  const ring=id==='ring', rate=24000, duration=ring?3:0.18;
  const buffer=effectContext().createBuffer(1,Math.ceil(rate*duration),rate);
  const data=buffer.getChannelData(0);
  for(let i=0;i<data.length;i++){
    const t=i/rate,phase=t%0.55;
    if(ring){
      const envelope=Math.min(1,phase/.009)*Math.exp(-phase*5)*Math.min(1,Math.max(0,(.49-phase)/.035));
      const f=(Math.floor(t/.55)%2===0)?740:880;
      data[i]=envelope*(.28*Math.sin(2*Math.PI*f*t)+.10*Math.sin(4*Math.PI*f*t));
    }else{
      data[i]=Math.min(1,t/.002)*Math.exp(-t*38)*(.55*Math.sin(2*Math.PI*275*t)+.24*Math.sin(2*Math.PI*1020*t));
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
  return source==='ring'||source==='tap'?builtinEffect(source):effectBuffers.get(source);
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
  select.replaceChildren(new Option('Phone ring','ring'),new Option('Bench tap','tap'));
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
// Use the same source offsets, gains and range intersections in preview and export.
function scheduleMix(context,destination,from,to,when=context.currentTime,media=null){
  const scene=media?.scene??project, audio=media??{voice:voice.buffer,music:music.buffer,volume:music.volume,effect:getEffectBuffer};
  const sources=[];
  function queue(buffer,start,end,offset,volume){
    if(!buffer)return;
    const first=Math.max(from,start),last=Math.min(to,end,start+buffer.duration-offset);
    if(last<=first)return;
    const source=context.createBufferSource(),gain=context.createGain();
    source.buffer=buffer;gain.gain.value=volume;
    source.connect(gain);gain.connect(destination);
    source.onended=()=>{source.disconnect();gain.disconnect();};
    source.start(when+first-from,offset+first-start,last-first);sources.push(source);
  }
  queue(audio.voice,0,Infinity,0,1);queue(audio.music,0,Infinity,0,audio.volume);
  for(const effect of scene.effects||[]){
    queue(audio.effect(effect.source),effect.start/scene.fps,(effect.end+1)/scene.fps,effect.offset,effect.volume);
  }
  for(const actor of scene.figures)for(const line of actor.dialogue||[]){
    queue(audio.effect(line.source),line.start/scene.fps,(line.end+1)/scene.fps,line.offset,line.volume);
  }
  return sources;
}
