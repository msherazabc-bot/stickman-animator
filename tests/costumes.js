'use strict';

(async()=>{
  const checks=[];
  function check(ok,message){if(!ok)throw Error(message);checks.push(message);}
  const select=name=>document.querySelector('[data-outfit="'+name+'"]').click();
  const fit=(key,value)=>{
    const input=document.querySelector('[data-fit="'+key+'"]');
    input.value=value;input.dispatchEvent(new Event('input'));input.dispatchEvent(new Event('change'));
  };
  async function load(id,file){
    const files=new DataTransfer();files.items.add(file);
    const input=$(id);input.files=files.files;await input.onchange({target:input});
  }
  const still=()=>exportCanvas(270,480,49);
  const sheet=document.createElement('canvas');sheet.width=1080;sheet.height=960;
  const sample=i=>sheet.getContext('2d').drawImage(still(),(i%4)*270,Math.floor(i/4)*480);
  const report=result=>fetch('/report',{method:'POST',body:JSON.stringify({...result,checks,inspection:sheet.toDataURL().split(',')[1]})});
  try{
    await $('phoneDemo').onclick();stop();seekFrame(49);
    $('castName').closest('details').open=true;
    const poses=JSON.stringify(curFig().frames),grip=()=>JSON.stringify(propTransform(attachmentAt(currentProp(),49),49));
    const original=grip(),views=new Set();
    for(const [i,name] of ['Coat','Hoodie','Suit','Jersey','Overalls','Raincoat','Stick figure'].entries()){
      select(name);sample(i);
      views.add(still().toDataURL());
      check(grip()===original && JSON.stringify(curFig().frames)===poses,name+' preserves the phone grip and motion');
    }
    check(views.size===7,'Five new designs and both original looks are visually distinct');
    select('Hoodie');$('cast-coat').value='#0f5367';$('cast-coat').onchange();
    select('Suit');select('Hoodie');
    check(curFig().look.coat==='#0f5367','Changing outfits preserves each palette');
    const art=document.createElement('canvas');art.width=100;art.height=180;
    const c=art.getContext('2d');
    const file=async type=>new File([await new Promise(r=>art.toBlob(r,type))],'top.'+type.slice(6),{type});
    const before=snapshot();await load('costumeFile',await file('image/png'));
    check(snapshot()===before && $('status').textContent.includes('empty'),'Empty artwork leaves the outfit intact');
    c.fillStyle='#1c6377';c.fillRect(16,15,68,150);c.fillStyle='#f8cf61';
    c.beginPath();c.moveTo(16,31);c.lineTo(50,55);c.lineTo(84,31);c.lineTo(84,46);c.lineTo(50,70);c.lineTo(16,46);c.fill();
    c.fillRect(16,147,68,8);
    await load('costumeFile',await file('image/webp'));
    check(curFig().look.outfit==='Custom' && !$('costumeFit').hidden,'WebP imports and exposes fit controls');
    await load('costumeFile',await file('image/png'));
    const image=costumeImage(curFig().look.costume);
    check(image.naturalWidth===68 && image.naturalHeight===150,'PNG replaces the image and transparent padding is trimmed');
    fit('width',105);fit('height',95);fit('offset',3);fit('sleeves','Long');
    const custom=still().toDataURL();sample(7);
    check(grip()===original && !views.has(custom),'Custom artwork and sleeves preserve the grip');
    $('undoBtn').click();check(curFig().look.costume.sleeves==='None','Undo removes only the sleeve change');
    $('redoBtn').click();check(still().toDataURL()===custom,'Redo restores the custom outfit');
    select('Jersey');select('Custom');check(still().toDataURL()===custom,'Custom fit survives switching');
    $('castName').value='Teal caller';$('castName').onchange();$('castSave').click();
    const portable=snapshot();costumeCache.clear();await openProject(JSON.parse(portable));
    check(still().toDataURL()===custom,'Reopened project decodes the embedded artwork');
    const bad=JSON.parse(portable);bad.figures[0].look.costume.data='data:image/png;base64,AAAA';
    await load('projectInput',new File([JSON.stringify(bad)],'bad.json',{type:'application/json'}));
    check(still().toDataURL()===custom && $('status').textContent.includes('costume'),'Broken artwork does not replace the active project');
    await $('sampleBtn').onclick();stop();const first=snapshot();
    $('castLibrary').value='Teal caller';await $('castAdd').onclick();
    check(curFig().look.costume.width===105 && curFig().look.costume.sleeves==='Long' &&
      JSON.stringify(project.figures.slice(0,2))===JSON.stringify(JSON.parse(first).figures),'Cast reuse preserves fit and leaves other actors alone');
    await openProject(JSON.parse(portable));
    $('sequencePanel').closest('.panel').open=true;$('sequencePanel').parentElement.open=true;$('sequencePanel').open=true;
    await new Promise(r=>setTimeout(r,80));
    while(sequenceBusy||libraryBusy)await new Promise(r=>setTimeout(r,20));
    $('libraryName').value='Outfit take';await $('libraryCreate').onclick();
    $('sequenceSource').value=libraryPrefix+'Outfit take';await $('sequenceAdd').onclick();
    for(let i=0;i<2;i++){$('sequenceOrder').selectedIndex=0;await $('sequenceRemove').onclick();}
    let film,movie;
    downloadBlob=(data,name)=>{if(name.endsWith('.json'))film=data;else movie=data;};
    await $('filmSave').onclick();costumeCache.clear();
    await $('filmOpen').onclick();await load('filmFile',new File([film],'outfit.json',{type:'application/json'}));
    check(sequenceState.entries.length===1 && sequenceState.entries[0].scene.figures[0].look.costume.name==='top.png','Portable film reopens with the costume');
    await $('sequenceExport').onclick();
    const player=document.createElement('video'),url=URL.createObjectURL(movie);
    const ready=new Promise((ok,fail)=>{player.onloadeddata=ok;player.onerror=fail;});
    player.muted=true;player.src=url;await ready;
    for(const i of [6,24,49,79]){
      const seek=new Promise(ok=>player.onseeked=ok);player.currentTime=(i+.5)/12;await seek;
      const ref=exportCanvas(270,480,i),ctx=ref.getContext('2d'),expected=ctx.getImageData(0,0,270,480).data;
      ctx.drawImage(player,0,0,270,480);
      const actual=ctx.getImageData(0,0,270,480).data;
      check(actual.reduce((sum,v,k)=>sum+Math.abs(v-expected[k]),0)/actual.length<4,'Decoded WebM matches frame '+(i+1));
    }
    URL.revokeObjectURL(url);
    await report({ok:true});
  }catch(e){await report({ok:false,error:e.stack,status:$('status').textContent});}
})();