'use strict';
(async () => {
  const checks = [], report = result => fetch('/report',{method:'POST',body:JSON.stringify({...result,checks})});
  const check = (ok,label) => { if (!ok) throw Error(label + ' / ' + dictationStatus.textContent); checks.push(label); };
  const wait = ms => new Promise(resolve => setTimeout(resolve,ms));
  try {
    await $('newBtn').onclick(); $('scriptStarter').open = true;
    const original = snapshot();
    $('openScriptIdea').click();
    $('scriptPremise').value = 'Mina and Jules miss the last bus home.';
    $('writeIdeaDraft').click();
    check(!ideaDialog.open && document.activeElement === scriptField && !previewedScript && snapshot() === original &&
      scriptField.value.startsWith('Mina: We just missed the last bus home.') && scriptField.value.includes('Jules: How far is the walk?'),
      'Idea opens four editable lines for Mina and Jules before preview');
    scriptField.value = scriptField.value.replace('How far is the walk?', 'Shall we walk home together?');
    scriptField.dispatchEvent(new Event('input'));
    await $('previewScript').onclick();
    check(previewedScript.plan[1].caption === 'Shall we walk home together?', 'Voiced plan uses the corrected reply');
    await $('playScriptPreview').onclick();
    check(activeReview.sources.length === 4 && snapshot() === original,'Preview plays four lines and leaves original scene intact');
    $('closeScriptReview').click();
    await $('createScriptScene').onclick();
    check(project.figures[1].dialogue[0].name === 'Shall we walk home together?','Created scene includes the edited dialogue');
    const existing = scriptField.value;
    $('openScriptIdea').click(); $('scriptPremise').value = 'A new coffee shop opens.'; $('writeIdeaDraft').click();
    check(scriptField.value.startsWith(existing+'\n') && scriptField.value.includes('kettle'), 'Another idea appends a different draft');
    const clip = await synthesizeLine('The train is late. The train is late.', 'samir', 'en');
    const audio = effectContext(); await audio.resume();
    const dest = audio.createMediaStreamDestination();
    Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:async()=>dest.stream});
    Object.defineProperty(navigator,'language',{configurable:true,value:'en-GB'});
    scriptField.value = 'Jules:'; scriptField.setSelectionRange(6,6);
    await dictationButton.onclick();
    check(dictationStatus.textContent.includes('Listening in English'),'Offline English model and microphone ready');
    const player = audio.createBufferSource(); player.buffer=clip.buffer; player.connect(dest);
    player.start(audio.currentTime+.25);
    await wait(1000*clip.buffer.duration+750);
    dictationButton.click();
    for(let j=0; j<240 && dictation; j++) await wait(50);
    check(!dictation && dest.stream.getTracks()[0].readyState==='ended','Stop finalises the words and releases the microphone');
    const words=scriptField.value;
    check(/train/i.test(words) && /late/i.test(words) && words.startsWith('Jules: '),'Real recognition inserts the spoken words at the cursor: '+words);
    await report({ok:true});
  } catch(error) { await report({ok:false,error:String(error.stack||error)}); }
})();
