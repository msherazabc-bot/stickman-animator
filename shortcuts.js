'use strict';
const keyHelp=$('keyHelp');

function stepTo(frame){
  if(playing)stop();
  seekFrame(frame);
}
function jumpCut(forward){
  const shots=project.shots||[firstShot()];
  const shot=forward?shots.find(s=>s.start>frameIndex):shots.findLast(s=>s.start<frameIndex);
  stepTo(shot?.start??(forward?sceneLength()-1:0));
}
function markFrame(isIn){
  const frame=frameIndex;
  if(playing)stop();
  const range=savedRange();
  commitRange(isIn?{start:frame,end:Math.max(frame,range?.end??frame)}:
    {start:Math.min(frame,range?.start??frame),end:frame});
}
function openKeyHelp(){
  if(playing)stop();
  keyHelp.showModal();
}
const editorKeys=[
  {keys:[' '],label:'Space',action:'Play or pause',run:()=>$('playBtn').click()},
  {keys:['ArrowLeft','ArrowRight'],label:'← / →',action:'Step one frame',run:key=>stepTo(frameIndex+(key==='ArrowRight'?1:-1)),repeat:true},
  {keys:['Shift+ArrowLeft','Shift+ArrowRight'],label:'Shift + ← / →',action:'Jump to the previous or next cut',run:key=>jumpCut(key.endsWith('Right'))},
  {keys:['Home','End'],label:'Home / End',action:'Go to the first or last frame',run:key=>stepTo(key==='Home'?0:sceneLength()-1)},
  {keys:['i','o'],label:'I / O',action:'Mark the rehearsal In or Out frame',run:key=>markFrame(key==='i')},
  {keys:['l'],label:'L',action:'Loop the marked rehearsal range',run:()=>{if(savedRange())$('loopRange').click();else setStatus('Mark a range with I and O first');}},
  {keys:['?'],label:'?',action:'Show keyboard shortcuts',run:openKeyHelp},
  {keys:['/'],label:'/',action:'Find tools',run:()=>$('openTools').click()}
];
for(const shortcut of editorKeys){
  const term=document.createElement('dt'),key=document.createElement('kbd'),detail=document.createElement('dd');
  key.textContent=shortcut.label;term.append(key);detail.textContent=shortcut.action;
  $('keyList').append(term,detail);
}
$('openKeyHelp').onclick=openKeyHelp;
$('closeKeyHelp').onclick=()=>keyHelp.close();
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||e.defaultPrevented||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||recordingWebm||$('bgPicker').open||keyHelp.open||$('rangeDialog').open||$('sequenceDialog').open||$('filmChooser').open)return;
  const target=e.target;
  if(target instanceof Element && (target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"])')||
    (e.key===' '&&target.closest('button,a,summary'))))return;
  const key=e.key.length===1?e.key.toLowerCase():e.key;
  const chord=e.shiftKey&&key!=='?'?'Shift+'+key:key;
  const shortcut=editorKeys.find(s=>s.keys.includes(chord));
  if(!shortcut)return;
  e.preventDefault();
  if(!e.repeat||shortcut.repeat)shortcut.run(chord);
});
