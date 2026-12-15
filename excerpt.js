'use strict';

// WebM uses variable-length element sizes and big-endian numbers.
function webmElement(id,...parts){
  const length=parts.reduce((n,p)=>n+p.length,0);
  let count=1;while(length>=2**(7*count)-1)count++;
  const size=new Uint8Array(count);let remainder=length;
  for(let i=count-1;i>=0;i--){size[i]=remainder%256;remainder=Math.floor(remainder/256);}
  size[0]|=1<<(8-count);
  const tag=[];while(id){tag.unshift(id%256);id=Math.floor(id/256);}
  const data=new Uint8Array(tag.length+count+length);data.set(tag);data.set(size,tag.length);
  let offset=tag.length+count;
  for(const part of parts){data.set(part,offset);offset+=part.length;}
  return data;
}
function webmUint(id,n){
  const bytes=[];do{bytes.unshift(n%256);n=Math.floor(n/256);}while(n);
  return webmElement(id,bytes);
}
function webmFloat(id,n){
  const data=new Uint8Array(8);new DataView(data.buffer).setFloat64(0,n);return webmElement(id,data);
}
function webmText(id,text){return webmElement(id,new TextEncoder().encode(text));}
function webmVideoColour(space){
  if(!space)return [];
  const matrix={rgb:0,bt709:1,bt470bg:5,smpte170m:6,'bt2020-ncl':9};
  const transfer={bt709:1,smpte170m:6,linear:8,'iec61966-2-1':13};
  const primaries={bt709:1,bt470bg:5,smpte170m:6,bt2020:9};
  const fields=[];
  for(const [id,value] of [[0x55b1,matrix[space.matrix]],[0x55ba,transfer[space.transfer]],[0x55bb,primaries[space.primaries]]]){
    if(value!==undefined)fields.push(webmUint(id,value));
  }
  if(typeof space.fullRange==='boolean')fields.push(webmUint(0x55b9,space.fullRange?2:1));
  return fields.length?[webmElement(0x55b0,...fields)]:[];
}
function timedWebm(packets,width,height,fps,duration,hasAudio,colourSpace){
  const el=webmElement,u=webmUint,txt=webmText;
  const header=el(0x1a45dfa3,u(0x4286,1),u(0x42f7,1),u(0x42f2,4),u(0x42f3,8),txt(0x4282,'webm'),u(0x4287,4),u(0x4285,2));
  const info=el(0x1549a966,u(0x2ad7b1,1000000),webmFloat(0x4489,duration*1000),txt(0x4d80,'Stickman Animator'),txt(0x5741,'Stickman Animator'));
  const tracks=[el(0xae,u(0xd7,1),u(0x73c5,1),u(0x83,1),txt(0x86,'V_VP8'),u(0x23e383,Math.round(1e9/fps)),el(0xe0,u(0xb0,width),u(0xba,height),...webmVideoColour(colourSpace)))];
  if(hasAudio){
    const opusHead=Uint8Array.from([79,112,117,115,72,101,97,100,1,2,56,1,128,187,0,0,0,0,0]);
    tracks.push(el(0xae,u(0xd7,2),u(0x73c5,2),u(0x83,2),txt(0x86,'A_OPUS'),el(0x63a2,opusHead),u(0x56aa,6500000),u(0x56bb,80000000),el(0xe1,webmFloat(0xb5,48000),u(0x9f,2))));
  }
  packets.sort((a,b)=>a.ms-b.ms||a.track-b.track);
  // Each cluster starts at a video keyframe, bounding relative block timecodes.
  let start=0,blocks=[];const clusters=[];
  function close(){if(blocks.length){clusters.push(el(0x1f43b675,u(0xe7,start),...blocks));blocks=[];}}
  for(const packet of packets){
    if(packet.track===1 && packet.key && packet.ms>start){close();start=packet.ms;}
    const t=packet.ms-start;
    blocks.push(el(0xa3,[128+packet.track,(t>>8)&255,t&255,packet.key?128:0],packet.data));
  }
  close();
  // An unknown-length Segment allows Blob to retain separate cluster buffers.
  return new Blob([header,Uint8Array.of(0x18,0x53,0x80,0x67,0xff),info,el(0x1654ae6b,...tracks),...clusters],{type:'video/webm'});
}
function sceneFilm(first,last,fps,rate=motionRate(project),draw=drawScene){
  const duration=(last-first+1)/fps,count=outputFrames(duration,rate);
  const position=i=>Math.min(last,first+i*fps/rate);
  return {count,fps:rate,duration,hasAudio:hasSceneAudio(),
    time:i=>Math.min(duration,i/rate),frameAt:t=>Math.min(count-1,Math.floor(t*rate+1e-8)),
    cutAt:i=>i===0||shotAt(Math.floor(position(i)))!==shotAt(Math.floor(position(i-1))),
    draw:(c,w,h,i)=>draw(c,w,h,position(i),{noOnion:true}),
    schedule:(ctx,dest,from,to,when)=>scheduleMix(ctx,dest,first/fps+from,first/fps+to,when),
    progress:message=>{$('exportInfo').textContent=message;}};
}
async function encodeSceneWebm(canvas,first,last,fps){
  return encodeFilmWebm(canvas,sceneFilm(first,last,fps));
}
async function encodeFilmWebm(canvas,film){return encodeTimedFilm(canvas,film,false);}
async function encodeTimedFilm(canvas,film,mp4){
  const config={},format=mp4?'MP4':'WebM';
  const {count,duration,fps,hasAudio}=film;
  const videoConfig={codec:mp4?'avc1.420028':'vp8',width:canvas.width,height:canvas.height,
    bitrate:mp4?10_000_000:6_000_000,framerate:fps};
  if(mp4)videoConfig.avc={format:'avc'};
  const audioConfig={codec:mp4?'mp4a.40.2':'opus',sampleRate:48000,numberOfChannels:2,bitrate:mp4?128000:96000};
  if(!window.VideoEncoder || !(await VideoEncoder.isConfigSupported(videoConfig)).supported ||
     (hasAudio && (!window.AudioEncoder || !(await AudioEncoder.isConfigSupported(audioConfig)).supported)))return null;
  const packets=[];let failure,colourSpace;
  function output(track){return (chunk,metadata)=>{
    if(track===1 && metadata?.decoderConfig?.colorSpace)colourSpace=metadata.decoderConfig.colorSpace;
    const data=new Uint8Array(chunk.byteLength);chunk.copyTo(data);
    if(mp4 && metadata?.decoderConfig?.description)config[track]=new Uint8Array(metadata.decoderConfig.description).slice();
    packets.push({track,data,us:chunk.timestamp,key:chunk.type==='key',ms:Math.max(0,Math.round(chunk.timestamp/1000))});
  };}
  const video=new VideoEncoder({output:output(1),error:e=>{failure=e;}});
  const context=canvas.getContext('2d');
  let audio;
  try{
    video.configure(videoConfig);
    for(let i=0;i<count;i++){
      film.signal?.throwIfAborted();
      film.draw(context,canvas.width,canvas.height,i);
      const timestamp=Math.round(film.time(i)*1e6),end=Math.round(film.time(i+1)*1e6);
      const frame=new VideoFrame(canvas,{timestamp,duration:end-timestamp});
      try{video.encode(frame,{keyFrame:i%Math.ceil(2*fps)===0 || !!film.cutAt?.(i)});}finally{frame.close();}
      if(failure)throw failure;
      if(i%8===7){
        do{
          await new Promise(resolve=>setTimeout(resolve,1));
          film.signal?.throwIfAborted();
          if(failure)throw failure;
        }while(video.encodeQueueSize>=8);
        if(failure)throw failure;
        film.progress('Encoding '+format+'… '+Math.round((i+1)/count*100)+'%');}
    }
    await video.flush();
    film.signal?.throwIfAborted();
    if(hasAudio){
      film.progress('Mixing audio…');
      audio=new AudioEncoder({output:output(2),error:e=>{failure=e;}});audio.configure(audioConfig);
      const rate=audioConfig.sampleRate,total=Math.ceil(duration*rate),batch=10*rate;
      // Bound the uncompressed audio in memory when exporting a full scene.
      for(let start=0;start<total;start+=batch){
        const length=Math.min(batch,total-start),offline=new OfflineAudioContext(2,length,rate);
        film.signal?.throwIfAborted();
        film.schedule(offline,offline.destination,start/rate,Math.min(duration,(start+length)/rate),0);
        const mix=await offline.startRendering();
        film.signal?.throwIfAborted();
        for(let pos=0;pos<length;pos+=960){
          const len=Math.min(960,length-pos),data=new Float32Array(2*len);
          for(let ch=0;ch<2;ch++)data.set(mix.getChannelData(ch).subarray(pos,pos+len),ch*len);
          const sample=new AudioData({format:'f32-planar',data,numberOfFrames:len,numberOfChannels:2,sampleRate:rate,timestamp:Math.round((start+pos)*1e6/rate)});
          try{audio.encode(sample);}finally{sample.close();}
          // Flushing midstream finalizes a padded Opus packet. Wait for room
          // in the queue so ring and tap keep their original sample positions.
          while(audio.encodeQueueSize>=64 && !failure){
            await new Promise(resolve=>setTimeout(resolve,0));
            film.signal?.throwIfAborted();
          }
          if(failure)throw failure;
          if(failure)throw failure;
        }
      }
      await audio.flush();
    }
    if(failure)throw failure;
    if(mp4)return timedMp4(packets,canvas.width,canvas.height,film,config);
    return timedWebm(packets,canvas.width,canvas.height,fps,duration,hasAudio,colourSpace);
  }finally{if(video.state!=='closed')video.close();if(audio && audio.state!=='closed')audio.close();}
}
