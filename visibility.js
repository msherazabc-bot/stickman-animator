'use strict';

function actorOnStage(actor, frame){
  return actor.visibility?.findLast(cue=>cue.frame<=frame)?.visible ?? true;
}
function beginAtPlayhead(actor){
  if(frameIndex>0)actor.visibility=[{frame:0,visible:false},{frame:frameIndex,visible:true}];
}
function writeVisibility(visible){
  if(playing)stop();
  const actor=curFig(), cues=actor.visibility||[];
  const current=cues.find(cue=>cue.frame===frameIndex);
  if(current?.visible===visible)return;
  pushUndo();
  actor.visibility=cues.filter(cue=>cue.frame!==frameIndex)
    .concat({frame:frameIndex,visible}).sort((a,b)=>a.frame-b.frame);
  syncPodcastDialogue(project);
  renderAll();
}
function refreshVisibility(){
  $('stageState').textContent=actorOnStage(curFig(),frameIndex)?'On stage':'Off stage';
  $('removeVisibility').disabled=!curFig().visibility?.some(cue=>cue.frame===frameIndex);
}
function drawVisibilityLane(actor,length){
  if(actor!==curFig()&&!actor.visibility?.length)return;
  const lane=makeTrack(actor.name+' · Stage');
  const cues=actor.visibility||[];
  const spans=cues[0]?.frame===0?cues:[{frame:0,visible:true},...cues];
  spans.forEach((cue,i)=>{
    const button=document.createElement('button');
    button.type='button';button.className='time-block stage-span'+(cue.visible?' on-stage':'');
    button.style.left=100*cue.frame/length+'%';
    button.style.width=100*((spans[i+1]?.frame??length)-cue.frame)/length+'%';
    button.textContent=cue.visible?'On stage':'Off stage';
    button.title=actor.name+' · '+button.textContent+' · frame '+(cue.frame+1);
    button.onclick=()=>{if(playing)stop();figIndex=project.figures.indexOf(actor);rebuildFigureSel();gotoFrame(cue.frame);};
    lane.append(button);
  });
}
$('showActor').onclick=()=>writeVisibility(true);
$('hideActor').onclick=()=>writeVisibility(false);
$('removeVisibility').onclick=()=>{
  if(playing)stop();
  const actor=curFig(),i=actor.visibility?.findIndex(cue=>cue.frame===frameIndex);
  if(i==null||i<0)return;
  pushUndo();actor.visibility.splice(i,1);
  syncPodcastDialogue(project);
  frameIndex=Math.min(frameIndex,sceneLength()-1);renderAll();
};
