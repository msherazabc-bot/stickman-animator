'use strict';
(async () => {
  const checks = [];
  function check(ok, name) {
    if (!ok) throw Error(name + ' / ' + $('scriptPlanStatus').textContent);
    checks.push(name);
  }
  try {
    await $('newBtn').onclick();
    const original = snapshot();
    $('scriptStarter').open = true;
    check($('scriptVoices').checked && $('scriptVoices').checkVisibility(), 'Automatic voices on in Beginner');
    check($('scriptActing').checked && $('scriptActing').checkVisibility(), 'Automatic acting beside voices in Beginner');
    const field = $('draftScript');
    field.value = 'Mina: Ready?\nJules: I was born ready.';
    const abandoned = $('previewScript').onclick();
    field.dispatchEvent(new Event('input'));
    await abandoned;
    check($('createScriptScene').disabled && !previewedScript, 'Stale generation cannot install its preview');
    await $('previewScript').onclick();
    check(snapshot() === original && !$('createScriptScene').disabled, 'Rendering voices leaves the open project intact');
    const cut = previewedScript.plan[1].start;
    const beforeFrame = frameIndex, historyCount = undoStack.length;
    await $('playScriptPreview').onclick();
    check(reviewDialog.open && activeReview.sources.length === 2 && reviewPlay.textContent === 'Pause',
      'Review plays both character recordings');
    reviewPlay.click();
    check(activeReview.sources.length === 0 && reviewPlay.textContent === 'Play','Pause stops preview audio');
    function scrub(frame) {
      reviewSeek.value = frame;
      reviewSeek.dispatchEvent(new Event('input'));
      return reviewStage.toDataURL();
    }
    const wideStill = scrub(cut-1);
    const replyStill = scrub(cut);
    check(wideStill !== replyStill && $('scriptReviewStatus').textContent.includes('Jules'), 'Scrub crosses the reply cut');
    reviewPlay.click();
    check(activeReview.sources.length === 1,'Resume at the cut schedules only Jules');
    await new Promise((resolve,reject) => {
      const deadline = performance.now() + 8000;
      function ended() {
        if (reviewPlay.textContent === 'Replay') resolve();
        else if (performance.now() > deadline) reject(Error('Preview did not finish'));
        else setTimeout(ended,40);
      }
      ended();
    });
    reviewPlay.click();
    const replay = activeReview;
    check(replay.sources.length === 2 && replay.frame < cut,'Replay starts from Mina');
    const closed = new Promise(ok => reviewDialog.addEventListener('close',ok,{once:true}));
    $('closeScriptReview').click(); await closed;
    check(!activeReview && replay.sources.length === 0 && snapshot() === original &&
      frameIndex === beforeFrame && undoStack.length === historyCount,'Closing stops sound and preserves the open project, playhead and undo history');
    const plain = sceneFromScript(previewedScript.plan,project,structuredClone(previewedScript.figures),false);
    check(plain.figures.every(actor=>!actor.face?.length),'Acting off produces no Face cues');
    await $('createScriptScene').onclick();
    check(project.figures.length === 2 && project.figures.every(actor => actor.dialogue?.length === 1), 'Voiced project opens with both tracks');
    const [mina, jules] = project.figures, a = mina.dialogue[0], b = jules.dialogue[0];
    check(exportCanvas(stageW,stageH,cut-1).toDataURL() === wideStill &&
      exportCanvas(stageW,stageH,cut).toDataURL() === replyStill, 'Created scene matches both reviewed frames exactly');
    check(a.subtitle === 'Ready?' && b.subtitle === 'I was born ready.' &&
      a.speechVoice === 'mina' && b.speechVoice === 'samir', 'Mina and Jules each use their own dialogue and voice');
    check(a.end < cut && b.start === cut && project.shots[1].start === cut && project.captions[1].start === cut &&
      shotAt(cut-1).zoom === 1 && shotAt(cut).zoom > 1, 'Audio, reply bubble and camera switch on the planned frame');
    check([a,b].every(line => line.mouth.some(value => value > .2) && line.speechLang === 'en'), 'Lip-sync baked for both speakers');
    const question = faceAt(mina, a.start).look;
    const glance = jules.face.find(cue=>cue.look);
    const nod = jules.face.find(cue=>cue.nod);
    check(question.x > 0 && question.brow === 'One raised' && faceAt(mina,cut).look.brow === 'Relaxed',
      'Mina looks toward Jules and releases her raised brow');
    check(glance.frame > a.end && glance.frame < cut && faceAt(jules,glance.frame).look.x < 0,
      'Jules meets her gaze in the pause');
    check(nod.frame === cut && jules.face.filter(cue=>cue.nod).length === 1 &&
      faceAt(jules,cut+Math.floor(nod.nod/2)).dip > .75,'One nod during the reply');
    check(sceneLength() === sceneLength(plain,0,0), 'Acting preserves the planned duration');
    const originalActing = snapshot();
    const nodPeak = cut + Math.floor(nod.nod/2);
    const actedFrame = exportCanvas(270,480,nodPeak).toDataURL();
    $('figureSel').value = '1';
    $('figureSel').dispatchEvent(new Event('change'));
    seekFrame(cut);
    $('removeFace').click();
    check(!jules.face.some(cue=>cue.nod) && exportCanvas(270,480,nodPeak).toDataURL() !== actedFrame &&
      jules.dialogue[0].start === cut && project.shots[1].start === cut, 'Removing the nod changes the picture and preserves the voice and cut');
    await openProject(JSON.parse(originalActing));
    check(exportCanvas(270,480,nodPeak).toDataURL() === actedFrame,'Reopened acting matches the editor frame');
    $('playBtn').click();
    check(playing, 'Voiced scene plays from the editor');
    $('stopBtn').click();
    await openProject(JSON.parse(snapshot()));
    check([a,b].every(line => getEffectBuffer(line.source)?.duration > .2), 'Both recordings reopen from embedded audio');
    const film = sceneFilm(0, sceneLength()-1, project.fps);
    const canvas = document.createElement('canvas');
    canvas.width = 540; canvas.height = 960;
    const movie = await encodeTimedFilm(canvas, film, true);
    check(movie?.type.startsWith('video/mp4'), 'Voiced MP4 exported');
    const rate = 48000;
    const mix = new OfflineAudioContext(2, Math.ceil(film.duration * rate), rate);
    film.schedule(mix, mix.destination, 0, film.duration, 0);
    const expected = (await mix.startRendering()).getChannelData(0);
    const decoded = (await mix.decodeAudioData(await movie.arrayBuffer())).getChannelData(0);
    // AAC encoders can add a short lead-in. Compare each line's energy contour to the editor mix.
    const rms = (samples,start,count) => {
      let sum = 0;
      for (let i = start; i < start + count; i++) sum += (samples[i] || 0) ** 2;
      return Math.sqrt(sum / count);
    };
    for (const line of [a,b]) {
      const start = Math.round(rate * line.start / project.fps);
      const length = Math.round(rate * getEffectBuffer(line.source).duration);
      let error = Infinity;
      for (let delay = -1920; delay <= 1920; delay += 120) {
        let difference = 0, total = 0;
        for (let i = 0; i + 480 <= length; i += 480) {
          const signal = rms(expected,start+i,480);
          difference += Math.abs(signal-rms(decoded,start+i+delay,480)); total += signal;
        }
        if (total > .1) error = Math.min(error,difference/total);
      }
      check(error < .25, 'Decoded MP4 matches spoken line ' + line.subtitle);
    }
    const file = await encodeFile(movie);
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks,
      cutFrame:cut+1,cutSeconds:cut/project.fps,duration:film.duration,movie:file.data.split(',')[1]})});
  } catch(error) {
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:String(error.stack||error)})});
  }
})();
