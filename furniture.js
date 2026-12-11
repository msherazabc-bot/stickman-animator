'use strict';

// Furniture positions are measured at the centre of the seat or worktop.
const furnitureTypes=new Map([
  ['armchair',{x:151,y:700}],['board',{x:270,y:340}],['schooldesk',{x:350,y:630,span:[-106,106],spot:18}],
  ['bench',{x:270,y:630}],['chair',{x:151,y:655}],['desk',{x:390,y:635,span:[-132,-3],spot:-53}],
  ['table',{x:298,y:635,span:[-157,157],spot:39}],
  ['sofa',{x:246,y:656}],['bed',{x:270,y:650}]
]);
function isFurniture(prop){return furnitureTypes.has(prop?.kind);}
function furnitureKey(kind){
  const {x,y}=furnitureTypes.get(kind),size=Math.round(stageH/960*20)/20;
  return {...stageKey(frameIndex,Math.round(stageW/2+(x-270)*stageH/960),Math.round(y*stageH/960)),size};
}
function hasOfficeDesk(scene,frame){
  return scene.scenery==='study' && scene.props?.some(p=>p.kind==='desk' && attachmentAt(p,frame));
}
function paintFurniture(c,kind){
  const oak='#ad694b',edge='#844c39',light='#df9969',dark='#394e5e',teal='#347c79',mint='#73b6a5';
  const rect=(x,y,w,h,color,r=0)=>{
    c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  };
  const legs=(x,top,bottom,color)=>{
    for(const centre of [-x,x]){
      rect(centre-9,top,18,bottom-top,color,4);rect(centre-9,bottom-10,18,10,dark,3);
    }
  };
  if(kind==='bench'){
    for(const x of [-184,184]){
      rect(x-8,-104,16,241,'#29434a',6);rect(x-15,129,30,9,'#263843',4);
    }
    for(const y of [-115,-71,-27]){
      rect(-215,y,430,37,'#713e30',6);rect(-213,y+2,426,30,'#b65c37',5);
      rect(-212,y+2,424,5,'#ed9b60',3);
      for(const x of [-184,184])rect(x-3,y+14,7,7,'#68362c',4);
    }
    rect(-222,3,444,25,'#693c30',6);rect(-222,1,444,14,'#db8043',5);
    rect(-220,1,440,5,'#ffd28a',3);
  }else if(kind==='armchair'){
    for(const x of [-78,68])rect(x,65,13,63,'#4b423d',4);
    rect(-108,-116,162,166,'#414e54',28);
    rect(-101,-111,148,151,'#667b7f',24);
    rect(-85,-96,115,119,'#71878a',22);
    rect(-98,-3,192,82,'#495b60',23);
    rect(-83,-9,165,34,'#8ca0a0',15);
    rect(-111,-42,43,103,'#60777c',18);rect(65,-34,35,93,'#5a7075',15);
  }else if(kind==='chair'){
    legs(60,74,188,edge);
    for(const x of [-68,-24])rect(x,-149,15,232,oak,6);
    rect(-85,-177,97,159,dark,24);rect(-79,-171,85,145,teal,19);
    rect(-69,-158,65,8,mint,4);
    for(const y of [-120,-78])rect(-43,y,10,10,'#236360',5);
    rect(-83,90,166,25,oak,7);rect(-85,69,170,33,dark,12);
    rect(-81,65,162,29,mint,11);rect(-76,85,152,9,teal,5);
  }else if(kind==='schooldesk'){
    legs(87,14,164,'#436677');rect(-98,22,196,29,'#487783',4);
    rect(-111,0,222,18,edge,5);rect(-111,-3,222,12,'#e6aa65',5);rect(-106,-3,212,3,'#f8ce88');
    rect(-80,24,160,14,'#315966',3);rect(-67,30,42,5,'#e0ad74',1);rect(-20,30,32,5,'#87aba4',1);
    rect(53,52,34,4,'#345366',2);
  }else if(kind==='desk'||kind==='table'){
    const desk=kind==='desk',half=desk?138:161;
    legs(half-21,19,208,desk?dark:edge);
    rect(-half+13,19,half*2-26,24,edge,4);
    rect(-half,0,half*2,24,oak,6);rect(-half,0,half*2,10,light,5);
    if(desk){
      rect(13,24,113,111,edge,5);
      for(const y of [28,81]){rect(17,y,105,49,oak,4);rect(55,y+14,31,6,'#f3c995',3);}
      rect(55,-66,13,63,dark);rect(4,-11,106,11,dark,4);
      rect(-38,-184,172,120,dark,9);rect(-29,-175,154,99,'#8abec7',3);
      c.fillStyle='#b9e2de';c.beginPath();c.moveTo(-29,-76);c.lineTo(80,-175);c.lineTo(125,-175);c.lineTo(125,-76);c.fill();
    }
  }else if(kind==='sofa'){
    legs(153,109,183,edge);rect(-184,-156,368,286,teal,33);
    for(const x of [-164,4]){
      rect(x,-142,160,207,'#559d91',20);rect(x,65,160,54,mint,13);
    }
    for(const x of [-202,147])rect(x,-55,55,194,'#438a83',19);
    rect(-135,-9,77,73,'#f2b967',13);
  }else if(kind==='bed'){
    legs(185,93,183,edge);rect(-221,-134,27,252,oak,10);
    rect(-206,0,414,85,'#fff2db',17);rect(-186,-40,120,41,'#fff9ef',20);
    rect(-78,-5,294,97,'#54789c',15);rect(-85,-8,42,101,'#89b8cc',8);
    rect(-220,84,442,33,oak,6);rect(198,-19,24,131,oak,7);
  }
}

function furnitureSurfaces(scene,frame){
  const surfaces=[];
  for(const prop of scene.props||[]){
    const type=furnitureTypes.get(prop.kind),key=attachmentAt(prop,frame);
    if(!type?.span || !key)continue;
    const [l,r]=prop.kind==='table' && prop.profile==='round'?[-99,99]:type.span;
    surfaces.push({id:prop.id,name:prop.kind==='schooldesk'?'school desk':prop.kind,label:prop.name,origin:key,
      left:key.x+l*key.size,right:key.x+r*key.size,x:key.x+type.spot*key.size,y:key.y});
  }
  const backdrop=stageSurfaceFor(scene,stageW,stageH);
  if(backdrop && !hasOfficeDesk(scene,frame))surfaces.push({...backdrop,id:'background',label:'Background '+backdrop.name});
  return surfaces;
}
function selectedSurface(){
  const surfaces=furnitureSurfaces(project,frameIndex);
  return surfaces.find(s=>s.id===$('surfaceChoice').value)||surfaces[0];
}
function refreshSurfaces(prop){
  const choices=$('surfaceChoice'),was=choices.value;
  const surfaces=stageOnlyProp(prop)|| !prop || attachmentAt(prop,frameIndex)?.hand!=='stage'
    ?[]:furnitureSurfaces(project,frameIndex);
  choices.replaceChildren(...surfaces.map(s=>new Option(s.label,s.id)));
  const preferred=(prop && attachmentAt(prop,frameIndex)?.support?.id) || was;
  if(surfaces.some(s=>s.id===preferred))choices.value=preferred;
  choices.parentElement.hidden=surfaces.length<2;
  $('placeProp').hidden=!surfaces.length||playing;
  if(surfaces.length)$('placeProp').textContent='Place on '+selectedSurface().name;
}
$('surfaceChoice').onchange=()=>{$('placeProp').textContent='Place on '+selectedSurface().name;};

// Resolve a supported prop without baking extra keys into its pickup track.
function supportedPosition(key,frame,scene,preview=false){
  const support=key.support;
  const furniture=scene.props?.find(p=>p.id===support.id && isFurniture(p));
  const anchor=preview && furniture && propDrag?.prop===furniture && propDrag.frame===frame
    ?propDrag.placement:furniture && attachmentAt(furniture,frame);
  return anchor?{x:anchor.x+support.offset*anchor.size,y:anchor.y-support.bottom}:{x:key.x,y:key.y};
}
function detachFurniture(prop){
  if(prop.id)for(const actor of project.figures)for(const pose of actor.frames)
    if(pose.seatedOn===prop.id)delete pose.seatedOn;
  for(const item of project.props)for(const key of item.keys){
    if(!key.support || key.support.id!==prop.id)continue;
    Object.assign(key,supportedPosition(key,Math.max(frameIndex,key.frame),project));delete key.support;
  }
}
