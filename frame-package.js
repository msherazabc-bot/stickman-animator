'use strict';

// PNG is already compressed. Store the frames in a ZIP without recompressing them.
const zipCrcTable=Uint32Array.from({length:256},(_,value)=>{
  for(let bit=0;bit<8;bit++)value=(value>>>1)^((value&1)?0xedb88320:0);
  return value>>>0;
});
class FrameArchive {
  parts=[];
  directory=[];
  offset=0;

  add(name,bytes){
    const filename=new TextEncoder().encode(name);
    if(this.directory.length>=65535 || this.offset+bytes.length+filename.length+30>=0xffffffff)
      throw Error('This scene exceeds the ZIP size limit');
    let crc=0xffffffff;
    for(const byte of bytes)crc=zipCrcTable[(crc^byte)&255]^(crc>>>8);
    crc=(crc^0xffffffff)>>>0;
    const header=new Uint8Array(30+filename.length),local=new DataView(header.buffer);
    local.setUint32(0,0x04034b50,true);local.setUint16(4,20,true);
    local.setUint16(12,33,true); // January 1, 1980 (DOS date)
    local.setUint32(14,crc,true);local.setUint32(18,bytes.length,true);local.setUint32(22,bytes.length,true);
    local.setUint16(26,filename.length,true);header.set(filename,30);
    const entry=new Uint8Array(46+filename.length),central=new DataView(entry.buffer);
    central.setUint32(0,0x02014b50,true);central.setUint16(4,20,true);
    entry.set(header.subarray(4,30),6);
    central.setUint32(42,this.offset,true);entry.set(filename,46);
    this.parts.push(header,new Blob([bytes]));this.directory.push(entry);
    this.offset+=header.length+bytes.length;
  }
  finish(){
    const end=new DataView(new ArrayBuffer(22));
    const size=this.directory.reduce((total,entry)=>total+entry.length,0);
    if(this.offset+size>=0xffffffff)throw Error('This scene exceeds the ZIP size limit');
    end.setUint32(0,0x06054b50,true);end.setUint16(8,this.directory.length,true);
    end.setUint16(10,this.directory.length,true);end.setUint32(12,size,true);end.setUint32(16,this.offset,true);
    return new Blob([...this.parts,...this.directory,end],{type:'application/zip'});
  }
}
async function sceneWav(count,fps,schedule=scheduleMix){
  const rate=48000,length=Math.ceil(count*rate/fps);
  const offline=new OfflineAudioContext(2,length,rate);
  schedule(offline,offline.destination,0,count/fps,0);
  const mixed=await offline.startRendering();
  const bytes=new Uint8Array(44+4*length),view=new DataView(bytes.buffer);
  const tag=(offset,s)=>bytes.set(new TextEncoder().encode(s),offset);
  tag(0,'RIFF');view.setUint32(4,bytes.length-8,true);tag(8,'WAVE');tag(12,'fmt ');
  view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,2,true);
  view.setUint32(24,rate,true);view.setUint32(28,rate*4,true);
  view.setUint16(32,4,true);view.setUint16(34,16,true);tag(36,'data');view.setUint32(40,length*4,true);
  for(let ch=0;ch<2;ch++){
    const channel=mixed.getChannelData(ch);
    for(let i=0;i<length;i++){
      const v=Math.max(-1,Math.min(1,channel[i]));
      view.setInt16(44+4*i+ch*2,Math.round(v*(v<0?32768:32767)),true);
    }
  }
  return bytes;
}
async function sceneFramePackage(canvas,film,writer=null,includeAudio=true){
  const {count}=film;
  if(count+Number(includeAudio)>65535)throw Error('Choose a shorter range or lower frame rate for this ZIP.');
  const zip=new FrameArchive(),context=canvas.getContext('2d');
  const digits=String(count).length;
  for(let i=0;i<count;i++){
    film.signal?.throwIfAborted();
    film.draw(context,canvas.width,canvas.height,i);
    const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!png)throw Error('Could not encode frame '+(i+1));
    zip.add('frames/frame-'+String(i+1).padStart(digits,'0')+'.png',new Uint8Array(await png.arrayBuffer()));
    // Keep only the central directory when the browser can stream to disk.
    if(writer)await writer.write(new Blob(zip.parts.splice(0)));
    film.progress('Rendering frame '+(i+1)+' of '+count);
  }
  film.signal?.throwIfAborted();
  if(includeAudio){
    film.progress('Mixing audio…');
    zip.add('mix.wav',await sceneWav(film.duration,1,film.schedule));
  }
  film.signal?.throwIfAborted();
  const tail=zip.finish();
  if(writer)await writer.write(tail);
  else return tail;
}
