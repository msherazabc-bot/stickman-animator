'use strict';

// Composite the backdrop before drawing actors and furniture. Work in screen
// coordinates so the blur radius stays constant across camera zoom and export.
const backdropCache={};
function paintBackdrop(c,scene,image,frame,w,h){
  if(image?.naturalWidth){
    const s=Math.max(w/image.width,h/image.height);
    c.drawImage(image,(w-image.width*s)/2,(h-image.height*s)/2,image.width*s,image.height*s);
  }else{
    c.fillStyle=scene.bgColor||'#ffffff';c.fillRect(-w,-h,w*3,h*3);
    if(!image && scene.scenery)drawLocation(c,scene,frame,w,h);
  }
}
function softBackdrop(c,scene,image,frame,w,h,cam){
  const blur=Math.min(12,Number(scene.bgBlur)),pad=Math.ceil(blur*3)+2;
  const zoom=cam.camZoom||1,x=cam.camX||0,y=cam.camY||0;
  const key=JSON.stringify([w,h,blur,zoom,x,y,scene.bgColor,scene.scenery,image?.naturalWidth,
    scene.scenery==='route18'?[frame,scene.cupShelf,scene.passingBus]:null,
    scene.scenery==='study'&&hasOfficeDesk(scene,frame)]);
  const cache=backdropCache;
  if(cache.key!==key||cache.image!==image||cache.scene!==scene){
    const input=cache.input??=document.createElement('canvas'),out=cache.output??=document.createElement('canvas');
    const W=w+2*pad,H=h+2*pad;
    if(input.width!==W||input.height!==H){input.width=out.width=W;input.height=out.height=H;}
    const raw=input.getContext('2d'),dst=out.getContext('2d');
    raw.fillStyle=scene.bgColor||'#fff';raw.fillRect(0,0,W,H);
    raw.save();raw.translate(W/2,H/2);raw.scale(zoom,zoom);raw.translate(-w/2-x,-h/2-y);
    paintBackdrop(raw,scene,image,frame,w,h);raw.restore();
    // Extend edge pixels on all four sides, including imported cover images.
    raw.drawImage(input,pad,pad,1,h,0,pad,pad,h);
    raw.drawImage(input,pad+w-1,pad,1,h,pad+w,pad,pad,h);
    raw.drawImage(input,0,pad,W,1,0,0,W,pad);
    raw.drawImage(input,0,pad+h-1,W,1,0,pad+h,W,pad);
    dst.clearRect(0,0,W,H);
    if('filter' in dst){
      dst.filter='blur('+blur+'px)';dst.drawImage(input,0,0);dst.filter='none';
    }else{
      const tiny=cache.tiny??=document.createElement('canvas');
      tiny.width=Math.ceil(W/(blur*1.6));tiny.height=Math.ceil(H/(blur*1.6));
      tiny.getContext('2d').drawImage(input,0,0,tiny.width,tiny.height);
      dst.drawImage(tiny,0,0,W,H);
    }
    Object.assign(cache,{key,image,scene});
  }
  c.drawImage(cache.output,pad,pad,w,h,0,0,w,h);
}

// Use the scene clock for scrubbing, thumbnails, Sequence and offline encoding.
function popScale(cue,position,fps){
  const age=(position-cue.start)/fps,remaining=(cue.end+1-position)/fps;
  const u=Math.min(1,age/.12),settle=Math.min(1,Math.max(0,(age-.12)/.1));
  const enter=.78+.26*(1-(1-u)**3)-.04*easeInOut(settle);
  return enter*(1-.09*Math.max(0,1-remaining/.1));
}
function comicTitleBox(c,title,width,height){
  const banner=title.style==='banner',size=title.size;
  c.font='italic 900 '+size+'px "Arial Black", "Segoe UI", sans-serif';
  const pad=banner?size*.67:size*.68;
  const w=Math.min(width-32,Math.ceil(c.measureText(title.text.toUpperCase()).width+2*pad));
  const h=size*(banner?1.6:1.38);
  const x=title.centered?(width-w)/2:title.x*width;
  return {x:Math.max(16,Math.min(width-w-16,x)),y:Math.max(16,Math.min(height-h-16,title.y*height)),w,h,pad};
}
function drawComicTitle(c,title,box,position,fps){
  const {x,y,w,h,pad}=box,banner=title.style==='banner',ink='#211931';
  const scale=popScale(title,position,fps),text=title.text.toUpperCase(),size=title.size;
  c.translate(x+w/2,y+h/2);c.scale(scale,scale);c.lineJoin='round';c.lineCap='round';
  c.textAlign='center';c.textBaseline='middle';
  const line=(x1,y1,x2,y2,width,color)=>{
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
  };
  if(banner){
    const edge=Math.max(2,size*.09);
    c.transform(1,0,-.11,1,0,0);
    c.fillStyle=ink;c.fillRect(-w/2+5,-h/2+6,w,h);
    c.fillStyle='#ffdb48';c.fillRect(-w/2,-h/2,w,h);
    c.strokeStyle=ink;c.lineWidth=edge;c.strokeRect(-w/2,-h/2,w,h);
    line(-w/2+5,-h/2+5,w/2-5,-h/2+5,2,'#fff4af');
    for(const side of [-1,1])for(let i=0;i<3;i++)for(let j=0;j<2;j++){
      c.fillStyle='#ea9f26';c.beginPath();c.arc(side*(w/2-size*(.16+.17*j)),size*(i-1)*.3,size*.055,0,Math.PI*2);c.fill();
    }
    c.fillStyle=ink;c.fillText(text,0,0,w-2*pad);
  }else{
    const weight=Math.max(2,size*.095),max=w-2*pad;
    for(const side of [-1,1])for(const k of [-1,0,1]){
      const end=side*(w/2-(k?size*.11:0)),start=side*(max/2+size*.26);
      line(start,k*h*.12,end,k*h*.29,weight,ink);
      line(start,k*h*.12,end,k*h*.29,weight*.48,'#ffdf62');
    }
    c.strokeStyle=ink;c.lineWidth=weight*1.85;c.strokeText(text,2,size*.075,max);
    c.strokeText(text,0,0,max);
    c.lineWidth=weight*.68;c.strokeStyle='#fff7da';c.strokeText(text,0,0,max);
    const g=c.createLinearGradient(0,-size*.42,0,size*.39);
    g.addColorStop(0,'#fff883');g.addColorStop(.44,'#ffcc32');g.addColorStop(1,'#ff5d35');
    c.fillStyle=g;c.fillText(text,0,0,max);
  }
}

function speechLayout(c,cap,scene,frame,sample,cam,w,h){
  const zoom=cam.camZoom||1,heads=[];
  for(const f of scene.figures){
    if(!actorOnStage(f,frame))continue;
    const a=sample?.actors.get(f);
    const j=actingJoints(a?.pose||poseAt(f,frame),f.look,a?.face||visibleFace(f,frame,scene.fps));
    const x=w/2+(j.headC.x-w/2-(cam.camX||0))*zoom,y=h/2+(j.headC.y-h/2-(cam.camY||0))*zoom;
    const r=(portraitRadius(f.look)+6)*zoom;
    if(x+r<0||x-r>w||y+r<0||y-r>h)continue;
    heads.push({x,y,r,id:f.id,top:y-r*1.32,bottom:y+r});
  }
  const speaker=heads.find(a=>a.id===cap.speaker);
  const limit=Math.min(w-76,Math.max(308,w*.58)),words=cap.text.trim().split(/\s+/);
  // Reserve a tail and a clear gap above the speaker before considering a
  // lower placement. Keep a consistent line height during slight head motion.
  // Wrapping depends only on the stage and text. A nod must never reflow a line.
  const budget=Math.max(66,h*.09);
  let size=Math.min(60,Math.max(14,cap.size||30)),lines,lh;
  do{
    c.font='italic 800 '+size+'px "Segoe UI", sans-serif';
    lh=size*1.17;lines=[];
    for(const word of words){
      const next=lines.length?lines.at(-1)+' '+word:word;
      if(!lines.length||c.measureText(next).width>limit)lines.push(word);
      else lines[lines.length-1]=next;
    }
    if(lines.length*lh<=budget || size<=14)break;
    size-=2;
  }while(true);
  const bw=Math.min(limit,Math.max(...lines.map(t=>c.measureText(t).width)))+48,bh=lines.length*lh+24;
  const cx=speaker?speaker.x*.65+w*.175:w/2;
  const x=Math.min(w-18-bw,Math.max(18,cx-bw/2));
  const near=heads.filter(a=>a.x+a.r>x-6&&a.x-a.r<x+bw+6);
  const ceiling=Math.min(h,...near.map(a=>a.top)),floor=Math.max(0,...near.map(a=>a.bottom));
  const above=speaker&&ceiling>bh+39;
  let y=above?Math.max(18,Math.min(36,ceiling-bh-32)):Math.min(h-bh-22,floor+46);
  if(!speaker||(!above && y<floor+14))y=h-bh-28;
  const edge=above?y+bh:y,tip=speaker?(above?speaker.top-6:speaker.bottom+6):edge;
  const tail=!!speaker && (above?tip-edge:edge-tip)>9 && speaker.x>=5 && speaker.x<=w-5;
  return {x,y,bw,bh,lines,lh,above,tail,tip,tx:speaker?.x};
}

function drawSpeech(c,cap,scene,frame,position,sample,cam,w,h){
  c.save();
  const b=speechLayout(c,cap,scene,frame,sample,cam,w,h);
  const {x,y,bw,bh,lines,lh,above,tail,tip,tx=w/2}=b;
  const scale=popScale(cap,position,scene.fps);
  c.translate(x+bw/2,y+bh/2);c.scale(scale,scale);c.translate(-bw/2,-bh/2);
  const r=Math.min(29,bh*.45,bw*.28),a=Math.max(r+12,Math.min(bw-r-12,tx-x));
  const point=(tip-y-bh/2)/scale+bh/2,tipX=(tx-x-bw/2)/scale+bw/2;
  c.beginPath();c.moveTo(r,0);
  if(tail&&!above){c.lineTo(a-11,0);c.lineTo(tipX,point);c.lineTo(a+12,0);}
  c.arcTo(bw,0,bw,bh,r);c.arcTo(bw,bh,0,bh,r);
  if(tail&&above){c.lineTo(a+12,bh);c.lineTo(tipX,point);c.lineTo(a-11,bh);}
  c.arcTo(0,bh,0,0,r);c.arcTo(0,0,bw,0,r);c.closePath();
  c.lineWidth=4;c.lineJoin='round';c.strokeStyle='#211931';c.fillStyle='#fffefa';
  c.save();c.translate(2,4);c.fillStyle='#211931';c.fill();c.restore();
  c.fill();c.stroke();c.fillStyle='#211931';c.textBaseline='middle';c.textAlign='center';
  lines.forEach((line,i)=>c.fillText(line,bw/2,bh/2+lh*(i-(lines.length-1)/2)-1,bw-40));
  c.restore();
}
