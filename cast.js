'use strict';

const callerTemplate = {
  name:'Caller',color:'#293643',
  look:{body:'Classic',hair:'Tufts',outfit:'Coat',coat:'#486761',trim:'#d6bb8f',watch:true}
};
const castPrefix='stickman-animator.cast.';
function actorLook(figure){
  if(figure.look)return figure.look;
  const dressed=!!figure.frames[0]?.commuter;
  return {...callerTemplate.look,outfit:dressed?'Coat':'Stick figure',watch:dressed};
}
function rigFor(look){
  if(!look || (look.body==='Classic' && !look.design))return GEO;
  const ratio=k=>Math.max(.8,Math.min(1.2,Number(look.design?.[k])/100||1));
  const factor=(look.body==='Classic'?1:look.body==='Compact'?.82:1.14)*ratio('height');
  const arms=factor*ratio('arms'),legs=factor*ratio('legs');
  return {...GEO,torso:GEO.torso*factor,upperArm:GEO.upperArm*arms,forearm:GEO.forearm*arms,
    thigh:GEO.thigh*legs,shin:GEO.shin*legs};
}
function buildScale(look){return Math.max(.75,Math.min(1.35,Number(look?.design?.width)/100||1));}
function makeCastActor(template,x,y){
  return {id:crypto.randomUUID(),name:template.name,color:template.color,
    speechVoice:template.speechVoice,speechLang:template.speechLang,look:{...template.look},frames:[defaultPose(x,y)]};
}
function castLibrary(){
  const entries=new Map([callerTemplate,...interviewCast,forestLion].map(actor=>[actor.name,actor]));
  try{
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i);
      if(!key?.startsWith(castPrefix))continue;
      const entry=JSON.parse(localStorage.getItem(key));
      if(entry?.name && entry.look)entries.set(entry.name,entry);
    }
  }catch{ /* The bundled caller is available when browser storage is disabled. */ }
  return entries;
}
function refreshLibrary(preferred=$('castLibrary').value){
  const entries=castLibrary(), select=$('castLibrary');
  select.replaceChildren(...Array.from(entries.keys(),name=>new Option(name,name)));
  if(entries.has(preferred))select.value=preferred;
}
function refreshCast(){
  const actor=curFig(),look=actorLook(actor);
  $('castName').value=actor.name;
  $('cast-style').value=look.style||'Original';
  refreshOutfits(look);
  for(const field of ['body','hair','coat','trim'])$('cast-'+field).value=look[field];
  $('cast-watch').checked=look.watch;
}
function applyAppearance(){
  const name=$('castName').value.trim();
  if(!name){refreshCast();return setStatus('Enter a character name');}
  const actor=curFig();pushUndo();
  actor.name=name;actor.look={...actorLook(actor)};
  for(const field of ['body','hair','coat','trim'])actor.look[field]=$('cast-'+field).value;
  actor.look.watch=$('cast-watch').checked;
  actor.look.style=$('cast-style').value;
  rebuildFigureSel();renderAll();
}
for(const id of ['castName','cast-style','cast-body','cast-hair','cast-coat','cast-trim','cast-watch'])$(id).onchange=applyAppearance;
$('castSave').onclick=()=>{
  const actor=curFig(),entry={name:actor.name,color:actor.color,speechVoice:actor.speechVoice,speechLang:actor.speechLang,look:{...actorLook(actor)}};
  try{
    localStorage.setItem(castPrefix+entry.name,JSON.stringify(entry));
    refreshLibrary(entry.name);setStatus('Saved '+entry.name+' to cast');
  }catch{setStatus('Browser storage unavailable. Download the project to keep this character.');}
};
$('castAdd').onclick=async()=>{
  const template=castLibrary().get($('castLibrary').value);if(!template)return;
  if(template.look.wardrobe?.sheet || template.look.portrait || template.look.costume || template.look.outfit==='Custom'){
    const scene=project;
    try{await prepareCostumes({figures:[template]});}catch(e){return setStatus(e.message);}
    if(scene!==project)return;
  }
  if(playing)stop();pushUndo();
  const x=stageW*(project.figures.length%2?.73:.27),rig=rigFor(template.look);
  const actor=makeCastActor(template,x,stageH*.87-(template.look.species==='lion'?66:rig.thigh+rig.shin));
  beginAtPlayhead(actor);
  project.figures.push(actor);figIndex=project.figures.length-1;rebuildFigureSel();renderAll();
};
window.addEventListener('storage',e=>{if(!e.key||e.key.startsWith(castPrefix))refreshLibrary();});

// Test the painted silhouette in back-to-front stacking order, ignoring the lion's faint shadow.
const castHitCanvas=document.createElement('canvas');
castHitCanvas.width=castHitCanvas.height=1;
const castHit=castHitCanvas.getContext('2d',{willReadFrequently:true});
function castActorAt(point){
  for(let i=project.figures.length-1;i>=0;i--){
    const actor=project.figures[i];
    if(!actorOnStage(actor,frameIndex))continue;
    castHit.resetTransform();castHit.clearRect(0,0,1,1);
    castHit.translate(.5-point.x,.5-point.y);
    drawFigure(castHit,speakingPose(actor,frameIndex),actor.color,1,1,visibleFace(actor,frameIndex),actor.look);
    if(castHit.getImageData(0,0,1,1).data[3]>64)return actor;
  }
  return null;
}

function retargetCastFrames(actor,look){
  const wasLion=actor.look?.species==='lion',isLion=look.species==='lion';
  if(wasLion===isLion)return;
  let stride=0;
  for(const [i,p] of actor.frames.entries()){
    if(isLion){
      const j=computeJoints(p,actor.look);
      const dx=i?p.hipX-actor.frames[i-1].hipX:0;
      stride+=Math.abs(dx)/16;
      p.hipY=Math.max(j.ftL.y,j.ftR.y)+7-66;
      p.lionStride=stride;p.lionPace=Math.min(1,Math.abs(dx)*project.fps/133);p.lionLook=0;
      continue;
    }
    // The lion's hip is measured from the paws. Put a human shoe on the
    // same ground line, using the original walk phase and look-up timing.
    const floor=p.hipY+66,pace=p.lionPace||0,phase=p.lionStride||0;
    const dir=p.facing==='left'?-1:1,swing=Math.sin(phase)*pace*dir;
    p.thL=-7+22*swing;p.thR=7-22*swing;
    p.shL=-3+22*swing-20*dir*pace*Math.max(0,Math.cos(phase));
    p.shR=3-22*swing-20*dir*pace*Math.max(0,-Math.cos(phase));
    p.uaL=-12-18*swing;p.uaR=12+18*swing;p.faL=3-18*swing;p.faR=-3+18*swing;
    p.headA=dir*(p.lionLook||0)*.55;
    const feet=computeJoints(p,look);
    p.hipY+=floor-7-Math.max(feet.ftL.y,feet.ftR.y);
    delete p.lionStride;delete p.lionPace;delete p.lionLook;
  }
}

function openStageCast(actor){
  const dialog=$('stageCast'),choices=$('stageCastChoices');
  if(dialog.open)return;
  if(playing)stop();
  $('stageCastHeading').textContent='Replace '+actor.name+' from Cast';
  const remove=$('stageCastRemove');
  remove.disabled=project.figures.length<=1;
  remove.title=remove.disabled?'The scene needs at least one character.':'Remove '+actor.name+' from this scene';
  remove.onclick=()=>{
    dialog.close();
    removeSceneFigure(actor);
  };
  choices.replaceChildren();
  for(const template of castLibrary().values()){
    const button=document.createElement('button');
    button.type='button';button.textContent=template.name;
    button.onclick=async()=>{
      if(template.look.costume || template.look.outfit==='Custom'){
        try{await prepareCostumes({figures:[template]});}
        catch(e){if(dialog.open && choices.contains(button)){dialog.close();setStatus(e.message);}return;}
      }
      if(!dialog.open || !choices.contains(button))return;
      dialog.close();
      const index=project.figures.indexOf(actor);if(index<0)return;
      pushUndo();
      const oldName=actor.name;
      retargetCastFrames(actor,template.look);
      Object.assign(actor,{name:template.name,color:template.color,look:structuredClone(template.look),
        speechVoice:template.speechVoice,speechLang:template.speechLang});
      figIndex=index;rebuildFigureSel();refreshCast();renderAll();
      setStatus('Replaced '+oldName+' with '+actor.name);
    };
    choices.append(button);
  }
  dialog.showModal();
}
$('stageCastCancel').onclick=()=>$('stageCast').close();
canvas.addEventListener('keydown',e=>{
  if(e.key==='Enter' && !recordingWebm && layers.fig && !shotAt(frameIndex)?.cutaway && actorOnStage(curFig(),frameIndex)){
    e.preventDefault();openStageCast(curFig());
  }
});

function waveMotion(){
  const beats=[[0,-14,-4],[5,-49,-153],[9,-55,-199],[13,-51,-150],[17,-54,-192],[21,-48,-157],[27,-14,-4]];
  return Array.from({length:28},(_,i)=>{
    const j=beats.findIndex(b=>b[0]>=i),a=beats[Math.max(0,j-1)],b=beats[j];
    const t=a===b?0:easeInOut((i-a[0])/(b[0]-a[0]));
    return {...idlePose(),uaL:a[1]+(b[1]-a[1])*t,faL:a[2]+(b[2]-a[2])*t,uaR:14,faR:-3,thL:-6,thR:5,shL:-3,shR:2};
  });
}
