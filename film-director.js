'use strict';

// The offline parser and local model both target the same bounded vocabulary.
// Dialogue stays separate until the final pass so commas and names in lines
// cannot silently turn into commands.
const filmLocations={park:'meadow',restaurant:'cafe',beach:'beach',office:'study',home:'lounge',outside:'front-door'};
const filmRoles=['lead','friend','waiter'];
const filmVerbs=['wave','nod','smile','laugh','cry','cheer','wait','look surprised','look sad','check phone',
  'walk left','walk right','run left','run right','jump','dance','point'];
const filmActions=[...Object.keys(filmLocations).map(x=>'scene '+x),
  'two friends arrive at a restaurant','order coffee','waiter enters','waiter spills coffee',
  'order coffee while friend checks phone','everyone laughs','everyone cheers','everyone waves',
  ...filmRoles.flatMap(role=>filmVerbs.map(verb=>role+' '+verb))];

function splitFilmScript(text,names){
  const roles=names.map(n=>n.trim().toLowerCase());
  if(roles.some((n,i)=>!n||n.includes(':')||filmRoles.some((r,j)=>n===r&&i!==j))||new Set(roles).size!==3)
    throw Error('Use three different names. Lead, Friend and Waiter are reserved for their own roles.');
  const roleFor=name=>{
    const lower=name.trim().toLowerCase();
    return filmRoles.includes(lower)?filmRoles.indexOf(lower):roles.indexOf(lower);
  };
  const lines=[];
  const actions=text.split(/\r?\n/).map(row=>{
    const match=row.match(/^\s*([^:]+):\s*(.*)$/);
    if(!match)return row;
    if(match[1].trim().toLowerCase()==='scene')return 'scene '+match[2];
    const actor=roleFor(match[1]);
    if(actor<0)throw Error('Unknown speaker “'+match[1]+'”. Check the cast names.');
    const text=match[2].trim();
    if(!text||text.length>180)throw Error('Use 1–180 characters per spoken line.');
    lines.push({speaker:filmRoles[actor],text});
    return 'dialoguecue'+(lines.length-1);
  }).join('\n');
  return {actions,lines};
}

function filmInstructions(text,names){
  const script=splitFilmScript(text,names),out=[];
  const parts=script.actions.toLowerCase().split(/[,.;\n]+|\b(?:and then|then|and)\b/).map(s=>s.trim()).filter(Boolean);
  function parse(phrase){
    let actor=0;
    const labels=[...names.map((name,i)=>[name.toLowerCase(),i]),...filmRoles.map((r,i)=>[r,i]),
      ['the waiter',2],['the other',1],['one',0],['everyone',-1],['both friends',-2]].sort((a,b)=>b[0].length-a[0].length);
    const prefix=labels.find(([label])=>phrase.startsWith(label+' '));
    if(prefix){actor=prefix[1];phrase=phrase.slice(prefix[0].length).trim();}
    const line=/^dialoguecue(\d+)$/.exec(phrase);
    if(line&&script.lines[+line[1]]){
      const cue=script.lines[+line[1]];
      return {actor:filmRoles.indexOf(cue.speaker),verb:'speak',text:cue.text};
    }
    let verb=phrase.replace(/^accidentally /,'').replace(/^starts? laughing$/,'laugh')
      .replace(/^(?:checks?|looks? at) (?:(?:his|her|their|a|the) )?phone$/,'check phone')
      .replace(/^orders? (?:a |some )?coffee$/,'order coffee')
      .replace(/^spills? (?:the )?coffee$/,'spill coffee')
      .replace(/^(wave|nod|smile|laugh|cry|cheer|wait|jump|dance|point|walk|run|look)s\b/,'$1')
      .replace(/^cries$/,'cry');
    if(verb==='enters')verb='enter';
    if(!filmVerbs.includes(verb)&&!['enter','spill coffee','order coffee'].includes(verb))
      throw Error('Unknown film action “'+phrase+'”. Try a named gesture, movement or dialogue line.');
    if(['enter','spill coffee'].includes(verb)&&actor!==2)throw Error('Use Waiter for the entrance or spill.');
    if(actor<0&&!['wave','nod','smile','laugh','cheer','wait','look surprised','dance'].includes(verb))
      throw Error('Choose one actor for '+verb+'.');
    return {actor,verb};
  }
  for(const part of parts){
    if(/^(?:two friends|both friends) (?:arrive at|enter) (?:a |the )?restaurant$/.test(part)){
      out.push({location:'outside'},{moves:[{actor:-2,verb:'arrive'}]},{location:'restaurant'});
    }else if(part.startsWith('scene ')){
      const location=part.slice(6).trim();
      if(!Object.hasOwn(filmLocations,location))throw Error('Choose park, restaurant, beach, office, home or outside.');
      out.push({location});
    }else out.push({moves:part.split(/\s+while\s+/).map(parse)});
  }
  if(!out.length||out.length>64)throw Error('Use 1–64 film instructions.');
  return out;
}

function directFilm(text,names,pace){
  const instructions=filmInstructions(text,names),sections=[];
  for(const item of instructions){
    if(item.location){sections.push({location:item.location,groups:[]});continue;}
    if(!sections.length)sections.push({location:instructions.some(i=>i.moves?.some(m=>m.verb.includes('coffee')))?'restaurant':'park',groups:[]});
    sections.at(-1).groups.push(item.moves);
  }
  if(sections.length>10)throw Error('Use up to ten scenes per film.');
  let offset=0;
  const parts=[],beats=[];
  for(const [i,section] of sections.entries()){
    if(!section.groups.length)section.groups.push([{actor:0,verb:'wait'}]);
    const built=stageFilmScene(section,names,pace);
    const {scene}=built,count=sceneLength(scene,0,0);
    scene.name=(i+1)+' · '+scene.name;
    for(const beat of built.beats)beats.push({...beat,name:(i+1)+' · '+beat.name,start:offset+beat.start,end:offset+beat.end});
    parts.push({scene,offset,count});offset+=count;
  }
  return {parts,beats,count:offset,scene:parts[0].scene};
}

function stageFilmScene({location,groups},names,pace){
  const fps=12,cafe=location==='restaurant',arrival=groups[0][0].verb==='arrive';
  const cast=[{...callerTemplate,look:{...callerTemplate.look,coat:'#226780',hair:'Curls'}},
    interviewCast[0],{...callerTemplate,look:{...callerTemplate.look,outfit:'Suit',coat:'#392d46',trim:'#f6ca83'}}];
  const figures=cast.map((template,i)=>{
    const actor=makeCastActor(template,100,410);
    actor.name=names[i];actor.id='film-actor-'+i;actor.autoBlink=true;actor.eyeDrift=true;
    actor.frames=[];return actor;
  });
  const scene={name:location[0].toUpperCase()+location.slice(1),version:2,stage:'1:1',fps,figures,
    scenery:filmLocations[location],bgColor:'#fff7e8',props:[],shots:[],captions:[],camera:[{...neutralCamera}]};
  const beats=[],rest=figures.map((_,i)=>({...standingPose(),hipX:(arrival?[-40,112,778]:[137,343,778])[i],hipY:410}));
  const phones=new Map();
  let visible=2,clock=0,spilled=false;
  function prop(kind,name,keys){
    const p={kind,name,id:crypto.randomUUID(),keys};scene.props.push(p);return p;
  }
  if(cafe)prop('table','Coffee table',[{...stageKey(0,488,471),size:.8}]);
  function beat(moves){
    if(moves.some(m=>m.actor===2&&m.verb!=='enter')&&visible<3)beat([{actor:2,verb:'enter'}]);
    const expanded=new Map();
    for(const move of moves){
      const ids=move.actor===-1?Array.from({length:visible},(_,i)=>i):move.actor===-2?[0,1]:[move.actor];
      for(const id of ids){
        if(expanded.has(id))throw Error('Give '+names[id]+' one action at a time.');
        expanded.set(id,move);
      }
    }
    const start=clock,paths=new Map(),messages=[];
    let seconds=1.35;
    for(const [i,m] of expanded){
      if(m.verb.includes('coffee')&&!cafe)throw Error('Use Scene restaurant before coffee actions.');
      if(m.verb==='enter'){
        if(visible===3)throw Error('The third actor is already present.');
        visible=3;
        figures[2].visibility=start?[{frame:0,visible:false},{frame:start,visible:true}]:[];
      }
      if(m.verb==='speak'||m.verb==='order coffee'){
        const words=m.text||'Coffee, please.';
        messages.push({i,words});seconds=Math.max(seconds,words.length/13,2);
      }
      if(m.verb==='spill coffee'){
        if(spilled||phones.has(i))throw Error('Use one spill per restaurant scene with a free waiter hand.');
        spilled=true;seconds=Math.max(seconds,2.4);
      }
      if(m.verb==='check phone')seconds=Math.max(seconds,2);
      if(m.verb==='arrive'||m.verb==='enter'||/^(walk|run|jump)/.test(m.verb)){
        const p=rest[i],look=figures[i].look,travel=m.verb.endsWith('left')?-110:110;
        const x=m.verb==='arrive'?[216,467][i]:m.verb==='enter'?588:m.verb==='jump'?p.hipX:p.hipX+travel;
        if(x<50||x>670)throw Error(names[i]+' would leave the stage. Change direction.');
        const path=/^(run|jump)/.test(m.verb)?athleticMotion(m.verb==='jump'?'jump':'run',p,look,x,fps):
          walkingPoses({...p,dynamicWalk:true},look,x,p.hipY,fps).map(q=>({...p,...q}));
        paths.set(i,path);seconds=Math.max(seconds,path.length/fps);
      }
    }
    if(messages.length>1)throw Error('Place each speaker on a separate line.');
    const count=Math.max(6,Math.round(seconds*fps/pace)),end=start+count-1;
    const label=[...expanded].map(([i,m])=>names[i]+' '+(m.text?'“'+m.text+'”':m.verb)).join(' + ');
    const focus=expanded.keys().next().value,spill=moves.some(m=>m.verb==='spill coffee');
    const wide=expanded.size>1||paths.size>0;
    const zoom=wide?1:spill?1.38:1.53;
    const pan=frameSubject(rest[focus],figures[focus].look,zoom,false,scene);
    scene.shots.push({start,name:label.slice(0,70),zoom,panX:pan.x,panY:pan.y});
    for(const {i,words} of messages)scene.captions.push({start,end,speaker:figures[i].id,text:words,bubble:true,size:22});
    const cup=spill?prop('cup','Coffee cup',[]):null,pool=spill?prop('coffeeSpill','Spilled coffee',[]):null;
    if(pool)pool.cupId=cup.id;
    for(const [i,actor] of figures.entries()){
      const m=expanded.get(i),verb=m?.verb,p=rest[i],path=paths.get(i);
      const expression=({smile:'Happy',laugh:'Laughing',cry:'Sad',cheer:'Happy','look surprised':'Surprised',
        'look sad':'Sad','check phone':'Thinking','spill coffee':'Nervous','order coffee':'Happy'})[verb]||
        (spill?'Surprised':messages[0]?.words.includes('?')?'Thinking':'Neutral');
      const target=i===focus?(i===0?1:0):focus;
      const gaze={...neutralFace,x:Math.sign(rest[target].hipX-p.hipX),y:verb==='check phone'?.85:0};
      putFaceCue(actor,start,{expression:expressionPreset(expression),look:gaze});
      if(spill)putFaceCue(actor,start+Math.floor(count*.53),{expression:expressionPreset('Surprised'),look:{...neutralFace,x:Math.sign(475-p.hipX),y:.8}});
      if(verb==='check phone'&&!phones.has(i)){
        const grip={...stageKey(start,0,0),actor:actor.id,hand:'right',angle:9,lockAngle:true};
        phones.set(i,prop('phone',actor.name+' phone',[grip]));
      }
      for(let f=0;f<count;f++){
        const t=f/(count-1),w=easeInOut(Math.min(1,t*4,(1-t)*4));
        let q=path?{...path[Math.round(t*(path.length-1))]}:{...p};
        const gesture=({wave:'Greet',laugh:'Laugh',cry:'Cry',cheer:'Cheer',dance:'Dance',point:'Present'})[verb];
        if(gesture)q=tweenPose(p,gesturePose(gesture,t,p,actor.look),w,actor.look);
        if(verb==='nod'||(!verb&&messages.length))q.headA+=14*Math.sin(Math.PI*t)**2;
        if(verb==='check phone'){
          const arm=matchedArm(p,actor.look,'right',{x:p.hipX+72,y:p.hipY-125});
          if(!arm)throw Error('Phone out of reach.');
          q=tweenPose(p,{...p,...arm,headA:-19},w,actor.look);
        }
        if(verb==='spill coffee'){
          const tip=easeInOut(Math.max(0,Math.min(1,(t-.29)*4)));
          const hold=easeInOut(Math.min(1,t*5,(1-t)*4));
          const arm=matchedArm(p,actor.look,'left',{x:p.hipX-97,y:p.hipY-48+20*tip});
          if(!arm)throw Error('Cup out of reach.');
          q=tweenPose(p,{...p,...arm,torsoA:188},hold,actor.look);
          cup.keys.push({...stageKey(start+f,0,0),actor:actor.id,hand:'left',gripX:24,gripY:-3,angle:-107*tip*hold,lockAngle:true});
          if(t>=.45){
            const u=Math.min(1,(t-.45)*4);
            pool.keys.push({...stageKey(start+f,p.hipX-117,463),size:.12+.88*u,stream:t<.75?1:0});
          }
        }
        if(messages[0]?.i===i){
          const ch=messages[0].words[Math.floor(t*messages[0].words.length)]||' ';
          q.mouthDriven=true;q.mouth=/[\s.?!,]/.test(ch)?0:.2+.52*Math.sin(f*.95)**2;
        }
        actor.frames.push({...q,key:true});
      }
      rest[i]={...actor.frames.at(-1),mouth:0};
    }
    for(let i=start;i<=end;i++)for(let a=0;a<visible;a++)for(let b=0;b<a;b++){
      if(Math.abs(figures[a].frames[i].hipX-figures[b].frames[i].hipX)<95)
        throw Error(names[a]+' and '+names[b]+' get too close. Change a movement or split the scene.');
    }
    beats.push({name:label,start,end});clock+=count;
  }
  for(const group of groups)beat(group);
  if(visible===2)figures.pop();
  return {scene:upgrade(scene),beats};
}
