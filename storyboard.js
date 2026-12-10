'use strict';

const storyboardPageSize=12;

// Short phrases from the two bundled recordings, starting just before the laugh.
const scriptLaughs = {
  laugh1:{offset:3.90, seconds:1.12},
  laugh2:{offset:.67, seconds:.87}
};
function scriptBeats(text) {
  if (/^(?:ha[\s,-]*){2,}[.!…]*$/i.test(text)) text = '[laugh]';
  return text.split(/(\[laugh(?:\s*[12])?\])/i).map(piece => piece.trim()).filter(Boolean).map(piece => {
    const tag = /^\[laugh(?:\s*([12]))?\]$/i.exec(piece);
    return tag ? {caption:'Ha ha!', laugh:'laugh' + (tag[1] || '1')} : {caption:piece};
  });
}

function planScript(text, fps) {
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (!lines.length) throw Error('Enter a line to preview your shots.');
  if (lines.length > 60) throw Error('Use up to 60 shots per scene. Join longer scripts in Sequence.');
  const words = typeof Intl.Segmenter === 'function' && new Intl.Segmenter(undefined, {granularity:'word'});
  let start = 0;
  return lines.map((line, index) => {
    const match = /^([\p{L}][\p{L}\p{M}\p{N} .’'_-]{0,79})[:：](.*)$/u.exec(line);
    const name = match ? match[1].trim() : 'Narrator';
    const caption = (match ? match[2] : line).trim();
    if (!caption) throw Error('Add dialogue to shot ' + (index + 1) + '.');
    if (caption.length > $('phraseText').maxLength) throw Error('Split shot ' + (index + 1) + ' into shorter lines to fit the speech bubble editor.');
    const beats = scriptBeats(caption), first = start;
    for (const beat of beats) {
      const count = words ? Array.from(words.segment(beat.caption)).filter(word => word.isWordLike).length :
        beat.caption.split(/\s+/).length;
      const seconds = beat.laugh ? scriptLaughs[beat.laugh].seconds : Math.max(1.5, .65 + count / 2.5);
      beat.start = start;
      start += Math.ceil(fps * seconds);
      beat.end = start - 1;
    }
    return {name, caption, beats, start:first, end:start - 1, wide:index === 0};
  });
}

function castForScript(plan, source) {
  const stage = source.stage || '9:16';
  const [width, height] = PRESETS[stage];
  const names = [...new Set(plan.map(line => line.name))];
  const cast = castLibrary();
  for (const actor of source.figures) cast.set(actor.name, {...actor, look:actorLook(actor)});
  return names.map((name, index) => {
    const template = cast.get(name) || interviewCast[index % interviewCast.length];
    const x = names.length === 2 ? width * (index ? .72 : .28) : width / 2;
    const rig = rigFor(template.look);
    const y = (height + rig.torso + rig.neck + rig.headR + portraitRadius(template.look) - rig.thigh - rig.shin) / 2;
    const actor = makeCastActor({...template, name}, x, y);
    actor.frames = [{...standingPose(), hipX:x, hipY:y}];
    return actor;
  });
}

async function voiceScript(plan, figures, fps, current) {
  const speakers = new Map(figures.map(actor => [actor.name, actor]));
  let start = 0;
  const pause = Math.max(1, Math.round(fps * .22));
  const laughBuffers = new Map();
  for (const [index, line] of plan.entries()) {
    if (!current()) return;
    const actor = speakers.get(line.name);
    const profile = actor.speechVoice || 'samir';
    const label = 'Line ' + (index + 1) + ' (' + actor.name + ')';
    $('scriptPlanStatus').textContent = 'Generating voice ' + (index + 1) + ' of ' + plan.length + ' · ' + actor.name;
    line.start = start;
    for (const beat of line.beats) {
      if (!current()) return;
      const lang = speechLocale(beat.caption, actor.speechLang);
      const sample = scriptLaughs[beat.laugh];
      let clip;
      if (sample) {
        clip = {asset:recordedLaughs[beat.laugh], buffer:recordedEffect(beat.laugh, laughBuffers)};
      } else {
        const error = speechTextError(beat.caption, lang);
        if (error) throw Error(label + ' · ' + error);
        try {
          clip = await synthesizeLine(beat.caption, profile, lang);
        } catch (failure) {
          throw Error(label + ' · ' + failure.message);
        }
      }
      if (!current()) return;
      beat.start = start;
      beat.end = start + Math.ceil((sample?.seconds ?? clip.buffer.duration) * fps) - 1;
      const cue = {name:sample ? clip.asset.name : beat.caption, subtitle:sample ? '[laughs]' : beat.caption,
        source:beat.laugh || crypto.randomUUID(), start, end:beat.end, offset:sample?.offset || 0, volume:1};
      if (!sample) Object.assign(cue,{speechVoice:profile,speechLang:lang});
      bakeLine(cue, clip.buffer);
      beat.recording = {cue, asset:clip.asset};
      start = beat.end + 1;
    }
    line.end = start - 1 + pause;
    start = line.end + 1;
  }
}

function addScriptActing(scene, plan) {
  const {figures, fps} = scene;
  const speakers = new Map(figures.map(actor => [actor.name, actor]));
  const isQuestion = text => /[?？؟][\s"'’”»」』）)]*$/u.test(text);
  function look(actor, partner, frame, brow = 'Relaxed') {
    const x = partner ? .7 * Math.sign(partner.frames[0].hipX - actor.frames[0].hipX) : 0;
    const previous = actor.face?.findLast(cue => cue.look && cue.frame <= frame)?.look || neutralFace;
    if (previous.x !== x || previous.brow !== brow) putFaceCue(actor, frame, {look:{x, y:0, brow}});
  }
  for (const [index, line] of plan.entries()) {
    const actor = speakers.get(line.name);
    // Only the two-character layout shows a partner on the other side of the stage.
    const partner = figures.length === 2 ? figures.find(other => other !== actor) : null;
    const question = isQuestion(line.caption);
    look(actor, partner, line.start, question ? 'One raised' : 'Relaxed');
    if (question && line.end > line.start) {
      const settle = Math.min(line.end, line.start + Math.max(1, Math.round(fps * .48)));
      look(actor, partner, settle);
    }
    const next = plan[index + 1];
    if (partner && next?.name === partner.name) {
      const pauseStart = Math.min(line.end, line.beats.at(-1).end + 1);
      const glance = Math.max(line.start, Math.min(pauseStart, next.start - Math.max(1, Math.round(fps * .18))));
      look(partner, actor, glance);
    }
    const previous = plan[index - 1];
    if (!question && !line.beats[0].laugh && previous && previous.name !== line.name && isQuestion(previous.caption)) {
      const spokenEnd = line.beats[0].end;
      const duration = Math.min(spokenEnd - line.start + 1, Math.round(fps * .45));
      if (duration >= 2) putFaceCue(actor, line.start, {nod:duration});
    }
    for (const beat of line.beats) {
      if (beat.laugh) putFaceCue(actor, beat.start, {reaction:{name:'Soft laugh', frames:beat.end - beat.start + 1}});
    }
  }
}

function sceneFromScript(plan, source, figures, acting) {
  const stage = source.stage || '9:16';
  const height = PRESETS[stage][1];
  const scene = {name:figures.map(actor => actor.name).join(' & ').slice(0,80) + ' — script', stage, fps:source.fps,
    bgColor:'#fff7ed', figures, camera:[], shots:[], captions:[]};
  const speakers = new Map(figures.map(actor => [actor.name,actor]));
  for (const line of plan) {
    const actor = speakers.get(line.name);
    for (const beat of line.beats) {
      if (beat.recording) {
        const {cue, asset} = beat.recording;
        (actor.dialogue ??= []).push(cue);
        (scene.dialogueAssets ??= {})[cue.source] = asset;
      }
      const end = beat === line.beats.at(-1) ? line.end : beat.end;
      if (beat.caption) scene.captions.push({text:beat.caption, speaker:actor.id, start:beat.start, end, size:28, bubble:true});
    }
    if (figures.length > 2) {
      for (const figure of figures) {
        const visible = figure === actor;
        if (actorOnStage(figure,line.start) !== visible) {
          (figure.visibility ??= []).push({frame:line.start,visible});
        }
      }
    }
    const zoom = line.wide ? 1 : Math.min(2.1, height / 360);
    const pan = frameSubject(actor.frames[0], actor.look, zoom, false, scene);
    scene.shots.push({name:(line.wide ? 'Wide' : 'Close-up') + ' · ' + actor.name,
      start:line.start, zoom, panX:pan.x, panY:pan.y});
    if (line.cutawayAfter) scene.shots.push(line.cutawayAfter);
  }
  if (acting) addScriptActing(scene, plan);
  return scene;
}

const scriptField = $('draftScript');
let previewedScript = null, scriptRevision = 0;
function clearScriptPreview() {
  if ($('scriptReview').open) $('scriptReview').close();
  $('playScriptPreview').disabled = true;
  previewedScript = null;
  scriptRevision++;
  $('previewScript').disabled = false;
  $('scriptVoices').disabled = false;
  $('scriptPlanShots').replaceChildren();
  $('scriptPlanStatus').textContent = '';
  $('createScriptScene').disabled = true;
}
scriptField.oninput = clearScriptPreview;
$('scriptVoices').onchange = clearScriptPreview;
$('scriptCutaway').onchange = () => {
  const typing = $('scriptCutaway').value === 'idea';
  $('cutawayIdeaFields').hidden = !typing;
  clearScriptPreview();
  if (typing) $('cutawayIdea').focus();
};
$('cutawayIdea').oninput = clearScriptPreview;
function showScriptPlan(plan, figures, source, fps, description) {
  for (const line of plan) {
    const item = document.createElement('li');
    item.textContent = (line.start / fps).toFixed(1) + 's · ' +
      (line.wide ? 'Wide' : 'Close-up') + ' · ' + line.name + (line.caption ? ' — ' + line.caption : '');
    $('scriptPlanShots').append(item);
    if (line.cutawayAfter) {
      const insert = document.createElement('li');
      insert.textContent = (line.cutawayAfter.start / fps).toFixed(1) + 's · Cutaway · ' + line.cutawayAfter.name;
      $('scriptPlanShots').append(insert);
    }
  }
  const seconds = ((plan.at(-1).end + 1) / fps).toFixed(1);
  previewedScript = {plan, figures, source, fps};
  $('scriptPlanStatus').textContent = $('scriptPlanShots').childElementCount + ' shots · ' + seconds + 's · ' + description;
  $('createScriptScene').disabled = $('playScriptPreview').disabled = false;
}
$('previewScript').onclick = async () => {
  clearScriptPreview();
  const revision = scriptRevision, source = project, fps = project.fps;
  const current = () => revision === scriptRevision && source === project && fps === project.fps;
  const voiced = $('scriptVoices').checked;
  const mode = $('scriptCutaway').value;
  try {
    const plan = planScript(scriptField.value, fps);
    if (mode && plan.length < 2) throw Error('Add a reply on a second line, or set Local AI cutaway to Off.');
    const direction = mode === 'idea' ? readVehicleIdea($('cutawayIdea').value) : null;
    const figures = castForScript(plan, source);
    $('previewScript').disabled = true;
    if (voiced) {
      await voiceScript(plan, figures, fps, current);
      if (!current()) return;
    }
    if (mode) {
      $('scriptPlanStatus').textContent = 'Drawing the vehicle on this device…';
      await planVehicleCutaway(plan, fps, current, direction, figures);
      if (!current()) return;
    }
    showScriptPlan(plan, figures, source, fps, voiced ? 'Timed to recorded audio.' : 'Silent speech bubbles.');
  } catch (error) {
    if (current()) $('scriptPlanStatus').textContent = error.message;
  } finally {
    if (revision === scriptRevision) {
      $('previewScript').disabled = false;
      if (!current()) $('scriptPlanStatus').textContent = 'Project or frame rate changed. Preview again.';
    }
  }
};
$('createScriptScene').onclick = async () => {
  $('createScriptScene').disabled = true;
  if (!previewedScript || previewedScript.source !== project || previewedScript.fps !== project.fps) {
    clearScriptPreview();
    $('scriptPlanStatus').textContent = 'Preview the shot plan again for the current project and frame rate.';
    return;
  }
  try {
    const accepted = previewedScript;
    const {scene, prepared} = await prepareScriptReview(accepted);
    if (previewedScript !== accepted || project !== accepted.source || project.fps !== accepted.fps) return;
    rememberUndo();
    await openProject(scene, prepared);
    markUnsaved();
    clearScriptPreview();
    $('scriptStarter').open = false;
    setStatus('Script scene ready · press Play to review the shots.');
  } catch (error) {
    $('scriptPlanStatus').textContent = error.message;
    $('createScriptScene').disabled = false;
  }
};
function storyboardShots(){
  return project.shots?.length?project.shots:[firstShot()];
}
function storyboardTime(frame,fps){
  const seconds=Math.floor(frame/fps), minutes=Math.floor(seconds/60);
  const pad=n=>String(n).padStart(2,'0');
  return pad(Math.floor(minutes/60))+':'+pad(minutes%60)+':'+pad(seconds%60)+':'+pad(frame%fps);
}
function storyboardPages(){
  const pages=Math.ceil(storyboardShots().length/storyboardPageSize);
  const field=$('storyPage');
  field.max=pages;
  field.value=Math.min(pages,Math.max(1,Math.floor(+field.value)||1));
  $('storyPageLabel').hidden=pages===1;
  return pages;
}
function storyboardFrame(shot,end){
  return Number.isInteger(shot.poster) && shot.poster>=shot.start && shot.poster<=end ?
    shot.poster : Math.floor((shot.start+end)/2);
}
function fitLabel(c,value,max){
  let text=String(value);
  if(c.measureText(text).width<=max)return text;
  while(text.length && c.measureText(text+'…').width>max)text=text.slice(0,-1);
  return text+'…';
}
function renderStoryboard(page){
  const shots=storyboardShots(),first=(page-1)*storyboardPageSize;
  const visible=shots.slice(first,first+storyboardPageSize),cols=Math.min(3,visible.length);
  const width=360,height=Math.round(width*stageH/stageW),gap=24,margin=38,top=112,rowHeight=height+100;
  const canvas=document.createElement('canvas');
  canvas.width=margin*2+cols*width+(cols-1)*gap;
  canvas.height=top+Math.ceil(visible.length/cols)*rowHeight+margin;
  const c=canvas.getContext('2d');
  c.fillStyle='#f7f4ec';c.fillRect(0,0,canvas.width,canvas.height);
  c.fillStyle='#202c31';c.font='bold 34px system-ui';
  c.fillText(fitLabel(c,project.name||'Untitled',canvas.width-2*margin),margin,49);
  c.font='16px system-ui';c.fillStyle='#43585b';
  const pages=Math.ceil(shots.length/storyboardPageSize);
  c.fillText('Storyboard   ·   '+project.fps+' fps   ·   '+shots.length+(shots.length===1?' shot':' shots')+(pages>1?'   ·   Page '+page+'/'+pages:''),margin,80);
  visible.forEach((shot,j)=>{
    const i=first+j, end=(shots[i+1]?.start??sceneLength())-1, frame=storyboardFrame(shot,end);
    const x=margin+(j%cols)*(width+gap),y=top+Math.floor(j/cols)*rowHeight;
    c.drawImage(exportCanvas(width,height,frame),x,y);
    c.strokeStyle='#bcb9ad';c.lineWidth=1;c.strokeRect(x+.5,y+.5,width-1,height-1);
    c.fillStyle='#202c31';c.font='bold 20px system-ui';
    c.fillText(fitLabel(c,(i+1)+'. '+shot.name,width),x,y+height+29);
    c.fillStyle='#43585b';c.font='16px system-ui';
    c.fillText('Frames '+(shot.start+1)+'–'+(end+1)+'   ·   Still '+(frame+1),x,y+height+53);
    c.font='15px monospace';c.fillText(storyboardTime(frame,project.fps),x,y+height+77);
  });
  return canvas;
}
$('storyPoster').onclick=()=>{
  if(playing)stop();
  pushUndo();project.shots??=[firstShot()];shotAt(frameIndex).poster=frameIndex;
  setStatus('Storyboard still set to frame '+(frameIndex+1));
};
$('storyExport').onclick=async()=>{
  const pages=storyboardPages(),page=+$('storyPage').value;
  try{
    const canvas=renderStoryboard(page);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!blob)throw Error('PNG encoding failed');
    const title=(project.name||'Untitled').replace(/[<>:"/\\|?*]/g,'-');
    downloadBlob(blob,title+' - Storyboard'+(pages>1?' - Page '+page:'')+'.png');
    setStatus('Storyboard PNG exported');
  }catch(error){setStatus('Storyboard export failed: '+error.message);}
};
