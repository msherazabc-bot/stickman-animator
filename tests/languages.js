'use strict';
(async()=>{
  const checks=[],clips=[];
  const change=(id,v)=>{$(id).value=v;$(id).dispatchEvent(new Event('change'));};
  function check(ok,label){if(!ok)throw Error(label+' / '+speechHint.textContent);checks.push(label);}
  try{
    await $('benchDemo').onclick();stop();$('lineSpeaker').closest('details').open=true;
    check($('speechLang').checkVisibility() && $('speechLang').value==='auto','Auto language available in Beginner');
    check(speechLocale('東京','auto')==='zh'&&speechLocale('東京','ja')==='ja','Kanji override');
    check(speechLocale('آپ کیسے ہیں؟','auto')==='ur' && speechLocale('مرحبا يا صديقي','auto')==='ar' &&
      speechLocale('سلام','ur')==='ur' && speechLocale('नमस्ते','auto')==='hi','Urdu, Arabic and Devanagari detection');
    for(const [speaker,i,profile,choice,lang,text] of [
      [0,0,'mina','auto','ja','こんにちは、元気ですか？'],
      [1,80,'hana','auto','zh','你好，今天过得怎么样？'],
      [0,162,'hana','ja','ja','東京駅'],
      [1,510,'mina','zh','zh','很高兴认识你。'],
      [1,162,'osaka','auto','hi','नमस्ते, आप कैसे हैं?'],
      [0,80,'hana','hi','hi','मैं ठीक हूँ, धन्यवाद।'],
      [0,596,'samir','auto','ur','آپ کیسے ہیں؟'],
      [1,596,'mina','ur','ur','میں ٹھیک ہوں، شکریہ۔'],
      [0,510,'mina','en','en','What a wonderful day.'],
      [1,0,'hana','ar','ar','مرحبا يا صديقي']
    ]){
      change('lineSpeaker',speaker);seekFrame(i);change('typedVoice',profile);change('speechLang',choice);
      $('lineText').value=text;
      await $('hearSpeech').onclick();
      check(spokenPreview && speechHint.textContent.includes(speechLanguages[lang]),'Preview '+profile+' '+lang);
      const buffer=spokenPreview.buffer;
      await $('addSpeech').onclick();
      const line=dialogueAt(curFig(),i);
      check(line?.speechLang===lang && line.speechVoice===profile && line.subtitle===text && line.mouth.some(v=>v>.15) &&
        getEffectBuffer(line.source)===buffer && buffer.duration>.25 && buffer.duration<8,'Placed preview with lip-sync '+text);
      clips.push(line);
    }
    await openProject(JSON.parse(snapshot()));
    check(project.figures.every((f,i)=>f.speechLang===(i?'ar':'en')&&f.speechVoice===(i?'hana':'mina')),'Saved preferences');
    check(clips.every(l=>getEffectBuffer(l.source)?.duration>.25),'All clips reopened');
    const ctx=new OfflineAudioContext(2,28*48000,48000);scheduleMix(ctx,ctx.destination,0,28,0);
    const pcm=(await ctx.startRendering()).getChannelData(0);
    check([0,80,162,596].every(i=>pcm.subarray(i*2000,i*2000+48000).some(x=>Math.abs(x)>.015)),'Export mix contains all tested intervals');
    const srt=dialogueSrt({start:0,end:671});
    check(clips.every(l=>srt.includes(l.subtitle)),'Native scripts preserved in subtitle export');
    change('lineSpeaker',0);change('speechLang','ja');$('castSave').click();$('castLibrary').value='Samir';await $('castAdd').onclick();
    check($('speechLang').value==='ja' && $('typedVoice').value==='mina','Cast retains language and voice');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  }catch(e){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:e.stack})});}
})();
