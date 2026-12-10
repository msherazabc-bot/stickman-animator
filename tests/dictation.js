'use strict';
(async () => {
  const checks = [];
  const check = (ok,label) => { if (!ok) throw Error(label); checks.push(label); };
  let instance;
  class Recognition {
    constructor(){ instance=this; }
    start(){}
    stop(){ this.onend(); }
    abort(){ this.onend(); }
  }
  const result = (text,isFinal) => Object.assign([{transcript:text}],{isFinal});
  try {
    await $('newBtn').onclick(); $('scriptStarter').open=true;
    const nativeRecognition = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
    Object.defineProperty(navigator,'language',{configurable:true,value:'fr-FR'});
    Object.defineProperty(window,'SpeechRecognition',{configurable:true,value:Recognition});
    check($('recordScript').nextElementSibling===dictationButton,'Speech to text is beside Record script');
    scriptField.value='Mina: Ready?\nJules:';
    $('scriptVoices').checked=false;
    scriptField.setSelectionRange(6,scriptField.value.indexOf('\n'));
    dictationButton.click();
    check(document.activeElement===scriptField && dictationButton.textContent==='Stop dictation','Dictation targets the script box');
    instance.onresult({resultIndex:0,results:[result('all set',false)]});
    check(scriptField.value.includes('Ready?') && dictationStatus.textContent==='all set','Interim result leaves editable script intact');
    instance.onresult({resultIndex:0,results:[result('All set?',true)]});
    instance.onresult({resultIndex:0,results:[result('All set?',true)]});
    check(scriptField.value==='Mina: All set?\nJules:','Final result replaces selected words once');
    scriptField.setSelectionRange(scriptField.value.length,scriptField.value.length);
    instance.onresult({resultIndex:1,results:[result('All set?',true),result('Almost.',true)]});
    dictationButton.click();
    check(scriptField.value.endsWith('Jules: Almost.') && !dictation,'Second spoken line is editable after stopping');
    scriptField.value=scriptField.value.replace('Almost.','Absolutely.');
    scriptField.dispatchEvent(new Event('input'));
    await $('previewScript').onclick();
    check(previewedScript.plan[1].name==='Jules' && previewedScript.plan[1].caption==='Absolutely.','Corrected words reach the shot plan');
    dictationButton.click();
    instance.onerror({error:'not-allowed'}); instance.onend();
    check(dictationStatus.textContent.includes('permission') && scriptField.value.endsWith('Absolutely.'),'Permission denial preserves the script');
    check(tryLocalEnglish && dictationStatus.textContent.includes('local English'),'Service failure offers the bundled recognizer');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks,nativeRecognition})});
  } catch(error) {
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:String(error.stack||error)})});
  }
})();
