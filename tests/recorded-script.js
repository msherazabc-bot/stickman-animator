'use strict';
(async () => {
  const checks = [];
  function check(ok, name) {
    if (!ok) throw Error(name + ' · ' + $('scriptMicStatus').textContent + ' · ' + $('scriptPlanStatus').textContent);
    checks.push(name);
  }
  const wait = ms => new Promise(resolve => setTimeout(resolve,ms));
  try {
    await $('newBtn').onclick(); $('scriptStarter').open = true;
    $('draftScript').value = 'Mina: Haha!\nJules: [laugh 2] You got me.';
    await $('previewScript').onclick();
    const draft = previewedScript;
    check(draft.plan.length === 2 && draft.plan[1].beats.length === 2,'Standalone and inline laugh keep one shot per script line');
    await $('playScriptPreview').onclick();
    check(activeReview.sources.length === 3,'Two recorded laughs and spoken words in preview');
    $('closeScriptReview').click();
    await $('createScriptScene').onclick();
    const [a,b] = project.figures, [laugh,reply] = b.dialogue;
    check(a.dialogue[0].source === 'laugh1' && laugh.source === 'laugh2' && reply.name === 'You got me.' &&
      laugh.end < reply.start && shotAt(reply.start) === shotAt(laugh.start),'Correct recordings and uninterrupted shot');
    check(b.face.some(c=>c.frame===laugh.start && c.reaction?.name==='Soft laugh') &&
      project.captions.every(c=>!c.text.includes('[')), 'Soft laugh and clean speech bubbles');
    await openProject(JSON.parse(snapshot()));
    const spoken = getEffectBuffer(reply.source), laughAudio = getEffectBuffer('laugh2');
    const ctx = effectContext(); await ctx.resume();
    const beforeRecording = snapshot();
    const dest = ctx.createMediaStreamDestination();
    Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:async()=>dest.stream});
    $('recordScript').click(); await $('scriptMicStart').onclick();
    const start = ctx.currentTime + .1;
    for (const [buffer,when,offset,len] of [[spoken,start,0,.45],[laughAudio,start+1.65,.7,.75]]) {
      const source = ctx.createBufferSource(); source.buffer = buffer; source.connect(dest); source.start(when,offset,len);
    }
    await wait(2700); $('scriptMicStop').click();
    for (let n = 0; n < 160 && $('scriptMicUse').hidden; n++) await wait(50);
    const selects = $('scriptMicTurns').querySelectorAll('select');
    check(selects.length === 2 && selects[0].value === 'Mina' && selects[1].value === 'Jules' &&
      dest.stream.getTracks()[0].readyState === 'ended','Microphone released and real pause makes two turns');
    const take = scriptTake;
    $('scriptMicUse').click();
    check($('scriptVoices').disabled && snapshot() === beforeRecording,'Recorded plan leaves the current project intact');
    await $('playScriptPreview').onclick();
    check(activeReview.sources.length === 2,'Microphone take plays both assigned turns');
    $('closeScriptReview').click();
    await $('createScriptScene').onclick();
    await openProject(JSON.parse(snapshot()));
    const turns = project.figures.map(actor=>actor.dialogue[0]);
    check(turns[0].source === turns[1].source && turns[1].start === project.shots[1].start &&
      turns[1].offset === turns[1].start/project.fps && project.captions.length === 0 &&
      Object.keys(project.dialogueAssets).length === 1, 'Original audio stored once, cuts align, no invented captions');
    const film = sceneFilm(0,sceneLength()-1,project.fps), canvas = document.createElement('canvas');
    canvas.width = 270; canvas.height = 480;
    const movie = await encodeTimedFilm(canvas,film,true);
    const actual = await ctx.decodeAudioData(await movie.arrayBuffer());
    const samples = actual.getChannelData(0), input = take.buffer.getChannelData(0);
    for (const [from,to,label] of [[.2,.5,'spoken line'],[1.9,2.3,'natural laugh']]) {
      const rms = (data,rate) => Math.sqrt(data.subarray(Math.round(from*rate),Math.round(to*rate))
        .reduce((sum,v)=>sum+v*v,0)/((to-from)*rate));
      const level = rms(samples,actual.sampleRate), reference = rms(input,take.buffer.sampleRate);
      check(level > .005 && level/reference > .45 && level/reference < 1.7,'Decoded MP4 preserves the ' + label);
    }
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  } catch(error) {
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:String(error.stack||error)})});
  }
})();
