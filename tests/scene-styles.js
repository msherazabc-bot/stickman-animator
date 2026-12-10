'use strict';
(async () => {
  const checks = [];
  function check(value, label) {
    if (!value) throw Error(label);
    checks.push(label);
  }
  const select = style => {
    $('sceneStyle').value = style;
    $('sceneStyle').dispatchEvent(new Event('change'));
  };
  const makeCanvas = (width, height) => Object.assign(document.createElement('canvas'), {width, height});
  async function verifyMovie(film, canvas, frames, style) {
    const blob = await encodeTimedFilm(canvas, film, true);
    check(blob?.type.startsWith('video/mp4'), style + ' MP4 encoded');
    const player = document.createElement('video');
    const url = URL.createObjectURL(blob);
    try {
      const ready = new Promise((ok, fail) => { player.onloadeddata = ok; player.onerror = fail; });
      player.src = url;
      await ready;
      check(Math.abs(player.duration - film.duration) < 1 / film.fps, style + ' movie duration');
      const c = canvas.getContext('2d');
      for (const frame of frames) {
        const time = frame / project.fps;
        const seek = new Promise(ok => { player.onseeked = ok; });
        player.currentTime = time;
        await seek;
        film.draw(c, canvas.width, canvas.height, film.frameAt(time));
        const expected = c.getImageData(0, 0, canvas.width, canvas.height).data;
        c.drawImage(player, 0, 0);
        const decoded = c.getImageData(0, 0, canvas.width, canvas.height).data;
        const difference = decoded.reduce((sum, v, i) => sum + Math.abs(v - expected[i]), 0) / decoded.length;
        check(difference < 7, style + ' decoded frame ' + (frame + 1) + ' matches preview');
      }
    } finally {
      player.removeAttribute('src'); player.load(); URL.revokeObjectURL(url);
    }
  }
  try {
    await $('newBtn').onclick();
    $('scriptStarter').open = true;
    $('scriptVoices').checked = false;
    $('scriptActing').checked = false;
    const missedBus = document.body.dataset.printStyles === 'true';
    const styles = missedBus ? ['blueprint','newsprint'] : ['whiteboard','pixel','retro'];
    if (missedBus) {
      $('openScriptIdea').click();
      $('scriptPremise').value = 'Mina and Jules miss the last bus home.';
      $('writeIdeaDraft').click();
      check(scriptField.value.includes('Jules: How far is the walk?'), 'Missed-bus draft is editable');
      scriptField.value = scriptField.value.replace('How far is the walk?', 'Shall we walk home together?');
      scriptField.dispatchEvent(new Event('input'));
    } else {
      $('draftScript').value = 'Mina: Ready?\nJules: I was born ready.';
    }
    await $('previewScript').onclick();
    await $('createScriptScene').onclick();
    if (missedBus) check(project.captions.some(c => c.text === 'Shall we walk home together?'), 'Scene uses the edited reply');
    const original = snapshot();
    const reference = exportCanvas(270, 480, 9).toDataURL();
    const cut = project.shots[1].start, frames = [9, cut + 6];
    const comparison = makeCanvas(styles.length * 360 + 24, 1356);
    const sheet = comparison.getContext('2d');
    sheet.fillStyle = '#f3f0e9'; sheet.fillRect(0, 0, comparison.width, comparison.height);
    sheet.fillStyle = '#202c31'; sheet.font = 'bold 34px system-ui';
    sheet.fillText(missedBus ? 'Mina and Jules miss the last bus' : 'Mina and Jules', 24, 48);
    sheet.font = '18px system-ui'; sheet.fillText('Opening wide shot and reply close-up', 25, 82);
    const appearances = new Set([reference]);
    const thumb = () => thumbnailFor(9).querySelector('canvas').toDataURL();
    const originalThumb = thumb();
    for (const [col, style] of styles.entries()) {
      select(style);
      const label = $('sceneStyle').selectedOptions[0].textContent;
      check($('sceneStyle').checkVisibility() && project.sceneStyle === style, label + ' accessible from stage');
      const image = exportCanvas(270, 480, 9).toDataURL();
      appearances.add(image);
      check(thumb() !== originalThumb, label + ' updates timeline thumbnails');
      const saved = JSON.parse(snapshot());
      check(sceneTemplate(saved).sceneStyle === style, label + ' retained in template');
      delete saved.sceneStyle;
      check(JSON.stringify(saved) === original, label + ' preserves original animation data');
      await openProject(JSON.parse(snapshot()));
      check($('sceneStyle').value === style && image === exportCanvas(270, 480, 9).toDataURL(), label + ' reopens identically');
      const x = 24 + col * 360;
      sheet.font = 'bold 23px system-ui'; sheet.fillText(label, x, 122);
      for (const [row, frame] of frames.entries()) {
        const still = exportCanvas(540, 960, frame);
        sheet.drawImage(still, x, 140 + row * 604, 336, 597);
      }
      const seq = await sequenceFilm([{scene:JSON.parse(snapshot())}], new AbortController().signal, () => {});
      const canvas = makeCanvas(270, 480);
      seq.draw(canvas.getContext('2d'), 270, 480, seq.frameAt(frames[0] / project.fps));
      check(canvas.toDataURL() === image, label + ' Sequence matches scene');
      await verifyMovie(sceneFilm(0,sceneLength()-1,project.fps), canvas, [cut-1,cut+1], label);
      select('original');
      check(exportCanvas(270,480,9).toDataURL() === reference, label + ' returns to Original');
      $('undoBtn').click();
      check($('sceneStyle').value === style, label + ' Undo restores selection');
    }
    check(appearances.size === styles.length + 1, 'Each preset and the original render differently');
    await fetch('/report',{method:'POST', body:JSON.stringify({ok:true,checks,inspection:comparison.toDataURL().split(',')[1]})});
  } catch (error) {
    await fetch('/report',{method:'POST', body:JSON.stringify({ok:false,checks,error:String(error.stack || error)})});
  }
})();
