'use strict';

// Scenery is stored by ID. Draw in the same 960-unit world for previews and exports.
const backgroundLocations = new Map([
  ['interview','Interview studio'],['golden-park','Autumn park'],['meadow','Sunny park'],['front-door','Outside a house'],['lounge','Living room'],
  ['kitchen','Kitchen'],['study','Home office'],['cafe','Coffee shop'],['beach','Beach'],
  ['lake','Mountain lake'],['skyline','City at dusk'],['park-bench','Park bench'],['route18','Bus stop'],['hill-road','Hill road'],['forest','Forest clearing'],['evening','Evening living room'],['classroom','School classroom'],['podcast','Podcast studio']
]);

// Usable spans exclude furniture details such as the plant and monitor stand.
const propSurfaces=new Map([
  ['study',{name:'desk',left:269,right:373,x:337,y:635}],
  ['kitchen',{name:'counter',left:112,right:400,x:337,y:558}],
  ['park-bench',{name:'bench',left:277,right:521,x:331,y:635}],
  ['route18',{name:'shelf',left:314,right:424,x:338,y:602}]
]);
function stageSurfaceFor(scene,w,h){
  const s=propSurfaces.get(scene.scenery);
  if(!s || scene.bgImage || (scene.scenery==='route18' && !scene.cupShelf))return null;
  const x=v=>w/2+(v-270)*h/960;
  return {name:s.name,left:x(s.left),right:x(s.right),x:x(s.x),y:s.y*h/960};
}

function drawLocation(c,scene,frame,w,h){
  const id=scene.scenery;
  if(id==='podcast')return drawPodcastRoom(c,w,h);
  if(id==='classroom')return drawClassroom(c,w,h);
  if(id==='evening')return drawEveningRoom(c,scene,frame,w,h);
  if(id==='forest')return drawForest(c,w,h);
  if(id==='interview')return interviewStudio(c,w,h);
  if(id==='golden-park')return goldenPark(c,w,h);
  if(!backgroundLocations.has(id))return;
  c.save();
  c.translate(w/2,h/2);c.scale(h/960,h/960);c.translate(-270,-480);
  const cream='#fff5de',wood='#ad694b',ink='#435861';
  function box(x,y,w,h,col,r=0){
    c.fillStyle=col;
    if(!r)return c.fillRect(x,y,w,h);
    c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  }
  function oval(x,y,rx,ry,col,angle=0){
    c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,2*Math.PI);c.fill();
  }
  function poly(col,...v){
    c.fillStyle=col;c.beginPath();c.moveTo(v[0],v[1]);
    for(let i=2;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);
    c.closePath();c.fill();
  }
  function band(y,col){box(-3000,y,6000,3200-y,col);}
  function sky(top,bottom){
    const g=c.createLinearGradient(0,0,0,580);
    g.addColorStop(0,top);g.addColorStop(1,bottom);band(-2500,g);
  }
  function cloud(x,y){
    box(x,y,154,26,'#fffaf0',14);
    oval(x+53,y,29,29,'#fffaf0');oval(x+94,y,34,21,'#fffaf0');
  }
  function tree(x,y,s){
    box(x-11*s,y-260*s,22*s,260*s,'#85604b',8);
    oval(x,y-293*s,95*s,117*s,'#528b72');
    oval(x-28*s,y-320*s,75*s,93*s,'#76aa78');
    oval(x+27*s,y-365*s,54*s,60*s,'#a0c67f');
  }
  function pane(x,y,w,h){
    box(x-7,y-7,w+14,h+14,cream,5);
    box(x,y,w,h,'#a8d7dc');
    poly('#c6e7e6',x,y+h*.65,x+w*.74,y,x+w,y,x,y+h);
    box(x+w/2-4,y,8,h,cream);box(x,y+h*.45,w,8,cream);
    box(x-15,y+h,w+30,14,'#fffaf0',3);
  }
  function plant(x,y,s){
    c.save();c.translate(x,y);c.scale(s,s);
    for(let i=-2;i<=2;i++)oval(i*15,-105+Math.abs(i)*14,13,57,i%2?'#3c7e6d':'#65a17a',i*.52);
    poly('#d37d58',-40,-63,40,-63,28,0,-28,0);box(-45,-70,90,15,'#efab77',5);c.restore();
  }
  function bookcase(x){
    box(x,260,184,466,wood,5);
    for(let i=0;i<4;i++){
      box(x+12,276+110*i,160,96,'#805948');
      for(let k=0;k<7;k++){
        const height=54+(i*13+k*19)%35;
        box(x+18+21*k,372+110*i-height,19,height,['#638f92','#ebb46c','#df8064',cream][(k+i)%4],2);
      }
    }
  }
  if(id==='hill-road'){
    sky('#80c8e7','#f8e2b9');
    oval(488,217,42,42,'#ffe6a0');cloud(50,190);cloud(752,135);
    for(let i=-4;i<=8;i++){
      oval(i*358,630,340,140+35*Math.cos(i),'#92c3ad');
      oval(i*250+90,760,230,205+38*Math.sin(i),'#6aa58a');
    }
    c.save();c.transform(1,-.34,0,1,0,830);
    box(-3000,-25,6000,2800,'#a2be72');box(-3000,-18,6000,57,'#5f6770');
    box(-3000,-16,6000,3,'#e7d5aa');box(-3000,33,6000,3,'#e7d5aa');
    for(let x=-2200;x<3000;x+=100)box(x,8,43,3,'#f6e6bd');
    c.restore();
  }else if(id==='park-bench'||id==='route18'){
    // Extend the original portrait sets into the wings of wider stages.
    band(-2500,scene.bgColor);
    if(id==='park-bench'){
      band(606,'#aab99c');band(696,'#ded0b7');
      for(let i=-7;i<=7;i++)if(i<0||i>3)tree(66+i*152,606,.84);
      drawParkBench(c);
    }else{
      band(649,'#7d8786');band(757,'#ded2b9');box(-1500,757,3000,8,'#f7ebd3');
      for(let i=-7;i<12;i++)box(i*160-12,704,79,5,'#e2d6b9');
      drawBusStop(c,frame,scene);
    }
  }else if(['lounge','kitchen','study','cafe'].includes(id)){
    const wall={lounge:'#f4d8ae',kitchen:'#c1dcd3',study:'#adc6d1',cafe:'#eac297'}[id];
    band(-2500,wall);band(720,'#d9a879');box(-3000,698,6000,22,cream);
    for(let i=0;i<9;i++)box(-3000,762+i*64,6000,3,'#cc9567');
    for(const x of [-440,720]){pane(x,172,236,298);plant(x+25,738,1.5);}
    if(id==='cafe'){
      pane(31,175,219,309);plant(40,729,1.2);
      box(280,189,229,226,wood,8);box(289,198,211,208,'#21453e',4);
      c.save();c.fillStyle=cream;c.font='bold 30px Georgia';c.textAlign='center';
      c.fillText('CAFÉ',395,247);c.font='italic 22px Georgia';
      ['Espresso','Latte','Mocha'].forEach((name,i)=>c.fillText(name,395,298+i*38));c.restore();
      for(let i=0;i<10;i++)box(i*54,78,54,74,i%2?cream:'#b0523d',6);
    }else if(id==='lounge'){
      pane(36,177,191,241);
      box(8,146,247,10,ink,5);
      for(const x of [17,197]){box(x,153,48,302,'#c76c51',8);box(x+12,157,7,293,'#dc8c65',4);}
      box(348,195,139,173,wood,5);box(357,204,121,155,cream);
      oval(438,251,24,24,'#edab60');poly('#7aa18c',365,344,365,307,412,270,470,337,470,344);
      oval(260,833,319,80,'#bb6b54');oval(260,833,291,65,'#e2936b');
      for(const x of [56,391])box(x,682,17,57,wood);
      box(33,496,397,188,'#387c79',32);
      for(const x of [48,230])box(x,511,173,116,'#579d92',18);
      box(39,624,377,79,'#327470',14);box(43,612,372,48,'#70b5a2',15);
      for(const x of [10,382])box(x,582,67,124,'#458e85',19);
      box(73,548,82,79,'#f3bf65',14);plant(499,750,1.15);
    }else if(id==='kitchen'){
      pane(145,190,246,218);
      for(let i=-18;i<26;i++)for(let j=0;j<4;j++)box(i*89+(j%2)*44,426+39*j,86,36,'#edf0df',3);
      for(let x=-718;x<1300;x+=129){
        box(x,580,124,152,'#5b9388',5);box(x+44,602,36,6,cream,3);
        if(x+124<146||x>400){box(x,172,124,203,'#518478',6);box(x+48,351,30,6,cream,3);}
      }
      box(-1600,566,3200,18,wood);box(-1600,558,3200,12,cream);
      plant(72,558,.82);box(409,487,75,71,'#d37c52',14);box(404,483,85,13,cream,6);
      box(436,472,21,12,wood,4);box(244,-300,5,408,ink);
      oval(246,145,24,25,'#fff5bb');poly('#d99047',184,143,213,93,279,93,308,143);
    }else{
      bookcase(-36);pane(320,148,181,240);
      oval(228,209,51,51,ink);oval(228,209,45,45,cream);box(225,178,6,34,ink);box(228,207,21,6,ink);
      if(!hasOfficeDesk(scene,frame)){
        box(206,635,328,27,wood,5);for(const x of [222,493])box(x,662,17,84,ink);
        box(401,535,13,91,ink);box(374,623,83,12,ink,5);box(322,432,187,116,ink,8);
        box(331,441,169,94,'#8abec7',3);poly('#b9e2de',331,535,449,441,500,441,500,535);
      }
      plant(83,260,.65);plant(34,778,1.2);
    }
  }else if(id==='skyline'){
    sky('#545581','#ffc095');oval(394,282,69,69,'#ffdf9a');
    for(let j=0;j<2;j++)for(let i=-11;i<=13;i++){
      const x=i*108+j*53,y=277+j*149+Math.round(82*Math.sin(i*34+j*5));
      box(x,y,109,720,j?'#454f70':'#857391');box(x+32,y-22,51,23,j?'#454f70':'#857391');
      for(let k=0;k<3;k++)for(let m=0;m<6;m++)if((m+k+i)%3)box(x+13+30*k,y+24+47*m,15,23,j?'#ffc983':'#d9998c',2);
    }
    band(706,'#9c8990');box(-2000,695,4000,18,'#e6bb99');
    for(let x=-1075;x<1300;x+=580){box(x,350,10,404,'#343e59');oval(x+5,339,26,37,'#ffe6ad');box(x-28,303,66,12,'#343e59',6);}
  }else{
    sky('#82c8e0','#fff0c6');oval(393,141,58,58,'#ffe193');cloud(23,144);cloud(431,230);
    for(const x of [-466,-180,653,882])cloud(x,205);
    if(id==='front-door'){
      band(620,'#8cb579');
      for(const x of [-462,-160,665,924])tree(x,670,1.3);
      box(-60,308,660,392,'#f2ba88');
      for(let i=0;i<16;i++)box(-60,312+i*24,660,3,'#e9a776');
      poly('#b35f48',-105,315,242,104,626,315);poly('#884b41',-105,315,626,315,601,334,-63,334);
      box(405,151,59,111,'#ae624e');box(398,139,73,19,'#8d5348');
      pane(36,391,164,173);box(284,352,190,345,cream,5);box(296,365,166,332,'#397670',4);
      box(318,390,122,98,'#afdcd4',3);box(318,514,122,151,'#32665f',4);oval(436,541,9,9,'#ffd373');
      poly('#e2c5a1',276,700,491,700,844,1270,-270,1270);box(253,690,253,30,'#ac8068',4);box(242,714,275,20,'#e6cfad',4);
      for(let i=-17;i<19;i++)if(i<4||i>9)oval(i*55,663,58,48+(i%3)*8,'#5a9268');
      plant(194,726,.87);
    }else if(id==='meadow'){
      band(512,'#9bc87c');
      for(let i=-10;i<13;i++)tree(i*111,548,.57+(i%3)*.05);
      poly('#ecd4a1',245,545,304,545,1200,1390,-670,1390);
      for(const x of [-550,-246,32,515,805,1090])tree(x,692,1.29);
      for(let i=-48;i<52;i++){
        const x=22*i,y=709+Math.sin(i*7)*44;
        if(Math.abs(x-270)>201){oval(x,y,8,6,i%2?cream:'#ffb54d');oval(x,y,3,3,'#ed8f54');}
      }
    }else if(id==='lake'){
      for(let i=-5;i<7;i++){
        const x=i*310+92,y=218+65*Math.sin(i*5);
        poly('#7796a4',x-316,562,x,y,x+310,562);
        poly('#f9f5e5',x-93,y+(562-y)*.294,x,y,x+92,y+(562-y)*.297,x+36,y+68,x,y+101,x-42,y+67);
      }
      band(517,'#5eabae');
      for(let i=-35;i<=44;i++)box(i*35,547+Math.sin(i*13)*26+50*(i%3),48,5,'#a0d6c7',3);
      band(725,'#c3bb89');
      for(const x of [-650,-130,36,509,655,927]){
        box(x-10,536,20,211,wood);
        for(let j=0;j<3;j++)poly(j===2?'#488570':'#35695f',x-110+j*12,678-j*99,x,430-j*99,x+110-j*12,678-j*99);
      }
    }else{
      band(472,'#3c9eae');band(559,'#58bebe');band(642,'#98dad0');
      for(let i=-15;i<19;i++){oval(i*85,723,77,29,cream);oval(i*85,743,77,31,'#f2d29a');}
      band(742,'#f2d29a');
      box(390,373,5,131,ink);poly(cream,386,381,386,486,310,486);poly('#eb7859',400,400,400,486,447,486);
      poly(wood,303,496,459,496,438,519,329,519);
      for(const x of [-515,49,808]){
        poly(wood,x,771,x+66,244,x+85,244,x+35,771);
        for(const sign of [-1,1])for(let j=0;j<3;j++){
          const y=130+j*77,tip=x+72+sign*(118+j*31);
          c.beginPath();c.moveTo(x+72,270);
          c.quadraticCurveTo(x+sign*62+72,y-77,tip,y+46);
          c.quadraticCurveTo(x+sign*85+72,y+2,x+72,270);
          c.fillStyle=['#357763','#459575','#5ca878'][j];c.fill();
        }
        for(let j=0;j<3;j++)oval(x+57+j*22,289+(j%2)*16,17,19,'#966341');
      }
    }
  }
  c.restore();
}

const bgPicker=$('bgPicker');
function applyBackground(scenery,bgColor,bgImage=null,image=null){
  pushUndo();
  Object.assign(project,{scenery,bgColor,bgImage});
  if(scenery==='route18')project.cupShelf=true;
  bgImgEl=image;
  $('bgColor').value=bgColor;
  bgPicker.close();
  renderAll();
  setStatus(layers.bg?'Background updated':'Enable Background in Layers to see the change');
}
$('bgChoose').onclick=()=>{
  if(playing)stop();
  const grid=$('bgChoices');
  if(!grid.childElementCount)for(const [id,label] of backgroundLocations){
    const tile=document.createElement('button'),preview=document.createElement('canvas');
    tile.dataset.location=id;
    preview.width=216;preview.height=384;
    const ctx=preview.getContext('2d');
    ctx.scale(.4,.4);
    const color=id==='route18'?'#f8e8cc':id==='park-bench'?'#f3e8ce':'#ffffff';
    drawLocation(ctx,{scenery:id,bgColor:color,cupShelf:true},0,540,960);
    tile.append(preview,label);
    tile.onclick=()=>applyBackground(id,color);
    grid.append(tile);
  }
  for(const tile of grid.children)tile.setAttribute('aria-pressed',String(!project.bgImage&&tile.dataset.location===project.scenery));
  $('bgInfo').textContent=project.bgImage?'Imported image':backgroundLocations.get(project.scenery)||'Solid colour';
  $('bgError').textContent='';
  $('bgColor').value=project.bgColor||'#ffffff';
  $('bgBlur').value=String(project.bgBlur||0);
  bgPicker.showModal();
};
$('bgBlur').onchange=()=>{
  pushUndo();project.bgBlur=Number($('bgBlur').value);
  bgPicker.close();renderAll();
};
$('bgClose').onclick=()=>bgPicker.close();
$('bgClearBtn').onclick=()=>applyBackground(null,'#ffffff');
$('bgSolid').onclick=()=>applyBackground(null,$('bgColor').value);
$('bgImgBtn').onclick=()=>$('bgImgInput').click();
$('bgImgInput').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  e.target.value='';
  const scene=project;
  try{
    const data=await new Promise((resolve,reject)=>{
      const r=new FileReader();
      r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file);
    });
    const image=new Image();image.src=data;await image.decode();
    if(bgPicker.open && scene===project)applyBackground(null,project.bgColor,data,image);
  }catch{$('bgError').textContent='Could not open that image. Try a PNG or JPEG.';}
};
