'use strict';

function drawDesignDetails(c,pose,ink,alpha,face,look){
  const j=actingJoints(pose,look,face),design=look.design;
  c.save();c.globalAlpha=alpha??1;
  if(design && design.print!=='Plain'){
    c.save();c.translate(j.chest.x,j.chest.y);
    c.rotate((180-pose.torsoA)*DEG);
    c.scale(buildScale(look),rigFor(look).torso/150);
    c.fillStyle=look.trim;
    if(design.print==='Stripes'){
      for(let y=45;y<90;y+=16)c.fillRect(-18,y,36,7);
    }else c.fill(new Path2D('M0 40 L6 53 L20 55 L10 65 L13 79 L0 72 L-13 79 L-10 65 L-20 55 L-6 53Z'));
    c.restore();
  }
  const r=portraitRadius(look)/60;
  c.translate(j.headC.x,j.headC.y+4*(face?.dip||0));c.scale(r,r);
  const tilt=illustrated(look)?.48*(180-pose.torsoA-pose.headA+(face?.motion?.body||0)):0;
  c.rotate(((face?.shape?.tilt||0)+tilt)*DEG);
  if(look.portrait){
    const art=costumeImage(look.portrait);
    if(art?.naturalWidth){
      const factor=128/Math.max(art.naturalWidth,art.naturalHeight);
      c.scale(factor,factor);
      c.drawImage(art,-art.naturalWidth/2,-art.naturalHeight/2);
    }
    c.restore();return;
  }
  function circle(x,y,r,stroke=false){
    c.beginPath();c.arc(x,y,r,0,2*Math.PI);if(stroke)c.stroke();else c.fill();
  }
  c.fillStyle=ink;c.strokeStyle=ink;c.lineWidth=4;
  if(scarfFor(look)==='None' && (!look.hat || look.hat==='None')){
    if(look.hair==='Bun'){
      circle(-27,-67,24);c.fill(new Path2D('M-59 -4 Q-52 -88 28 -52 Q48 -44 55 -22 Q6 -51 -59 -4'));
    }else if(look.hair==='Quiff'){
      c.fill(new Path2D('M-58 -4 Q-68 -54 -21 -61 Q21 -62 36 -84 Q60 -47 29 -38 Q-43 -44 -58 -4'));
    }
  }
  if(design?.detail==='Glasses')c.stroke(new Path2D('M-5 -6 H5'));
  for(const sign of [-1,1]){
    if(design?.detail==='Glasses')circle(24*sign,-6,19,true);
    if(design?.detail==='Blush'){c.fillStyle='#ef586866';circle(34*sign,18,11);}
    if(design?.detail==='Freckles')for(const [x,y] of [[25,14],[35,9],[39,20]])circle(x*sign,y,2.3);
  }
  c.restore();
}

(()=>{
  const dialog=$('designDialog'),fields=$('designFields');
  let portrait,revision=0;
  function setPortrait(art){
    revision++;portrait=art;
    $('portraitStatus').textContent=art?.name||'';
    $('clearPortrait').disabled=!art;
    $('applyDesign').disabled=false;
    preview();
  }
  $('choosePortrait').onclick=()=>$('portraitFile').click();
  $('clearPortrait').onclick=()=>setPortrait(null);
  $('portraitFile').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    e.target.value='';
    const token=++revision;$('applyDesign').disabled=true;
    try{
      const image=await readCostume(file);
      if(token===revision)setPortrait(image);
    }catch{
      if(token===revision){
        $('portraitStatus').textContent='Choose a non-empty PNG or WebP image.';
        $('applyDesign').disabled=false;
      }
    }
  };
  const keys=['height','arms','legs','width','detail','print'];
  const control=k=>$('design'+k[0].toUpperCase()+k.slice(1));
  $('designHair').replaceChildren(...[...$('cast-hair').options].map(o=>o.cloneNode(true)));
  function read(){
    const look={...actorLook(curFig()),design:{}};
    if($('layerMode').checked)look.wardrobe=layerEditor.read();
    else delete look.wardrobe;
    if(portrait)look.portrait=portrait;else delete look.portrait;
    for(const k of keys)look.design[k]=control(k).type==='range'?Number(control(k).value):control(k).value;
    for(const k of ['skin','coat','trim','hair'])look[k]=control(k).value;
    return look;
  }
  function preview(){
    const c=$('designCanvas').getContext('2d'),look=read(),rig=rigFor(look);
    c.fillStyle='#f6efe3';c.fillRect(0,0,320,600);
    c.save();c.translate(160,562);c.scale(.73,.73);
    drawFigure(c,{...standingPose(),hipX:0,hipY:-rig.thigh-rig.shin},control('ink').value,1,1,null,look);
    c.restore();
  }
  fields.oninput=preview;
  $('layerMode').oninput=()=>{$('layerControls').hidden=!$('layerMode').checked;preview();};
  $('layerControls').oninput=preview;
  dialog.addEventListener('layerpreview',preview);
  $('characterDesigner').onclick=()=>{
    if(recordingWebm)return;
    if(playing)stop();
    const look=actorLook(curFig());
    if(look.species==='lion')return setStatus('Select a human actor to design.');
    for(const k of keys)control(k).value=look.design?.[k]??(k==='detail'?'None':k==='print'?'Plain':100);
    for(const k of ['skin','coat','trim','hair'])control(k).value=look[k]??(k==='skin'?'#ffdbb2':callerTemplate.look[k]);
    control('ink').value=curFig().color;
    layerEditor.load(look.wardrobe);
    setPortrait(look.portrait);dialog.showModal();
  };
  $('cancelDesign').onclick=()=>dialog.close();
  $('applyDesign').onclick=()=>{
    const actor=curFig(),prior=actorLook(actor),look=read();
    pushUndo(true);
    for(const p of actor.frames){
      if(!p||p.seatedOn||p.onBicycle||p.climbing)continue;
      const ground=l=>{const j=computeJoints(p,l);return Math.max(j.ftL.y,j.ftR.y);};
      p.hipY+=ground(prior)-ground(look);
    }
    actor.look=look;actor.color=control('ink').value;
    dialog.close();rebuildFigureSel();renderAll();
  };
})();
