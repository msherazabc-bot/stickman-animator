'use strict';

const movementGroups={
  Everyday:['Walk','Sit and rise','Eat','Drink'],
  Emotions:['Laugh','Cry','Cheer','Frustration'],
  Sports:['Run','Jump','Football kick','Swim','Dance'],
  Interactions:['Greet','Handshake','High-five','Hug','Pass prop'],
  Comedy:['Slip','Double take','Funny walk'],
  Work:['Type','Present','Answer phone']
};
const pairActions=new Map([['Handshake','shake'],['High-five','five'],['Hug','hug'],['Pass prop','pass']]);

function gesturePose(name,t,base,look){
  const wave=Math.sin(t*Math.PI*6),pulse=Math.sin(t*Math.PI)**2;
  const p={...base},lean=10*wave;
  const raise=(left,right)=>Object.assign(p,{uaL:-left,faL:-left-33,uaR:right,faR:right+33});
  switch(name){
    case 'Sit and rise':
      p.hipY+=90*pulse;p.hipX-=35*pulse;p.torsoA-=15*pulse;
      p.thL=p.thR=80*pulse;p.shL=p.shR=-12*pulse;raise(23,23);break;
    case 'Eat':case 'Drink':case 'Answer phone':{
      const j=computeJoints(p,look),phone=name==='Answer phone',sip=name==='Drink';
      const target={x:j.headC.x+(phone?35:12),y:j.headC.y+(phone?0:17)};
      Object.assign(p,matchedArm(p,look,'right',target)||{uaR:55,faR:183});
      p.headA+=(phone?9:sip?-10:6)+lean*.35;p.wristR=sip?25:0;break;
    }
    case 'Laugh':p.torsoA+=14+lean*.4;p.headA+=12+lean;p.uaL=-22;p.faL=105;p.uaR=20;p.faR=-107;break;
    case 'Cry':p.torsoA-=11;p.headA-=16+lean*.3;p.uaL=-55;p.uaR=55;p.faL=-189+lean;p.faR=189-lean;break;
    case 'Cheer':raise(125+lean,125-lean);p.headA+=12;break;
    case 'Frustration':raise(45+lean,45-lean);p.faL=-165;p.faR=165;p.headA+=lean*1.7;break;
    case 'Football kick':p.thR=72*pulse;p.shR=98*pulse-34;p.torsoA+=16*pulse;p.uaL=-45;p.uaR=42;break;
    case 'Swim':p.torsoA=103;p.headA=49;p.uaL=360*t;p.uaR=180+360*t;p.faL=p.uaL+28;p.faR=p.uaR+28;
      p.thL=-80+lean;p.shL=-102+lean;p.thR=-80-lean;p.shR=-102-lean;break;
    case 'Dance':raise(66+lean*3,66-lean*3);p.hipX+=wave*22;p.torsoA+=lean;p.twist=wave;break;
    case 'Greet':Object.assign(p,{uaR:58,faR:167+lean*2,wristR:lean});break;
    case 'Double take':p.headA=25*Math.sin(t*4*Math.PI);p.torsoA+=14*pulse;break;
    case 'Type':p.torsoA-=12;p.headA-=9;p.uaL=8;p.faL=79+lean;p.uaR=20;p.faR=89-lean;break;
    case 'Present':p.uaR=65;p.faR=102+lean;p.uaL=-16;p.faL=80;p.headA=lean*.6;break;
  }
  return p;
}

function motionPlan(scene,index,start,entry,options){
  const {name,action}=entry,{strength,direction,mirror,speed,blend}=options;
  const actor=scene.figures[index],base=trackBase(actor,start);
  if(!actorOnStage(actor,start)||actor.look?.species==='lion')throw Error('Choose a visible human actor.');
  if(entry.pair){
    const partner=scene.figures[+$('labPartner').value];
    const prop=entry.pair==='pass'?scene.props?.[propIndex]:null;
    const apply=planInteraction({...scene,fps:Math.max(1,Math.round(scene.fps/speed))},actor,partner,start,entry.pair,prop);
    return apply().end;
  }
  const fps=scene.fps;
  const walking=!action&&['Walk','Funny walk','Run'].includes(name);
  const target=base.hipX+direction*rigFor(actor.look).thigh*1.25*strength;
  let raw;
  if(action)raw=action.frames;
  else if(name==='Walk'||name==='Funny walk'){
    raw=walkingPoses({...base,dynamicWalk:true},actor.look,target,base.hipY,fps).map((p,i)=>({
      ...base,...p,...(name==='Funny walk'?{headA:22*Math.sin(i*.65),uaR:75*Math.sin(i*.65)}:{})}));
  }else if(['Run','Jump','Slip'].includes(name)){
    raw=athleticMotion(name==='Slip'?'fall':name.toLowerCase(),base,actor.look,walking?target:base.hipX,fps);
  }else{
    const length=Math.max(12,Math.round(fps*2));
    raw=Array.from({length},(_,i)=>gesturePose(name,i/(length-1),base,actor.look));
  }
  const n=Math.max(3,Math.round(raw.length/speed)),end=start+n-1;
  if(!raw.length||end>=86400||n>4320)throw Error('Choose a shorter motion.');
  if(conflicts(actor.clips||[],null,start,end))throw Error('Choose an empty part of this actor’s action track.');
  const frames=[];
  for(let i=0;i<n;i++){
    const rest=trackBase(actor,start+i);
    if(!actorOnStage(actor,start+i)||rest.onBicycle||rest.climbing||rest.seatedOn||shotAt(start+i,scene)?.cutaway)
      throw Error('Choose an interval with a standing actor on stage.');
    const u=i*(raw.length-1)/(n-1),lo=Math.floor(u);
    const sample=u===lo?raw[lo]:tweenPose(raw[lo],raw[lo+1],u-lo,actor.look);
    const amount=blend?easeInOut(Math.min(1,i/Math.min(4,(n-1)/2),(n-1-i)/Math.min(4,(n-1)/2))):1;
    const p={...sample};
    const origin=base;
    for(const field of motionFields){
      const key=mirror?field.replace(/[LR]$/,s=>s==='L'?'R':'L'):field;
      const sign=(mirror&&key!==field?-1:1)*(walking?1:direction);
      const angle=(sample[key]-(field==='torsoA'?180:0))*sign+(field==='torsoA'?180:0);
      const delta=((angle-origin[field])%360+540)%360-180;
      const goal=origin[field]+delta*(walking?1:strength);
      p[field]=rest[field]+(((goal-rest[field])%360+540)%360-180)*amount;
      if(!Number.isFinite(p[field]))throw Error('This saved action has an invalid pose.');
    }
    const x=base.hipX+(sample.hipX-raw[0].hipX)*(walking?1:direction*strength);
    const y=base.hipY+(sample.hipY-raw[0].hipY)*(walking?1:strength);
    p.hipX=walking?x:blendNumber(rest.hipX,x,amount);
    p.hipY=walking?y:blendNumber(rest.hipY,y,amount);
    for(const side of ['L','R']){
      const other=mirror?(side==='L'?'R':'L'):side;
      for(const part of ['roll','wrist']){
        const angle=sample[part+other];
        if(Number.isFinite(angle))p[part+side]=blendNumber(rest[part+side]||0,angle*(mirror?-1:1)*(walking?1:direction),amount);
      }
    }
    frames.push(p);
  }
  const block={name,frames,start,end,dynamics:true,carryWalk:walking};
  if(entry.group==='Emotions')block.mood={Laugh:'Laughing',Cry:'Sad',Cheer:'Happy',Frustration:'Angry'}[name];
  (actor.clips??=[]).push(block);
  return end;
}

(()=>{
  const dialog=$('labDialog'),canvas=$('labCanvas'),seek=$('labSeek'),picker=$('motionPick');
  const category=$('motionCategory'),mode=$('simMode');
  let physics,entries,plan,clock;
  const controls=['motionStrength','motionDirection','motionReflect','motionBlend'];
  const help=[
    'Loose stage objects bounce off each other, the sides and the floor. Horizontal speed launches the selected prop. Held and supported props stay fixed.',
    'This replaces body poses from the playhead. Horizontal speed sets the initial push. Use a clear space.',
    'Correct near-floor foot drift and shift weight over the supporting feet. Use a short standing or landing interval.',
    'Add spring motion to long hair and fabric on a layered actor. Include movement and some settling frames.'
  ];
  function pause(){clearInterval(clock);clock=null;$('labPlay').textContent='Play preview';}
  function reset(){
    pause();plan=null;$('labApply').disabled=true;$('labReview').hidden=true;$('labStatus').textContent='';
  }
  function choices(){
    const item=entries[+picker.value],pair=picker.selectedIndex>=0&&!!item?.pair;
    $('labPartner').parentElement.hidden=!pair;
    for(const id of controls)$(id).parentElement.hidden=pair;
    $('labPreview').disabled=!physics&&picker.selectedIndex<0;
    if(pair&&!$('labPartner').length)$('labStatus').textContent='Add a second visible actor first.';
    else if(item?.pair==='pass')$('labStatus').textContent='Select the held object in Props before opening the library.';
  }
  function filter(){
    const query=$('motionSearch').value.toLowerCase().trim();
    const opts=[];
    entries.forEach((item,i)=>{
      if(category.value!=='All'&&category.value!==item.group)return;
      if((item.name+' '+item.group).toLowerCase().includes(query))opts.push(new Option(item.name+' · '+item.group,i));
    });
    picker.replaceChildren(...opts);picker.selectedIndex=opts.length?0:-1;choices();
    if(!opts.length)$('labStatus').textContent='No matching movements.';
  }
  function configure(){
    $('simHelp').textContent=help[mode.selectedIndex];
    for(const id of ['simGravity','simSpeed','simBounce','simFriction']){
      $(id).parentElement.hidden=mode.selectedIndex>1;
      if(mode.selectedIndex>1)$(id).value=$(id).defaultValue;
    }
    $('simFloor').parentElement.hidden=mode.selectedIndex===3;
    const j=computeJoints(curPose(),curFig().look);
    $('simFloor').max=stageH;
    $('simFloor').value=mode.selectedIndex===0?Math.round(stageH*.9):Math.max(1,Math.min(stageH,Math.round(Math.max(j.ftL.y,j.ftR.y)+11)));
  }
  function open(isPhysics){
    if(recordingWebm)return;
    if(playing)stop();reset();physics=isPhysics;
    $('labOwner').textContent=curFig().name+' · From frame '+(frameIndex+1);
    $('labTitle').textContent=physics?'Physics':'Motion library';
    $('motionOptions').hidden=physics;$('physicsOptions').hidden=!physics;
    $('labPreview').disabled=false;
    if(physics)configure();
    else{
      entries=Object.entries(movementGroups).flatMap(([group,names])=>names.map(name=>({group,name,pair:pairActions.get(name)})));
      for(const option of $('actions').options){
        const action=actionOptions.get(option);
        if(action&&!builtins.includes(action))entries.push({name:action.name,action,group:'Saved'});
      }
      category.replaceChildren(...['All',...new Set(entries.map(x=>x.group))].map(x=>new Option(x,x)));
      $('labPartner').replaceChildren(...project.figures.flatMap((a,i)=>i!==figIndex&&actorOnStage(a,frameIndex)?[new Option(a.name,i)]:[]));
      $('motionSearch').value='';filter();
    }
    canvas.width=stageW;canvas.height=stageH;dialog.showModal();
  }
  $('motionBrowser').onclick=()=>open(false);$('physicsLab').onclick=()=>open(true);
  $('motionOptions').oninput=e=>{
    reset();
    if(e.target===category||e.target===$('motionSearch'))filter();else choices();
  };
  $('physicsOptions').oninput=e=>{reset();if(e.target===mode)configure();};
  function paint(frame){
    const source={scene:plan.scene,width:stageW,height:stageH,background:bgImgEl,layers};
    drawScene(canvas.getContext('2d'),stageW,stageH,frame,{source,noOnion:true});
    seek.value=frame;$('labTime').textContent='Frame '+(frame+1);
  }
  function number(id){
    if(!$(id).value||!$(id).checkValidity())throw Error('Check '+$(id).parentElement.textContent.trim()+'.');
    return +$(id).value;
  }
  $('labPreview').onclick=()=>{
    reset();
    try{
      const scene={...project,figures:project.figures.map(a=>({...a,frames:a.frames.slice(),clips:a.clips?.slice(),face:structuredClone(a.face)})),
        props:(project.props||[]).map(p=>({...p,keys:p.keys.slice()}))};
      const start=frameIndex;
      const end=physics?physicsPlan(scene,figIndex,start,mode.value,{count:number('simFrames'),floor:number('simFloor'),
        gravity:number('simGravity'),speed:number('simSpeed'),bounce:number('simBounce')/100,friction:number('simFriction')/100}):
        motionPlan(scene,figIndex,start,entries[picker.value],{strength:number('motionStrength')/100,direction:$('motionDirection').value==='Left'?-1:1,
          speed:+$('motionSpeed').value,mirror:$('motionReflect').checked,blend:$('motionBlend').checked});
      plan={scene,start,end};
      seek.min=start;seek.max=end;paint(start);
      $('labReview').hidden=false;$('labApply').disabled=false;$('labStatus').textContent='Frames '+(start+1)+'–'+(end+1);
    }catch(e){reset();$('labStatus').textContent=e.message;}
  };
  seek.oninput=()=>{pause();paint(+seek.value);};
  $('labPlay').onclick=()=>{
    if(clock)return pause();
    if(+seek.value>=plan.end)paint(plan.start);
    $('labPlay').textContent='Pause';
    clock=setInterval(()=>+seek.value>=plan.end?pause():paint(+seek.value+1),1000/project.fps);
  };
  $('labCancel').onclick=()=>dialog.close();dialog.onclose=reset;
  $('labApply').onclick=()=>{
    if(!plan)return;
    pause();pushUndo(true);
    const {scene,start,end}=plan;
    scene.figures.forEach((a,i)=>{
      const actor=project.figures[i];
      if(a.frames.length!==actor.frames.length||a.frames.some((p,k)=>p!==actor.frames[k]))actor.frames=a.frames;
      if(a.clips?.length>(actor.clips?.length||0))actor.clips=a.clips;
      if(a.face&&JSON.stringify(a.face)!==JSON.stringify(actor.face))actor.face=a.face;
    });
    scene.props.forEach((p,i)=>{project.props[i].keys=p.keys;});
    selectedBlock=null;dialog.close();gotoFrame(start);setStatus('Applied frames '+(start+1)+'–'+(end+1));
  };
})();
