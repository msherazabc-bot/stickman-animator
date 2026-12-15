'use strict';

// Classic torso coordinates run from the chest (0,0) to the hips (0,150).
// The same drawings are used for the Cast gallery, stage and exported frames.
const outfits={
  Coat:['#486761','#d6bb8f'],Hoodie:['#5665aa','#f4e8bd'],Suit:['#334562','#bd4939'],
  Jersey:['#b84135','#fff3ce'],Overalls:['#336693','#ebad4e'],Raincoat:['#f1b342','#294d55'],
  Dress:['#a53362','#ffcf86'],Jubbah:['#fffefa','#9baec2'],Kurta:['#087975','#f5d699'],
  KimonoM:['#293f69','#c8ae70'],KimonoF:['#983553','#ffcc71'],
  HanfuM:['#186566','#bce3d2'],HanfuF:['#b4dcda','#9b3960']
};
const wrapLabels={KimonoM:'Men’s kimono',KimonoF:'Women’s kimono',HanfuM:'Men’s hanfu',HanfuF:'Women’s hanfu'};
function wrappedRobe(look){return Object.hasOwn(wrapLabels,look?.outfit);}
function longOutfit(look){return look?.outfit==='Dress'||look?.outfit==='Jubbah'||look?.outfit==='Kurta'||wrappedRobe(look);}
function scarfFor(look){
  return look?.scarf??(look?.outfit==='Jubbah'?'Shemagh':'None');
}

// Draw the side folds behind the face and the crown above the hairline.
// All head renderers share this 60-unit radius coordinate system.
function drawScarf(c,look,dir,back){
  const style=scarfFor(look);
  if(style==='None')return;
  c.save();c.scale(dir||1,1);c.lineJoin='round';c.lineCap='round';
  const path=(d,fill,width=0,col='#262333')=>{
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p);}
    if(width){c.lineWidth=width;c.strokeStyle=col;c.stroke(p);}
    return p;
  };
  if(style==='Dupatta'){
    const fabric=look.trim || '#f5d699', border=look.coat || '#087975';
    if(back){
      path('M-53 -35 Q-72 -6 -65 35 Q-61 74 -84 120 Q-66 138 -40 145 Q-17 113 -16 57 L30 46 Q37 83 60 103 L81 90 Q62 58 63 16 Q63 -24 47 -43Z',fabric,3.5);
      path('M-55 27 Q-49 81 -69 123 M53 32 Q51 64 69 91',null,3,'#31203945');
      path('M-78 119 Q-61 132 -43 136',null,5,border);
    }else{
      path('M-62 24 Q-67 -16 -54 -48 Q-36 -78 1 -75 Q50 -73 61 -31 Q70 -3 59 37 L53 24 Q58 0 49 -19 Q37 -44 5 -52 Q-26 -48 -44 -29 Q-58 -10 -56 20Z',fabric,3.5);
      path('M-58 2 Q-56 -34 -23 -49 Q-8 -56 5 -57 Q49 -46 57 -11',null,4,border);
      path('M-57 24 Q-54 62 -71 99 L-53 112 Q-35 79 -38 58 Q-52 45 -57 24Z',fabric,3);
      path('M-66 97 L-54 105',null,4,border);
    }
    c.restore();
    return;
  }
  const cloth=d=>{
    const p=path(d,'#fffdf6');
    if(style==='Shemagh'){
      c.save();c.clip(p);c.rotate(Math.PI/4);
      for(const angle of [0,Math.PI/2]){
        c.rotate(angle);c.beginPath();
        for(let x=-156;x<=156;x+=12){c.moveTo(x,-160);c.lineTo(x,160);}
        c.strokeStyle='#ce2635bb';c.lineWidth=5.2;c.stroke();
      }
      c.restore();
    }
    path(d,null,3.7);
  };
  if(back){
    cloth('M-52 -41 Q-72 -19 -70 22 Q-71 59 -89 99 L-48 113 L-25 50 L28 47 L50 94 L74 81 Q62 48 65 15 Q65 -22 51 -41Z');
    path('M-54 -29 Q-52 63 -71 103 L-48 112 L-25 49 L26 47 L53 88 L48 19Z','#24203938');
    path('M-60 23 Q-62 65 -78 94 M56 32 L62 77',null,3,'#58294165');
  }else{
    cloth('M-62 -8 Q-64 -76 -5 -78 Q53 -80 60 -15 Q41 -40 12 -44 Q-24 -45 -47 -24 L-56 12Z');
    path('M-57 -16 Q-24 -57 12 -49 Q39 -45 53 -29',null,4,'#ffffffda');
    path('M-52 -44 Q-8 -64 47 -48 M-49 -55 Q-5 -75 43 -59',null,9,'#1c1a26');
    path('M-41 -58 Q-22 -65 -6 -65',null,2,'#ffffff58');
  }
  c.restore();
}

// Sweep the cloth through the hips, lap and lower legs. Follow the outside
// of the stride even when the feet exchange sides during a walk.
function drawLongOutfit(c,j,look,dir){
  const dress=look.outfit==='Dress',wrap=wrappedRobe(look),robe=dress||wrap||look.outfit==='Jubbah';
  const han=look.outfit.startsWith('Hanfu'),floral=look.outfit.endsWith('F');
  const ink='#24303b',main=look.coat,trim=look.trim;
  const {hip:h,chest:a,knL:l,knR:r,ftL:f,ftR:g}=j;
  const mix=(x,y,t)=>x+(y-x)*t;
  const stroke=(color,width,...pts)=>{
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...pts[0]);
    for(const pt of pts.slice(1))c.lineTo(...pt);c.stroke();
  };
  c.save();c.lineJoin='round';c.lineCap='round';
  if(!robe)for(const [k,foot] of [[l,f],[r,g]]){
    c.save();c.translate(k.x,k.y);c.rotate(Math.atan2(k.x-foot.x,foot.y-k.y));
    const end=Math.hypot(foot.x-k.x,foot.y-k.y)-10;
    c.beginPath();c.moveTo(-14,0);c.quadraticCurveTo(-23,end*.6,-10,end);c.lineTo(10,end);
    c.quadraticCurveTo(24,end*.54,14,0);c.closePath();c.fillStyle=trim;c.fill();c.strokeStyle=ink;c.lineWidth=3;c.stroke();
    stroke(ink,2,[-11,end-6],[11,end-6]);stroke('#18233940',3,[-9,7],[-4,end-17]);c.restore();
  }
  const kx=(l.x+r.x)/2,ky=(l.y+r.y)/2;
  const bend=Math.min(1,Math.abs(kx-h.x)/Math.max(1,Math.hypot(kx-h.x,ky-h.y)));
  const side=Math.sign(kx-h.x)||1;
  const t=dress ? .72 : robe ? .84 : .17;
  const hem=[[mix(l.x,f.x,t),mix(l.y,f.y,t)],[mix(r.x,g.x,t),mix(r.y,g.y,t)]].sort((x,y)=>x[0]-y[0]);
  const wing=dress?48:han?(floral?41:32):robe?20:23;
  const left=[hem[0][0]-wing,hem[0][1]],right=[hem[1][0]+wing,hem[1][1]];
  const edge=d=>{
    const outer=d===side;
    const hip=[h.x+d*(dress?34:han?37:31),h.y+(outer?-22:17)*bend];
    const knee=[(d<0?Math.min(l.x,r.x):Math.max(l.x,r.x))+d*(dress?33:han?29:18),ky+(outer?-16:16)*bend];
    return [hip,knee];
  };
  const [hl,kl]=edge(-1),[hr,kr]=edge(1);
  const L=[a.x-24,a.y+8],R=[a.x+24,a.y+8];
  const outline=new Path2D();
  const inset=(p,q,x)=>p.map((v,i)=>mix(v,q[i],x));
  function corner(before,point,after){
    const into=p=>inset(point,p,Math.min(.38,20/Math.max(1,Math.hypot(p[0]-point[0],p[1]-point[1]))));
    outline.lineTo(...into(before));outline.quadraticCurveTo(...point,...into(after));
  }
  outline.moveTo(...L);outline.quadraticCurveTo(a.x,a.y-11,...R);
  const wl=inset(L,hl,.56),wr=inset(R,hr,.56);
  wl[0]+=6;wr[0]-=6;
  if(dress)corner(R,wr,hr);
  corner(R,hr,kr);corner(hr,kr,right);outline.lineTo(...right);
  const mid=[(left[0]+right[0])/2,(left[1]+right[1])/2+10];
  outline.quadraticCurveTo(...mid,...left);
  corner(left,kl,hl);corner(kl,hl,dress?wl:L);
  if(dress)corner(hl,wl,L);
  outline.closePath();c.fillStyle=main;c.fill(outline);
  c.save();c.clip(outline);
  stroke('#202c4726',13,L,hl,kl,left);
  stroke('#202c4729',5,[h.x+5,h.y+3],inset(kl,kr,.72),inset(left,right,.75));
  stroke('#ffffff45',4,inset(hl,hr,.27),inset(kl,kr,.26),inset(left,right,.23));
  c.beginPath();c.moveTo(left[0],left[1]-7);c.quadraticCurveTo(mid[0],mid[1]-7,right[0],right[1]-7);
  c.strokeStyle=wrap?trim:robe?'#26395342':trim;c.lineWidth=wrap?7:robe?2:5;c.stroke();
  if(dress){
    for(const u of [.14,.31,.5,.69,.86]){
      stroke('#4a12343d',6,inset(wl,wr,u),inset(hl,hr,u),inset(kl,kr,u),inset(left,right,u));
    }
    const border=new Path2D();border.moveTo(left[0],left[1]-9);
    border.quadraticCurveTo(mid[0],mid[1]-9,right[0],right[1]-9);
    c.strokeStyle=trim;c.lineWidth=5;c.stroke(border);
    for(const u of [.15,.32,.5,.68,.85]){
      const bottom=inset(left,right,u),p=inset(bottom,inset(kl,kr,u),.27);
      c.save();c.translate(p[0],p[1]);c.fillStyle='#fff4e0';
      for(let i=0;i<5;i++){c.rotate(Math.PI*2/5);c.beginPath();c.ellipse(0,-4,2.2,3.6,0,0,Math.PI*2);c.fill();}
      c.fillStyle=trim;c.beginPath();c.arc(0,0,2.6,0,Math.PI*2);c.fill();c.restore();
    }
    stroke(ink,19,wl,wr);stroke(trim,14,wl,wr);
    c.translate(a.x,a.y);c.rotate(Math.atan2(a.x-h.x,h.y-a.y));
    c.strokeStyle=trim;c.lineWidth=6;c.stroke(new Path2D('M-18 4 Q0 38 18 4'));
    c.fillStyle=trim;
    for(const y of [34,49,64]){c.beginPath();c.arc(0,y,2.7,0,Math.PI*2);c.fill();}
    c.restore();c.strokeStyle=ink;c.lineWidth=3.5;c.stroke(outline);c.restore();return;
  }
  if(wrap){
    const waist=han?(floral?62:82):floral?76:101,band=han?16:floral?38:21;
    const point=(u,v)=>inset(inset(hl,hr,u),inset(left,right,u),v);
    if(han){
      // Radiating pleats move with the lap and the stride.
      for(let i=1;i<8;i++){
        const u=i/8;
        stroke(i%2?'#10263536':'#ffffff50',i%2?5:3,inset(L,R,u),inset(hl,hr,u),inset(kl,kr,u),inset(left,right,u));
      }
    }else{
      stroke('#17223a55',3,inset(hl,hr,.21),inset(kl,kr,.22),inset(left,right,.24));
    }
    if(floral){
      for(const [u,v,size] of [[.22,.61,9],[.4,.76,6],[.71,.34,7],[.8,.49,5],[.65,.86,9],[.14,.82,4]]){
        const [x,y]=point(u,v);
        c.save();c.translate(x,y);c.fillStyle=han?'#fff8ee':'#ffe1d6';
        for(let i=0;i<5;i++){
          c.rotate(Math.PI*2/5);c.beginPath();c.ellipse(0,-size*.6,size*.34,size*.55,0,0,Math.PI*2);c.fill();
        }
        c.beginPath();c.arc(0,0,size*.29,0,Math.PI*2);c.fillStyle=trim;c.fill();c.restore();
      }
    }else if(!han){
      for(let i=0;i<4;i++){
        const x=left[0]+13+i*18,y=left[1]-16;
        c.strokeStyle='#ffffff70';c.lineWidth=1.8;
        c.beginPath();c.arc(x,y,9,Math.PI,Math.PI*2);c.stroke();
        c.beginPath();c.arc(x,y,5,Math.PI,Math.PI*2);c.stroke();
      }
    }
    c.translate(a.x,a.y);c.rotate(Math.atan2(a.x-h.x,h.y-a.y));c.scale(1,Math.hypot(h.x-a.x,h.y-a.y)/150);
    // Crossed lapels, with the wearer's left panel on top.
    for(const [x,y] of [[-17,35],[17,waist+5]]){
      stroke('#fff8e7',14,[x,0],[0,35],[-x*(y-35)/35,y]);
      stroke(han?trim:'#17263d',7,[x,0],[0,35],[-x*(y-35)/35,y]);
    }
    c.fillStyle=trim;c.fillRect(-43,waist-band/2,86,band);
    for(const y of [waist-band/2,waist+band/2])stroke(ink,2,[-45,y],[45,y]);
    stroke(floral?'#fff2c8':'#51342d',3,[-45,waist],[45,waist]);
    if(han){
      stroke(trim,8,[4,waist],[-8,waist+37],[-5,waist+78]);
      stroke(trim,7,[4,waist],[14,waist+44],[11,waist+64]);
      c.fillStyle='#ffd680';c.fillRect(-2,waist-5,12,11);
    }
    c.restore();c.strokeStyle=ink;c.lineWidth=3.5;c.stroke(outline);c.restore();return;
  }
  c.restore();
  c.strokeStyle=ink;c.lineWidth=3.5;c.stroke(outline);
  c.translate(a.x,a.y);c.rotate(Math.atan2(a.x-h.x,h.y-a.y));c.translate(dir*7,0);
  c.fillStyle=main;c.strokeStyle=ink;c.lineWidth=2.5;c.beginPath();c.roundRect(-13,-5,26,14,4);c.fill();c.stroke();
  stroke(trim,robe?2.5:6,[0,9],[0,55]);
  for(const y of [15,30,45]){c.beginPath();c.arc(0,y,2.2,0,Math.PI*2);c.fillStyle=robe?ink:main;c.fill();}
  if(robe)stroke(trim,2,[8,39],[20,39],[20,54],[14,58],[8,54],[8,39]);
  else stroke(trim,3,[-14,1],[0,10],[14,1]);
  c.restore();
}

function costumeBody(c,j,look,direction=0){
  if(longOutfit(look))return drawLongOutfit(c,j,look,direction);
  const {outfit,coat:main,trim}=look,ink='#24303b';
  const dx=j.hip.x-j.chest.x,dy=j.hip.y-j.chest.y;
  c.save();c.translate(j.chest.x,j.chest.y);c.rotate(Math.atan2(-dx,dy));
  c.scale((direction && outfit!=='Custom' ? .85 : 1)*buildScale(look),Math.hypot(dx,dy)/150);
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
    const end=short ? .42 : outfit==='Dress' ? .55 : longOutfit(look) ? .83 : .72;
    if(wrappedRobe(look)){
      const han=outfit.startsWith('Hanfu'),wide=outfit.endsWith('F');
      const angle=Math.atan2(hand.y-elbow.y,hand.x-elbow.x),length=Math.hypot(hand.x-elbow.x,hand.y-elbow.y)*.82;
      const drop=han?(wide?32:25):wide?39:27;
      c.save();c.lineJoin='round';c.lineCap='round';
      for(const [color,size] of [['#24303b',26],[fabric,21]]){
        c.beginPath();c.moveTo(shoulder.x,shoulder.y);c.lineTo(elbow.x,elbow.y);c.strokeStyle=color;c.lineWidth=size;c.stroke();
      }
      c.translate(elbow.x,elbow.y);c.rotate(angle);
      // Hang toward the floor, blending the drape as the forearm crosses vertical.
      const bias=Math.max(-1,Math.min(1,Math.cos(angle)*2+(side==='L'?-1:1)*.48));
      c.translate(0,(bias-1)*(drop-12)/2);
      c.beginPath();c.moveTo(-6,-10);c.lineTo(length,-12);
      if(han){c.quadraticCurveTo(length+3,drop+5,length-14,drop);c.quadraticCurveTo(9,drop,-7,drop-5);}
      else{c.lineTo(length,drop-6);c.quadraticCurveTo(length,drop,length-8,drop);c.lineTo(3,drop);c.quadraticCurveTo(-10,drop,-9,9);}
      c.closePath();c.fillStyle=fabric;c.fill();c.strokeStyle='#24303b';c.lineWidth=2.8;c.stroke();
      c.clip();c.fillStyle=trim;c.fillRect(length-10,-15,7,drop+18);
      c.fillStyle='#ffffff55';c.fillRect(length-14,-15,2,drop+18);
      c.restore();continue;
    }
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
    if(look?.wardrobe?.sheet){
      const sheet=costumeImage(look.wardrobe.sheet);
      if(!sheet)throw Error('Invalid character artwork.');
      try{await sheet.decode();}catch{throw Error('Could not read character artwork.');}
      for(const r of Object.values(look.wardrobe.regions||{})){
        if(!Array.isArray(r)||r.length!==4||!r.every(Number.isInteger)||r[0]<0||r[1]<0||r[2]<1||r[3]<1||
            r[0]+r[2]>sheet.naturalWidth||r[1]+r[3]>sheet.naturalHeight)throw Error('Invalid character artwork crop.');
      }
    }
    if(look?.portrait){
      const image=costumeImage(look.portrait);
      if(!image)throw Error('Missing portrait artwork.');
      try{await image.decode();}catch{throw Error('Could not read the portrait image.');}
    }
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
  button.type='button';button.dataset.outfit=name;
  if(name==='Jubbah')button.title='Saudi jubbah (thobe) with shemagh';
  if(name==='Kurta')button.title='Indian kurta with shalwar';
  if(wrapLabels[name])button.title=(name.startsWith('Kimono')?'Japan · ':'China · ')+wrapLabels[name];
  button.append(icon,document.createElement('span'));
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
  button.lastChild.textContent=custom&&!art?'Import…':name==='Kurta'?'Kurta & shalwar':wrapLabels[name]||name;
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
    if(longOutfit(sample)){c.translate(0,-10);c.scale(.53,.53);}
    costumeBody(c,j,sample);costumeSleeves(c,j,sample);
  }
  c.restore();
}
$('cast-scarf').onchange=e=>{
  if(playing)stop();
  pushUndo();const actor=curFig();
  actor.look={...actorLook(actor),scarf:e.target.value};
  renderAll();
};
function refreshOutfits(look){
  $('cast-scarf').value=scarfFor(look);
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
