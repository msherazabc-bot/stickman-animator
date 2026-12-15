'use strict';

// Jump to existing controls. Only the dialog shortcuts run their target button.
const toolSections = [
  ['Project & script', [
    ['Project gallery', 'openGallery', 'example demo recovery saved first lesson', 'dialog'],
    ['Save & open project', 'saveBtn', 'file download import backup'],
    ['Public library', '.public-library > summary', 'shared films scenes github'],
    ['Project library', 'libraryName', 'copies library rename'],
    ['Start from script', 'draftScript', 'write type storyboard'],
    ['Local AI cutaway', 'scriptCutaway', 'video shot idea generate type prompt car sedan bus arrives stop passes by pulls away'],
    ['Start from an idea', 'openScriptIdea', 'generate draft premise', 'dialog'],
    ['Record script', 'recordScript', 'microphone script take', 'dialog'],
    ['Speech to text', 'dictateScript', 'dictate dictation transcribe script'],
    ['Scene templates', '#templatePanel > summary', 'reuse set forest clearing bus stop evening living room school classroom podcast studio microphones', 'advanced'],
    ['Sequence', '#sequencePanel > summary', 'film join clips fade dissolve', 'advanced']
  ]],
  ['Characters & movement', [
    ['Cast', 'castName', 'character clothes hair costume dress outfit scarf lion animal'],
    ['Face', 'faceStyle', 'expression smile gaze blink mouth brows'],
    ['Pose & figures', 'facing', 'walk wave character direction'],
    ['Scene director', 'sceneDirector', 'offline story coffee park film mode multi scene ollama', 'dialog'],
    ['Keyframe editor','poseEditor','markers copy paste speed curve retime','dialog'],
    ['Environment designer','setDesigner','rain light furniture background layers','dialog'],
    ['Dialogue director','directDialogue','speaker cuts conversation lip sync','dialog'],
    ['My expressions','expressionLibrary','custom face preset','dialog'],
    ['Character designer', 'characterDesigner', 'cast height proportions glasses', 'dialog'],
    ['Motion library','motionBrowser','search gesture sports comedy dance work movements','dialog'],
    ['Physics','physicsLab','plant feet gravity collision bounce ragdoll hair','dialog'],
    ['Text to motion', 'textMotion', 'type movement commands animate walk wave run jump fall', 'dialog'],
    ['Video to keyframes', 'captureVideo', 'offline motion capture mediapipe import video', 'dialog'],
    ['Joint limits & locks', '#rigPanel > summary', 'skeleton elbow knee hands feet foot lock pin'],
    ['Auto keyframes', 'rangeIn', 'automatic smoothing rehearsal range poses', 'advanced'],
    ['Action library', 'actions', 'gesture left right arm blend', 'advanced'],
    ['Reaction beat', 'beatLead', 'notice lean disappointment partner pause shoulders', 'advanced'],
    ['Interactions', '#interactionPanel > summary', 'handover pass', 'advanced']
  ]],
  ['Stage & timing', [
    ['Add shot', 'addTimelineShot', 'insert cutaway before reply timeline vehicle', 'dialog'],
    ['Backgrounds', 'bgChoose', 'set backdrop park office blur', 'dialog'],
    ['Scene style', 'sceneStyle', 'blueprint newsprint pixel whiteboard retro'],
    ['Props', 'propKind', 'object furniture chair desk pickup coffee cup bike bicycle cycling ride to ladder climb branch door lamp sofa chalkboard board text handwriting'],
    ['Camera & layers', 'camY', 'shot framing pan zoom', 'advanced'],
    ['Scene timeline', 'seek', 'frame tracks playhead scrub']
  ]],
  ['Sound & output', [
    ['Record voice', 'recordVoice', 'mic microphone sound audio recording', 'dialog'],
    ['Dialogue & voice recording', 'lineText', 'type speech language speaker'],
    ['Voice & lip-sync', 'voiceBtn', 'music import audio mouth', 'advanced'],
    ['Sound effects', 'effectChoice', 'laugh laughter sound clips', 'advanced'],
    ['Captions & text', 'captionText', 'subtitles title bubble banner'],
    ['Export', 'motionRate', 'mp4 webm gif png render movie storyboard'],
    ['Video size', 'videoSize', 'resolution export hd 720p 1080p'],
    ['Custom export','customExport','transparent png zip aspect ratio shorts reels fps crop range','dialog'],
    ['Share video', 'publishVideo', 'share via device copy caption save mp4 current animation publish', 'dialog'],
    ['Save video', 'saveVideo', 'download mp4 current animation', 'dialog'],
    ['Open finished MP4', 'openMp4Share', 'existing mp4 file share', 'dialog']
  ]]
];

const finder = $('toolFinder'), query = $('toolQuery');
function visitTool(target, kind) {
  finder.close();
  if (kind === 'advanced' && $('editorMode').value !== 'advanced') {
    $('editorMode').value = 'advanced';
    $('editorMode').dispatchEvent(new Event('change'));
  }
  const control = $(target) || document.querySelector(target);
  for (let parent = control.parentElement; parent; parent = parent.parentElement) {
    if (parent.tagName === 'DETAILS') parent.open = true;
  }
  control.focus({preventScroll:true});
  control.scrollIntoView({block:'nearest', inline:'nearest'});
  if (kind === 'dialog') control.click();
}

function filterTools() {
  const phrase = query.value.toLowerCase().trim();
  const terms = phrase.split(/\s+/);
  const groups = $('toolGroups');
  groups.replaceChildren();
  for (const [name, tools] of toolSections) {
    const section = document.createElement('section');
    const heading = document.createElement('h3');
    heading.textContent = name;
    section.append(heading);
    for (const [label, target, keywords, kind] of tools) {
      const search = (label + ' ' + keywords).toLowerCase();
      if (phrase !== name.toLowerCase() && !terms.every(term => search.includes(term))) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      if (kind === 'advanced' && $('editorMode').value === 'beginner') {
        const badge = document.createElement('small');
        badge.textContent = 'Advanced';
        button.append(badge);
        button.setAttribute('aria-label', label + ', open in Advanced mode');
        button.title = 'Open in Advanced mode';
      }
      button.onclick = () => visitTool(target, kind);
      section.append(button);
    }
    if (section.childElementCount > 1) groups.append(section);
  }
  $('toolEmpty').hidden = groups.childElementCount > 0;
  finder.scrollTop = 0;
}
$('openTools').onclick = () => {
  query.value = '';
  filterTools();
  finder.showModal();
  query.focus();
};
$('closeTools').onclick = () => finder.close();
query.oninput = filterTools;
query.onkeydown = event => {
  if (event.key === 'Enter' && !event.isComposing) {
    event.preventDefault();
    $('toolGroups').querySelector('button')?.click();
  }
};
