'use strict';

const welcome=$('welcome'),lesson=$('lesson'),skipKey='stickman.skipWelcome';
function showWelcome(){
  if(playing)stop();
  if(!welcome.open)welcome.showModal();
  try{$('welcomeArt').src=exampleStill('interview',26).thumbnail;}catch{/* Keep Start available without a poster. */}
  $('welcomeResume').hidden=true;
  flushDraft().then(draftRecords).then(([meta])=>{
    if(!meta||meta.id===draftId)return;
    const resume=$('welcomeResume');
    resume.hidden=false;resume.textContent='Resume '+meta.name;
    resume.onclick=async()=>{if(await openRecovered(meta.id))welcome.close();else $('welcomeMessage').textContent=$('status').textContent;};
  }).catch(()=>{});
}
$('openWelcome').onclick=showWelcome;
$('closeWelcome').onclick=()=>welcome.close();
$('welcomeSkip').onchange=e=>{try{localStorage.setItem(skipKey,String(e.target.checked));}catch{}};
$('welcomeNew').onclick=async()=>{await $('newBtn').onclick();welcome.close();$('projectName').focus();};
$('welcomeGallery').onclick=()=>{welcome.close();return showGallery('examples');};
$('welcomeSaved').onclick=()=>{welcome.close();return showGallery('saved');};

let lessonScene,lessonStep;
function finishLesson(){
  lesson.hidden=true;lessonScene=null;
}
$('lessonExit').onclick=finishLesson;
function lessonFormat(){
  if(!$('exportMp4').hidden)return 'MP4';
  return window.MediaRecorder?.isTypeSupported('video/webm') || window.VideoEncoder?'WebM':'GIF';
}
function teach(step){
  lessonStep=step;
  const format=lessonFormat();
  const [tip,action]=[
    ['Start with a character. Choose who will wave.','Add character'],
    ['Give the character a wave. You can edit the poses later.','Animate wave'],
    ['Watch the wave on the stage.','Play wave'],
    ['Keep a named copy in My projects.','Save new copy'],
    [format==='GIF'?'Save a silent animation.':'Make a video of the whole scene.','Export '+format],
    ['Your first animation is ready. Find the editable copy in My projects.','Finish']
  ][step];
  $('lessonCount').textContent=step===5?'Complete':'Step '+(step+1)+' of 5';
  $('lessonTip').textContent=tip;$('lessonNext').textContent=action;
  $('lessonActor').hidden=step!==0;$('lessonName').hidden=step!==3;
  lesson.hidden=false;
  lesson.scrollIntoView({block:'nearest'});
}
$('welcomeTour').onclick=async()=>{
  await $('newBtn').onclick();welcome.close();
  lessonScene=project;
  $('lessonName').value='My first wave';
  try{
    const keys=await libraryKeys(libraryPrefix);
    let i=2;
    while(keys.includes(libraryPrefix+$('lessonName').value))$('lessonName').value='My first wave '+i++;
  }catch{}
  if(lessonScene===project)teach(0);
};
$('lessonNext').onclick=async()=>{
  if(project!==lessonScene)return finishLesson();
  const btn=$('lessonNext');btn.disabled=true;
  try{
    if(lessonStep===0){
      pushUndo();
      const actor=interviewCast[+$('lessonActor').value];
      Object.assign(curFig(),structuredClone(actor),{autoBlink:true,eyeDrift:true});
      project.name=$('lessonName').value;project.bgColor='#ffe5ca';project.motionRate=30;
      $('bgColor').value=project.bgColor;rebuildFigureSel();renderAll();
    }else if(lessonStep===1){
      pushUndo();
      const {hipX,hipY}=curPose();
      curFig().frames=waveMotion().map((p,i)=>({...p,hipX,hipY,key:i%4===0||i===27}));
      putFaceCue(curFig(),0,{expression:expressionPreset('Happy')});
      gotoFrame(9);
    }else if(lessonStep===2){
      seekFrame(0);play();
    }else if(lessonStep===3){
      if(playing)stop();
      const name=$('lessonName').value.trim();
      if(!name)throw Error('Enter a name for your copy.');
      project.name=name;markUnsaved();gotoFrame(9);
      const scene=project,copy=await writeLibrary(name,null);
      if(scene!==project)return;
      activeCopy=copy;$('libraryName').value=name;await listLibrary(name);
    }else if(lessonStep===4){
      if(playing)stop();
      $('lessonTip').textContent='Exporting… Keep this tab visible.';
      if(lessonFormat()==='GIF')$('exportGifBtn').onclick();
      else{
        await exportScene(null,lessonFormat());
        if(!$('exportInfo').textContent.startsWith('Exported'))throw Error($('exportInfo').textContent);
      }
    }else return finishLesson();
    if(project===lessonScene)teach(lessonStep+1);
  }catch(e){$('lessonTip').textContent=e.message;}
  finally{btn.disabled=false;}
};
try{$('welcomeSkip').checked=localStorage.getItem(skipKey)==='true';}catch{}
if(!$('welcomeSkip').checked)showWelcome();
