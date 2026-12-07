'use strict';

const storyboardPageSize=12;
function storyboardShots(){
  return project.shots?.length?project.shots:[firstShot()];
}
function storyboardTime(frame,fps){
  const seconds=Math.floor(frame/fps), minutes=Math.floor(seconds/60);
  const pad=n=>String(n).padStart(2,'0');
  return pad(Math.floor(minutes/60))+':'+pad(minutes%60)+':'+pad(seconds%60)+':'+pad(frame%fps);
}
function storyboardPages(){
  const pages=Math.ceil(storyboardShots().length/storyboardPageSize);
  const field=$('storyPage');
  field.max=pages;
  field.value=Math.min(pages,Math.max(1,Math.floor(+field.value)||1));
  $('storyPageLabel').hidden=pages===1;
  return pages;
}
function storyboardFrame(shot,end){
  return Number.isInteger(shot.poster) && shot.poster>=shot.start && shot.poster<=end ?
    shot.poster : Math.floor((shot.start+end)/2);
}
function fitLabel(c,value,max){
  let text=String(value);
  if(c.measureText(text).width<=max)return text;
  while(text.length && c.measureText(text+'…').width>max)text=text.slice(0,-1);
  return text+'…';
}
function renderStoryboard(page){
  const shots=storyboardShots(),first=(page-1)*storyboardPageSize;
  const visible=shots.slice(first,first+storyboardPageSize),cols=Math.min(3,visible.length);
  const width=360,height=Math.round(width*stageH/stageW),gap=24,margin=38,top=112,rowHeight=height+100;
  const canvas=document.createElement('canvas');
  canvas.width=margin*2+cols*width+(cols-1)*gap;
  canvas.height=top+Math.ceil(visible.length/cols)*rowHeight+margin;
  const c=canvas.getContext('2d');
  c.fillStyle='#f7f4ec';c.fillRect(0,0,canvas.width,canvas.height);
  c.fillStyle='#202c31';c.font='bold 34px system-ui';
  c.fillText(fitLabel(c,project.name||'Untitled',canvas.width-2*margin),margin,49);
  c.font='16px system-ui';c.fillStyle='#43585b';
  const pages=Math.ceil(shots.length/storyboardPageSize);
  c.fillText('Storyboard   ·   '+project.fps+' fps   ·   '+shots.length+(shots.length===1?' shot':' shots')+(pages>1?'   ·   Page '+page+'/'+pages:''),margin,80);
  visible.forEach((shot,j)=>{
    const i=first+j, end=(shots[i+1]?.start??sceneLength())-1, frame=storyboardFrame(shot,end);
    const x=margin+(j%cols)*(width+gap),y=top+Math.floor(j/cols)*rowHeight;
    c.drawImage(exportCanvas(width,height,frame),x,y);
    c.strokeStyle='#bcb9ad';c.lineWidth=1;c.strokeRect(x+.5,y+.5,width-1,height-1);
    c.fillStyle='#202c31';c.font='bold 20px system-ui';
    c.fillText(fitLabel(c,(i+1)+'. '+shot.name,width),x,y+height+29);
    c.fillStyle='#43585b';c.font='16px system-ui';
    c.fillText('Frames '+(shot.start+1)+'–'+(end+1)+'   ·   Still '+(frame+1),x,y+height+53);
    c.font='15px monospace';c.fillText(storyboardTime(frame,project.fps),x,y+height+77);
  });
  return canvas;
}
$('storyPoster').onclick=()=>{
  if(playing)stop();
  pushUndo();project.shots??=[firstShot()];shotAt(frameIndex).poster=frameIndex;
  setStatus('Storyboard still set to frame '+(frameIndex+1));
};
$('storyExport').onclick=async()=>{
  const pages=storyboardPages(),page=+$('storyPage').value;
  try{
    const canvas=renderStoryboard(page);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!blob)throw Error('PNG encoding failed');
    const title=(project.name||'Untitled').replace(/[<>:"/\\|?*]/g,'-');
    downloadBlob(blob,title+' - Storyboard'+(pages>1?' - Page '+page:'')+'.png');
    setStatus('Storyboard PNG exported');
  }catch(error){setStatus('Storyboard export failed: '+error.message);}
};
