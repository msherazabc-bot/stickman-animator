'use strict';

function subtitleText(line){
  return String(line.subtitle??line.name??'').replace(/\s+/g,' ').trim();
}
function subtitleLines(frame,scene=project){
  const lines=[];
  for(const actor of scene.figures){
    for(const line of actor.dialogue||[]){
      if(line.start>frame || line.end<frame)continue;
      const text=subtitleText(line);
      if(text)lines.push(scene.subtitleNames?actor.name+': '+text:text);
    }
  }
  return lines;
}
function drawDialogueSubtitles(c,frame,width,height,above,scene=project){
  const lines=subtitleLines(frame,scene);
  if(!lines.length)return;
  c.save();
  const size=Math.round(Math.min(width,height)*.048),step=Math.ceil(size*1.36),available=width*.85;
  c.font='600 '+size+'px system-ui';c.textAlign='center';c.textBaseline='middle';
  const rows=[];
  for(const line of lines){
    let row='';
    // Keep CJK text at the same readable size as other dialogue, even without spaces.
    const cjk=/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(line);
    const words=cjk?line.match(/[a-zA-Z0-9]+|.[、。，！？：；」』）]?/gu):line.split(' ');
    for(const word of words){
      const next=row&&!cjk?row+' '+word:row+word;
      if(row && c.measureText(next).width>available){rows.push(row.trimEnd());row=word.trimStart();}
      else row=next;
    }
    if(row)rows.push(row);
  }
  const bottom=above?height-105-above:height-height*.065;
  const boxHeight=step*rows.length+12;
  const boxWidth=Math.min(available,Math.max(...rows.map(s=>c.measureText(s).width)))+22;
  c.fillStyle='rgba(21,29,32,.90)';c.beginPath();c.roundRect((width-boxWidth)/2,bottom-boxHeight,boxWidth,boxHeight,7);c.fill();
  c.fillStyle='#fff';rows.forEach((line,i)=>{
    c.direction=/^[^\p{L}]*\p{Script=Arabic}/u.test(line)?'rtl':'ltr';
    c.fillText(line,width/2,bottom-boxHeight+6+step*(i+.5),available);
  });
  c.restore();
}
function srtTime(frame){
  let ms=Math.round(frame*1000/project.fps);
  const tail=String(ms%1000).padStart(3,'0');ms=Math.floor(ms/1000);
  return [Math.floor(ms/3600),Math.floor(ms/60)%60,ms%60].map(x=>String(x).padStart(2,'0')).join(':')+','+tail;
}
function dialogueSrt(range){
  const {start,end}=range;
  const boundaries=new Set([start,end+1]);
  for(const actor of project.figures)for(const line of actor.dialogue||[]){
    if(line.end<start||line.start>end||!subtitleText(line))continue;
    boundaries.add(Math.max(start,line.start));boundaries.add(Math.min(end+1,line.end+1));
  }
  const times=[...boundaries].sort((a,b)=>a-b),cues=[];
  for(let i=0;i<times.length-1;i++){
    const text=subtitleLines(times[i]).join('\r\n');
    if(text)cues.push((cues.length+1)+'\r\n'+srtTime(times[i]-start)+' --> '+srtTime(times[i+1]-start)+'\r\n'+text);
  }
  return cues.length?cues.join('\r\n\r\n')+'\r\n':'';
}
function syncSubtitles(owner){
  $('showDialogueSubs').checked=!!project.showDialogueSubs;
  $('subtitleNames').checked=!!project.subtitleNames;
  $('subtitleValue').disabled=!owner;
  if(document.activeElement!==$('subtitleValue'))$('subtitleValue').value=owner?subtitleText(selectedBlock):'';
}
for(const field of ['showDialogueSubs','subtitleNames']){
  $(field).onchange=e=>{pushUndo();project[field]=e.target.checked;renderAll();};
}
$('subtitleValue').onchange=e=>{
  if(!project.figures.some(f=>f.dialogue?.includes(selectedBlock)))return;
  pushUndo();selectedBlock.subtitle=e.target.value.trim();syncPodcastDialogue(project);renderAll();
};
$('saveSrt').onclick=()=>{
  const partial=$('subtitleScope').value==='range',range=partial?savedRange():{start:0,end:sceneLength()-1};
  if(!range)return setStatus('Mark a rehearsal range first');
  const text=dialogueSrt(range);
  if(!text)return setStatus('No dialogue subtitles in this interval');
  const title=(project.name||'Scene').replace(/[<>:"/\\|?*]/g,'-');
  const suffix=partial?' - Frames '+(range.start+1)+'-'+(range.end+1):'';
  downloadBlob(new Blob([text],{type:'application/x-subrip;charset=utf-8'}),title+suffix+'.srt');
  setStatus('Dialogue subtitles exported');
};
