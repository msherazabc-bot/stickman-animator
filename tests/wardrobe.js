'use strict';
(async()=>{
  const checks=[],sheet=document.createElement('canvas');
  sheet.width=1040;sheet.height=1860;
  const c=sheet.getContext('2d');
  const check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
  const change=(id,value)=>{$(id).value=value;$(id).dispatchEvent(new Event('change'));};
  const outfit=name=>document.querySelector('[data-outfit="'+name+'"]').click();
  function sample(n,i=0){
    const f=curFig(),pose=poseAt(f,i),look=actorLook(f);
    c.save();c.translate((n%4)*260,Math.floor(n/4)*372);
    c.fillStyle=n%2?'#f6e1c8':'#c3dce6';c.fillRect(0,0,260,372);
    c.translate(pose.seatedOn?85:130,197);c.scale(.675,.675);c.translate(-pose.hipX,-pose.hipY);
    drawFigure(c,pose,f.color,1,1,visibleFace(f,i),look);c.restore();
  }
  const pixels=i=>exportCanvas(270,480,i).toDataURL();
  try{
    await $('newBtn').onclick();$('castName').closest('details').open=true;
    check($('cast-scarf').checkVisibility(),'Headscarf visible in Beginner Cast');
    const base=pixels(0),poses=JSON.stringify(curFig().frames);
    outfit('Jubbah');sample(0);
    check($('cast-scarf').value==='Shemagh','Jubbah starts with shemagh');
    const red=pixels(0);
    change('cast-scarf','Ghutra');const white=pixels(0);sample(1);
    change('cast-scarf','None');
    check(new Set([red,white,pixels(0),base]).size===4,'Two scarves, uncovered robe and original differ');
    $('undoBtn').click();check(pixels(0)===white,'Undo restores ghutra');$('redoBtn').click();
    outfit('Kurta');sample(2);
    check(JSON.stringify(curFig().frames)===poses,'Original motion preserved');
    change('cast-style','Cartoon');change('faceStyle','Comic');change('cast-scarf','Shemagh');sample(3);
    check($('cast-scarf').value==='Shemagh','Scarf independent of kurta');
    change('comic-hat','Beanie');check($('cast-scarf').value==='None','Comic hat replaces scarf');
    change('cast-scarf','Ghutra');change('castName','Guest');$('castSave').click();
    const saved=pixels(0);await openProject(JSON.parse(snapshot()));
    check(saved===pixels(0) && $('cast-scarf').value==='Ghutra','Reopen preserves outfit and scarf');
    await $('newBtn').onclick();$('castLibrary').value='Guest';await $('castAdd').onclick();
    check(curFig().look.outfit==='Kurta' && curFig().look.scarf==='Ghutra','Saved cast retains clothing');
    await $('coffeeDemo').onclick();stop();
    const frames=JSON.stringify(curFig().frames),props=JSON.stringify(project.props);
    const wardrobeScene=pixels(57),styles=new Set();
    for(const [index,name] of ['Jubbah','Kurta','KimonoM','KimonoF','HanfuM','HanfuF'].entries()){
      outfit(name);
      for(let i=0;i<sceneLength();i++)exportCanvas(135,240,i);
      sample(4+index*2,9);sample(5+index*2,57);
      styles.add(pixels(57));check(!styles.has(wardrobeScene),'New costume visible in coffee close-up');
      check(frames===JSON.stringify(curFig().frames)&&props===JSON.stringify(project.props),name+' walk, sit and coffee grip preserved');
    }
    check(styles.size===6,'Distinct exported coffee outfits');
    const dressed=pixels(57);await openProject(JSON.parse(snapshot()));seekFrame(57);
    check(curFig().look.outfit==='HanfuF' && pixels(57)===dressed,'Hanfu reopens with the same fit');
    change('castName','Tea guest');$('castSave').click();await $('newBtn').onclick();
    $('castLibrary').value='Tea guest';await $('castAdd').onclick();
    check(curFig().look.outfit==='HanfuF','Hanfu is reusable in Cast');
    await $('newBtn').onclick();$('castLibrary').value='Mina';await $('castAdd').onclick();
    check($('cast-hair').value==='Long' && curFig().look.outfit==='Dress' && curFig().speechVoice==='mina','Mina starts with long hair, dress and her voice');
    for(const style of ['Original','Classic','Modern','Cartoon']){
      change('cast-style',style);change('faceStyle','Expressive');
      const long=pixels(0);change('cast-hair','Curls');check(pixels(0)!==long,style+' long hair');
      change('cast-hair','Long');check(pixels(0)===long,style+' restores long hair');
    }
    change('cast-scarf','Shemagh');const covered=pixels(0);change('cast-hair','Bald');
    check(pixels(0)===covered,'Scarf covers long hair');
    change('cast-hair','Long');outfit('Kurta');
    change('cast-scarf','Dupatta');
    check($('cast-scarf').selectedOptions[0].textContent==='Pakistani dupatta','Pakistani dupatta available for Mina');
    for(const style of ['Original','Classic','Modern','Cartoon']){
      change('cast-style',style);
      const draped=pixels(0);change('cast-scarf','Ghutra');
      check(pixels(0)!==draped,style+' exports a distinct dupatta');
      change('cast-scarf','None');check(pixels(0)!==draped,style+' restores uncovered hair');
      change('cast-scarf','Dupatta');
    }
    change('castName','Mina in dupatta');$('castSave').click();
    const draped=pixels(0);await openProject(JSON.parse(snapshot()));
    check(pixels(0)===draped && project.figures.find(actor=>actor.name==='Mina in dupatta')?.look.scarf==='Dupatta','Dupatta survives project reopen');
    await $('newBtn').onclick();$('castLibrary').value='Mina in dupatta';await $('castAdd').onclick();
    check(curFig().look.scarf==='Dupatta' && curFig().look.hair==='Long','Saved Cast keeps dupatta and underlying hair');
    sample(16);
    await $('coffeeDemo').onclick();stop();change('cast-hair','Long');outfit('Dress');
    const coffee=pixels(57);await openProject(JSON.parse(snapshot()));seekFrame(57);
    check(pixels(57)===coffee && curFig().look.outfit==='Dress' && curFig().look.hair==='Long','Long hair and dress reopen seated');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks,inspection:sheet.toDataURL().split(',')[1]})});
  }catch(e){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:e.stack})});}
})();
