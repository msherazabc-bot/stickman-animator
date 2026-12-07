'use strict';

// Classic torso coordinates run from the chest (0,0) to the hips (0,150).
// The same drawings are used for the Cast gallery, stage and exported frames.
const outfits={
  Coat:['#486761','#d6bb8f'],Hoodie:['#5665aa','#f4e8bd'],Suit:['#334562','#bd4939'],
  Jersey:['#b84135','#fff3ce'],Overalls:['#336693','#ebad4e'],Raincoat:['#f1b342','#294d55']
};
function costumeBody(c,j,look,direction=0){
  const {outfit,coat:main,trim}=look,ink='#24303b';
  const dx=j.hip.x-j.chest.x,dy=j.hip.y-j.chest.y;
  c.save();c.translate(j.chest.x,j.chest.y);c.rotate(Math.atan2(-dx,dy));
  c.scale(direction && outfit!=='Custom' ? .85 : 1,Math.hypot(dx,dy)/150);
  function shape(fill,points,stroke=ink,width=3){
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
    c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
  }
  function line(color,width,...points){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();
    points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
  }
  function dot(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}
  function box(x,y,w,h,r,color){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();}
  const front=[[-24,8],[-11,0],[11,0],[24,8],[27,149],[-27,149]];
  if(outfit==='Custom'){
    const art=look.costume,img=costumeImage(art);
    if(img?.naturalWidth){
      const w=66*art.width/100,h=149*art.height/100;
      c.drawImage(img,-w/2,art.offset,w,h);
    }
  }else if(outfit==='Hoodie'){
    box(-30-direction*10,-12,60,47,18,ink);box(-27-direction*10,-9,54,41,16,main);
    shape(main,[[-24,9],[0,3],[24,9],[32,136],[25,152],[-25,152],[-32,136]]);
    c.save();c.translate(direction*11,0);c.scale(direction ? .65 : 1,1);
    line(ink,3,[-23,4],[0,27],[23,4]);
    for(const x of [-8,8]){line(trim,2.6,[x,20],[x*1.35,x<0?54:47]);dot(x,20,2.5,trim);}
    shape(main,[[-23,129],[-23,112],[-13,94],[13,94],[23,112],[23,129]],ink,2);
    c.restore();line(trim,4,[-25,142],[25,142]);
  }else if(outfit==='Suit'){
    shape(main,[[-24,7],[-10,0],[10,0],[24,7],[21,92],[28,159],[6,159],[0,144],[-6,159],[-28,159],[-21,92]]);
    shape('#fff8ea',[[-16,2],[16,2],[0,80]],null);
    shape(trim,[[-6,5],[6,5],[3,13],[7,51],[0,66],[-7,51],[-3,13]],null);
    for(const d of [-1,1]){
      shape(main,[[d*14,1],[d*24,21],[d*14,25],[d*20,32],[0,83]],ink,2);
      line(ink,3,[d*10,116],[d*21,113]);
    }
    line('#fff8ea',3,[9,63],[17,61]);dot(0,90,2.8,trim);dot(0,105,2.8,trim);
  }else if(outfit==='Jersey'){
    shape(main,front);line(trim,6,[-15,4],[0,17],[15,4]);
    box(-25,123,50,8,1,trim);box(-25,135,50,3,1,trim);
    c.fillStyle=trim;c.textAlign='center';c.font='900 36px system-ui';c.fillText('18',0,83,44);
  }else if(outfit==='Overalls'){
    shape(trim,front);line(ink,3,[-10,2],[0,10],[10,2]);
    for(const x of [-15,15])line(main,9,[x,4],[x*.86,51]);
    shape(main,[[-19,42],[19,42],[19,96],[27,105],[28,153],[-28,153],[-27,105],[-19,96]]);
    for(const x of [-13,13])dot(x,50,3,'#ffce7f');
    shape(main,[[-13,65],[13,65],[13,82],[0,89],[-13,82]],'#e5d3a2',1.8);
    line(ink,3,[-25,113],[25,113]);
  }else if(outfit==='Raincoat'){
    box(-31,-13,62,45,16,ink);box(-28,-10,56,39,14,trim);
    shape(main,[[-24,5],[0,15],[24,5],[36,176],[-36,176]]);
    line(trim,3,[0,15],[0,172]);
    for(const y of [38,63,88,113])dot(6,y,3.3,trim);
    for(const d of [-1,1])line(trim,6,[d*14,112],[d*25,100]);
    line(trim,8,[-32,150],[32,150]);line('#fff8dc',3,[-32,158],[32,158]);
    shape(main,[[-27,-4],[0,8],[27,-4],[23,16],[0,24],[-23,16]]);
  }
  c.restore();
}
function costumeSleeves(c,j,look){
  const {outfit,coat,trim}=look;
  const length=outfit==='Custom'?look.costume.sleeves:
    outfit==='Jersey'||outfit==='Overalls'?'Short':'Long';
  if(length==='None')return;
  const fabric=outfit==='Overalls'?trim:coat;
  c.save();
  for(const side of ['L','R']){
    const shoulder=j['sh'+side],elbow=j['el'+side],hand=j['ha'+side];
    const short=length==='Short',from=short?shoulder:elbow,to=short?elbow:hand;
    const at=t=>[from.x+(to.x-from.x)*t,from.y+(to.y-from.y)*t];
    const end=short?.42:.72;
    for(const [color,size] of [['#24303b',19],[fabric,14]]){
      c.beginPath();c.moveTo(shoulder.x,shoulder.y);
      if(!short)c.lineTo(elbow.x,elbow.y);
      c.lineTo(...at(end));c.strokeStyle=color;c.lineWidth=size;c.stroke();
    }
    c.beginPath();c.moveTo(...at(end-.065));c.lineTo(...at(end+.01));
    c.lineCap='butt';c.lineWidth=14;c.strokeStyle=outfit==='Suit'?'#fff8ea':outfit==='Overalls'?coat:trim;
    c.stroke();c.lineCap='round';
  }
  c.restore();
}

// Keep already decoded art available across undo, redo and independent cast copies.
const costumeCache=new Map(),costumeRefs=new WeakMap();
function costumeImage(art){
  if(!art || typeof art.data!=='string' || !art.data.startsWith('data:image/png;base64,'))return null;
  if(costumeRefs.has(art))return costumeRefs.get(art);
  let image=costumeCache.get(art.data);
  if(!image){
    image=new Image();image.src=art.data;
    costumeCache.set(art.data,image);
    if(costumeCache.size>12)costumeCache.delete(costumeCache.keys().next().value);
  }
  costumeRefs.set(art,image);
  return image;
}
async function prepareCostumes(scene){
  await Promise.all(scene.figures.map(async ({look})=>{
    if(!look?.costume && look?.outfit!=='Custom')return;
    const art=look.costume,img=costumeImage(art);
    if(!img || ![art.width,art.height,art.offset].every(Number.isFinite))throw Error('Missing costume artwork or fit settings.');
    try{await img.decode();}catch{throw Error('Could not read the costume image.');}
  }));
}
async function readCostume(file){
  if(!['image/png','image/webp'].includes(file.type))throw Error('Choose a PNG or WebP costume.');
  const image=await createImageBitmap(file);
  const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
  try{
    const scale=Math.min(1,512/Math.max(image.width,image.height));
    canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
    c.drawImage(image,0,0,canvas.width,canvas.height);
  }finally{image.close();}
  // Trim transparent padding so the shoulders and hem fit the torso.
  const {width:w,height:h}=canvas,pixels=c.getImageData(0,0,w,h).data;
  let left=w,right=-1,top=h,bottom=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(pixels[(y*w+x)*4+3]>8){
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  if(right<left)throw Error('The costume image is empty.');
  const crop=c.getImageData(left,top,right-left+1,bottom-top+1);
  canvas.width=crop.width;canvas.height=crop.height;c.putImageData(crop,0,0);
  const art={data:canvas.toDataURL(),name:file.name,width:100,height:100,offset:0,sleeves:'None'};
  await costumeImage(art).decode();
  return art;
}

// The Outfit picker changes only the selected actor's appearance.
const outfitPicker=$('cast-outfit'),importOutfit=$('costumeFile');
function chooseOutfit(name,art){
  if(playing)stop();
  const actor=curFig(),old=actorLook(actor);
  if(name===old.outfit && !art)return;
  pushUndo();
  const palettes={...old.palettes,[old.outfit]:[old.coat,old.trim]};
  const [coat,trim]=palettes[name]||outfits[name]||[old.coat,old.trim];
  actor.look={...old,outfit:name,coat,trim,palettes};
  if(art)actor.look.costume=art;
  renderAll();
}
for(const name of [...Object.keys(outfits),'Stick figure','Custom']){
  const button=document.createElement('button'),icon=document.createElement('canvas');
  icon.width=144;icon.height=120;icon.setAttribute('aria-hidden','true');
  button.type='button';button.dataset.outfit=name;button.append(icon,document.createElement('span'));
  button.onclick=()=>{
    if(name==='Custom'&&!actorLook(curFig()).costume){importOutfit.click();return;}
    chooseOutfit(name);
  };
  outfitPicker.append(button);
}
function paintOutfitIcon(button,look){
  const name=button.dataset.outfit,c=button.firstChild.getContext('2d'),custom=name==='Custom';
  const [coat,trim]=name===look.outfit?[look.coat,look.trim]:look.palettes?.[name]||outfits[name]||[look.coat,look.trim];
  const art=custom?look.costume:null;
  const stamp=[coat,trim,art?.width,art?.height,art?.offset,art?.sleeves].join('/');
  if(button.stamp===stamp && button.art===art && (!art||button.ready))return;
  button.ready=!!art && !!costumeImage(art)?.naturalWidth;
  button.stamp=stamp;button.art=art;
  button.lastChild.textContent=custom&&!art?'Import…':name;
  c.clearRect(0,0,144,120);c.save();c.translate(72,15);c.scale(.55,.55);
  c.lineCap='round';c.lineJoin='round';c.strokeStyle='#344458';c.lineWidth=9;
  const j=computeJoints({...defaultPose(0,150),hipX:0,uaL:-32,faL:8,uaR:32,faR:-8});
  const sample={outfit:name,coat,trim,costume:art};
  if(custom&&!art){
    c.beginPath();c.moveTo(-35,80);c.lineTo(35,80);c.moveTo(0,45);c.lineTo(0,115);c.stroke();
  }else if(name==='Stick figure'){
    c.beginPath();c.arc(0,29,27,0,Math.PI*2);c.moveTo(0,56);c.lineTo(0,119);
    c.moveTo(-43,101);c.lineTo(0,68);c.lineTo(43,101);c.moveTo(-30,162);c.lineTo(0,119);c.lineTo(30,162);c.stroke();
  }else if(name==='Coat'){
    drawCommuterCoat(c,j,sample);c.strokeStyle=coat;c.lineWidth=13;
    for(const d of [-1,1]){c.beginPath();c.moveTo(15*d,10);c.lineTo(60*d,90);c.stroke();}
  }else{
    costumeBody(c,j,sample);costumeSleeves(c,j,sample);
  }
  c.restore();
}
function refreshOutfits(look){
  for(const button of outfitPicker.children){
    button.setAttribute('aria-pressed',String(button.dataset.outfit===look.outfit));
    paintOutfitIcon(button,look);
  }
  const custom=look.outfit==='Custom' && look.costume;
  $('costumeFit').hidden=!custom;
  $('fabricColors').hidden=look.outfit==='Stick figure'||custom?.sleeves==='None';
  if(custom){
    $('costumeName').textContent=custom.name;
    for(const input of $('costumeFit').querySelectorAll('[data-fit]')){
      input.value=custom[input.dataset.fit];
      if(input.type==='range')input.nextElementSibling.textContent=input.value+(input.dataset.fit==='offset'?'':'%');
    }
  }
}
$('replaceCostume').onclick=()=>importOutfit.click();
importOutfit.onchange=async()=>{
  const actor=curFig(),file=importOutfit.files[0];importOutfit.value='';
  if(!file)return;
  try{
    const art=await readCostume(file);
    if(curFig()!==actor)return setStatus('Character changed. Choose the costume again.');
    chooseOutfit('Custom',art);setStatus('Wearing '+file.name);
  }catch(e){setStatus('Costume unchanged. '+e.message);}
};
for(const input of $('costumeFit').querySelectorAll('[data-fit]')){
  let sliding=false;
  function apply(){
    const actor=curFig(),look=actor.look;
    if(look?.outfit!=='Custom')return;
    const key=input.dataset.fit,value=key==='sleeves'?input.value:+input.value;
    if(look.costume[key]===value)return;
    if(playing)stop();
    if(!sliding)pushUndo();else markUnsaved();
    look.costume={...look.costume,[key]:value};
    renderAll();
  }
  input.oninput=()=>{apply();sliding=true;};
  input.onchange=()=>{apply();sliding=false;};input.onblur=()=>{sliding=false;};
}
