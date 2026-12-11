'use strict';

// Lazy downloads contain the engine and voices only. Never send dialogue off-device.
const speechLocal=new Map();
function voicePack(key,data){
  const done=speechLocal.get(key);
  if(done)done(Uint8Array.fromBase64?Uint8Array.fromBase64(data):Uint8Array.from(atob(data),v=>v.charCodeAt(0)));
}
async function speechResource(key){
  const [url,digest]=speechFiles[key];
  let bytes,cache,hit;
  if(location.protocol==='file:'||['localhost','127.0.0.1'].includes(location.hostname)){
    bytes=await new Promise(resolve=>{
      const tag=document.createElement('script');
      speechLocal.set(key,resolve);
      tag.onload=tag.onerror=()=>{speechLocal.delete(key);tag.remove();resolve(null);};
      tag.src='voice-packs/'+key+'.js';document.head.append(tag);
    });
  }
  if(!bytes){
    try{cache=await caches.open('animator-speech-v1');hit=await cache.match(url);}catch{}
    const response=hit||await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer'});
    if(!response.ok)throw Error('Voice download unavailable. Check your connection and retry.');
    bytes=new Uint8Array(await response.arrayBuffer());
  }
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
  if(hash!==digest){await cache?.delete(url);throw Error('Voice file failed verification. Retry the download.');}
  if(cache&&!hit)try{await cache.put(url,new Response(bytes));}catch{}
  return bytes;
}

// Run phonemization and ONNX inference off the animation thread.
function speechThread(){
  let engine,session,model;
  const kokoro=kokoroSpeech();
  // Restore punctuation after phonemization so pauses and questions survive.
  function espeakPhones(text,lang){
    engine.set_voice(lang.toLowerCase());
    const parts=text.normalize('NFC').replace(/[۔।॥]/g,'.').replace(/،/g,',').replace(/؟/g,'?').replace(/؛/g,';').split(/([,.!?:;]+)/);
    const merged={ 'aɪ':'I','aʊ':'W','eɪ':'A','oʊ':'O','əʊ':'Q','ɔɪ':'Y','dz':'ʣ','dʒ':'ʤ','ts':'ʦ','tʃ':'ʧ' };
    return parts.map((piece,i)=>{
      if(i%2)return piece+' ';
      if(!piece.trim())return '';
      const spoken=engine.synthesize_and_get_phonemes(piece.trim(),()=>0).trim().replace(/\s+/g,' ');
      if(lang==='ur')return spoken.replaceAll('_','');
      return spoken.split('_').map(phone=>phone.replace(/aɪ|aʊ|eɪ|oʊ|əʊ|ɔɪ|dz|dʒ|ts|tʃ/g,x=>merged[x])).join('').replace(/-/g,'');
    }).join('').trim();
  }
  const blob=data=>URL.createObjectURL(new Blob([data],{type:'text/javascript'}));
  onmessage=async({data:{files,lang,profile,text,ids,plan}})=>{
    const urls=[];
    const script=data=>{const url=blob(data);urls.push(url);return url;};
    try{
      if(files.ort){
        importScripts(script(files.ort));
        ort.env.wasm.numThreads=1;
        ort.env.wasm.wasmPaths={mjs:script(files.module),wasm:script(files.wasm)};
      }
      if(files.engine){
        const init=(await import(script(files.engine))).default;
        const module=await init({getPreloadedPackage:()=>files.dictionary.buffer});
        engine=new module.eSpeakNGWorker();
      }
      if(plan.model!==model){
        if(session)await session.release();
        session=await ort.InferenceSession.create(files[plan.model],{executionProviders:['wasm']});
        model=plan.model;
      }
      if(model==='kokoro'){
        const phonemes=lang==='hi'||lang==='en-GB'?espeakPhones(text,lang):null;
        const clip=await kokoro({session,files,style:plan.style,profile,lang,text,ids,script,phonemes});
        postMessage(clip,[clip.samples.buffer]);return;
      }
      const bright=['osaka','hana'].includes(profile),arabic=lang==='ar';
      if(lang!=='ur')engine.set_voice(arabic?'ar':'en-us');
      const words=arabic?text.toLowerCase().replace(/[^a-z]/g,''):'';
      const ipa=lang==='ur'?espeakPhones(text,lang):words==='assalamualaikum'?'ʔassalˈaːmu ʕalˈaikum':
        words==='waalaikumsalam'?'waʕalˈaikum salˈaːm':
        engine.synthesize_and_get_phonemes(text,()=>0).trim().replaceAll('_','').replace(/\s+/g,' ');
      const tokens=[...ids['^'],...ids['_']];
      for(const ch of ipa.normalize('NFD')+(/[.!?]$/.test(ipa)?'':/[?؟]$/.test(text)?'?':'.')){
        if(Object.hasOwn(ids,ch))tokens.push(...ids[ch],...ids['_']);
      }
      if(tokens.length<7)throw Error('Type a spoken sentence in the selected language.');
      tokens.push(...ids['$']);
      const tensor=(a,dims)=>new ort.Tensor('int64',BigInt64Array.from(a,BigInt),dims);
      const inputs={input:tensor(tokens,[1,tokens.length]),input_lengths:tensor([tokens.length],[1]),
        scales:new ort.Tensor('float32',Float32Array.of(.56,bright?1.02:.99,.4),[3])};
      if(lang==='en')inputs.sid=tensor([{samir:3,osaka:8,mina:0,hana:4}[profile]],[1]);
      const result=await session.run(inputs),samples=result[session.outputNames[0]].data.slice();
      const rate=arabic?(bright?23400:21450):lang==='ur'&&bright?23000:22050;
      postMessage({samples,rate},[samples.buffer]);
    }catch(error){postMessage({error:error.message||String(error)});}
    finally{urls.forEach(url=>URL.revokeObjectURL(url));}
  };
}
let speechWorker,speechModel,speechTimer,spokenPreview,lastSpeech;
const loadedSpeech=new Set();
function closeSpeech(){
  clearTimeout(speechTimer);speechWorker?.terminate();speechWorker=speechModel=null;loadedSpeech.clear();
}
// Both the script planner and Dialogue use the same model worker. It handles one request at a time.
let speechQueue = Promise.resolve();
function synthesizeLine(text,profile,lang){
  const result = speechQueue.then(() => generateSpeechLine(text,profile,lang));
  speechQueue = result.then(() => {}, () => { closeSpeech(); });
  return result;
}
async function generateSpeechLine(text,profile,lang){
  const key=JSON.stringify([text,profile,lang]);
  if(lastSpeech?.key===key)return lastSpeech;
  const plan=speechPlan(lang,profile),files={};
  clearTimeout(speechTimer);
  const needed=['ort','module','wasm',...plan.parts].filter(k=>!loadedSpeech.has(k));
  if(speechModel!==plan.model)needed.push(plan.model);
  speechHint.textContent='Loading '+speechLanguages[lang]+' voice…';
  for(let i=0;i<needed.length;i+=4){
    await Promise.all(needed.slice(i,i+4).map(async part=>{files[part]=await speechResource(part);}));
  }
  if(!speechWorker){
    const url=URL.createObjectURL(new Blob([kokoroSpeech.toString(),'\n(',speechThread.toString(),')()'],{type:'text/javascript'}));
    speechWorker=new Worker(url);URL.revokeObjectURL(url);
  }
  $('speechHint').textContent='Generating speech…';
  const {samples,rate}=await new Promise((resolve,reject)=>{
    speechWorker.onmessage=e=>e.data.error?reject(Error(e.data.error)):resolve(e.data);
    speechWorker.onerror=e=>reject(Error(e.message||'Speech engine unavailable.'));
    speechTimer=setTimeout(()=>reject(Error('Speech took too long. Try a shorter line.')),90000);
    speechWorker.postMessage({files,text,lang,profile,plan,ids:plan.model==='kokoro'?kokoroIds:speechIds},Object.values(files).map(b=>b.buffer));
  });
  clearTimeout(speechTimer);speechTimer=setTimeout(closeSpeech,120000);speechModel=plan.model;
  for(const part of plan.parts)loadedSpeech.add(part);
  for(const part of ['ort','module','wasm'])loadedSpeech.add(part);
  let peak=0,first=0,last=samples.length;
  for(const value of samples)peak=Math.max(peak,Math.abs(value));
  if(!Number.isFinite(peak)||peak<.0001)throw Error('No speech produced. Try another line.');
  while(Math.abs(samples[first])<peak*.009)first++;
  while(Math.abs(samples[last-1])<peak*.009)last--;
  first=Math.max(0,first-Math.round(rate*.04));last=Math.min(samples.length,last+Math.round(rate*.08));
  const size=(last-first)*2,bytes=new Uint8Array(44+size),view=new DataView(bytes.buffer);
  for(const [i,tag] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])bytes.set(new TextEncoder().encode(tag),i);
  for(const [i,n] of [[4,size+36],[16,16],[24,rate],[28,rate*2],[40,size]])view.setUint32(i,n,true);
  for(const [i,n] of [[20,1],[22,1],[32,2],[34,16]])view.setUint16(i,n,true);
  for(let i=first;i<last;i++)view.setInt16(44+2*(i-first),Math.round(samples[i]*25900/peak),true);
  const file=new File([bytes],profile+'.wav',{type:'audio/wav'});
  const buffer=await effectContext().decodeAudioData(bytes.buffer),asset=await encodeFile(file);
  return lastSpeech={key,buffer,asset};
}
const speechHint=$('speechHint');
$('speechLang').onchange=$('typedVoice').onchange=()=>{
  if(playing)stop();
  pushUndo();curFig().speechVoice=$('typedVoice').value;curFig().speechLang=$('speechLang').value;
  renderAll();
};
function stopSpeechPreview(){spokenPreview?.stop();spokenPreview=null;}
function speechTextError(text,lang){
  if(!/[\p{L}\p{N}]/u.test(text)||Array.from(text).length>180)return 'Type 1–180 characters in Dialogue text.';
  if((lang!=='hi'&&/\p{Script=Devanagari}/u.test(text))||
     (!['ur','ar'].includes(lang)&&/\p{Script=Arabic}/u.test(text))||
     (lang==='zh'&&/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text))||
     (lang!=='zh'&&lang!=='ja'&&/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text))){
    return 'Choose the matching Language or Auto for this text.';
  }
  return '';
}
async function typedLine(preview){
  if($('addSpeech').disabled)return;
  if(playing)stop();stopSpeechPreview();
  const text=$('lineText').value.trim(),actor=curFig(),profile=$('typedVoice').value;
  const scene=project,fps=scene.fps,start=frameIndex;
  const choice=$('speechLang').value,lang=speechLocale(text,choice);
  const error=speechTextError(text,lang);
  if(error){speechHint.textContent=error;return;}
  $('hearSpeech').disabled=$('addSpeech').disabled=true;
  try{
    const ctx=effectContext();await ctx.resume();
    const {buffer,asset}=await synthesizeLine(text,profile,lang);
    if(project!==scene||scene.fps!==fps||curFig()!==actor||$('typedVoice').value!==profile||
       $('speechLang').value!==choice||$('lineText').value.trim()!==text||playing||frameIndex!==start){
      speechHint.textContent='Selection or timing changed. Try again.';return;
    }
    if(preview){
      spokenPreview=ctx.createBufferSource();spokenPreview.buffer=buffer;spokenPreview.connect(ctx.destination);spokenPreview.start();
      speechHint.textContent='Preview · '+speechLanguages[lang]+' · '+buffer.duration.toFixed(1)+' s · '+actor.name;return;
    }
    const end=start+Math.ceil(buffer.duration*fps)-1;
    if(conflicts(actor.dialogue||[],null,start,end)){
      speechHint.textContent='Choose an empty range on '+actor.name+'’s dialogue row.';return;
    }
    const source=crypto.randomUUID(),line={name:text,subtitle:text,source,start,end,offset:0,volume:1,speechVoice:profile,speechLang:lang};
    bakeLine(line,buffer);pushUndo();actor.speechVoice=profile;actor.speechLang=choice;
    buffer.asset=asset.data;effectBuffers.set(source,buffer);
    (scene.dialogueAssets??={})[source]=asset;(actor.dialogue??=[]).push(line);
    syncPodcastDialogue(scene);
    selectedBlock=line;gotoFrame(start);
    speechHint.textContent='Added to '+actor.name+' · frames '+(start+1)+'–'+(end+1)+' · lip-sync ready';
  }catch(error){
    speechHint.textContent='Could not make speech. '+error.message;
  }finally{$('hearSpeech').disabled=$('addSpeech').disabled=false;}
}
$('hearSpeech').onclick=()=>typedLine(true);
$('addSpeech').onclick=()=>typedLine(false);
for(const id of ['stopBtn','playBtn','typedVoice','speechLang','lineSpeaker','recordLine','recordVoice'])
  $(id).addEventListener(id==='typedVoice'||id==='speechLang'||id==='lineSpeaker'?'change':'click',stopSpeechPreview);
