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
  if(!look || look.body==='Classic')return GEO;
  const factor=look.body==='Compact'?.82:1.14;
  return {...GEO,torso:GEO.torso*factor,upperArm:GEO.upperArm*factor,forearm:GEO.forearm*factor,
    thigh:GEO.thigh*factor,shin:GEO.shin*factor};
}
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
  if(template.look.costume || template.look.outfit==='Custom'){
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

function waveMotion(){
  const beats=[[0,-14,-4],[5,-49,-153],[9,-55,-199],[13,-51,-150],[17,-54,-192],[21,-48,-157],[27,-14,-4]];
  return Array.from({length:28},(_,i)=>{
    const j=beats.findIndex(b=>b[0]>=i),a=beats[Math.max(0,j-1)],b=beats[j];
    const t=a===b?0:easeInOut((i-a[0])/(b[0]-a[0]));
    return {...idlePose(),uaL:a[1]+(b[1]-a[1])*t,faL:a[2]+(b[2]-a[2])*t,uaR:14,faR:-3,thL:-6,thR:5,shL:-3,shR:2};
  });
}
