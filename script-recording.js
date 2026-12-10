'use strict';

const scriptMic = $('scriptMic');
let scriptTake;

// Keep the original take on one time axis. Only split where speech resumes after a pause.
function recordedTurnStarts(buffer, fps) {
  const samples = buffer.getChannelData(0), hop = Math.max(1, Math.round(buffer.sampleRate * .02));
  const levels = [];
  for (let from = 0; from < samples.length; from += hop) {
    const end = Math.min(from + hop, samples.length);
    let energy = 0;
    for (let i = from; i < end; i++) energy += samples[i] * samples[i];
    levels.push(Math.sqrt(energy / (end - from)));
  }
  const sorted = [...levels].sort((a,b) => a-b);
  const threshold = Math.max(.0035, Math.min(.025, 3 * sorted[Math.floor(sorted.length * .18)]));
  const starts = [0];
  let lastSpeech = -1, run = 0;
  for (let i = 0; i < levels.length; i++) {
    if (levels[i] < threshold) { run = 0; continue; }
    run++;
    if (run < 3) continue;
    const onset = (i - 2) * hop / buffer.sampleRate;
    if (run === 3 && lastSpeech >= 0 && onset - lastSpeech >= .75) {
      const frame = Math.max(0, Math.floor((onset - .06) * fps));
      if (frame > starts.at(-1)) starts.push(frame);
    }
    lastSpeech = i * hop / buffer.sampleRate;
  }
  if (lastSpeech < 0) throw Error('No voice detected. Check the microphone and try again.');
  return starts;
}

function stopScriptMic(take) {
  clearTimeout(take?.timer);
  if (take?.recorder?.state === 'recording') take.recorder.stop();
  take?.stream?.getTracks().forEach(track => track.stop());
}
function discardScriptTake() {
  const take = scriptTake;
  scriptTake = null;
  stopScriptMic(take);
  const player = $('scriptMicAudio');
  player.pause(); player.removeAttribute('src'); player.load(); player.hidden = true;
  if (take?.url) URL.revokeObjectURL(take.url);
  $('scriptMicTurns').replaceChildren();
  $('scriptMicUse').hidden = $('scriptMicStop').hidden = true;
  $('scriptMicStart').disabled = false;
  $('scriptMicStart').textContent = 'Start recording';
}
function renderRecordedTurns() {
  const take = scriptTake;
  if (!take?.starts) return;
  const names = [...new Set($('scriptMicNames').value.split(',').map(s => s.trim()).filter(Boolean))];
  if (!names.length) names.push('Narrator');
  const list = $('scriptMicTurns');
  list.replaceChildren();
  take.starts.forEach((start,i) => {
    const select = document.createElement('select');
    select.setAttribute('aria-label','Speaker for turn ' + (i+1));
    for (const name of names) select.add(new Option(name,name));
    select.value = names[i % names.length];
    const item = document.createElement('li');
    item.append((start / take.fps).toFixed(1) + 's · ', select);
    list.append(item);
  });
}
$('scriptMicNames').onchange = renderRecordedTurns;
$('recordScript').onclick = () => {
  if (playing) stop();
  stopEffectPreview(); stopSpeechPreview(); discardScriptTake();
  $('scriptMicStatus').textContent = '';
  scriptMic.showModal();
};
$('scriptMicClose').onclick = () => scriptMic.close();
scriptMic.addEventListener('close', () => { if (!scriptMic.open) discardScriptTake(); });

$('scriptMicStart').onclick = async () => {
  discardScriptTake();
  const take = scriptTake = {scene:project, fps:project.fps};
  const current = () => scriptTake === take && scriptMic.open;
  function failed(message) {
    if (!current()) return;
    discardScriptTake(); $('scriptMicStatus').textContent = message;
  }
  $('scriptMicStart').disabled = true;
  $('scriptMicStatus').textContent = 'Waiting for microphone access…';
  try {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw Error();
    const stream = await navigator.mediaDevices.getUserMedia({audio:true});
    if (!current()) { stream.getTracks().forEach(track => track.stop()); return; }
    take.stream = stream;
    const recorder = take.recorder = new MediaRecorder(stream), chunks = [];
    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
    recorder.onerror = () => failed('Recording failed. Check the microphone and try again.');
    recorder.onstop = async () => {
      stopScriptMic(take);
      if (!current()) return;
      $('scriptMicStop').hidden = true;
      $('scriptMicStatus').textContent = 'Finding pauses…';
      try {
        const file = new File(chunks,'Script recording',{type:recorder.mimeType});
        const buffer = await effectContext().decodeAudioData(await file.arrayBuffer());
        const starts = recordedTurnStarts(buffer, take.fps);
        const asset = await encodeFile(file);
        if (!current()) return;
        Object.assign(take,{buffer,starts,asset,url:URL.createObjectURL(file)});
        $('scriptMicAudio').src = take.url;
        $('scriptMicAudio').hidden = $('scriptMicUse').hidden = false;
        renderRecordedTurns();
        $('scriptMicStart').disabled = false;
        $('scriptMicStart').textContent = 'Record again';
        $('scriptMicStatus').textContent = 'Listen back and check the speaker for each turn.';
      } catch (error) { failed(error.message || 'Could not read the recording. Try again.'); }
    };
    recorder.start();
    $('scriptMicStop').hidden = false;
    $('scriptMicStatus').textContent = 'Recording…';
    take.timer = setTimeout(() => stopScriptMic(take),60000);
  } catch { failed('Microphone unavailable. Allow microphone access in your browser and try again.'); }
};
$('scriptMicStop').onclick = () => stopScriptMic(scriptTake);
$('scriptMicUse').onclick = () => {
  const take = scriptTake;
  if (!take?.starts) return;
  if (project !== take.scene || project.fps !== take.fps) {
    $('scriptMicStatus').textContent = 'Project or frame rate changed. Record again for the current scene.';
    return;
  }
  const count = Math.ceil(take.buffer.duration * take.fps), source = crypto.randomUUID();
  const selects = $('scriptMicTurns').querySelectorAll('select');
  const envelope = {};
  bakeLine(envelope,take.buffer);
  const plan = take.starts.map((start,index) => {
    const name = selects[index].value, end = (take.starts[index+1] ?? count) - 1;
    const cue = {source, start, end, offset:start/take.fps, volume:1, subtitle:'',
      name:name + ' · take ' + (index+1), mouth:[...envelope.mouth]};
    const beat = {start,end,caption:'',recording:{cue,asset:take.asset}};
    return {name,start,end,wide:index===0,caption:'',beats:[beat]};
  });
  clearScriptPreview();
  showScriptPlan(plan,castForScript(plan,project),project,take.fps,'Your microphone recording.');
  $('scriptVoices').disabled = true;
  $('previewScript').disabled = !scriptField.value.trim();
  scriptMic.close();
};

// Dictation writes into the same textarea as keyboard input. Keep interim results
// separate so a recognition revision cannot overwrite the user's corrections.
const dictationButton = $('dictateScript');
const dictationStatus = $('dictationStatus');
let dictation = null;

let tryLocalEnglish = false;
function finishScriptDictation(recognizer, message) {
  if (dictation !== recognizer) return;
  dictation = null;
  dictationButton.textContent = 'Speech to text';
  dictationButton.setAttribute('aria-pressed','false');
  dictationStatus.textContent = message;
}
function abortScriptDictation() {
  if (!dictation) return;
  const recognizer = dictation;
  finishScriptDictation(recognizer,'');
  recognizer.abort();
}
function insertDictatedText(text) {
  const {value, selectionStart:start, selectionEnd:end} = scriptField;
  // Space Latin-script words and numbers, but keep unspaced CJK phrases together.
  const word = /[\p{L}\p{N}]/u, unspaced = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
  const gap = (left,right) => left && right && !unspaced.test(left) && !unspaced.test(right) &&
    word.test(right) && /[\p{L}\p{N}.!?,:;]/u.test(left) ? ' ' : '';
  const insert = gap(value[start-1],text[0]) + text + gap(text.at(-1),value[end]);
  if (value.length - (end-start) + insert.length > scriptField.maxLength) return false;
  scriptField.setRangeText(insert,start,end,'end');
  scriptField.dispatchEvent(new Event('input',{bubbles:true}));
  return true;
}
dictationButton.onclick = () => {
  scriptField.focus();
  if (dictation) {
    dictation.stop();
    return;
  }
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (playing) stop();
  stopEffectPreview(); stopSpeechPreview();
  if (tryLocalEnglish || !Recognition || /^en\b/i.test(navigator.language || 'en')) return startEnglishDictation();
  let recognizer;
  try {
    recognizer = new Recognition();
    dictation = recognizer;
    recognizer.lang = navigator.language || 'en';
    recognizer.continuous = true;
    recognizer.interimResults = true;
    let committed = 0;
    recognizer.onresult = event => {
      if (dictation !== recognizer) return;
      const pending = [];
      for (let i = Math.max(event.resultIndex, committed); i < event.results.length; i++) {
        const result = event.results[i], text = result[0].transcript.trim();
        if (!result.isFinal) { pending.push(text); continue; }
        if (text && !insertDictatedText(text)) {
          abortScriptDictation();
          dictationStatus.textContent = 'Script is full. Shorten the text before dictating more.';
          return;
        }
        committed = i + 1;
      }
      dictationStatus.textContent = pending.join(' ') || 'Listening…';
    };
    recognizer.onerror = event => {
      const reason = event.error === 'not-allowed' ? 'Microphone permission was denied.' :
        event.error === 'no-speech' ? 'No speech was heard.' :
        event.error === 'audio-capture' ? 'Microphone unavailable.' : 'Browser dictation is unavailable.';
      tryLocalEnglish = true;
      finishScriptDictation(recognizer,reason + ' Click Speech to text to try local English recognition.');
    };
    recognizer.onend = () => finishScriptDictation(recognizer, committed ? 'Dictation finished. You can edit the script.' : 'Dictation stopped.');
    recognizer.start();
    dictationButton.textContent = 'Stop dictation';
    dictationButton.setAttribute('aria-pressed','true');
    dictationStatus.textContent = 'Listening…';
  } catch {
    tryLocalEnglish = true;
    if (recognizer) finishScriptDictation(recognizer,'Click Speech to text to try local English recognition.');
    else return startEnglishDictation();
  }
};
// Other playback and microphone controls must never feed audio back into the script.
document.addEventListener('click', event => {
  if (dictation && event.target.closest('button') && !dictationButton.contains(event.target)) abortScriptDictation();
}, true);
$('scriptStarter').addEventListener('toggle', () => { if (!$('scriptStarter').open) abortScriptDictation(); });
window.addEventListener('pagehide',abortScriptDictation);
