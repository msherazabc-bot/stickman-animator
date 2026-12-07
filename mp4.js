'use strict';

// Non-fragmented ISO BMFF. The encoder supplies length-prefixed AVC samples
// in presentation order. One contiguous chunk per track keeps offsets small.
function timedMp4(packets,width,height,film,config){
  const join=parts=>{
    const data=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));
    let pos=0;
    for(const p of parts){data.set(p,pos);pos+=p.length;}
    return data;
  };
  const u16=n=>Uint8Array.of(n>>>8,n);
  const u32=n=>Uint8Array.of(n>>>24,n>>>16,n>>>8,n);
  const text=s=>new TextEncoder().encode(s),pad=n=>new Uint8Array(n);
  const box=(name,...parts)=>join([u32(8+parts.reduce((n,p)=>n+p.length,0)),text(name),...parts]);
  const full=(name,flags,...parts)=>box(name,u32(flags),...parts);
  const matrix=join([65536,0,0,0,65536,0,0,0,1073741824].map(u32));
  const timescale=90000,ticks=Math.round(film.duration*timescale);
  const ftyp=box('ftyp',text('isom'),u32(512),text('isomiso2avc1mp41'));
  const mvhd=full('mvhd',0,pad(8),u32(timescale),u32(ticks),u32(65536),u16(256),pad(10),matrix,pad(24),u32(3));
  function picture(){
    if(!config[1])throw Error('Missing AVC configuration');
    return box('avc1',pad(6),u16(1),pad(16),u16(width),u16(height),u32(72*65536),
      u32(72*65536),pad(4),u16(1),pad(32),u16(24),u16(65535),box('avcC',config[1]));
  }
  function sound(){
    const descriptor=(tag,...parts)=>{
      const payload=join(parts);
      if(payload.length>=128)throw Error('Unsupported AAC description');
      return join([Uint8Array.of(tag,payload.length),payload]);
    };
    const decoder=descriptor(4,Uint8Array.of(64,21,0,0,0),u32(128000),u32(128000),
      descriptor(5,config[2]||Uint8Array.of(17,144)));
    const esds=full('esds',0,descriptor(3,Uint8Array.of(0,2,0),decoder,descriptor(6,Uint8Array.of(2))));
    return box('mp4a',pad(6),u16(1),pad(8),u16(2),u16(16),pad(4),u32(48000*65536),esds);
  }
  const payload=[],tracks=[];
  let size=0;
  for(const id of film.hasAudio?[1,2]:[1]){
    const video=id===1,scale=video?timescale:48000;
    const samples=packets.filter(p=>p.track===id);
    if(!samples.length || (video && samples.length!==film.count))throw Error('Incomplete MP4 track');
    const offset=ftyp.length+8+size,runs=[],sizes=[],keys=[];
    let duration=0;
    samples.forEach((p,i)=>{
      if(video && Math.abs(p.us-Math.round(film.time(i)*1e6))>2)throw Error('Unexpected AVC sample order');
      const delta=video?Math.round(film.time(i+1)*scale)-duration:1024;
      duration+=delta;
      if(runs.at(-1)?.delta===delta)runs.at(-1).count++;
      else runs.push({count:1,delta});
      if(video && p.key)keys.push(u32(i+1));
      sizes.push(u32(p.data.length));payload.push(p.data);size+=p.data.length;
    });
    const stbl=box('stbl',full('stsd',0,u32(1),video?picture():sound()),
      full('stts',0,u32(runs.length),join(runs.flatMap(r=>[u32(r.count),u32(r.delta)]))),
      ...(video?[full('stss',0,u32(keys.length),join(keys))]:[]),
      full('stsc',0,u32(1),u32(1),u32(samples.length),u32(1)),
      full('stsz',0,u32(0),u32(samples.length),join(sizes)),full('stco',0,u32(1),u32(offset)));
    const dinf=box('dinf',full('dref',0,u32(1),full('url ',1)));
    const minf=box('minf',video?full('vmhd',1,pad(8)):full('smhd',0,pad(4)),dinf,stbl);
    const mdia=box('mdia',full('mdhd',0,pad(8),u32(scale),u32(duration),u16(0x55c4),pad(2)),
      full('hdlr',0,pad(4),text(video?'vide':'soun'),pad(13)),minf);
    const tkhd=full('tkhd',7,pad(8),u32(id),pad(4),u32(ticks),pad(12),u16(video?0:256),pad(2),
      matrix,u32(video?width*65536:0),u32(video?height*65536:0));
    const trim=Math.max(0,Math.round(-samples[0].us*scale/1e6));
    const edits=video?[]:[box('edts',full('elst',0,u32(1),u32(ticks),u32(trim),u32(65536)))];
    tracks.push(box('trak',tkhd,...edits,mdia));
  }
  if(size+8>=2**32 || ticks>=2**32)throw Error('Film is too large for this MP4 encoder');
  return new Blob([ftyp,u32(size+8),text('mdat'),...payload,box('moov',mvhd,...tracks)],{type:'video/mp4'});
}
