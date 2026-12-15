import {spawn} from 'node:child_process';
import {mkdir, readFile, stat} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const [work,edge,site,only]=process.argv.slice(2);
const downloads=join(work,'downloads');
await mkdir(downloads);
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(fn,label,ms=30000){
  const end=Date.now()+ms;
  while(Date.now()<end){const result=await fn();if(result)return result;await delay(150);}
  throw Error('Timed out waiting for '+label);
}
function pass(label){console.log('PASS '+label);}

async function profile(name,run){
  const dir=join(work,name);
  const child=spawn(edge,['--headless','--disable-gpu','--no-first-run','--disable-background-networking',
    '--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--user-data-dir='+dir,
    '--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture='+join(work,'question.wav'),
    '--autoplay-policy=no-user-gesture-required','--window-size=1440,900','about:blank'],{windowsHide:true});
  child.stdout.resume();child.stderr.resume();
  let socket,call;
  try{
    const port=await until(async()=>{try{return (await readFile(join(dir,'DevToolsActivePort'),'utf8')).split(/\r?\n/)[0];}catch{return false;}},'Edge startup');
    const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
    socket=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
    await new Promise((ok,fail)=>{socket.onopen=ok;socket.onerror=fail;});
    const pending=new Map(),requests=new Map(),errors=[];
    let id=0;
    socket.onmessage=({data})=>{
      const msg=JSON.parse(data),p=msg.params;
      if(msg.id){const cb=pending.get(msg.id);pending.delete(msg.id);if(cb)msg.error?cb.reject(Error(msg.error.message)):cb.resolve(msg.result);return;}
      if(msg.method==='Network.requestWillBeSent')requests.set(p.requestId,p.request.url);
      if(msg.method==='Network.responseReceived' && p.response.url.startsWith(new URL(site).origin+'/') && p.response.status>=400)
        errors.push('Packaged resource returned '+p.response.status+': '+new URL(p.response.url).pathname);
      if(msg.method==='Network.loadingFailed' && !p.canceled){
        const url=requests.get(p.requestId);
        if(url?.startsWith('http'))console.log('Network:',new URL(url).origin+new URL(url).pathname,p.errorText);
      }
      if(msg.method==='Runtime.exceptionThrown')errors.push(p.exceptionDetails.exception?.description||p.exceptionDetails.text);
    };
    call=(method,params={})=>new Promise((resolve,reject)=>{
      const seq=++id;pending.set(seq,{resolve,reject});socket.send(JSON.stringify({id:seq,method,params}));
    });
    async function evaluate(expression){
      const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true,timeout:240000});
      if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
      return r.result.value;
    }
    await call('Network.enable');await call('Runtime.enable');
    await call('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:downloads});
    async function open(){
      await call('Page.navigate',{url:site});
      await until(()=>evaluate("document.readyState==='complete' && typeof classroomDemoScene==='function' && !!document.querySelector('#welcome')"),'packaged editor');
      assert(await evaluate('window.isSecureContext'));
    }
    await run({call,evaluate,open,requests});
    assert.deepEqual(errors,[],'uncaught editor exceptions');
  }finally{
    if(socket?.readyState===1){socket.send(JSON.stringify({id:999999,method:'Browser.close'}));socket.close();}
    if(child.exitCode===null)await Promise.race([new Promise(ok=>child.once('exit',ok)),delay(3000)]);
    if(child.exitCode===null)child.kill();
  }
}

const firstLesson="await $('welcomeGallery').onclick();await [...$('galleryGrid').querySelectorAll('.scene-card')].find(b=>b.textContent.includes('First Lesson')).onclick();stop();";
const action=(evaluate,script)=>evaluate('(async()=>{'+script+'})()');
const jsonFile=join(downloads,'First Lesson.json'),movieFile=join(downloads,'stickman-16x9.mp4');
const hasFile=path=>stat(path).then(s=>s.size>0,()=>false);
function checkSameOrigin(requests){
  for(const url of requests.values())if(/^https?:/.test(url))assert.equal(new URL(url).origin,new URL(site).origin);
}
async function desktop({open,evaluate}){
  await open();
  assert.equal(await action(evaluate,firstLesson+"return [project.name,sceneLength(),project.props[0].keys.at(-1).boardText].join('/');"),'First Lesson/192/Good morning');
  pass('First Lesson opens from Examples with eight seconds and the Good morning board');
  const voice=await action(evaluate,`
    $('lineSpeaker').closest('details').open=true;
    $('lineSpeaker').value='1';$('lineSpeaker').dispatchEvent(new Event('change'));
    $('speechLang').value='en';$('speechLang').dispatchEvent(new Event('change'));
    $('typedVoice').value='mina';$('typedVoice').dispatchEvent(new Event('change'));
    $('lineText').value='Good morning, class.';await $('addSpeech').onclick();
    const l=curFig().dialogue?.at(-1);
    return {hint:$('speechHint').textContent,name:curFig().name,text:l?.subtitle,voice:l?.speechVoice,mouth:l?.mouth.some(x=>x>.12),
      seconds:l&&getEffectBuffer(l.source)?.duration};`);
  console.log('Voice',voice);assert(voice.name==='Mina'&&voice.text==='Good morning, class.'&&voice.mouth&&voice.seconds>.4,voice.hint);
  assert(await evaluate("performance.getEntriesByType('resource').some(r=>r.name===speechFiles.en[0])"),'Cold browser requested the configured public English model');
  pass('Cold English model download, Mina voice generation and lip-sync');
  await action(evaluate,"await $('saveBtn').onclick();$('downloadBtn').click();");
  await until(()=>hasFile(jsonFile),'editable project download');
  await evaluate('location.reload();true').catch(()=>{});
  await until(()=>evaluate("document.readyState==='complete' && typeof readLocal==='function'"),'reload');
  assert(await action(evaluate,"$('welcome').close();await $('loadBtn').onclick();const l=project.figures[1].dialogue[0];return l.subtitle==='Good morning, class.'&&getEffectBuffer(l.source).duration>.4 && project.name==='First Lesson';"));
  pass('Browser save survives reload and restores generated audio');
}
async function upload(call,id,path){
  const {root}=await call('DOM.getDocument');
  const {nodeId}=await call('DOM.querySelector',{nodeId:root.nodeId,selector:'#'+id});
  await call('DOM.setFileInputFiles',{nodeId,files:[path]});
}
// Read the AVC sample count from the video track of the actual downloaded MP4.
function videoSamples(data){
  function boxes(from,to){
    const entries=[];
    for(let pos=from;pos+8<=to;){
      const size=data.readUInt32BE(pos);
      assert(size>=8 && size<=to-pos,'Malformed MP4 box');
      entries.push({type:data.toString('ascii',pos+4,pos+8),from:pos+8,to:pos+size});pos+=size;
    }
    return entries;
  }
  const inside=(parent,kind)=>boxes(parent.from,parent.to).find(b=>b.type===kind);
  const movie=inside({from:0,to:data.length},'moov');
  for(const track of boxes(movie.from,movie.to).filter(b=>b.type==='trak')){
    const media=inside(track,'mdia'),handler=inside(media,'hdlr');
    if(data.toString('ascii',handler.from+8,handler.from+12)!=='vide')continue;
    const table=inside(inside(media,'minf'),'stbl');
    return data.readUInt32BE(inside(table,'stsz').from+8);
  }
  throw Error('Missing MP4 video track');
}
async function reopen({open,call,evaluate,requests}){
  await open();await evaluate("$('welcome').close()");
  assert.equal(await action(evaluate,'return await readLocal() ?? null;'),null);
  await upload(call,'projectInput',jsonFile);
  await until(()=>evaluate("project.name==='First Lesson' && $('status').textContent.startsWith('Opened')"),'file reopen');
  assert(await evaluate("getEffectBuffer(project.figures[1].dialogue[0].source).duration>.4 && project.props[0].keys.at(-1).boardText==='Good morning'"));
  checkSameOrigin(requests);
  pass('Downloaded project reopens with board and embedded voice in a second empty profile');
  await evaluate("$('exportMp4').onclick()");
  assert.match(await evaluate("$('exportInfo').textContent"),/Exported/);
  assert(await evaluate("$('mp4Share').open"));
  await evaluate("$('mp4Save').click();$('mp4ShareClose').click()");
  await until(()=>hasFile(movieFile),'MP4 on disk');
  assert.equal(videoSamples(await readFile(movieFile)),240);
  await evaluate("Object.assign(document.body.appendChild(document.createElement('input')),{type:'file',id:'checkMovie'});true");
  await upload(call,'checkMovie',movieFile);
  const decoded=await action(evaluate,`
    const file=$('checkMovie').files[0],url=URL.createObjectURL(file),v=document.createElement('video');
    const ready=new Promise((ok,fail)=>{v.onloadeddata=ok;v.onerror=fail;});v.src=url;await ready;
    const ctx=new AudioContext(),audio=await ctx.decodeAudioData(await file.arrayBuffer()),pcm=audio.getChannelData(0);
    const surface=Object.assign(document.createElement('canvas'),{width:320,height:180}),c=surface.getContext('2d'),errors=[];
    for(const t of [.2,2.8,5.1,7.65]){
      const seek=new Promise(ok=>v.onseeked=ok);v.currentTime=t;await seek;c.drawImage(v,0,0,320,180);
      const a=c.getImageData(0,0,320,180).data,b=exportCanvas(320,180,t*24).getContext('2d').getImageData(0,0,320,180).data;
      errors.push(a.reduce((s,val,i)=>s+Math.abs(val-b[i]),0)/a.length);
    }
    URL.revokeObjectURL(url);await ctx.close();
    return {width:v.videoWidth,height:v.videoHeight,seconds:v.duration,speech:pcm.some(x=>Math.abs(x)>.02),errors};`);
  console.log('Decoded MP4',decoded);
  assert(decoded.width===1920&&decoded.height===1080&&Math.abs(decoded.seconds-8)<.06&&decoded.speech&&Math.max(...decoded.errors)<8);
  pass('240-frame 30 fps full-resolution MP4 decodes with speech and matches the walking, seating and board shots');
}

async function dictation({open,evaluate,requests}){
  await open();
  await action(evaluate,"$('welcome').close();$('scriptStarter').open=true;$('draftScript').value='Mina: ';$('draftScript').setSelectionRange(6,6);return $('dictateScript').onclick();");
  try{await until(()=>evaluate("/biggest|strength/i.test($('draftScript').value)"),'recognised question',30000);}
  catch(e){throw Error(e.message+' / '+await evaluate("[$('dictationStatus').textContent,$('draftScript').value].join(' / ')"));}
  await evaluate("$('dictateScript').click();true");
  await until(()=>evaluate('!dictation'),'dictation stop');
  const result=await evaluate("$('draftScript').value");
  console.log('Dictated',result);assert.match(result,/biggest strength/i);
  assert([...requests.values()].some(s=>s===site+'voice-packs/dictation/english.js'));
  checkSameOrigin(requests);
  assert(await evaluate("$('draftScript').value='Mina: Good morning';$('draftScript').dispatchEvent(new Event('input'));$('draftScript').value==='Mina: Good morning'"));
  pass('Packaged recognizer transcribes a known English recording through a virtual microphone into editable script text');
}

async function mobile({open,call,evaluate}){
  await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  for(const width of [390,320]){
    await call('Emulation.setDeviceMetricsOverride',{width,height:width===390?844:640,mobile:true,deviceScaleFactor:2});
    await open();
    async function tap(expr){
      const [x,y]=await evaluate(`(()=>{const b=${expr};b.scrollIntoView({block:'center'});const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];})()`);
      await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await delay(160);
    }
    await tap("$('welcomeGallery')");
    await until(()=>evaluate("$('projectGallery').open && $('galleryGrid').querySelector('.scene-card')!==null"),'gallery');
    assert(await evaluate("[$('projectGallery'),$('galleryGrid')].every(e=>e.scrollWidth<=e.clientWidth+2)"));
    await tap("[...$('galleryGrid').querySelectorAll('.scene-card')].find(b=>b.textContent.includes('First Lesson'))");
    await until(()=>evaluate("playing && project.name==='First Lesson'"),'tapped example');
    await tap("$('stopBtn')");
    await tap("$('stageNext')");
    assert(await evaluate("frameIndex===1 && $('stageSeek').value==='2'"));
    await tap("$('stagePrev')");
    assert(await evaluate("frameIndex===0 && $('stagePrev').disabled"));
    await tap("$('stagePlay')");
    await until(()=>evaluate('playing && frameIndex>0'),'stage playback');
    await tap("$('stagePlay')");
    assert(await evaluate("!playing && $('stagePlay').textContent==='Play'"));
    await tap("$('stageSeek')");
    assert(await evaluate("Math.abs(frameIndex-sceneLength()/2)<3 && Number($('stagePosition').value)===frameIndex+1"));
    await evaluate("$('stageView').value='4';$('stageView').onchange()");
    await tap("$('panStage')");
    const beforePan=await evaluate("snapshot()");
    const [x,y,scroll]=await evaluate("(()=>{const w=$('stageWrap');w.scrollIntoView({block:'center'});const r=w.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,w.scrollTop]})()");
    await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    for(let i=1;i<=6;i++){
      await call('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-i*12}]});
      await delay(40);
    }
    await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await delay(200);
    assert(await evaluate("$('stageWrap').scrollTop")>scroll,'swipe pans magnified stage');
    assert.equal(await evaluate('snapshot()'),beforePan);
    await tap("$('panStage')");
    assert(await evaluate("getComputedStyle(canvas).pointerEvents!=='none'"));
    await evaluate("$('stageView').value='1';$('stageView').onchange()");
    pass('Stage transport, scrubbing and touch pan at '+width+' CSS pixels');
    await tap("$('openTools')");
    assert(await evaluate("$('toolFinder').open && $('toolFinder').scrollWidth<=$('toolFinder').clientWidth+2"));
    await tap("$('toolQuery')");await call('Input.insertText',{text:'school classroom'});
    await tap("document.querySelector('#toolGroups button')");
    assert(await evaluate("$('editorMode').value==='advanced' && $('templatePanel').open && $('templateList').checkVisibility() && document.documentElement.scrollWidth<=innerWidth+2"));
    await tap("$('openTools')");await tap("$('toolQuery')");await call('Input.insertText',{text:'chalkboard'});
    await tap("document.querySelector('#toolGroups button')");
    assert(await evaluate("document.activeElement===$('propKind') && $('propKind').checkVisibility()"));
    await tap("$('openTools')");await tap("$('toolQuery')");await call('Input.insertText',{text:'First Lesson'});
    await tap("document.querySelector('#toolGroups button')");
    await until(()=>evaluate("$('projectGallery').open && [...$('galleryGrid').querySelectorAll('.scene-card')].some(b=>b.textContent.includes('First Lesson'))"),'gallery from search');
    pass('Touch gallery opens First Lesson and Find tools reaches Scene templates at '+width+' CSS pixels');
    await tap("$('closeGallery')");
    await action(evaluate,"await $('newBtn').onclick(); $('saveBtn').closest('details').open=true;");
    const [hipX,hipY,originalX]=await evaluate(`(()=>{
      canvas.scrollIntoView({block:'center'});
      const r=canvas.getBoundingClientRect(),pose=curPose();
      return [r.x+pose.hipX*r.width/stageW,r.y+pose.hipY*r.height/stageH,pose.hipX];
    })()`);
    await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:hipX,y:hipY}]});
    await call('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:hipX+25,y:hipY}]});
    await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    const editedX=await evaluate('curPose().hipX');
    assert(editedX>originalX,'touch moved the hip');
    await delay(350);
    await tap("$('saveBtn')");
    await until(async()=>await action(evaluate,'return (await readLocal())?.figures[0].frames[0].hipX')===editedX,
      'edited hip saved in browser');
    await tap("$('undoBtn')");
    assert.equal(await evaluate('curPose().hipX'),originalX);
    await tap("$('loadBtn')");
    await until(async()=>await evaluate('curPose().hipX')===editedX,'reopen touched pose');
    await evaluate("$('videoSize').value='720';$('videoSize').onchange()");
    await tap("$('publishVideo')");
    await until(()=>evaluate("$('mp4Share').open && $('mp4SharePreview').videoHeight===1280"),'portrait share preview');
    assert(await evaluate("$('mp4SharePreview').videoWidth===720 && $('mp4Save').checkVisibility()"));
    await tap("$('mp4ShareClose')");
    pass('Touch pose, browser save, undo, reopen and 720p Share video preview at '+width+' CSS pixels');
  }
}
async function forest({open,call,evaluate}){
  await open();
  async function clickAt(x,y){
    for(const type of ['mousePressed','mouseReleased'])
      await call('Input.dispatchMouseEvent',{type,x,y,button:'left',clickCount:1});
  }
  async function click(element){
    const coords=await evaluate(`(()=>{const e=${element};e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];})()`);
    await clickAt(...coords);
  }
  await click("$('welcomeGallery')");
  const card="[...$('galleryGrid').querySelectorAll('.scene-card')].find(b=>b.textContent.includes('Up the Tree'))";
  await until(()=>evaluate('Boolean('+card+')'),'forest gallery card');
  await click(card);
  await until(()=>evaluate("playing && project.name==='Up the Tree'"),'forest scene');
  await click("$('stopBtn')");
  const original=await evaluate('snapshot()');
  async function pick(lion){
    const coords=await action(evaluate,`
      canvas.scrollIntoView({block:'center'});
      const body=project.figures[1].frames[0],key=project.props[0].keys[0],rise=4*ladderRise*key.size;
      const x=${lion?'body.hipX':'key.x+rise*ladderLean'};
      const y=${lion?'body.hipY+66-66*lionScale':'key.y-rise'};
      const r=canvas.getBoundingClientRect(),c=cameraAt(frameIndex);
      return [r.left+r.width*(.5+(x-stageW/2-c.camX)*c.camZoom/stageW),
              r.top+r.height*(.5+(y-stageH/2-c.camY)*c.camZoom/stageH)];`);
    await clickAt(...coords);
    assert(await evaluate(lion?"$('stageCast').open && $('stageCastHeading').textContent==='Replace Lion from Cast'":"$('stageProp').open && $('stagePropHeading').textContent==='Edit Ladder'"));
  }
  async function undo(label){
    await click("$('undoBtn')");
    assert.equal(await evaluate('snapshot()'),original,'Undo restores the complete original scene');
    pass(label+' and Undo restores Up the Tree');
  }
  await pick(true);
  await click("[...$('stageCastChoices').children].find(b=>b.textContent==='Mina')");
  assert(await evaluate("project.figures[1].name==='Mina' && !project.figures[1].look.species"));
  await undo('Replace Lion with Mina');
  await pick(true);await click("$('stageCastRemove')");
  assert(await evaluate("project.figures.length===1 && curFig().name==='Jules'"));
  await undo('Remove Lion');
  await pick(false);
  await evaluate("$('stagePropKind').value='bench';$('stagePropKind').dispatchEvent(new Event('change'));true");
  await click("$('stagePropReplace')");
  assert(await evaluate("project.props.length===1 && currentProp().kind==='bench'"));
  await undo('Replace Ladder with Two-seat bench');
  await pick(false);await click("$('stagePropRemove')");
  assert(await evaluate("project.props.length===0"));
  await undo('Remove Ladder');
}
const jobs={desktop,dictation,mobile,reopen,forest};
for(const [name,run] of Object.entries(jobs)){
  if(only && name!==only)continue;
  if(name==='reopen' && !await hasFile(jsonFile)){console.log('Reopen requires the saved desktop project');process.exitCode=1;continue;}
  try{await profile(name,run);}catch(e){console.error('FAIL '+name+': '+e.message);process.exitCode=1;}
}
