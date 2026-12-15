'use strict';

// An iframe gives narrow screens their real CSS viewport even when Edge
// imposes a larger minimum window size on the desktop.
(async()=>{
  const checks=[];
  function check(ok,label){if(!ok)throw Error(label);checks.push(label);}
  const frame=document.createElement('iframe');
  frame.style.cssText='position:fixed;inset:0;border:0';
  try{
    const loaded=new Promise(resolve=>frame.onload=resolve);
    frame.src='/index.html';document.body.append(frame);await loaded;
    const doc=frame.contentDocument,id=name=>doc.getElementById(name);
    id('welcome').close();
    const settle=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const side=doc.querySelector('.side'),dock=doc.querySelector('.timeline-dock');
    await id('phoneDemo').onclick();id('stopBtn').click();
    id('nextFrameBtn').click();
    check(id('timeline').querySelector('[aria-current="true"]').textContent==='2','Next selects and announces the second thumbnail');
    id('prevFrameBtn').click();
    check(id('frameLabel').textContent==='Frame 1 / 96','Prev returns to the first frame');
    check(id('waveform').hidden,'No empty voice lane in The Call');
    const rows=()=>[...id('trackRows').querySelectorAll('.track-row>span')].map(s=>s.textContent);
    check(!rows().includes('Phrases') && !rows().some(name=>name.endsWith(' · Dialogue')) &&
      rows().includes('Sound effects') && rows().some(name=>name.endsWith(' · Face')),
      'Unused lanes are hidden while face cues and effect drop targets stay available');
    check(side.children[1]===id('exportWebmBtn').closest('.panel'),'Export follows Project');
    const findTool = term => {
      id('openTools').click();
      id('toolQuery').value=term;
      id('toolQuery').dispatchEvent(new Event('input'));
      return [...id('toolGroups').querySelectorAll('button')];
    };
    findTool('outfit')[0].click();
    check(doc.activeElement===id('castName') && id('castName').checkVisibility(), 'Outfit search opens Cast and places focus');
    findTool('microphone').find(b=>b.textContent==='Record voice').click();
    check(id('micPanel').open && id('micStart').checkVisibility(),'Record voice opens microphone setup');
    id('micCancel').click();
    findTool('finished').find(b=>b.textContent==='Open finished MP4').click();
    check(id('mp4Share').open && id('mp4Choose').checkVisibility() && id('mp4ShareFields').hidden,
      'Share opens an existing-file picker before the first MP4 export');
    id('mp4ShareClose').click();
    const filmLink=findTool('film').find(b=>b.textContent.startsWith('Sequence'));
    check(filmLink.textContent.includes('Advanced'),'Sequence announces mode change');
    filmLink.click();
    check(id('editorMode').value==='advanced' && id('sequencePanel').open && id('sequenceAdd').checkVisibility() &&
      doc.activeElement===id('sequencePanel').querySelector('summary'),'Sequence opens both nested panels');
    findTool('zzzz');
    check(id('toolEmpty').checkVisibility(),'No-match feedback appears');
    id('closeTools').click();
    findTool('motion capture')[0].click();
    check(id('captureDialog').open,'Motion capture search opens Video to keyframes');
    id('captureCancel').click();
    findTool('joint limits')[0].click();
    check(id('rigPanel').open && id('limitJoints').checkVisibility(),'Joint limits search opens actor settings');
    findTool('720p')[0].click();
    check(doc.activeElement===id('videoSize'),'Resolution search focuses Video size');
    findTool('auto keyframes')[0].click();
    check(doc.activeElement===id('rangeIn') && id('autoKeys').checkVisibility(),'Auto keyframes search reaches range controls');
    id('stage').focus();
    id('stage').dispatchEvent(new KeyboardEvent('keydown',{key:'/',bubbles:true}));
    check(id('toolFinder').open && doc.activeElement===id('toolQuery'),'Stage shortcut focuses search');
    id('toolQuery').value='newsprint'; id('toolQuery').dispatchEvent(new Event('input'));
    id('toolQuery').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
    check(doc.activeElement===id('sceneStyle'),'Enter reaches the scene style selector');
    check(findTool('script')[0].textContent==='Start from script','Script search leads to the script editor');
    id('closeTools').click();
    for(const [width,height] of [[1440,900],[1366,768],[1024,720],[768,1024],[390,844],[320,640]]){
      frame.width=width;frame.height=height;
      for(const mode of ['beginner','advanced']){
        id('editorMode').value=mode;id('editorMode').dispatchEvent(new Event('change'));
        await settle();
        findTool('');
        const finder=id('toolFinder');
        check(finder.scrollWidth<=finder.clientWidth+2 && id('toolQuery').checkVisibility() &&
          finder.getBoundingClientRect().width<=width, mode+' tool finder fits '+width);
        id('closeTools').click();
        const mic=id('recordVoice').getBoundingClientRect();
        check(mic.width>0 && mic.right<=width && mic.bottom<height && Math.abs(mic.top-id('stopBtn').getBoundingClientRect().top)<6,mode+' recording beside Stop at '+width);
        await id('openGallery').onclick();await settle();
        check([doc.documentElement,id('projectGallery'),id('galleryGrid')].every(el=>el.scrollWidth<=el.clientWidth+2),mode+' gallery fits '+width);
        id('closeGallery').click();await settle();
        check(id('stage').clientHeight>100 && id('editorMode').checkVisibility(),mode+' usable at '+width);
      }
      for(const panel of side.querySelectorAll('details'))panel.open=true;
      await settle();
      const regions=[doc.documentElement,side,dock,doc.querySelector('.stage-bar'),id('timeline')];
      const overflow=regions.filter(el=>el.scrollWidth>el.clientWidth+2);
      check(!overflow.length,width+'px fits '+overflow.map(el=>(el.id||el.className||el.tagName)+' '+el.scrollWidth+'/'+el.clientWidth).join(', '));
      check(id('stage').clientHeight>100 && id('stage').clientWidth>50,width+'px has a usable stage');
      if(width>900){
        const tracks=doc.querySelector('.track-editor').getBoundingClientRect();
        check(id('timeline').getBoundingClientRect().left>=tracks.right,width+'px frames sit beside tracks');
      }
    }
    for(const [format,size] of [['16:9','1920 × 1080'],['1:1','1080 × 1080'],['9:16','1080 × 1920']]){
      id('presetSel').value=format;id('presetSel').dispatchEvent(new Event('change'));
      check(id('exportSize').textContent===size,'Export follows '+format);
    }
    id('undoBtn').click();check(id('exportSize').textContent==='1080 × 1080','Undo restores the square export label');
    id('redoBtn').click();check(id('exportSize').textContent==='1080 × 1920','Redo restores the portrait export label');
    await id('sampleBtn').onclick();id('stopBtn').click();
    check(rows().filter(name=>name.endsWith(' · Dialogue')).length===2,'Both bus-stop dialogue tracks appear');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  }catch(e){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,error:e.stack,checks})});}
})();
