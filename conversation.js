'use strict';

// Add editable cues on dialogue boundaries. Never replace a hand-authored
// cue or cut at the same frame, or interrupt a cutaway.
function stageConversation(scene,options){
  const lines=scene.figures.flatMap(actor=>(actor.dialogue||[]).map(line=>({actor,line})))
    .sort((a,b)=>a.line.start-b.line.start);
  if(!lines.length)throw Error('Add dialogue clips to your actors first.');
  const people=scene.figures.filter(a=>a.look?.species!=='lion');
  const shots=[...(scene.shots||[])];
  const events=[];
  for(const [index,{actor,line}] of lines.entries()){
    const at=line.start;
    if(!people.includes(actor)||!actorOnStage(actor,at)||shotAt(at,scene)?.cutaway)continue;
    const visible=people.filter(a=>actorOnStage(a,at));
    const other=[lines[index+1]?.actor,lines[index-1]?.actor,...visible].find(a=>a!==actor&&visible.includes(a));
    for(const person of visible){
      const cue=person.face?.find(c=>c.frame===at),target=person===actor?other:actor,change={};
      if(options.eyes&&target&&!cue?.look){
        const a=computeJoints(poseAt(person,at),person.look).headC;
        const b=computeJoints(poseAt(target,at),target.look).headC;
        change.look={...neutralFace,x:Math.sign(b.x-a.x)*.85,y:Math.max(-1,Math.min(1,(b.y-a.y)/180))};
      }
      if(options.react&&!cue?.expression){
        const text=line.text||line.name||'';
        const mood=person===actor?'Neutral':/\?/.test(text)?'Thinking':
          /\b(sorry|sad|lost|bad)\b/i.test(text)?'Sad':/!/.test(text)?'Surprised':'Happy';
        change.expression=expressionPreset(mood);
        if(person!==actor&&!cue?.nod)change.nod=Math.max(2,Math.min(line.end-at+1,Math.round(scene.fps*.45)));
      }
      if(Object.keys(change).length)events.push({person,at,change});
    }
    if(options.camera){
      const frame=shots.some(s=>s.start===at)?at+1:at;
      if(frame>line.end||shots.some(s=>s.start===frame)||shotAt(frame,scene)?.cutaway||!actorOnStage(actor,frame))continue;
      const base=sceneCameraAt(frame,scene),zoom=1.55;
      const pan=frameSubject(poseAt(actor,frame),actor.look,zoom,false,scene);
      shots.push({start:frame,name:actor.name+' speaks',panX:pan.x-base.camX,panY:pan.y-base.camY,zoom:zoom/base.camZoom});
    }
  }
  if(options.camera&&!shots.some(s=>s.start===0))shots.push({start:0,name:'Opening',panX:0,panY:0,zoom:1});
  return ()=>{
    for(const {person,at,change} of events)putFaceCue(person,at,change);
    if(options.eyes)for(const actor of people){actor.autoBlink=true;actor.eyeDrift=true;}
    if(options.mouth)for(const {line} of lines)line.smoothMouth=true;
    if(options.camera)scene.shots=shots.sort((a,b)=>a.start-b.start);
  };
}

(()=>{
  const dialog=$('dialogueWorkshop'),custom=$('expressionWorkshop'),list=$('customList');
  $('directDialogue').onclick=()=>{
    if(recordingWebm)return;
    if(playing)stop();
    $('talkStatus').textContent='';dialog.showModal();
  };
  $('cancelTalk').onclick=()=>dialog.close();
  $('stageTalk').onclick=()=>{
    try{
      const options={eyes:$('talkEyes').checked,react:$('talkReact').checked,
        camera:$('talkCamera').checked,mouth:$('talkMouth').checked};
      if(!Object.values(options).some(Boolean))throw Error('Choose a direction option.');
      const apply=stageConversation(project,options);
      pushUndo(true);apply();dialog.close();renderAll();setStatus('Conversation directed');
    }catch(e){$('talkStatus').textContent=e.message;}
  };
  function update(){
    list.replaceChildren(...(project.expressionLibrary||[]).map((entry,i)=>new Option(entry.name,i)));
    $('customApply').disabled=$('customDelete').disabled=!list.length;
  }
  $('expressionLibrary').onclick=()=>{
    if(recordingWebm)return;
    if(playing)stop();update();$('customName').value='';custom.showModal();
  };
  $('customSave').onclick=()=>{
    const name=$('customName').value.trim();
    if(!name)return $('customName').focus();
    const expression={...(currentExpression(curFig(),frameIndex)||expressionPreset('Neutral'))};
    pushUndo(true);
    project.expressionLibrary=(project.expressionLibrary||[]).filter(e=>e.name!==name);
    project.expressionLibrary.push({name,expression});update();list.selectedIndex=list.length-1;
    renderAll();
  };
  $('customApply').onclick=()=>{
    const chosen=project.expressionLibrary[list.selectedIndex];custom.close();
    editFace({expression:{...chosen.expression}});
  };
  $('customDelete').onclick=()=>{pushUndo(true);project.expressionLibrary.splice(list.selectedIndex,1);update();renderAll();};
  $('customClose').onclick=()=>custom.close();
})();
