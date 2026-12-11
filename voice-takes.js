'use strict';
const micPanel=$('micPanel');
let take=null,monitor=null;
function endMonitor(){
  if(monitor){monitor.stop();monitor=null;}
}
function finishTake(){
  if(!take)return;
  const t=take;take=null;
  clearTimeout(t.limit);
  if(t.recorder?.state==='recording')t.recorder.stop();
  t.stream?.getTracks().forEach(track=>track.stop());
  $('micPreview').pause();$('micPreview').removeAttribute('src');
  if(t.url)URL.revokeObjectURL(t.url);
}
micPanel.oncancel=finishTake;
$('micCancel').onclick=()=>{finishTake();micPanel.close();};
function checkMicFrame(){
  const actor=project.figures[+$('micSpeaker').value];
  const occupied=dialogueAt(actor,frameIndex);
  $('micStart').disabled=!!occupied;
  $('micStatus').textContent=occupied?
    actor.name+' already has a line at frame '+(frameIndex+1)+'. Choose another speaker or move to frame '+(occupied.end+2)+'.':
    'Frame '+(frameIndex+1)+' · Up to 60 seconds. Your character’s mouth will follow your voice.';
}
$('micSpeaker').onchange=checkMicFrame;
$('recordVoice').onclick=$('recordLine').onclick=()=>{
  if(playing)stop();
  endMonitor();
  $('micSpeaker').replaceChildren(...project.figures.map((actor,i)=>new Option(actor.name,i)));
  $('micSpeaker').value=figIndex;
  $('micSetup').hidden=$('micStart').hidden=false;
  $('micPreview').hidden=$('micStop').hidden=$('micUse').hidden=true;
  checkMicFrame();micPanel.showModal();
};
$('micStart').onclick=async()=>{
  if(take||$('micStart').disabled)return;
  const actor=project.figures[+$('micSpeaker').value];
  $('micSetup').hidden=$('micStart').hidden=true;
  const t=take={actor,scene:project,start:frameIndex,fps:project.fps,text:$('lineText').value.trim()};
  $('micStatus').textContent='Allow microphone access to record a line for '+t.actor.name+'.';
  $('micUse').disabled=$('micStop').disabled=true;$('micPreview').hidden=true;
  try{
    if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error();
    const stream=await navigator.mediaDevices.getUserMedia({audio:true});
    if(take!==t){stream.getTracks().forEach(track=>track.stop());return;}
    t.stream=stream;
    const rec=t.recorder=new MediaRecorder(stream),parts=[];
    rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};
    rec.onerror=()=>{if(take===t){finishTake();$('micStatus').textContent='Recording interrupted. Close and try again.';}};
    rec.onstop=async()=>{
      stream.getTracks().forEach(track=>track.stop());clearTimeout(t.limit);
      if(take!==t)return;
      $('micStop').hidden=$('micStop').disabled=true;$('micStatus').textContent='Preparing preview…';
      try{
        const file=new File(parts,'Voice take',{type:rec.mimeType});
        const decoded=await effectContext().decodeAudioData(await file.arrayBuffer());
        if(take!==t)return;
        t.buffer=decoded;t.file=file;t.url=URL.createObjectURL(file);
        $('micPreview').src=t.url;$('micPreview').hidden=false;$('micUse').hidden=$('micUse').disabled=false;
        $('micStatus').textContent=decoded.duration.toFixed(1)+' seconds · '+t.actor.name+' · Frame '+(t.start+1);
      }catch{$('micStatus').textContent='No usable recording. Close and try a longer take.';}
    };
    rec.start();$('micStop').hidden=$('micStop').disabled=false;t.limit=setTimeout(()=>{if(rec.state==='recording')rec.stop();},60000);
    $('micStatus').textContent='Recording '+t.actor.name+' · Stops after 60 seconds';
  }catch{if(take===t){finishTake();$('micStatus').textContent='Microphone unavailable. Allow microphone access in your browser or use Dialogue & voice recording → Import line at playhead.';}}
};
$('micStop').onclick=()=>{if(take?.recorder?.state==='recording')take.recorder.stop();};
$('micUse').onclick=async()=>{
  const t=take;if(!t?.buffer)return;
  $('micUse').disabled=true;
  try{
    const asset=await encodeFile(t.file);
    if(take!==t)return;
    if(t.scene!==project||!project.figures.includes(t.actor)||t.fps!==project.fps)throw Error('Scene changed. Record again.');
    const end=t.start+Math.ceil(t.buffer.duration*t.fps)-1;
    if(conflicts(t.actor.dialogue||[],null,t.start,end))throw Error('This take overlaps another line. Choose an empty range.');
    const source=crypto.randomUUID(),line={name:t.text||'Voice take',subtitle:t.text,source,start:t.start,end,offset:0,volume:1};
    bakeLine(line,t.buffer);pushUndo();
    t.buffer.asset=asset.data;effectBuffers.set(source,t.buffer);
    (project.dialogueAssets??={})[source]=asset;(t.actor.dialogue??=[]).push(line);
    syncPodcastDialogue(project);
    selectedBlock=line;figIndex=project.figures.indexOf(t.actor);rebuildFigureSel();gotoFrame(t.start);
    finishTake();micPanel.close();setStatus('Voice added with lip-sync');
  }catch(e){$('micStatus').textContent=e.message;$('micUse').disabled=false;}
};
let lineKey;
function showLineMix(line){
  if(!$('lineMix'))return;
  const buffer=line&&getEffectBuffer(line.source);
  $('lineMix').hidden=!buffer;
  const key=buffer?[line.source,line.start,line.end,line.offset,line.volume,project.fps].join('/'):null;
  if(key===lineKey)return;
  lineKey=key;endMonitor();if(!buffer)return;
  const total=Math.ceil(buffer.duration*project.fps);
  $('lineFirst').max=$('lineLast').max=total;
  $('lineFirst').value=Math.round(line.offset*project.fps)+1;
  $('lineLast').value=Math.min(total,+$('lineFirst').value+line.end-line.start);
  $('lineGain').value=Math.round(line.volume*100);$('lineGain').oninput();
}
$('lineGain').oninput=()=>{$('linePercent').textContent=$('lineGain').value+'%';};
async function mixLine(apply){
  const line=selectedBlock,actor=project.figures.find(f=>f.dialogue?.includes(line));
  if(!actor)return;
  if(playing)stop();endMonitor();
  const buffer=getEffectBuffer(line.source),fps=project.fps;
  const first=+$('lineFirst').value,last=+$('lineLast').value;
  if(!Number.isInteger(first)||!Number.isInteger(last)||first<1||last<first||last>Math.ceil(buffer.duration*fps))return setStatus('Choose a valid frame range within the recording');
  const offset=(first-1)/fps,volume=+$('lineGain').value/100,end=line.start+last-first;
  if(!apply){
    const ctx=effectContext();await ctx.resume();
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=buffer;gain.gain.value=volume;source.connect(gain).connect(ctx.destination);
    monitor=source;source.start(0,offset,(last-first+1)/fps);return;
  }
  if(conflicts(actor.dialogue,line,line.start,end))return setStatus('The longer line overlaps another line');
  pushUndo();Object.assign(line,{offset,end,volume});syncPodcastDialogue(project);gotoFrame(line.start);setStatus('Trim and volume applied');
}
$('lineListen').onclick=()=>mixLine(false);
$('lineApply').onclick=()=>mixLine(true);
