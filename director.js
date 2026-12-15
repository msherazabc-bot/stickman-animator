'use strict';

// Compile a small story vocabulary into ordinary project tracks. Use a fresh
// Coffee Break rig for its matching chair, cup, grips and authored poses.
function directStory(text,lead,friend,pace){
  const script=splitDirectorScript(text,lead,friend);
  text=script.actions;
  if(!lead||!friend||lead.toLowerCase()===friend.toLowerCase())throw Error('Enter two different names.');
  const restaurant=/\b(restaurant|waiter|newspaper|table)\b/i.test(text);
  const cafe=restaurant||/\b(coffee|caf[eé]|cup|sips?|sits?|chair)\b/i.test(text);
  const scene=coffeeBreakDemo(),actor=scene.figures[0],source=actor.frames;
  const cup=scene.props.find(p=>p.kind==='cup'),grips=cup.keys;
  scene.shots=[];scene.scenery=cafe?'cafe':'meadow';scene.name=lead+(cafe?' at the café':' in the park');
  if(!cafe)scene.props=[];
  if(restaurant)scene.name=lead+' at the restaurant';
  actor.name=lead;actor.frames=[];cup.keys=[grips[0]];
  const beats=[],fps=scene.fps,frames=actor.frames;
  let position=cafe?source[0]:{...standingPose(),hipX:270,hipY:611};
  let stage=0,guest=null,guestSide=0;
  function add(name,poses,expression='Neutral',zoom=1,first=null){
    const start=frames.length,count=Math.max(2,Math.round(poses.length/pace));
    const map=i=>start+Math.round(i*(count-1)/(poses.length-1));
    for(let i=0;i<count;i++){
      const sample=i*(poses.length-1)/(count-1),j=Math.floor(sample);
      frames.push({...poses[Math.round(sample)],key:true});
      if(i && i<count-1 && sample!==j){
        const p=tweenPose(poses[j],poses[j+1],sample-j,actor.look);
        Object.assign(frames.at(-1),p,{key:true});
      }
    }
    if(first!==null)for(const key of grips.slice(1)){
      if(key.frame>=first && key.frame<first+poses.length){
        const frame=map(key.frame-first);
        frames[frame]={...source[key.frame],key:true};
        cup.keys.push({...key,frame});
      }
    }
    position=frames.at(-1);
    const pan=frameSubject(position,actor.look,zoom,false,scene);
    if(scene.shots.at(-1)?.zoom!==zoom)scene.shots.push({start,name,zoom,panX:pan.x,panY:pan.y});
    putFaceCue(actor,start,{expression:expressionPreset(expression),look:{...neutralFace,x:guestSide}});
    beats.push({name,start,end:frames.length-1});
  }
  function interact(target){
    if(stage>=target && target!==4)throw Error('Already '+['','at the chair','seated','holding the cup'][target]+'.');
    if(stage===4 && target===4)stage=3;
    while(stage<target){
      const [label,first,last,zoom]=[
        ['Walk in',0,18,1],['Sit down',19,30,1.2],
        ['Pick up coffee',31,44,1.65],['Take a sip',45,70,1.8]
      ][stage++];
      add(label,source.slice(first,last+1),'Neutral',zoom,first);
    }
  }
  const commands=text.trim().toLowerCase().replace(/\bfalls?(?: down)? and (?:recovers?|gets? up)\b/g,'fall')
    .split(/[,.;\n]|\b(?:and then|and|then)\b/).map(s=>s.trim()).filter(Boolean);
  if(!commands.length || commands.length>30)throw Error('Enter 1–30 actions.');
  for(let step of commands){
    if(step.startsWith(lead.toLowerCase()+' '))step=step.slice(lead.length+1);
    step=step.replace(/^(?:(?:a|the) (?:man|woman|person|actor)|he|she|they) /,'').replace(/ in (?:a |the )?park$/,'');
    const speech=/^dialoguecue(\d+)$/.exec(step);
    if(speech&&script.lines[+speech[1]]){
      const line=script.lines[+speech[1]],speaker=line.friend?guest:actor;
      if(!speaker)throw Error('Add “notice a friend” or “call the waiter” before the second speaker.');
      const start=frames.length;
      const count=Math.round(fps*Math.max(1.4,line.text.length/13));
      add(speaker.name+' · '+line.text,Array(count).fill(position),'Neutral',guest?1:1.22);
      const end=frames.length-1;
      scene.captions.push({start,end,speaker:speaker.id,text:line.text,bubble:true,size:24});
      const track=speaker.frames;
      while(track.length<=end)track.push({...track.at(-1),key:true});
      for(let i=start;i<=end;i++){
        const t=(i-start)/(end-start);
        const letter=line.text[Math.floor(t*line.text.length)]||' ';
        track[i]={...track[i],mouthDriven:true,mouth:/[\s,.?!]/.test(letter)?0:.15+.54*Math.sin((i-start)*.86)**2};
      }
      if(speaker===actor)position=track[end];
    }
    else if(cafe && /^(?:walks? (?:in|into|to)|enters?)(?: (?:a |the )?(?:coffee shop|caf[eé]|chair|restaurant))?$/.test(step))interact(1);
    else if(/^finds? (?:an? |the )?(?:empty )?table$/.test(step)){
      if(stage===0)interact(1);
      add('Find a table',Array.from({length:fps},(_,i)=>({...position,headA:position.headA+12*Math.sin(i*Math.PI/(fps-1))})),'Thinking',1.18);
    }
    else if(/^sits?(?: down)?$/.test(step))interact(2);
    else if(/^picks? up (?:his |her |their |the |a )?(?:coffee|cup|coffee cup)$/.test(step))interact(3);
    else if(/^(?:takes? a sip|sips?(?: (?:the )?coffee)?)$/.test(step))interact(4);
    else if(/^orders? (?:a |some )?coffee$/.test(step)){
      if(!guest)throw Error('Call the waiter before ordering coffee.');
      const start=frames.length;
      add('Order coffee',Array.from({length:fps*2},(_,i)=>({...position,mouth:i<fps*1.5?.5-.46*Math.cos(i*1.8):0,mouthDriven:true})),'Happy',1.2);
      scene.captions.push({start,end:frames.length-1,text:'Coffee, please.',speaker:actor.id,size:24,bubble:true});
      const idle=guest.frames.at(-1);
      while(guest.frames.length<frames.length){
        const t=(guest.frames.length-start)/(frames.length-1-start);
        guest.frames.push({...idle,headA:idle.headA+16*Math.sin(Math.PI*t)**2,key:true});
      }
      if(stage<3)cup.keys[0].frame=frames.length-1;
    }
    else if(/^(?:starts? reading|reads?) (?:a |the )?newspaper$/.test(step)){
      if(stage<2)interact(2);
      if(scene.props.some(p=>p.kind==='newspaper'))throw Error('Already reading the newspaper.');
      const start=frames.length,base=position;
      const target={x:base.hipX+29,y:base.hipY-102};
      const arm=matchedArm(base,actor.look,'left',target);
      if(!arm)throw Error('Cannot reach the newspaper.');
      add('Read newspaper',Array.from({length:fps*3},(_,i)=>{
        const t=easeInOut(Math.min(1,i/fps));
        return {...base,uaL:blendNumber(base.uaL,arm.uaL,t),faL:blendNumber(base.faL,arm.faL,t),
          headA:base.headA+14*t+3*Math.sin(i*.48)*t};
      }),'Thinking',1.55);
      scene.props.push({kind:'newspaper',id:crypto.randomUUID(),name:'Newspaper',
        keys:[{...stageKey(start,0,0),actor:actor.id,hand:'left',gripX:-51,gripY:31,lockAngle:true}]});
    }
    else if(/^(?:notices?|sees?) (?:his |her |their |a )?friend$/.test(step)||/^calls? (?:a |the )?waiter$/.test(step)){
      if(guest)throw Error('Your friend is already here.');
      const waiter=step.includes('waiter');
      if(waiter){
        if(stage<2)interact(2);
        const wave=waveMotion(),rest=position;
        add('Call waiter',wave.map((p,i)=>{
          const t=easeInOut(Math.min(1,i/5,(wave.length-i-1)/5));
          return {...rest,uaL:blendNumber(rest.uaL,p.uaL,t),faL:blendNumber(rest.faL,p.faL,t)};
        }),'Happy',1.28);
      }
      const start=frames.length,side=position.hipX>285?-1:1;
      guestSide=side;
      guest=makeCastActor(interviewCast[0],side>0?555:-15,603);
      guest.name=friend;guest.visibility=start?[{frame:0,visible:false},{frame:start,visible:true}]:[];
      const rest={...standingPose(),hipX:guest.frames[0].hipX,hipY:603};
      const walk=walkingPoses(rest,guest.look,side>0?427:110,603,fps);
      guest.frames=Array.from({length:start},()=>({...rest}));
      const duration=Math.max(2,Math.round(walk.length/pace));
      for(let i=0;i<duration;i++){
        guest.frames.push({...rest,...walk[Math.round(i*(walk.length-1)/(duration-1))],key:true});
      }
      putFaceCue(guest,start,{expression:expressionPreset('Happy'),look:{...neutralFace,x:-side}});
      scene.figures.push(guest);
      add(waiter?'Waiter arrives':'Notice '+friend,Array(walk.length).fill(position),waiter?'Happy':'Surprised');
    }else if(/^waves?$/.test(step)){
      const wave=waveMotion();
      add('Wave',wave.map((p,i)=>{
        const w=easeInOut(Math.min(1,i/5,(wave.length-1-i)/5));
        return {...position,uaL:blendNumber(position.uaL,p.uaL,w),faL:blendNumber(position.faL,p.faL,w),wristL:w*15*Math.sin(i*.8)};
      }),'Happy',guest?1:1.25);
    }else if(/^(?:smiles?|nods?|waits?|pauses?|laughs?)$/.test(step)){
      const nod=step.startsWith('nod');
      add(step,Array.from({length:fps},(_,i)=>({...position,headA:position.headA+(nod?16*Math.sin(Math.PI*i/(fps-1))**2:0)})),
        step.startsWith('smile')?'Happy':step.startsWith('laugh')?'Laughing':'Neutral',guest?1:1.45);
    }else{
      const move=step.match(/^(run|walk|jump|fall)s?(?: (left|right))?$/);
      if(!move||cafe)throw Error('Unsupported step “'+step+'”. Try the examples. Use athletic moves in the park.');
      const [,kind,dir]=move;
      const x=position.hipX+(kind==='fall'||(kind==='jump'&&!dir)?0:dir==='left'?-144:144);
      if(x<60||x>480)throw Error('That move leaves the stage. Try the other direction.');
      const poses=kind==='walk'?walkingPoses({...position,dynamicWalk:true},actor.look,x,position.hipY,fps).map(p=>({...position,...p})):
        athleticMotion(kind,position,actor.look,x,fps);
      add(step,poses,kind==='fall'?'Surprised':'Neutral');
    }
  }
  return {scene:upgrade(scene),beats};
}

(()=>{
  const dialog=$('directorDialog'),seek=$('storyFrame'),canvas=$('storyCanvas');
  let plan,timer,lastAppend;
  const mode=$('filmMode'),jump=$('storyScene');
  function setMode(on){
    mode.checked=on;$('filmOptions').hidden=!on;
    if(on&&$('friendName').value.trim().toLowerCase()==='waiter')$('friendName').value='Mina';
    $('draftStory').textContent=on?'Preview film':'Preview scene';
    $('story').maxLength=on?3600:900;
    $('localDraft').maxLength=on?5400:1800;
    $('cancelStory').textContent=lastAppend?'Close':'Cancel';
    reset();
  }
  mode.oninput=()=>setMode(mode.checked);
  $('spillExample').onclick=()=>{
    setMode(true);
    $('friendName').value='Mina';$('thirdName').value='Waiter';
    $('story').value='Two friends arrive at a restaurant. One orders coffee while the other checks his phone.\nFriend: Is that our order?\nThe waiter accidentally spills the coffee.\nWaiter: Oops!\nEveryone starts laughing.';
  };
  $('scriptExample').addEventListener('click',()=>setMode(false));
  function pause(){clearInterval(timer);timer=null;$('storyPlay').textContent='Play preview';}
  function reset(){
    pause();plan=null;$('storyReview').hidden=true;$('storyStatus').textContent='';
    $('storyList').replaceChildren();
  }
  function show(frame){
    seek.value=frame+1;$('storyTime').textContent=seek.value+' / '+seek.max;
    const part=plan.parts?.findLast(p=>p.offset<=frame);
    const scene=part?.scene||plan.scene,[width,height]=PRESETS[scene.stage];
    const source={scene,width,height,layers:{bg:true,fig:true,fg:true},background:null};
    drawScene(canvas.getContext('2d'),canvas.width,canvas.height,frame-(part?.offset||0),{source,noOnion:true});
    if(part){
      jump.value=part.offset;
      const index=plan.beats.findIndex(b=>b.start<=frame&&b.end>=frame);
      const buttons=$('storyList').querySelectorAll('button');
      buttons.forEach((b,i)=>b.setAttribute('aria-current',String(i===index)));
    }
  }
  $('sceneDirector').onclick=()=>{
    if(recordingWebm)return;
    if(playing)stop();reset();dialog.showModal();
  };
  for(const id of ['story','leadName','friendName','storyPace'])$(id).oninput=reset;
  $('restaurantExample').onclick=()=>{
    setMode(false);
    $('story').value='A man enters a restaurant, finds an empty table, sits down, calls the waiter, orders coffee and starts reading a newspaper.';
    $('friendName').value='Waiter';
  };
  dialog.onclose=reset;
  $('cancelStory').onclick=()=>dialog.close();
  function preview(text){
    reset();
    try{
      const names=['leadName','friendName','thirdName'].map(id=>$(id).value.trim()),pace=+$('storyPace').value;
      plan=mode.checked?directFilm(text,names,pace):directStory(text,names[0],names[1],pace);
      $('singleStory').hidden=mode.checked;$('filmActions').hidden=!mode.checked;
      $('appendStory').disabled=false;
      canvas.width=mode.checked?540:270;canvas.height=mode.checked?540:480;
      if(plan.parts){
        jump.replaceChildren(...plan.parts.map(p=>new Option(p.scene.name,p.offset)));
        $('storyStatus').textContent=plan.parts.length+' scenes · '+plan.beats.length+' shots · '+(plan.count/plan.scene.fps).toFixed(1)+' s';
      }
      for(const beat of plan.beats){
        const li=document.createElement('li');
        const label=beat.name+' · '+(beat.start+1)+'–'+(beat.end+1);
        if(plan.parts){
          const button=document.createElement('button');button.textContent=label;
          button.onclick=()=>{pause();show(beat.start);};li.append(button);
        }else li.textContent=label;
        $('storyList').append(li);
      }
      seek.max=plan.count??sceneLength(plan.scene,0,0);show(0);
      $('storyReview').hidden=false;
    }catch(e){reset();$('storyStatus').textContent=e.message;}
  };
  $('draftStory').onclick=()=>preview($('story').value);
  installLocalPlanner(dialog,reset,preview);
  jump.onchange=()=>{pause();show(+jump.value);};
  $('downloadStory').onclick=()=>{
    if(!plan?.parts)return;
    const scenes=plan.parts.map(({scene})=>({name:scene.name,transition:'cut',scene}));
    downloadBlob(new Blob([JSON.stringify({format:filmFormat,version:1,scenes})],{type:'application/json'}),'director-film.json');
  };
  async function editFilm(undo){
    if(sequenceBusy||sequenceRun){$('storyStatus').textContent='Wait for the sequence to finish.';return;}
    if(undo?!lastAppend:!plan?.parts)return;
    pause();sequenceBusy=true;refreshSequenceButtons();
    const draft=plan;
    try{
      if(undo&&lastAppend.ids.includes(filmEdit?.id))throw Error('A generated scene is open for editing. Remove scenes in Sequence instead.');
      const entries=undo?null:draft.parts.map(({scene,count})=>({id:crypto.randomUUID(),
        name:scene.name,transition:'cut',scene,seconds:count/scene.fps}));
      const {state,selected}=await readSequence(undo?'undoStory':'appendStory','','',undo?lastAppend:{entries});
      sequenceState=state;sequenceMovie=null;showSequence(selected);
      lastAppend=undo?null:{ids:entries.map(e=>e.id),revision:state.revision};
      $('undoStoryAppend').hidden=!lastAppend;
      $('cancelStory').textContent=lastAppend?'Close':'Cancel';
      if(plan===draft)$('appendStory').disabled=!undo;
      const message=undo?'Removed the last appended film.':'Added '+entries.length+' scenes at the end of Sequence.';
      $('storyStatus').textContent=message;setStatus(message);
    }catch(e){$('storyStatus').textContent=e.message;}
    finally{sequenceBusy=false;refreshSequenceButtons();}
  }
  $('appendStory').onclick=()=>editFilm(false);
  $('undoStoryAppend').onclick=()=>editFilm(true);
  seek.oninput=()=>{pause();show(+seek.value-1);};
  $('storyPlay').onclick=()=>{
    if(timer)return pause();
    if(seek.value===seek.max)show(0);
    $('storyPlay').textContent='Pause';
    timer=setInterval(()=>seek.value===seek.max?pause():show(+seek.value),1000/plan.scene.fps);
  };
  $('createStory').onclick=async()=>{
    if(!plan)return;
    pause();const draft=plan;$('createStory').disabled=true;
    try{
      const ready=await prepareProject(draft.scene);
      if(plan!==draft||!dialog.open)return;
      rememberUndo(true);await openProject(draft.scene,ready);
      markUnsaved();dialog.close();
    }catch(e){$('storyStatus').textContent=e.message;}
    finally{$('createStory').disabled=false;}
  };
})();
