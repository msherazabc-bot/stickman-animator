'use strict';

function paintDecoration(c,item){
  c.save();c.translate(item.x,item.y);c.scale(item.size,item.size);
  if(furnitureTypes.has(item.kind))paintFurniture(c,item.kind);
  else if(item.kind==='plant'||item.kind==='tree'){
    const tree=item.kind==='tree';
    c.fillStyle='#744c39';c.fillRect(-8,-148,16,148);
    for(const [x,y,r,col] of [[-35,-141,51,'#246351'],[36,-132,46,'#427e51'],[0,-195,58,'#6e994c'],[-16,-159,37,'#478458']]){
      c.beginPath();c.ellipse(x,y,tree?r:r*.55,tree?r:r*.9,x/50,0,2*Math.PI);c.fillStyle=col;c.fill();
    }
    if(!tree){
      c.fillStyle='#bf6443';c.fill(new Path2D('M-46 -72 H46 L33 0 H-33 Z'));
      c.fillStyle='#eb9a5d';c.fillRect(-51,-79,102,17);
    }
  }else if(item.kind==='window'){
    c.fillStyle='#704b39';c.fillRect(-99,-124,198,248);
    c.fillStyle='#abdff5';c.fillRect(-90,-115,180,230);
    c.fillStyle='#e2f3fc';c.fill(new Path2D('M-90 25 L30 -115 H73 L-90 79Z'));
    c.fillStyle='#fff3d6';c.fillRect(-4,-115,8,230);c.fillRect(-90,-4,180,8);c.fillRect(-110,114,220,14);
  }else if(item.kind==='rug'){
    for(const [r,color] of [[1,'#964d43'],[.92,'#efc08a'],[.85,'#be6a56']]){
      c.beginPath();c.ellipse(0,0,r*196,r*48,0,0,Math.PI*2);c.fillStyle=color;c.fill();
    }
  }
  c.restore();
}
function paintEnvironment(c,scene,layer,frame,w,h){
  const env=scene.environment;
  if(!env)return;
  for(const item of env.items)if(item.layer===layer)paintDecoration(c,item);
  if(layer!=='front')return;
  c.save();
  if(env.light!=='Day'){
    const shade=c.createLinearGradient(0,0,0,h),night=env.light==='Night';
    shade.addColorStop(0,night?'#0b1338b8':'#e77b4059');shade.addColorStop(1,night?'#1e356675':'#76325c38');
    c.fillStyle=shade;c.fillRect(-w,-h,3*w,3*h);
  }
  if(env.rain){
    const time=frame/scene.fps;
    c.strokeStyle='#d7efffbb';c.lineWidth=1.6;c.beginPath();
    for(let i=0;i<390;i++){
      const y=((i*139.71+time*(658+i%5*41))%(h*2))-h*.5;
      const x=(i*181.3)%(w*2)-w*.35-y*.17;
      c.moveTo(x,y);c.lineTo(x-3,y+18);
    }
    c.stroke();
  }
  c.restore();
}

(()=>{
  const dialog=$('setWorkshop'),canvas=$('setCanvas'),ctx=canvas.getContext('2d');
  const kinds=new Map([['plant','Plant'],['tree','Tree'],['window','Window'],['rug','Rug'],
    ...[...furnitureTypes.keys()].filter(k=>k!=='board').map(k=>[k,propNames[k]])]);
  const options=map=>Array.from(map,([id,label])=>new Option(label,id));
  let env,active,drag;
  function background(){
    const id=$('setLocation').value;
    return id==='keep'?{}:{scenery:id||null,bgImage:null};
  }
  function draw(){
    const scene={...project,...background(),environment:env,shots:[],camera:[neutralCamera]};
    const source={scene,width:stageW,height:stageH,background:scene.bgImage?bgImgEl:null,layers:{bg:true,fig:true,fg:false}};
    drawScene(ctx,stageW,stageH,frameIndex,{source,noOnion:true});
    if(active){
      ctx.save();ctx.lineWidth=3;ctx.strokeStyle='#00b8c6';ctx.fillStyle='white';
      ctx.beginPath();ctx.arc(active.x,active.y,9,0,2*Math.PI);ctx.fill();ctx.stroke();ctx.restore();
    }
  }
  function refresh(){
    $('setSelected').replaceChildren(...env.items.map((o,i)=>new Option((i+1)+' · '+kinds.get(o.kind)+(o.interactive?' → Props':''),i)));
    $('setSelected').selectedIndex=env.items.indexOf(active);
    $('setRemove').disabled=$('setSize').disabled=!active;
    $('setInteractive').disabled=!active||!furnitureTypes.has(active.kind);
    $('setInteractive').setAttribute('aria-pressed',String(!!active?.interactive));
    $('setInteractive').textContent=active?.interactive?'Keep as decoration':'Make interactive';
    $('setLayer').disabled=!!active?.interactive;
    if(active){$('setLayer').value=active.layer;$('setSize').value=Math.round(active.size*100);}
    draw();
  }
  $('setDesigner').onclick=()=>{
    if(recordingWebm)return;
    if(playing)stop();
    env=structuredClone(project.environment||{light:'Day',rain:false,items:[]});
    active=null;drag=null;
    canvas.width=stageW;canvas.height=stageH;
    $('setLocation').replaceChildren(new Option('Keep background','keep'),new Option('Solid colour',''),...options(backgroundLocations));
    $('setKind').replaceChildren(...options(kinds));
    $('setLayer').value='back';$('setLight').value=env.light;$('setRain').checked=env.rain;
    refresh();dialog.showModal();
  };
  $('setLocation').onchange=draw;
  $('setLight').onchange=e=>{env.light=e.target.value;draw();};
  $('setRain').onchange=e=>{env.rain=e.target.checked;draw();};
  $('setLayer').onchange=e=>{if(active)active.layer=e.target.value;draw();};
  $('setSize').oninput=e=>{if(active)active.size=e.target.value/100;draw();};
  $('setSelected').onchange=e=>{active=env.items[e.target.selectedIndex];refresh();};
  $('setAdd').onclick=()=>{
    const kind=$('setKind').value,anchor=furnitureTypes.get(kind);
    active={kind,x:stageW/2+((anchor?.x??270)-270)*stageH/960,
      y:stageH*(anchor?.y??(kind==='window'?315:795))/960,size:Math.round(stageH/48)/20,layer:$('setLayer').value};
    env.items.push(active);refresh();
  };
  $('setRemove').onclick=()=>{env.items.splice(env.items.indexOf(active),1);active=null;refresh();};
  $('setInteractive').onclick=()=>{active.interactive=!active.interactive;if(active.interactive)active.layer='back';refresh();};
  const point=e=>{
    const r=canvas.getBoundingClientRect();
    return {x:(e.clientX-r.left)*stageW/r.width,y:(e.clientY-r.top)*stageH/r.height};
  };
  canvas.onpointerdown=e=>{
    const p=point(e);
    const hit=[...env.items].sort((a,b)=>Number(a.layer==='front')-Number(b.layer==='front')).reverse()
      .find(o=>{
        const x=(p.x-o.x)/o.size,y=(p.y-o.y)/o.size;
        if(o===active&&Math.hypot(x,y)<16)return true;
        if(['plant','tree'].includes(o.kind))return Math.abs(x)<90&&y>=-255&&y<=10;
        if(o.kind==='window')return Math.abs(x)<110&&Math.abs(y)<130;
        if(o.kind==='rug')return Math.abs(x)<196&&Math.abs(y)<50;
        return Math.abs(x)<(o.kind==='chair'?80:161)&&Math.abs(y)<170;
      });
    if(!hit)return;
    active=hit;drag={x:p.x-hit.x,y:p.y-hit.y};
    if(e.isTrusted)canvas.setPointerCapture(e.pointerId);
    refresh();
  };
  canvas.onpointermove=e=>{
    if(!drag||!active)return;
    const p=point(e);
    active.x=Math.max(0,Math.min(stageW,p.x-drag.x));active.y=Math.max(0,Math.min(stageH,p.y-drag.y));draw();
  };
  canvas.onpointercancel=canvas.onpointerup=()=>{drag=null;};
  $('setCancel').onclick=()=>dialog.close();
  $('setApply').onclick=()=>{
    const bg=background();
    pushUndo(true);
    Object.assign(project,bg);
    if('bgImage' in bg)bgImgEl=null;
    if(bg.scenery==='route18')project.cupShelf=true;
    for(const o of env.items.filter(item=>item.interactive)){
      (project.props??=[]).push({id:crypto.randomUUID(),kind:o.kind,name:propNames[o.kind],
        keys:[{...stageKey(0,o.x,o.y),size:o.size}]});
    }
    env.items=env.items.filter(item=>!item.interactive);
    project.environment=env;dialog.close();$('bgPicker').close();renderAll();
  };
})();
