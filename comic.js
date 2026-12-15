'use strict';

// A separate face renderer keeps saved Original and Expressive portraits unchanged.
const comicDefaults={skin:'#ffc78f',head:'Round',hat:'None',handL:'Auto',handR:'Auto'};
const comicFields=Object.keys(comicDefaults);
function refreshComic(look){
  $('comicOptions').hidden=look?.faceStyle!=='Comic';
  for(const k of comicFields)$('comic-'+k).value=look?.[k]??comicDefaults[k];
}
for(const k of comicFields)$('comic-'+k).onchange=e=>{
  if(playing)stop();
  pushUndo();
  const actor=curFig();
  actor.look={...actorLook(actor),[k]:e.target.value};
  if(k==='hat' && e.target.value!=='None' && scarfFor(actor.look)!=='None')actor.look.scarf='None';
  renderAll();
};

function comicHand(c,j,p,look,side,ink){
  const h=j['ha'+side],el=j['el'+side];
  const choice=look['hand'+side]||'Auto';
  const mode=choice==='Auto'?(p['hand'+side]||(p['palm'+side]>.3?'Open':'Relaxed')):choice;
  c.save();c.translate(h.x,h.y);
  const angle=Math.atan2(h.y-el.y,h.x-el.x);
  c.rotate(mode==='Open'?-Math.PI/2+(p['flick'+side]||0)*.45:angle);
  c.scale(1,side==='R'?1:-1);
  c.fillStyle=ink;c.strokeStyle=ink;c.lineWidth=5.3;c.lineCap='round';
  c.beginPath();c.ellipse(1,0,10,8,0,0,Math.PI*2);c.fill();
  const fingers=mode==='Point'?[[27,-4],[11,2],[9,6]]:mode==='Open'?[[20,-11],[24,0],[19,12]]:
    mode==='Grip'?[[8,-5],[9,1],[7,6]]:[[16,-4],[17,3],[13,9]];
  for(const [x,y] of [...fingers,mode==='Grip'?[6,-8]:[3,-13]]){
    c.beginPath();c.moveTo(2,y*.3);c.quadraticCurveTo(x*.76,y*.8-2,x,y);c.stroke();
  }
  c.restore();
}

function comicHead(c,p,face,look,ink){
  const s=face?.shape||expressionShape(expressionPreset('Neutral'),face?.look?.brow||'Relaxed');
  const view=look.wardrobe?.View;
  const dir=view?(view==='Front'?0:look.wardrobe.Flip?-1:1):facingSign(p),skin=look.skin||comicDefaults.skin;
  const oval=(x,y,w,h,fill,edge=0)=>{
    c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=fill;c.fill();
    if(edge){c.strokeStyle=ink;c.lineWidth=edge;c.stroke();}
  };
  const path=(d,fill,edge=0,col=ink)=>{
    const shape=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(shape);}
    if(edge){c.strokeStyle=col;c.lineWidth=edge;c.stroke(shape);}
    return shape;
  };
  c.save();c.lineCap='round';c.lineJoin='round';
  if(look.head==='Oval')c.scale(.9,1.06);
  const outline=look.head==='Square'?'M-58 -9 Q-58 -60 0 -60 Q58 -60 58 -9 L57 24 Q56 59 24 59 L-24 59 Q-57 59 -58 24Z':
    'M0 -60 C80 -60 80 60 0 60 C-80 60 -80 -60 0 -60Z';
  const scarf=scarfFor(look)!=='None';
  if(scarf)drawScarf(c,look,dir,true);
  const shape=path(outline,skin,4);
  c.save();c.clip(shape);
  path('M-52 -47 Q-68 55 21 53 L70 34 V70 H-70 V-47Z','#812f482e');
  c.restore();
  c.save();c.scale(dir||1,1);
  if(!scarf){
  oval(-54,7,10,12,skin,3);
  path('M-59 6 Q-54 1 -52 9',null,2,'#ab4f4e');
  if(look.hair==='Long')drawHairFront(c,ink,1);
  else if(look.hair==='Curls'){
    for(const [x,y,r] of [[-53,-19,11],[-48,-37,13],[-34,-48,15],[-17,-56,14],[3,-56,16],[22,-53,13],[39,-44,11]])oval(x,y,r,r,ink);
  }else if(look.hair!=='Bald'){
    path('M-57 0 Q-77 -38 -40 -56 L-49 -66 Q-32 -67 -23 -60 Q-7 -80 26 -71 L18 -63 Q42 -66 53 -40 Q27 -44 12 -49 Q-9 -34 -35 -32 L-29 -41 Q-46 -36 -49 -2Z',ink);
    path('M-40 -46 Q-24 -60 1 -61',null,4,'#ffffff36');
  }
  if(look.hat==='Cap'){
    path('M-61 -26 Q-51 -82 5 -73 Q44 -69 50 -39 Q-11 -51 -61 -26Z',look.coat||'#427fa6',4);
    path('M-15 -43 Q44 -58 77 -37 Q80 -31 68 -31 Q29 -37 -15 -43Z',look.trim||'#efbb55',3);
    path('M-48 -39 Q-43 -57 -25 -64',null,3,'#ffffff70');
  }else if(look.hat==='Beanie'){
    path('M-59 -32 Q-62 -78 -13 -78 Q28 -78 45 -45Z',look.coat||'#427fa6',4);
    path('M-61 -40 Q-19 -60 46 -50 L51 -37 Q-10 -45 -59 -24Z',look.trim||'#efbb55',3);
    for(let x=-49;x<44;x+=10){const y=-43+.0026*(x-16)**2;path('M'+x+' '+(y-5)+' l2 8',null,2,'#23193252');}
  }
  }
  c.restore();
  if(scarf)drawScarf(c,look,dir,false);
  const limit=v=>Math.max(-1,Math.min(1,v));
  const gx=limit((face?.look?.x||0)+(face?.dx||0)+(p.gaze||0)),gy=limit((face?.look?.y||0)+(face?.dy||0));
  c.translate(dir*(view==='Side'?38:view==='Three-quarter'?15:8)+gx*2,0);
  const eye=Math.min(1.2,s.eyes)*(1-(face?.closure||0))*(1-(p.sipping||0));
  for(const side of [-1,1]){
    if(view==='Side'&&side===dir)continue;
    c.save();c.translate(side*20,-8);
    if(view==='Three-quarter'&&side===dir)c.scale(.72,1);
    const height=21*eye;
    if(height<3)path('M-15 1 Q0 '+(s.smile>.2?-15:12)+' 15 1',null,4);
    else{
      oval(0,0,18.7,height,'#fffefa',3);
      c.save();c.clip();
      const x=gx*10-side*2,y=gy*height*.56+1,r=8.4-s.Surprised*2;
      oval(x,y,r,r*1.29,ink);oval(x-2,y-4,2.6,3,'white');oval(x+3,y+3,1.3,1.3,'#a0dee8');
      c.restore();
    }
    const [a,b,h]=[0,1,2].map(n=>s['b'+side+n]);
    c.scale(side,1);c.translate(0,-Math.max(8,height)+7);
    path('M-12 '+(-a*1.27)+' Q0 '+(-.63*(a+b)-h*2)+' 13 '+(-b*1.27),null,4);
    c.restore();
  }
  if(face?.flush){
    c.save();c.globalAlpha*=face.flush*.58;
    for(const side of [-1,1])oval(side*34,12,9,4,'#ed5655');
    c.restore();
  }
  const smile=s.smile,laugh=s.Laughing;
  const driven=face?.speaking||p.mouthDriven||p.mouth>0;
  const open=Math.max(0,Math.min(1,driven?Math.max(p.mouth||0,s.open*laugh*.73):s.open));
  c.translate(s.Thinking*6,22-7*laugh+2*s.Surprised);
  if(p.sipping)oval(0,3,7,4,ink);
  else{
    const w=(19+11*Math.abs(smile)+4*laugh-9*s.Surprised-7*s.Thinking)*(p.roundedSpeech ? .6 : 1);
    const bend=smile*11,depth=Math.max(0,-bend*.9)+30*open+Math.max(0,smile)*9+11*laugh*open;
    const top='M'+(-w)+' 0 Q0 '+(bend-13*open)+' '+w+' 0';
    if(open<.025 && smile<=0 || depth<1)path(top,null,3.6);
    else{
      const mouth=top+' C'+(w*.84)+' '+depth+' '+(-w*.84)+' '+depth+' '+(-w)+' 0Z';
      const m=path(mouth,'#481c32');c.save();c.clip(m);
      if(open>.2)oval(4,depth*.77,17,depth*.29,'#ff7780');
      if(smile>.12||s.Angry>.25)path(top,null,13,'#fffdf4');
      c.restore();path(mouth,null,3);
    }
  }
  c.restore();
}

for(const side of ['L','R'])for(const name of ['Auto','Relaxed','Open','Point','Grip'])
  $('comic-hand'+side).add(new Option(name,name));
