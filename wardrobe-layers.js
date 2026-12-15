'use strict';

// The source stays embedded once. Each joint references a crop in source pixels.
const layerEditor=(()=>{
  const defaults={View:'Front',Flip:false,Shape:'Regular',Head:'Round',Top:'T-shirt',Bottom:'Jeans',
    Pants:'#354e77',Shoes:'Trainers',Sole:'#a53856',Hat:'None',Chain:false,Earrings:false};
  const parts={head:'Head',torso:'Torso',uaL:'Left upper arm',faL:'Left forearm',uaR:'Right upper arm',
    faR:'Right forearm',thL:'Left thigh',shL:'Left shin',thR:'Right thigh',shR:'Right shin'};
  const picker=$('sheetPart'),canvas=$('sheetCanvas'),dialog=$('designDialog');
  let sheet,regions,origin,token=0;
  const refresh=()=>dialog.dispatchEvent(new Event('layerpreview'));
  function draw(rect){
    canvas.hidden=!sheet;$('clearSheet').disabled=!sheet;
    $('clearPart').disabled=!regions[picker.value];
    if(!sheet)return;
    const image=costumeImage(sheet),ctx=canvas.getContext('2d');
    canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
    ctx.drawImage(image,0,0);
    for(const [key,box] of Object.entries({...regions,...(rect?{[picker.value]:rect}:{})})){
      ctx.strokeStyle=key===picker.value?'#ff763b':'#10b4ac';ctx.lineWidth=2;ctx.strokeRect(...box);
    }
  }
  function sync(){
    const last=picker.value;
    picker.replaceChildren(...Object.entries(parts).map(([id,label])=>new Option(label+(regions[id]?' ✓':''),id)));
    if(last)picker.value=last;
    $('sheetStatus').textContent=sheet?Object.keys(regions).length+' of 10 parts assigned':'';
    draw();refresh();
  }
  function load(config){
    token++;origin=null;
    $('layerMode').checked=!!config;$('layerControls').hidden=!config;
    for(const [key,value] of Object.entries(defaults)){
      const el=$('wear'+key);el[el.type==='checkbox'?'checked':'value']=config?.[key]??value;
    }
    sheet=config?.sheet;regions=structuredClone(config?.regions||{});
    picker.replaceChildren();$('artRig').open=false;sync();
  }
  function read(){
    const config={};
    for(const key of Object.keys(defaults)){
      const el=$('wear'+key);config[key]=el.type==='checkbox'?el.checked:el.value;
    }
    if(sheet)Object.assign(config,{sheet,regions:structuredClone(regions)});
    return config;
  }
  $('sheetFile').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';if(!file)return;
    const id=++token;$('sheetStatus').textContent='Loading artwork…';
    try{
      const result=await readCostume(file);
      if(id!==token||!dialog.open)return;
      sheet=result;regions={};sync();
    }catch{if(id===token)$('sheetStatus').textContent='Choose a non-empty PNG or WebP.';}
  };
  $('clearSheet').onclick=()=>{token++;sheet=null;regions={};sync();};
  $('clearPart').onclick=()=>{delete regions[picker.value];sync();};
  picker.onchange=()=>draw();
  function point(e){
    const r=canvas.getBoundingClientRect();
    const pixel=(x,n)=>Math.round(Math.max(0,Math.min(1,x))*n);
    return [pixel((e.clientX-r.left)/r.width,canvas.width),pixel((e.clientY-r.top)/r.height,canvas.height)];
  }
  function box(e){
    const [a,b]=origin,[x,y]=point(e);
    return [Math.min(a,x),Math.min(b,y),Math.abs(x-a),Math.abs(y-b)];
  }
  canvas.onpointerdown=e=>{origin=point(e);if(e.isTrusted)canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{if(origin)draw(box(e));};
  canvas.onpointercancel=()=>{origin=null;draw();};
  canvas.onpointerup=e=>{
    if(!origin)return;
    const rect=box(e);origin=null;
    if(rect[2]>=2&&rect[3]>=2)regions[picker.value]=rect;
    sync();
  };
  return {load,read};
})();

function drawLayeredActor(c,p,ink,alpha,face,look){
  const w=look.wardrobe,j=actingJoints(p,look,face);
  const view=w.View==='Side'?.64:w.View==='Three-quarter'?.86:1;
  const direction=w.Flip?-1:1,skin=look.skin||'#ffdbb2',sway=p.fabricSwing||0;
  const sheet=w.sheet&&costumeImage(w.sheet);
  const radius=portraitRadius(look);
  function art(key,length){
    const r=w.regions?.[key];
    if(!sheet?.naturalWidth||!Array.isArray(r)||r.length!==4||!r.every(Number.isFinite)||r[2]<=0||r[3]<=0)return false;
    const width=length*r[2]/r[3];
    c.drawImage(sheet,...r,-width/2,0,width,length);
    return true;
  }
  function segment(a,b,fn){
    c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(a.x-b.x,b.y-a.y));
    fn(Math.hypot(b.x-a.x,b.y-a.y));c.restore();
  }
  function stroke(a,b,width,color){
    c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function dot(x,y,r,color){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();}
  function cloth(path,color){
    const shape=new Path2D(path);c.fillStyle=color;c.fill(shape);c.strokeStyle=ink;c.lineWidth=3;c.stroke(shape);
  }
  function limb(k,a,b,width,color){
    segment(a,b,length=>{
      if(art(k,length))return;
      const start={x:0,y:0},end={x:0,y:length};
      stroke(start,end,width+4,ink);stroke(start,end,width,color);
    });
  }
  function arm(side){
    const jacket=w.Top==='Jacket',el=j['el'+side],hand=j['ha'+side];
    limb('ua'+side,j['sh'+side],el,18,w.Top==='Vest'?skin:look.coat);
    limb('fa'+side,el,hand,14,jacket?look.coat:skin);
    dot(hand.x,hand.y,11,ink);dot(hand.x,hand.y,9,skin);
    if(look.watch&&side==='R')dot(.85*hand.x+.15*el.x,.85*hand.y+.15*el.y,7,'#ffce65');
  }
  c.save();c.globalAlpha=alpha??1;c.lineCap='round';c.lineJoin='round';
  if(look.hair==='Long'&&!look.portrait&&!w.regions?.head){
    c.save();c.translate(j.headC.x,j.headC.y);c.rotate(sway*DEG);c.scale(radius/50,radius/50);
    cloth('M-48 -6 Q-53 -64 5 -51 Q57 -42 45 14 L52 118 Q0 139 -52 119Z',ink);c.restore();
  }
  const far=w.Flip?'R':'L',near=w.Flip?'L':'R';
  for(const side of [far,near]){
    const knee=j['kn'+side],foot=j['ft'+side],root=legRoot(p,side);
    limb('th'+side,root,knee,25,w.Bottom==='Skirt'?skin:w.Pants);
    limb('sh'+side,knee,foot,21,w.Bottom==='Jeans'?w.Pants:skin);
    c.save();c.translate(foot.x,foot.y);c.rotate((p['roll'+side]||0)*DEG);
    c.scale(w.View==='Front'?(side==='R'?1:-1):direction,1);
    if(w.Shoes==='Barefoot')stroke({x:-5,y:3},{x:19,y:4},15,skin);
    else{
      if(w.Shoes==='Boots')cloth('M-13 0 L-15 -40 H14 V0Z',w.Sole);
      cloth('M-14 10 V-10 L9 -10 Q12 -3 26 -2 Q36 0 32 10Z',w.Sole);
      stroke({x:-11,y:9},{x:31,y:9},4,look.trim);
    }
    c.restore();
  }
  arm(far);stroke(j.chest,j.headBase,14,skin);
  segment(j.chest,j.hip,h=>{
    if(art('torso',h))return;
    c.scale(buildScale(look)*view,h/150);
    const a=w.Shape==='Broad shoulders'?52:w.Shape==='Pear'?29:38;
    const b=w.Shape==='Pear'?54:38,m=w.Shape==='Hourglass'?13:31;
    if(w.Bottom==='Skirt'){
      c.save();c.translate(0,135);c.rotate(sway*DEG);
      cloth('M-34 0 H34 L61 95 Q0 111 -61 95Z',w.Pants);c.restore();
    }
    cloth('M-'+a+' 5 Q0 -12 '+a+' 5 Q'+m+' 84 '+b+' 154 H-'+b+' Q-'+m+' 84 -'+a+' 5Z',look.coat);
    if(w.Top==='Jacket')cloth('M-18 0 L0 44 L18 0 M0 44 V153',look.trim);
    if(w.Top==='Vest')cloth('M-20 0 L0 42 L20 0Z',skin);
    c.fillStyle=look.trim;
    if(look.design?.print==='Stripes')for(let y=55;y<110;y+=18)c.fillRect(-23,y,46,7);
    if(look.design?.print==='Star')c.fill(new Path2D('M0 47 L7 66 H26 L11 78 L16 98 L0 86 L-16 98 L-11 78 L-26 66 H-7Z'));
    if(w.Chain){
      c.strokeStyle='#ffcc55';c.lineWidth=4;c.stroke(new Path2D('M-25 0 Q0 87 25 0'));dot(0,44,7,'#f8bd47');
    }
    c.save();c.translate(0,147);c.rotate(sway*DEG*.4);c.fillStyle=look.trim;c.fillRect(-b,0,2*b,9);c.restore();
  });
  arm(near);
  c.translate(j.headC.x,j.headC.y+4*(face?.dip||0));
  c.rotate(((face?.shape?.tilt||0)+.55*(180-p.torsoA-p.headA))*DEG);
  c.scale(radius/60,radius/60);c.translate(0,-60);
  if(!art('head',120)){
    c.translate(0,60);
    const portrait=look.portrait&&costumeImage(look.portrait);
    if(portrait?.naturalWidth){
      const ratio=128/Math.max(portrait.naturalWidth,portrait.naturalHeight);
      const x=portrait.naturalWidth*ratio,y=portrait.naturalHeight*ratio;c.drawImage(portrait,-x/2,-y/2,x,y);
    }else{
      comicHead(c,p,face,{...look,head:w.Head,hat:w.Hat},ink);
      for(const s of [-1,1]){
        if(w.Earrings)dot(s*56,18,6,'#ffcf54');
        if(w.View==='Side'&&s===direction)continue;
        const x=s*20+(w.View==='Front'?0:direction*(w.View==='Side'?38:15));
        if(look.design?.detail==='Glasses'){
          c.strokeStyle=ink;c.lineWidth=3;c.beginPath();c.arc(x,-7,21,0,2*Math.PI);c.stroke();
        }else if(look.design?.detail==='Blush')dot(x,15,9,'#e25e6366');
        else if(look.design?.detail==='Freckles')for(const d of [-6,0,6])dot(x+d,14+(d?2:0),2,ink);
      }
    }
  }
  c.restore();
}

$('saveCharacter').onclick=()=>{
  const a=curFig();
  if(a.look?.species==='lion')return setStatus('Select a human actor.');
  const entry={type:'stickman-character-v1',name:a.name,color:a.color,look:actorLook(a)};
  downloadBlob(new Blob([JSON.stringify(entry)],{type:'application/json'}),'character.json');
};
$('openCharacter').onclick=()=>$('characterFile').click();
$('characterFile').onchange=async e=>{
  const file=e.target.files[0],scene=project;if(!file)return;e.target.value='';
  try{
    const entry=JSON.parse(await file.text());
    if(entry?.type!=='stickman-character-v1'||typeof entry.name!=='string'||!entry.name.trim()||
       !entry.look||typeof entry.look!=='object'||entry.look.species||typeof entry.color!=='string')
      throw Error('Choose a saved human character JSON file.');
    await prepareCostumes({figures:[entry]});
    if(project!==scene||recordingWebm)return;
    const rig=rigFor(entry.look),actor=makeCastActor(entry,stageW/2,stageH*.87-rig.shin-rig.thigh);
    const test=document.createElement('canvas');
    drawFigure(test.getContext('2d'),actor.frames[0],actor.color,1,1,null,actor.look);
    if(playing)stop();pushUndo(true);beginAtPlayhead(actor);
    project.figures.push(actor);figIndex=project.figures.length-1;rebuildFigureSel();renderAll();
  }catch(err){setStatus('Character import failed. '+err.message);}
};
