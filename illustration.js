'use strict';

// Long hair sits behind the shoulders and arms. Only the fringe crosses the face.
function drawHairBack(c,p,look,face,ink){
  const head=actingJoints(p,look,face).headC,styled=illustrated(look);
  const radius=styled?portraitRadius(look):GEO.headR;
  const tilt=(face?.shape?.tilt||0)+(styled ? .48*(180-p.torsoA-p.headA+(face?.motion?.body||0)):0);
  c.save();c.translate(head.x,head.y+4*(face?.dip||0));c.scale(radius/60,radius/60);
  c.rotate(tilt*DEG*.55);c.scale(facingSign(p)||1,1);
  const hair=new Path2D('M-68 2 C-69 -95 61 -91 67 -4 C73 38 54 81 73 112 Q61 131 40 126 L44 119 C19 137 -23 140 -52 128 L-48 135 Q-80 127 -85 108 C-65 81 -74 54 -68 2Z');
  c.fillStyle=ink;c.fill(hair);c.clip(hair);c.lineCap='round';
  for(const [d,w] of [['M-52 -39 C-84 0 -41 75 -75 114',6],['M-51 -11 C-53 47 -30 87 -57 121',3],['M55 0 Q48 93 61 115',4]]){
    c.strokeStyle='#ffffff22';c.lineWidth=w;c.stroke(new Path2D(d));
  }
  c.restore();
}
function drawHairFront(c,ink,dir){
  c.save();c.scale(dir||1,1);c.fillStyle=ink;c.lineCap='round';
  c.fill(new Path2D('M-61 25 C-81 -36 -40 -80 8 -70 Q51 -70 63 -21 L60 9 Q54 -21 26 -40 C7 -28 -31 -33 -48 -13 Q-58 5 -55 34Z'));
  c.strokeStyle='#ffffff32';c.lineWidth=4;c.stroke(new Path2D('M-55 -22 Q-44 -57 3 -59 M32 -55 Q47 -48 51 -35'));
  c.restore();
}

// The stylised silhouettes share the editor's actual joints and grip anchors.
function illustrated(look){return ['Classic','Modern','Cartoon'].includes(look?.style);}
function portraitRadius(look){return ({Classic:44,Modern:51,Cartoon:62})[look?.style]||GEO.headR;}
function drawIllustration(c,p,look,color,face){
  const j=actingJoints(p,look,face),dir=facingSign(p),classic=look.style==='Classic',toon=look.style==='Cartoon';
  const ink=color,weight=classic?9:toon?12:14,main=look.coat,trim=look.trim;
  const oval=(x,y,a,b,fill,edge=0)=>{
    c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fillStyle=fill;c.fill();
    if(edge){c.strokeStyle=ink;c.lineWidth=edge;c.stroke();}
  };
  function line(a,b,w,col=ink){
    c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
  }
  function path(d,fill,w=0,col=ink){
    const shape=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(shape);}
    if(w){c.lineWidth=w;c.strokeStyle=col;c.stroke(shape);}
  }
  function arm(s){
    const a=j['sh'+s],b=j['el'+s],h=j['ha'+s];
    line(a,b,weight);line(b,h,weight);
    if(!classic && look.outfit==='Coat'){
      const cuff={x:a.x+.34*(b.x-a.x),y:a.y+.34*(b.y-a.y)};
      line(a,cuff,25);line(a,cuff,17,main);
    }
    if(look.faceStyle==='Comic')comicHand(c,j,p,look,s,ink);
    else{
    oval(h.x,h.y,weight*.85,weight*.93,ink);
    if(!classic)oval(h.x+(s==='L'?6:-6),h.y-5,5,6,ink);
    if(s==='R' && p.palmR>0){
      c.save();c.translate(h.x,h.y);c.rotate((p.flickR||0)*.48);
      c.scale(p.palmR,p.palmR);
      for(const [x,y] of [[-14,-19],[-3,-26],[9,-22],[18,-12]])
        line({x:x*.32,y:-2},{x,y},7);
      c.restore();
    }
    }
    if(s==='R'&&look.watch){
      const x=h.x*.8+b.x*.2,y=h.y*.8+b.y*.2;
      oval(x,y,10,10,'#ffdc82',3);line({x,y:y-5},{x,y},2);line({x,y},{x:x+4,y:y+2},2);
    }
  }
  for(const s of ['L','R']){
    const sign=s==='L'?-1:1,k=j['kn'+s],f=j['ft'+s];
    line({x:j.hip.x+8*sign,y:j.hip.y-3*sign*(p.twist||0)},k,weight);line(k,f,weight);
    c.save();c.translate(f.x,f.y);c.rotate((p['roll'+s]||0)*DEG);
    const b=p.benchDepth||0,turn=(dir||sign)*(1-b)+sign*b;
    c.scale(Math.abs(turn)<.35?.35*Math.sign(turn||1):turn,1);
    path('M-8 3 Q-7 -8 3 -7 Q27 -6 29 7 Q30 14 21 14 L-2 14 Q-10 14 -8 3Z',ink);
    if(!classic)path('M-3 10 L22 10',null,2,look.style==='Modern'?trim:'#ffffff66');
    c.restore();
  }
  const far=dir<0?'R':'L',near=far==='L'?'R':'L';
  const forward=s=>p.benchDepth>.35 || Math.abs(p['fa'+s])>68 || Math.abs(p['ua'+s])>50;
  if(!forward(far))arm(far);
  if(longOutfit(look)||look.outfit==='Custom'||(!classic && look.outfit!=='Coat' && look.outfit!=='Stick figure')){
    costumeBody(c,j,look,dir);
  }else if(classic){
    line(j.chest,j.hip,weight+2);line(j.shL,j.shR,weight);
  }else{
    c.save();c.translate(j.chest.x,j.chest.y);c.rotate((180-p.torsoA+(face?.motion?.body||0))*DEG);
    // A small breath moves the fabric without disturbing hands or foot pins.
    const breath=Math.sin((face?.seconds||0)*2.5+(dir+1)*.9);
    c.scale((dir||1)*(1+.026*breath)*buildScale(look),rigFor(look).torso/150);
    oval(0,146,28,15,ink);
    path('M-21 8 Q-3 -10 19 5 Q23 65 37 139 Q5 153 -39 141 Q-26 67 -21 8Z',main,5);
    const sheen=c.createLinearGradient(-32,0,35,0);
    sheen.addColorStop(0,'#ffffff36');sheen.addColorStop(.4,'#ffffff04');sheen.addColorStop(1,'#21193636');
    path('M-19 9 Q-3 -7 17 7 Q21 65 34 137 Q5 150 -36 139 Q-24 67 -19 9Z',sheen);
    path('M-19 16 Q-17 89 -23 131 Q5 144 34 133 L35 138 Q0 150 -36 139Z','#00000024');
    path('M-15 9 Q0 29 16 9',null,5,trim);
    if(!toon)path('M-29 123 Q0 131 31 123',null,6,trim);
    c.restore();
  }
  line(j.chest,j.headBase,weight);
  if(forward(far))arm(far);
  arm(near);
  if((!classic||longOutfit(look)) && Object.hasOwn(outfits,look.outfit) && look.outfit!=='Coat')costumeSleeves(c,j,look);
  if(look.portrait)return;
  const s=face?.shape,lookAt=face?.look||neutralFace,r=portraitRadius(look);
  c.save();c.translate(j.headC.x,j.headC.y+4*(face?.dip||0));c.scale(r/60,r/60);
  c.rotate(((s?.tilt||0)+.48*(180-p.torsoA-p.headA+(face?.motion?.body||0)))*DEG);
  if(look.faceStyle==='Comic'){comicHead(c,p,face,look,ink);c.restore();return;}
  drawScarf(c,look,dir,true);
  const light=c.createRadialGradient(-16,-23,17,0,0,61);
  light.addColorStop(0,'white');light.addColorStop(.83,'#fffdf9');light.addColorStop(1,'#e2deda');
  oval(0,0,60,60,look.design?look.skin:classic?'white':light,5);
  if(scarfFor(look)!=='None')drawScarf(c,look,dir,false);
  else if(look.hair==='Long')drawHairFront(c,ink,dir);
  else if(look.hair==='Curls'){
    for(const [x,y,a] of [[-46,-37,13],[-30,-50,15],[-10,-56,14],[11,-57,12],[30,-49,11]])oval(x-dir*5,y,a,a,ink);
  }else if(look.hair==='Tufts')path('M-16 -59 Q-19 -72 -30 -74 M-5 -62 Q-4 -76 -9 -80 M6 -60 Q12 -70 20 -72',null,6);
  if(look.faceStyle==='Expressive'){
    expressiveFace(c,p,face,ink);c.restore();return;
  }
  c.translate(dir*15+(p.gaze||0)*9,p.dip||0);
  const eyes=(s?.eyes??1)*(1-(face?.closure||0))*(1-(p.sipping||0));
  const happy=s?.smile||0,dx=lookAt.x+(face?.dx||0),dy=lookAt.y+(face?.dy||0);
  for(const side of [-1,1]){
    const x=side*17;
    c.save();c.translate(x,-7);
    if(eyes<.23)path('M-10 1 Q0 '+(happy>.4?-10:9)+' 10 1',null,4);
    else{
      oval(dx*5,dy*5,5.1,10*eyes,ink);
      if(!classic)oval(dx*5-1,dy*5-4*eyes,1.55,2*eyes,'white');
    }
    const [a,b,h]=s?[s['b'+side+0],s['b'+side+1],s['b'+side+2]]:browShape(lookAt.brow,side);
    c.scale(side,1);path('M-10 '+(-a*1.65)+' Q0 '+(-.83*(a+b)-h*2-4)+' 11 '+(-b*1.65),null,3.5);
    c.restore();
  }
  const open=Math.max(s?.open||0,p.mouth||0),y=20-8*happy;
  c.translate(0,y);
  if(p.sipping||s?.Surprised>.6)oval(0,4,9,p.sipping?5:14,ink);
  else{
    const w=15+10*Math.abs(happy),curve=happy*18,depth=open*25+Math.max(0,happy)*9;
    const top='M'+(-w)+' 0 Q0 '+curve+' '+w+' 0';
    if(depth<2)path(top,null,4);
    else{
      const mouth=top+' Q0 '+(curve+depth*1.55)+' '+(-w)+' 0Z';
      path(mouth,'#402232');c.save();c.clip(new Path2D(mouth));
      path(top+' L30 -10 L-30 -10Z',null,11,'white');
      oval(4,curve/2+depth*.81,16,8,'#ff8084');c.restore();path(mouth,null,3.3);
    }
  }
  c.restore();
}

// Test the interiors too, since crossing shins can have widely separated ankles.
function crossedLegs(a,b){
  const segments=j=>['L','R'].flatMap(side=>{
    const hip={x:j.hip.x+(side==='L'?-8:8),y:j.hip.y},knee=j['kn'+side];
    return [[hip,knee],[knee,j['ft'+side]]];
  });
  const turn=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
  const right=segments(b);
  return segments(a).some(([p,q])=>right.some(([r,s])=>
    turn(p,q,r)*turn(p,q,s)<0 && turn(r,s,p)*turn(r,s,q)<0));
}

// Warnings are editor-only and never separate actors during a deliberate contact.
function spacingHint(){
  const hint=$('spacingHint');
  hint.hidden=true;
  if(playing || !layers.fig || project.figures.length<2)return;
  const actors=stageCast(project,frameIndex);
  for(let i=0;i<actors.length;i++)for(const other of actors.slice(i+1)){
    const a=actors[i],part=spacingProblem(a,other);
    if(part){hint.textContent=a.actor.name+' and '+other.actor.name+' · check overlapping '+part;hint.hidden=false;return;}
  }
}
