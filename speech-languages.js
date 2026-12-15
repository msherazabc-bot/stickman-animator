'use strict';

const speechLanguages={en:'American English','en-GB':'British English',ar:'Arabic',ur:'Urdu',hi:'Hindi',ja:'Japanese',zh:'Mandarin Chinese'};
function speechLocale(text,choice){
  if(Object.hasOwn(speechLanguages,choice))return choice;
  if(/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text))return 'ja';
  if(/\p{Script=Han}/u.test(text))return 'zh';
  if(/\p{Script=Devanagari}/u.test(text))return 'hi';
  // Shared Arabic-script words can be ambiguous. An explicit choice always wins.
  if(/[ٹڈڑژںھہۂےۓکگچپی]|(?:^|[\s،])(آپ|آج|اور|براہ|اس|ان|خدا حافظ|سلام دوست)(?=$|[\s،؟۔!])/u.test(text))return 'ur';
  if(/\p{Script=Arabic}/u.test(text)||/^(assalamualaikum|waalaikumsalam)$/.test(text.toLowerCase().replace(/[^a-z]/g,'')))return 'ar';
  return 'en';
}
function speechPlan(lang,profile){
  const female=profile==='mina'||profile==='hana';
  if(lang==='ur')return {model:female?'urFemale':'urMale',parts:['engine','dictionary']};
  if(lang==='hi' || lang==='en-GB'){
    const style=lang==='en-GB'?{samir:'bm_george',osaka:'bm_fable',mina:'bf_emma',hana:'bf_isabella'}[profile]:{samir:'hm_omega',osaka:'hm_psi',mina:'hf_alpha',hana:'hf_beta'}[profile];
    return {model:'kokoro',style,parts:['engine','dictionary',style]};
  }
  if(lang==='en'||lang==='ar')return {model:lang==='ar'&&female?'arFemale':lang,parts:['engine','dictionary']};
  const styles=lang==='ja'?{samir:'jm_kumo',osaka:'jm_kumo',mina:'jf_alpha',hana:'jf_tebukuro'}:
    {samir:'zm_yunjian',osaka:'zm_yunxi',mina:'zf_xiaobei',hana:'zf_xiaoxiao'};
  const parts=lang==='ja'?['kuromoji',...Object.keys(speechFiles).filter(k=>k.startsWith('jp_'))]:['pinyin'];
  return {model:'kokoro',style:styles[profile],parts:[...parts,styles[profile]]};
}

// Everything below runs inside the speech worker. Dictionaries only see local text.
function kokoroSpeech(){
  let tokenizer;
  const styles=new Map();
  async function initJapanese(files,script){
    importScripts(script(files.kuromoji));
    // Kuromoji requests its dictionary by name. Redirect only its twelve reads
    // to the already verified blobs, and restore the worker's XHR afterwards.
    const open=XMLHttpRequest.prototype.open;
    try{
      XMLHttpRequest.prototype.open=function(method,path,...args){
        const key='jp_'+path.split('/').pop().split('.')[0];
        if(!files[key])throw Error('Missing Japanese dictionary '+key);
        return open.call(this,method,script(files[key]),...args);
      };
      tokenizer=await new Promise((resolve,reject)=>kuromoji.builder({dicPath:'dict/'}).build((error,t)=>error?reject(error):resolve(t)));
    }finally{XMLHttpRequest.prototype.open=open;}
  }
  const kana={};
  for(const [letters,phones] of [
    ['アイウエオ','a i ɯ e o'],['カキクケコ','ka kʲi kɯ ke ko'],['ガギグゲゴ','ɡa ɡʲi ɡɯ ɡe ɡo'],
    ['サシスセソ','sa ɕi sɨ se so'],['ザジズゼゾ','ʣa ʥi zɨ ʣe ʣo'],['タチツテト','ta ʨi ʦɨ te to'],
    ['ダヂヅデド','da ʥi zɨ de do'],['ナニヌネノ','na ɲi nɯ ne no'],['ハヒフヘホ','ha çi ɸɯ he ho'],
    ['バビブベボ','ba bʲi bɯ be bo'],['パピプペポ','pa pʲi pɯ pe po'],['マミムメモ','ma mʲi mɯ me mo'],
    ['ヤユヨ','ja jɯ jo'],['ラリルレロ','ɾa ɾʲi ɾɯ ɾe ɾo'],['ワヲヴッンー','βa o vɯ ʔ ɴ ː']
  ])letters.split('').forEach((k,i)=>kana[k]=phones.split(' ')[i]);
  function japanese(text){
    let out='';
    for(const token of tokenizer.tokenize(text)){
      const raw=token.surface_form;
      const reading=(token.pronunciation||token.reading||raw).replace(/[ぁ-ゖ]/g,x=>String.fromCharCode(x.charCodeAt(0)+96));
      if(/\p{Script=Han}/u.test(reading))throw Error('No reading for “'+raw+'”. Try writing that word in kana.');
      let word='';
      for(const k of reading){
        if('ャュョァィゥェォ'.includes(k)){
          word=word.replace(/[aiɯɨeo]$/,'')+['a','ɯ','o','a','i','ɯ','e','o']['ャュョァィゥェォ'.indexOf(k)];
        }else word+=kana[k]||k;
      }
      word=word.replace(/ɴ(?=[bmp])/g,'m').replace(/ɴ(?=[kɡ])/g,'ŋ').replace(/ɴ(?=[ɲʨʥ])/g,'ɲ').replace(/ɴ(?=[ntdɾz])/g,'n');
      if(out&&!/^[,.?!:;]|^ʔ/.test(word)&&!['助詞','助動詞'].includes(token.pos))out+=' ';
      out+=word;
    }
    return out;
  }
  const initials={b:'p',p:'pʰ',m:'m',f:'f',d:'t',t:'tʰ',n:'n',l:'l',g:'k',k:'kʰ',h:'x',
    j:'ʨ',q:'ʨʰ',x:'ɕ',zh:'ꭧ',ch:'ꭧʰ',sh:'ʂ',r:'ɻ',z:'ʦ',c:'ʦʰ',s:'s'};
  const finals={a:'a',ai:'ai',an:'an',ang:'aŋ',ao:'au',e:'ɤ',ei:'ei',en:'ən',eng:'əŋ',er:'ɚ',
    i:'i',ia:'ja',ian:'jɛn',iang:'jaŋ',iao:'jau',ie:'je',in:'in',ing:'iŋ',iong:'jʊŋ',iu:'jou',
    o:'wo',ong:'ʊŋ',ou:'ou',u:'u',ua:'wa',uai:'wai',uan:'wan',uang:'waŋ',ui:'wei',un:'wən',uo:'wo',
    ü:'y',üe:'ɥe',üan:'ɥɛn',ün:'yn',ueng:'wəŋ'};
  const glides={yi:'i',ya:'ia',ye:'ie',yao:'iao',you:'iu',yan:'ian',yin:'in',yang:'iang',ying:'ing',yong:'iong',
    yu:'ü',yue:'üe',yuan:'üan',yun:'ün',wu:'u',wa:'ua',wo:'uo',wai:'uai',wei:'ui',wan:'uan',wen:'un',wang:'uang',weng:'ueng'};
  function syllable(py){
    const tone=['','→','↗','↓','↘',''][+py.slice(-1)]||'';
    const base=py.replace(/[0-5]$/,'').replace('v','ü');
    const initial=base.match(/^(zh|ch|sh|[bpmfdtnlgkhjqxrzcs])/)?.[0]||'';
    let end=glides[base]||base.slice(initial.length);
    if(/^[jqx]$/.test(initial))end=end.replace(/^u/,'ü');
    const sound=end==='i'&&/^[zcsr]/.test(initial)?'ɨ':finals[end];
    if(!sound)throw Error('No Mandarin pronunciation for “'+py+'”. Try another spelling.');
    return (initials[initial]||'')+sound.replace(/(ŋ|n)?$/,tone+'$1');
  }
  function mandarin(text){
    const words=new Intl.Segmenter('zh',{granularity:'word'}).segment(text);
    return Array.from(words,({segment})=>segment.replace(/\p{Script=Han}+/gu,word=>{
      const py=pinyinPro.pinyin(word,{toneType:'num',type:'array',toneSandhi:true});
      return py.map(syllable).join('');
    })).join(' ').replace(/ +([,.?!;:])/g,'$1');
  }
  return async function({session,files,style,profile,lang,text,ids,script,phonemes}){
    if(files[style])styles.set(style,new Float32Array(files[style].buffer));
    if(lang==='ja'&&!tokenizer)await initJapanese(files,script);
    if(lang==='zh'&&!self.pinyinPro)importScripts(script(files.pinyin));
    const clean=text.normalize('NFKC').replace(/[、，]/g,',').replace(/。/g,'.').replace(/[0-9]/g,n=>'零一二三四五六七八九'[n]);
    let ipa=(phonemes??(lang==='ja'?japanese(clean):mandarin(clean))).trim().replace(/\s+/g,' ');
    if(!/[.!?]$/.test(ipa))ipa+='.';
    const sourcePhones=ipa,pieces=[];
    while(ipa.length){
      let n=Math.min(ipa.length,350);
      if(n<ipa.length)n=Math.max(ipa.lastIndexOf(' ',n),ipa.lastIndexOf(',',n))+1||n;
      const tokens=Array.from(ipa.slice(0,n).trim()).filter(ch=>Object.hasOwn(ids,ch)).map(ch=>ids[ch]);
      ipa=ipa.slice(n).trim();
      if(!tokens.length)continue;
      const ref=styles.get(style),offset=(Math.min(510,tokens.length)-1)*256;
      const result=await session.run({
        input_ids:new ort.Tensor('int64',BigInt64Array.from([0,...tokens,0],BigInt),[1,tokens.length+2]),
        style:new ort.Tensor('float32',ref.slice(offset,offset+256),[1,256]),
        speed:new ort.Tensor('float32',Float32Array.of(['osaka','hana'].includes(profile)?1.04:.97),[1])
      });
      pieces.push(result.waveform.data);
    }
    const samples=new Float32Array(pieces.reduce((n,p)=>n+p.length,0));
    let offset=0;
    for(const p of pieces){samples.set(p,offset);offset+=p.length;}
    return {samples,ipa:sourcePhones,rate:lang==='ja'&&profile==='osaka'?24800:24000};
  };
}
