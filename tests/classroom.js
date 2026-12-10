'use strict';
(async()=>{
  const checks=[],report=data=>fetch('/report',{method:'POST',body:JSON.stringify({...data,checks})});
  function check(ok,label){if(!ok)throw Error(label+' / '+$('status').textContent);checks.push(label);}
  const choose=(id,value)=>{$(id).value=value;$(id).dispatchEvent(new Event('change'));};
  try{
    $('openTools').click();$('toolQuery').value='school classroom';$('toolQuery').dispatchEvent(new Event('input'));
    $('toolGroups').querySelector('button').click();await new Promise(r=>setTimeout(r,120));
    while(libraryBusy)await new Promise(r=>setTimeout(r,20));
    choose('templateList','classroom');await $('templateStart').onclick();
    check(project.name.startsWith('School classroom')&&sceneLength()===1&&project.props.filter(p=>p.kind==='schooldesk').length===2&&project.props.filter(p=>p.kind==='chair').length===2,'Fresh template has two movable desks, two chairs and an empty board');
    choose('propSelect',3);$('propX').value=277;$('propApply').click();$('sitDown').click();
    const student=curFig(),arrived=frameIndex,chair=currentProp(),k=chair.keys[0];
    check(student.name==='Jules'&&k.x===277&&student.frames[arrived].seatedOn===chair.id&&Math.abs(student.frames[arrived].hipX-k.x-26*k.size)<.01,'Jules walks in from the doorway and sits on the repositioned front chair');
    gotoFrame(0);choose('figureSel',1);choose('propSelect',0);
    const board=currentProp(),teacher=curFig();
    $('propX').value=board.keys[0].x-8;$('propApply').click();
    function typeBoard(value){$('boardText').value=value;$('boardText').dispatchEvent(new Event('input'));}
    typeBoard('');const before=snapshot();$('writeBoard').click();
    check(snapshot()===before && $('status').textContent.includes('Type a message'),'Empty input gives feedback without editing the scene');
    typeBoard('a long line '.repeat(12));$('writeBoard').click();
    check(snapshot()===before&&$('status').textContent.includes('Shorten'),'Oversize message leaves the stage intact');
    typeBoard('🌞');$('writeBoard').click();
    check(snapshot()===before&&$('status').textContent.includes('chalk stroke'),'Unsupported character is identified before applying writing');
    typeBoard('Good morning');$('writeBoard').click();const end=frameIndex;
    check(teacher.name==='Mina'&&end>arrived&&board.keys.some(k=>k.writing),'Mina writes on the moved board while Jules takes his seat');
    const start=board.keys.find(k=>k.writing).frame,finish=board.keys.at(-1).frame,chalk=project.props.find(p=>p.kind==='chalk');
    check(start<arrived&&arrived<finish&&chalk.keys[0].actor===teacher.id,'Walking and writing overlap with chalk in Mina’s hand');
    for(let f=start;f<=finish;f++){
      const bk=attachmentAt(board,f),tip=chalkPoint(boardLetters(board,bk,f),boardTextTrace(bk.boardText)),hand=propTransform(chalk.keys[0],f);
      if(Math.hypot(hand.x+10-bk.x-tip.x*bk.size,hand.y-7-bk.y-tip.y*bk.size)>.02)throw Error('Chalk missed board stroke at frame '+f);
    }
    checks.push('Chalk tip tracks every authored stroke and lift');
    const after=snapshot(),last=exportCanvas(480,270,end).toDataURL();
    $('undoBtn').click();check(snapshot()===before,'Undo removes writing and keeps Jules’s walk and seated pose');
    $('redoBtn').click();check(snapshot()===after,'Redo restores the lettering and chalk');
    await openProject(JSON.parse(after));check(exportCanvas(480,270,end).toDataURL()===last,'Reopened scene retains writing and seating');
    gotoFrame(end);choose('figureSel',1);choose('propSelect',0);
    check($('boardText').value==='Good morning'&&$('writeBoard').textContent==='Update writing','Reopened board shows its editable message');
    const originalStudent=JSON.stringify(project.figures[0]),timing=sceneLength();
    typeBoard('Quiz 2!');$('writeBoard').click();
    const changed=currentProp().keys.at(-1).boardText==='Quiz 2!'&&exportCanvas(480,270,end).toDataURL()!==last;
    check(changed && originalStudent===JSON.stringify(project.figures[0])&&sceneLength()===timing&&project.props.filter(p=>p.kind==='chalk').length===1,'Updating a message changes the lettering and preserves timing, Jules and a single chalk stick');
    $('undoBtn').click();check(exportCanvas(480,270,end).toDataURL()===last,'Undo restores the first message');
    await $('templateStart').onclick();choose('figureSel',0);choose('propSelect',0);
    const untouched=snapshot();$('writeBoard').click();check(snapshot()===untouched&&$('status').textContent.includes('closer'),'An out-of-reach board leaves the clean template intact');
    await $('newBtn').onclick();
    choose('propKind','schooldesk');$('propAdd').click();
    check(currentProp().kind==='schooldesk'&&furnitureSurfaces(project,0).some(s=>s.name==='school desk'),'School desk is reusable from the furniture library and supports props');
    choose('propKind','board');$('propAdd').click();
    check(currentProp().kind==='board'&&!$('boardControls').hidden,'A chalkboard added to another set offers Board text and Write on board');
    const legacy=classroomSetup(),old=legacy.props[0],base=old.keys[0];
    old.keys=[{...base,letters:0,writing:true},{...base,frame:24,letters:1,writing:false}];
    await openProject(legacy);gotoFrame(24);choose('propSelect',0);
    const legacyCanvas=Object.assign(document.createElement('canvas'),{width:330,height:250}),lc=legacyCanvas.getContext('2d');
    lc.translate(165-base.x,125-base.y);drawProp(lc,currentProp(),attachmentAt(currentProp(),24),24);
    const pixel=lc.getImageData(165-63,125+18,1,1).data;
    check($('boardText').value==='ABC'&&pixel[0]>245&&pixel[1]>222,'An older saved board renders its original ABC strokes at their baked positions');
    await showGallery('examples');await [...$('galleryGrid').querySelectorAll('.scene-card')].find(b=>b.textContent.includes('First Lesson')).onclick();stop();
    check(project.name==='First Lesson'&&sceneLength()===8*24&&project.props[0].keys.at(-1).boardText==='Good morning','Gallery opens the eight-second Good morning example');
    choose('figureSel',1);choose('propSelect',0);typeBoard('Quiz 2!');$('writeBoard').click();
    check(currentProp().keys.at(-1).boardText==='Quiz 2!'&&project.shots.length===2&&sceneLength()===192,'Gallery message can be rewritten directly while retaining the board close-up');
    $('undoBtn').click();
    const film=sceneFilm(0,sceneLength()-1,project.fps),surface=Object.assign(document.createElement('canvas'),{width:640,height:360});
    const blob=await encodeTimedFilm(surface,film,true),video=document.createElement('video'),url=URL.createObjectURL(blob);
    const ready=new Promise((ok,fail)=>{video.onloadeddata=ok;video.onerror=fail;});video.src=url;await ready;
    check(Math.abs(video.duration-8)<.05&&film.count===240,'MP4 decodes as eight seconds at 30 fps');
    const sheet=Object.assign(document.createElement('canvas'),{width:960,height:540}),ctx=sheet.getContext('2d');
    for(const [i,t] of [.12,2.8,5.1,7.65].entries()){
      const seek=new Promise(ok=>video.onseeked=ok);video.currentTime=t;await seek;
      const x=i%2*480,y=Math.floor(i/2)*270;ctx.drawImage(video,x,y,480,270);
      const a=ctx.getImageData(x,y,480,270).data,b=exportCanvas(480,270,t*24).getContext('2d').getImageData(0,0,480,270).data;
      check(a.reduce((s,v,n)=>s+Math.abs(v-b[n]),0)/a.length<7,'Export matches editor at '+t+' seconds');
    }
    URL.revokeObjectURL(url);await report({ok:true,movie:(await encodeFile(blob)).data.split(',')[1],inspection:sheet.toDataURL().split(',')[1]});
  }catch(e){await report({ok:false,error:String(e.stack||e)});}
})();
