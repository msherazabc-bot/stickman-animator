'use strict';

// Parse against the open scene and build overlays on private copies of the
// clip lists. The editor receives the reviewed blocks only on Apply.
function planTextMotion(text,scene,selected,start) {
  const figures=scene.figures.map(f=>({...f,clips:[...(f.clips||[])]}));
  const steps=[], fps=scene.fps;
  const numbers=['zero','one','two','three','four','five','six','seven','eight','nine','ten'];
  const normal=s=>(s||'').trim().toLowerCase().replace(/\s+/g,' ');
  const commands=normal(text.replace(/\r?\n/g,';')).replace(/\bfalls?(?: down)? and (?:recovers?|gets? up)\b/g,'fall').split(/\s*(?:[,;]+|\.(?!\d)|\b(?:and then|then|and)\b)\s*/).filter(Boolean);
  if (!commands.length) throw Error('Enter a movement first.');
  let index=selected, cursor=start;
  function unique(items,label) {
    if (!items.length) throw Error('Unknown '+label+'.');
    if (items.length>1) throw Error('More than one match for '+label+'. Use a unique name.');
    return items[0];
  }
  function destination(target,actor,base) {
    if (target==='left' || target==='right') {
      const distance=rigFor(actor.look).thigh*1.25;
      return base.hipX+(target==='left'?-distance:distance);
    }
    if (target==='centre' || target==='center') return PRESETS[scene.stage][0]/2;
    const matches=(scene.props||[]).filter(p=>normal(p.name)===target);
    const props=matches.length?matches:(scene.props||[]).filter(p=>p.kind===target);
    const others=figures.filter(f=>f!==actor && normal(f.name)===target);
    const item=unique([...props,...others],'destination “'+target+'”');
    let x;
    if (others.includes(item)) {
      if (!actorOnStage(item,cursor)) throw Error(item.name+' is off stage.');
      x=poseAt(item,cursor).hipX;
    } else {
      const key=attachmentAt(item,cursor);
      if (key?.hand!=='stage') throw Error('Choose a prop standing on the stage.');
      x=propTransform(key,cursor,scene).x;
    }
    const gap=others.includes(item)?120:60;
    return x+Math.sign(base.hipX-x)*Math.min(gap,Math.abs(base.hipX-x)/2);
  }
  for (const [number,command] of commands.entries()) {
    try {
      let phrase=command.replace(/^please /,'');
      const named=figures.filter(f=>phrase.startsWith(normal(f.name)+' ') || phrase.startsWith(normal(f.name)+':'));
      if (named.length) {
        const longest=Math.max(...named.map(f=>normal(f.name).length));
        index=figures.indexOf(unique(named.filter(f=>normal(f.name).length===longest),'actor'));
        phrase=phrase.slice(longest).replace(/^:?\s*/,'');
      }
      const actor=figures[index];
      if (actor.look?.species==='lion') throw Error('Select a human actor.');
      let duration;
      phrase=phrase.replace(/ for a (second|frame)$/,' for one $1');
      const timing=phrase.match(/ for ([\w.]+?)\s*(seconds?|secs?|s|frames?)$/);
      if (timing) {
        const value=/^\d+(?:\.\d+)?$/.test(timing[1])?Number(timing[1]):numbers.indexOf(timing[1]);
        duration=timing[2].startsWith('frame')?value:Math.round(value*fps);
        if (!Number.isInteger(duration) || duration<1 || duration>720) throw Error('Use a duration of 1–720 frames.');
        phrase=phrase.slice(0,timing.index);
      }
      const base=trackBase(actor,cursor);
      let name,frames,scope,carryWalk=false;
      const walk=phrase.match(/^walks? (?:to (?:the )?)?(.+)$/);
      const move=phrase.match(/^(run|jump|fall)s?(?: (?:to (?:the )?)?(.+))?$/);
      if (move) {
        const [,kind,target]=move;
        if(kind==='fall' && target && target!=='down')throw Error('Try fall and recover.');
        const goal=kind==='fall'?null:target||(kind==='run'?'right':null);
        const x=goal?destination(goal,actor,base):base.hipX;
        if(!Number.isFinite(x)||Math.abs(x-base.hipX)>PRESETS[scene.stage][0]*4||duration<3)
          throw Error('Use a nearby destination and at least three frames.');
        frames=athleticMotion(kind,base,actor.look,x,fps);
        name=kind==='fall'?'Fall and recover':kind[0].toUpperCase()+kind.slice(1)+(goal?' '+goal:'');
        carryWalk=true;
      } else if (walk) {
        const x=destination(walk[1],actor,base);
        if (!Number.isFinite(x) || Math.abs(x-base.hipX)>PRESETS[scene.stage][0]*4 || Math.abs(x-base.hipX)<1)
          throw Error('Choose a different nearby destination.');
        if (duration===1) throw Error('Walking needs at least two frames.');
        frames=walkingPoses({...base,dynamicWalk:true},actor.look,x,base.hipY,fps).map(p=>({...base,...p}));
        name='Walk '+walk[1];
        carryWalk=true;
      } else if (/^(waits?|pauses?)$/.test(phrase)) {
        name='Wait';
        const prior=steps.at(-1);
        const hold=prior?.index===index?actionPoseAt(actor,cursor-1):base;
        frames=[{...hold}];
        duration??=Math.round(fps);
      } else if (/^nods?$/.test(phrase)) {
        name='Nod';
        const count=Math.max(3,Math.round(fps));
        frames=Array.from({length:count},(_,i)=>({...base,
          headA:base.headA+18*Math.sin(Math.PI*i/(count-1))**2}));
      } else {
        const actionName=phrase.replace(/^(?:performs?|does|do) /,'').replace(/^(wave|point|walk)s$/,'$1');
        const options=[...$('actions').options].map(o=>actionOptions.get(o));
        const action=unique(options.filter(a=>normal(a.name)===actionName),'actor or action “'+actionName+'”');
        name=action.name;
        frames=action.frames.map(p=>({...p}));
        if (builtins.includes(action) && name==='Wave') scope='left';
        if (builtins.includes(action) && name==='Point') {scope='right';duration??=Math.round(fps);}
      }
      const end=cursor+(duration??frames.length)-1;
      if (!frames.length || end>=86400 || frames.some(p=>!['hipX','hipY',...motionFields].every(k=>Number.isFinite(p[k]))))
        throw Error('Choose a valid action within the timeline.');
      if (conflicts(actor.clips,null,cursor,end)) throw Error(actor.name+' already has an action in frames '+(cursor+1)+'–'+(end+1)+'. Choose a gap.');
      for (let i=cursor;i<=end;i++) {
        const pose=held(actor.frames,i);
        if (!actorOnStage(actor,i) || shotAt(i,scene)?.cutaway || pose.onBicycle || pose.climbing || (carryWalk && pose.seatedOn))
          throw Error(actor.name+' cannot perform this move at frame '+(i+1)+'.');
      }
      const clip={name,start:cursor,end,frames};
      if(move || walk)clip.dynamics=true;
      if (scope) clip.scope=scope;
      if (carryWalk) clip.carryWalk=true;
      actor.clips.push(clip);
      steps.push({index,clip});
      cursor=end+1;
    } catch(error) {
      throw Error('Step '+(number+1)+' · '+error.message);
    }
  }
  return {scene:{...scene,figures},steps,start,end:cursor-1};
}

(() => {
  const dialog=$('motionDialog'), input=$('motionText'), seek=$('motionSeek'), surface=$('motionCanvas');
  let plan,animation;
  function pause() {
    cancelAnimationFrame(animation);
    animation=null;
    $('playMotion').textContent='Play preview';
  }
  function reset() {
    pause();
    plan=null;
    $('motionMessage').textContent='';
    $('motionReview').hidden=true;
    $('motionSteps').replaceChildren();
  }
  function draw(position) {
    const source={scene:plan.scene,width:stageW,height:stageH,background:bgImgEl,layers};
    drawScene(surface.getContext('2d'),stageW,stageH,position,{source,noOnion:true});
    seek.value=Math.floor(position)+1;
    $('motionFrame').textContent='Frame '+seek.value;
  }
  $('textMotion').onclick=()=>{
    if (recordingWebm) return;
    if (playing) stop();
    reset();
    $('motionContext').textContent=curFig().name+' · From frame '+(frameIndex+1)+' · '+project.fps+' fps';
    const names=project.figures.filter(f=>f!==curFig()).map(f=>f.name);
    if (names.length) $('motionContext').textContent+=' · Other actors: '+names.join(', ');
    dialog.showModal();
    input.focus();
  };
  input.oninput=reset;
  $('cancelMotion').onclick=()=>dialog.close();
  dialog.onclose=()=>{if (!dialog.open) reset();};
  $('planMotion').onclick=()=>{
    reset();
    try {
      plan=planTextMotion(input.value,project,figIndex,frameIndex);
      for (const {index,clip} of plan.steps) {
        const item=document.createElement('li');
        item.textContent=plan.scene.figures[index].name+' · '+clip.name+' · Frames '+(clip.start+1)+'–'+(clip.end+1);
        $('motionSteps').append(item);
      }
      surface.width=stageW;
      surface.height=stageH;
      seek.min=plan.start+1;
      seek.max=plan.end+1;
      $('motionReview').hidden=false;
      draw(plan.start);
    } catch(error) {
      reset();
      $('motionMessage').textContent=error.message;
    }
  };
  seek.oninput=()=>{pause();draw(seek.valueAsNumber-1);};
  $('playMotion').onclick=()=>{
    if (animation!=null) return pause();
    const begin=performance.now(),offset=seek.valueAsNumber-1-plan.start,rate=motionRate(project);
    $('playMotion').textContent='Pause preview';
    let previous=-1;
    function tick(now) {
      if (!dialog.open || !plan) return pause();
      const sample=Math.max(0,Math.floor((now-begin)*rate/1000));
      if (sample!==previous) {
        previous=sample;
        const relative=(offset+sample*project.fps/rate)%(plan.end-plan.start+1);
        draw(Math.min(plan.end,plan.start+relative));
      }
      animation=requestAnimationFrame(tick);
    }
    animation=requestAnimationFrame(tick);
  };
  $('applyMotion').onclick=()=>{
    if (!plan || !dialog.open) return;
    pause();
    pushUndo(true);
    for (const {index,clip} of plan.steps) (project.figures[index].clips??=[]).push(clip);
    const first=plan.steps[0];
    dialog.close();
    selectBlock(first.clip,project.figures[first.index]);
    setStatus('Applied '+plan.steps.length+' motion blocks');
  };
})();
