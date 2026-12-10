'use strict';

let englishModelBytes, englishModelReady;
function registerEnglishDictationModel(encoded) {
  englishModelBytes = Uint8Array.fromBase64 ? Uint8Array.fromBase64(encoded) : Uint8Array.from(atob(encoded), ch => ch.charCodeAt(0));
}
function loadDictationFile(file) {
  return new Promise((resolve, reject) => {
    const tag = document.createElement('script');
    tag.src = 'voice-packs/dictation/' + file;
    tag.onload = () => { tag.remove(); resolve(); };
    tag.onerror = () => { tag.remove(); reject(Error('Could not load ' + file + ' from the local dictation pack.')); };
    document.head.append(tag);
  });
}
function loadEnglishModel() {
  if (englishModelReady) return englishModelReady;
  englishModelReady = (async () => {
    await Promise.all([window.Vosk || loadDictationFile('vosk.js'), englishModelBytes || loadDictationFile('english.js')]);
    const model = new Vosk.Model(englishModelBytes, -1);
    try {
      await new Promise((resolve, reject) => {
        const fail = message => { clearTimeout(timer); reject(Error(message?.error || 'The English dictation model could not start.')); };
        const timer = setTimeout(fail,60000);
        model.on('error',fail);
        model.on('load',message => { clearTimeout(timer); if (message.result) resolve(); else fail(); });
      });
      return model;
    } catch (error) { model.terminate(); throw error; }
  })().catch(error => { englishModelReady = null; throw error; });
  return englishModelReady;
}

// Keep microphone capture and recognition local, including when index.html is opened from disk.
async function startEnglishDictation() {
  let stream, source, processor, engine, audio, stopTimer, stopping = false;
  const session = {
    abort() { release(); },
    stop() {
      if (stopping) return;
      stopping = true;
      disconnect();
      if (!engine) { done('Dictation stopped.'); return; }
      dictationStatus.textContent = 'Finishing the last words…';
      stopTimer = setTimeout(() => done('Recognition timed out. Please try again.'),12000);
      engine.retrieveFinalResult();
    }
  };
  const current = () => dictation === session;
  function disconnect() {
    if (processor) { processor.onaudioprocess = null; processor.disconnect(); }
    source?.disconnect();
    stream?.getTracks().forEach(track => track.stop());
    if (audio && audio.state !== 'closed') audio.close().catch(() => {});
    processor = source = audio = null;
  }
  function release() {
    clearTimeout(stopTimer); disconnect(); engine?.remove(); engine = null;
  }
  function done(message) {
    if (!current()) return;
    finishScriptDictation(session,message); release();
  }
  dictation = session;
  dictationButton.textContent = 'Stop dictation';
  dictationButton.setAttribute('aria-pressed','true');
  dictationStatus.textContent = 'Loading English dictation and requesting microphone access…';
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw Error('Microphone access is unavailable. Open the local editor in Edge or Chrome.');
    const capture = navigator.mediaDevices.getUserMedia({audio:true}).then(value => {
      if (!current()) value.getTracks().forEach(track => track.stop());
      else stream = value;
    });
    const [model] = await Promise.all([loadEnglishModel(),capture]);
    if (!current()) return;
    audio = new AudioContext({sampleRate:16000});
    await audio.resume();
    if (!current()) return;
    engine = new model.KaldiRecognizer(audio.sampleRate);
    let heard = false;
    engine.on('error', () => done('The recognizer stopped. Click Speech to text to try again.'));
    engine.on('partialresult', ({result}) => {
      if (current() && !stopping && result.partial) dictationStatus.textContent = result.partial;
    });
    engine.on('result', ({result}) => {
      if (!current()) return;
      const text = result.text.trim();
      if (text && !insertDictatedText(text)) { done('Script is full. Shorten it before dictating more.'); return; }
      heard ||= !!text;
      if (result.final && stopping) done(heard ? 'Dictation finished. You can edit the script.' : 'No words recognised. Check the microphone and try again.');
      else if (!stopping) dictationStatus.textContent = 'Listening in English…';
    });
    source = audio.createMediaStreamSource(stream);
    processor = audio.createScriptProcessor(4096,1,1);
    processor.onaudioprocess = event => {
      if (current() && !stopping) engine.acceptWaveform(event.inputBuffer);
    };
    source.connect(processor); processor.connect(audio.destination);
    dictationStatus.textContent = 'Listening in English… Speak, then pause or choose Stop dictation.';
  } catch (error) {
    done(error.name === 'NotAllowedError' ? 'Microphone access was denied. Allow this editor in your browser’s microphone settings.' :
      error.name === 'NotFoundError' ? 'No microphone found. Connect one and try again.' : error.message);
  }
}
