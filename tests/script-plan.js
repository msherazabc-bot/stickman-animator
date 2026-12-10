'use strict';
(async () => {
  const checks = [];
  function check(value, name) {
    if (!value) throw Error(name);
    checks.push(name);
  }
  const enter = text => {
    $('draftScript').value = text;
    $('draftScript').dispatchEvent(new Event('input'));
    $('previewScript').click();
  };
  try {
    await $('coffeeDemo').onclick();
    stop();
    const original = snapshot();
    $('scriptStarter').open = true;
    $('scriptVoices').checked = false;
    enter('Mina: Ready?\nJules:');
    check($('createScriptScene').disabled, 'Incomplete line leaves Create disabled');
    enter('Mina: Ready?\n\nJules: I was born ready.');
    check($('scriptPlanShots').children.length === 2 && snapshot() === original, 'Preview lists two shots and preserves the open project');
    await $('playScriptPreview').onclick();
    check(activeReview.part.scene.figures.some(actor=>actor.face?.length) && !activeReview.audio,'Silent preview with acting');
    $('closeScriptReview').click();
    $('scriptActing').click();
    check(!$('createScriptScene').disabled, 'Acting can be switched after preview');
    await $('createScriptScene').onclick();
    check(project.figures.every(actor=>!actor.face?.length), 'Silent plan opens without acting when unchecked');
    const [wide, close] = project.shots;
    check(wide.zoom === 1 && close.zoom > 1 && close.start === project.captions[1].start, 'Camera cuts on the reply');
    check(project.figures.length === 2 && project.captions[1].speaker === project.figures[1].id, 'Speech bubbles attached to matching speakers');
    seekFrame(close.start);
    const still = exportCanvas(360,360,frameIndex).toDataURL();
    check(renderStoryboard(1).width > 720, 'Both shots appear in the exported storyboard');
    const saved = snapshot();
    $('undoBtn').click();
    check(project.name === JSON.parse(original).name && project.shots.length === JSON.parse(original).shots.length, 'Undo returns to the original project');
    await openProject(JSON.parse(saved));
    check(exportCanvas(360,360,close.start).toDataURL() === still, 'Reopened scene reproduces the reply frame');
    $('playBtn').click();
    check(playing, 'Preview plays the generated scene');
    $('stopBtn').click();
    $('phrase').selectedIndex = 1;
    $('phrase').dispatchEvent(new Event('change'));
    $('phraseText').value = 'Give me a moment.';
    $('retime').click();
    check(project.captions[1].text === 'Give me a moment.', 'Timed phrases can edit the generated reply');
    const inspection = renderStoryboard(1).toDataURL().split(',')[1];
    $('scriptActing').click();
    enter('Mina：こんにちは？\nOsaka: سلام\nAn unnamed line.');
    await $('createScriptScene').onclick();
    check(project.figures.length === 3 && project.shots.every((shot,index) =>
      project.figures.filter(actor => actorOnStage(actor,shot.start)).length === 1 &&
      actorOnStage(project.figures[index],shot.start)), 'Three speakers, multilingual dialogue and unnamed narration');
    check(project.figures.every(actor=>(actor.face||[]).every(cue=>!cue.look?.x)) &&
      project.figures[0].face[0].look.brow === 'One raised' && project.figures[1].face.some(cue=>cue.nod),
      'Silent multilingual script reacts to a question while solo shots keep gaze centred');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks,inspection})});
  } catch(error) {
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:error.stack})});
  }
})();
