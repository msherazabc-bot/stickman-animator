'use strict';

// A bench faces the camera. Solve the knees outwards in screen space while
// reducing projected thigh length. The actual shoe contacts never move.
function benchPlan(start,look,id,x,y,floor,fps,rise=false){
  const rig=rigFor(look),span=rig.thigh+rig.shin;
  const depth=floor-y;
  if(depth<rig.shin+9 || depth>span*.83)return null;
  const stand=standingPose(),feet=computeJoints(stand,look);
  const high=floor-(feet.ftL.y-stand.hipY);
  const atSeat=Math.hypot(x-start.hipX,high-start.hipY)<1 &&
    ['thL','thR','shL','shR'].every(k=>start[k]===stand[k]);
  const approach=rise||atSeat?[{}]:walkingPoses(start,look,x,high,fps,stand);
  const base={...start,...approach.at(-1)},j=computeJoints(base,look);
  const arrival=approach.length-1,n=Math.max(6,Math.round(fps*1.1));
  const seated={uaL:-27,faL:16,uaR:34,faR:-22,torsoA:180,headA:0};
  const end=rise?stand:seated;
  for(let i=1;i<=n;i++){
    const u=i/n,t=easeInOut(u),bend=Math.sin(Math.PI*u)**2;
    const b=rise?1-t:t,dir=facingSign(start)||1;
    const p={hipX:x,hipY:base.hipY+((rise?high:y)-base.hipY)*t,
      benchDepth:b,seatDirection:dir,seatedOn:!rise&&i===n?id:null,key:i===n};
    for(const field of ['torsoA','headA','uaL','uaR','faL','faR'])
      p[field]=base[field]+(((end[field]-base[field]+540)%360)-180)*t;
    p.torsoA-=dir*10*bend;p.headA+=dir*6*bend;
    const points=['L','R'].map(side=>j['ft'+side]);
    const lengths=points.map((f,k)=>Math.hypot(f.x-x-(k?8:-8),f.y-p.hipY));
    const short=Math.max(...lengths)-rig.shin;
    p.benchThigh=b===0?null:Math.min(rig.thigh,Math.max(10,short+1.2+b*15));
    for(const [k,side] of ['L','R'].entries()){
      const f=points[k],sign=k?1:-1;
      const leg=solveIK(x+sign*8,p.hipY,p.benchThigh||rig.thigh,rig.shin,f.x,f.y,sign,true);
      p['th'+side]=leg.a1;p['sh'+side]=leg.a2;
    }
    approach.push(p);
  }
  return {poses:approach,arrival};
}

function benchDemo(){
  const fps=24,count=28*fps,seat='park-seat',floor=754;
  const scene={version:2,name:'Two Strangers, One Bench',stage:'9:16',fps,motionRate:30,scenery:'golden-park',
    bgColor:'#fef4df',camera:[{camZoom:1,camX:0,camY:0}],figures:[],media:{},actions:[],
    props:[{id:seat,name:'Two-seat bench',kind:'bench',keys:[stageKey(0,270,630)]}],
    shots:[[0,'Waiting'],[2.5,'Arrival'],[7,'Hello'],[10,'Morning'],[14,'Nice day'],[18,'A laugh'],[20,'New friends']]
      .map(([s,name])=>({start:s*fps,name,zoom:1,panX:0,panY:0})),
    captions:[],titles:[{id:'open',text:'Two Strangers, One Bench',start:0,end:56,x:.091,y:.109,size:33},
      {id:'end',text:'Sometimes, all it takes is a hello.',start:600,end:671,x:.065,y:.145,size:28}]};
  const at=t=>Math.round(t*fps);
  function ramp(t,a,b){return easeInOut(Math.max(0,Math.min(1,(t-a)/(b-a))));}
  function windowAt(t,a,b,c,d){return ramp(t,a,b)*(1-ramp(t,c,d));}
  const lines=[[0,10.1,11.4,'Morning.'],[1,12.2,13.5,'Morning!'],[0,14.5,15.9,'Nice day.'],
    [1,16.5,18.1,'Yeah. It is.']];
  for(const [,a,b,text] of lines)scene.captions.push({start:at(a),end:at(b),text,bubble:true,size:33});
  for(const who of [0,1]){
    const dir=who?-1:1,x=270-dir*102;
    const look={style:'Cartoon',faceStyle:'Expressive',body:'Classic',hair:'Bald',outfit:'Coat',
      coat:who?'#168782':'#e35936',trim:who?'#b4efe1':'#ffcb71',watch:!who};
    const f={name:who?'Sam':'Alex',id:who?'sam':'alex',color:'#151420',look,autoBlink:true,eyeDrift:true,frames:[],face:[]};
    // Gaze changes precede the larger gesture. Pauses are deliberately unequal.
    const moods=who?[
      [0,'Neutral',1,-.65,.12],[4.7,'Nervous',.55,-.9,.1],[5.32,'Thinking',.58,-.12,.94],
      [6.6,'Nervous',.6,-.78,.06],[8.48,'Thinking',.64,-.2,.52],[9.35,'Surprised',.52,-1,-.15],
      [10.23,'Neutral',1,-.82,0],[11.5,'Happy',.56,-.85,.05],[12.25,'Happy',.94,-.7,.07],
      [14,'Neutral',.8,-.86,0],[15.22,'Thinking',.68,-.35,-.84],[16.41,'Happy',.62,-.82,0],
      [17.94,'Happy',.92,-1,.04],[19.98,'Happy',.7,-.75,-.38],[21.8,'Happy',.7,-.7,.13],
      [22.3,'Happy',.82,-.8,.84],[23.25,'Happy',.88,-.92,-.12],[24.54,'Happy',.64,-.95,.05]
    ]:[
      [0,'Sad',.79,.52,.9],[2.55,'Thinking',.76,.45,.92],[3.75,'Surprised',.66,1,-.35],
      [4.78,'Nervous',.72,.93,-.6],[6.52,'Neutral',1,.94,0],[8.1,'Thinking',.74,.08,.54],
      [8.85,'Nervous',.41,.8,-.04],[9.76,'Happy',.88,.97,0],[11.65,'Happy',.52,1,.08],
      [13.34,'Happy',.83,.87,.04],[14.02,'Thinking',.5,.52,-1],[14.76,'Happy',.82,.43,-.95],
      [15.52,'Happy',.76,1,.02],[17.68,'Happy',.94,.85,.04],[20,'Happy',.64,.75,.02],
      [21.64,'Happy',.8,.88,.05],[22.05,'Happy',.76,.64,.79],[23.05,'Happy',.92,1,.09],
      [23.99,'Happy',.65,-1,.08]
    ];
    for(const [t,name,intensity,gx,gy] of moods)
      putFaceCue(f,at(t),{expression:{...expressionPreset(name),intensity},look:{x:gx,y:gy,brow:'Automatic'}});
    const acting=who?[[7.53,'Hesitate'],[10.44,'Listen'],[12.3,'Emphasise'],[14.16,'Listen'],[18.51,'Chuckle']]:
      [[6.38,'Hesitate'],[10.13,'Emphasise'],[12.16,'Listen'],[14.67,'Emphasise'],[16.68,'Listen'],[18.07,'Chuckle']];
    for(const [t,name] of acting)putFaceCue(f,at(t),{reaction:reactionCue(name,fps)});
    for(const t of who?[5.68,9.04,11.89,16.09,21.62,23.82]:[2.87,5.65,8.34,11.68,13.63,16.28,21.2,23.8])
      putFaceCue(f,at(t),{blink:5});
    // The silent example uses hand-timed mouth shapes. Recorded dialogue
    // can replace the opening at the same frames in the normal mouth editor.
    const syllables=who?[[12.29,12.48,12.73,.81,.88],[12.79,12.93,13.25,.5,.06],
      [16.52,16.74,17.03,.77,.07],[17.28,17.39,17.52,.46,0],[17.56,17.74,18.03,.48,.1]]:
      [[10.23,10.42,10.68,.72,.91],[10.73,10.91,11.2,.49,.07],
      [14.53,14.78,15.08,.76,.08],[15.17,15.38,15.74,.63,.04]];
    const start={...standingPose(),hipX:who?667:x,hipY:floor-220,facing:who?'left':'right'};
    start.hipY+=floor-computeJoints(start,look).ftL.y;
    function poses(base,plan){return plan.poses.map(p=>({...base,...p}));}
    const sit=poses(start,benchPlan(start,look,seat,x,630,floor,fps));
    const first=who?at(6.4)-sit.length+1:-sit.length;
    const seated=sit.at(-1),up=poses(seated,benchPlan(seated,look,seat,x,630,floor,fps,true));
    const rise=at(who?20.58:20.1);
    const leave=at(who?24.45:24.12),standing={...up.at(-1),facing:'left'};
    const exit=walkingPoses(standing,look,who?-100:-288,standing.hipY,fps).map(p=>({...standing,...p}));
    for(let i=0;i<count;i++){
      const t=i/fps;
      const p={...(i<first?start:i<rise?sit[Math.min(sit.length-1,i-first)]:
        i<leave?up[Math.min(up.length-1,i-rise)]:exit[Math.min(exit.length-1,i-leave)])};
      const seatedNow=!!p.seatedOn;
      p.key=i===0||i===count-1||i===first||i===rise||i===leave||!!(p.key&&
        ((i>=first&&i<first+sit.length)||(i>=rise&&i<rise+up.length)||(i>=leave&&i<leave+exit.length)));
      const idle=Math.sin(t*2.85+who*2);
      const talk=lines.find(([a,b,c])=>a===who&&t>=b&&t<c);
      if(talk){
        p.talking=true;
        for(const [a,peak,end,gap,round] of syllables)if(t>=a && t<=end){
          const amount=windowAt(t,a,peak,peak+.025,end);
          p.mouth=gap*amount;p.roundLip=round*amount;
        }
      }
      if(seatedNow){
        const glance=who?0:1-ramp(t,3.35,4.2);
        const listen=who?windowAt(t,9,9.7,11.2,11.88):windowAt(t,11.94,12.63,13.3,13.8);
        const sky=who?windowAt(t,15,15.55,15.95,16.52):windowAt(t,13.86,14.43,15.04,15.72);
        const settle=who?windowAt(t,6.39,6.82,8.22,9.21):windowAt(t,4.68,5.53,7.23,8.9);
        const laugh=who?windowAt(t,18.56,18.99,19.44,19.98):windowAt(t,18.12,18.53,19.07,19.62);
        const prepare=windowAt(t,who?19.98:19.53,who?20.36:19.93,who?20.4:19.96,who?20.58:20.1);
        p.torsoA+=dir*(.74*idle-2*listen-5.1*glance+2.6*settle-4.3*prepare+2*sky);
        p.headA+=dir*(-14*glance-4*listen+10*sky+1.8*Math.sin(t*2.2+who));
        p.uaL-=idle*1.4;p.uaR-=idle*1.4;
        const ready=who?ramp(t,6.4,6.86)*(1-ramp(t,20,20.58)):1;
        if(who){p.uaL-=7*ready;p.faL+=7*ready;p.uaR-=10*ready;p.faR+=10*ready;}
        if(!who){
          const watch=windowAt(t,0,.68,2.74,3.89);
          p.uaR+=watch*9;p.faR-=watch*89;
          const wave=windowAt(t,8.7,9.48,10.27,11.01);
          const flick=windowAt(t,9.35,9.59,9.63,9.92)-.74*windowAt(t,9.9,10.08,10.12,10.4);
          if(wave){
            // Keep the elbow below the shoulder and the palm between the faces.
            // Swing outwards through the gap instead of folding across the chin.
            p.uaR+=(46-p.uaR)*wave-37*Math.sin(Math.PI*wave);
            p.faR+=(169-4*flick-p.faR)*wave;
            p.palmR=ramp(wave,.94,1);p.flickR=flick;
          }
          p.uaL-=settle*9;p.faL+=settle*18;
          p.uaR+=sky*16;p.faR-=sky*63;
          p.uaL-=laugh*15;p.faL+=laugh*78;
        }else{
          const reply=windowAt(t,12.08,12.55,12.83,13.44);
          const gesture=windowAt(t,16.1,16.66,17,17.38)+.76*windowAt(t,17.09,17.52,17.8,18.28);
          p.uaL-=gesture*18+reply*11;p.faL+=gesture*86+reply*66;
          p.uaR+=settle*10+laugh*11;p.faR-=settle*20+laugh*74;
        }
      }
      // Let the eyes and chin lead the turn before the first departing step.
      if(!who && t>=23.95 && i<leave){
        p.gaze=-1.5*ramp(t,23.95,24.11);
        p.headA=7*ramp(t,23.95,24.11);
      }
      const reach=windowAt(t,21.9,22.55,23.35,23.94);
      if(reach){
        p.torsoA-=dir*4*reach;
        const side=who?'L':'R',a=computeJoints(p,look)['sh'+side];
        const grip=solveIK(a.x,a.y,95,85,270,486+6*Math.sin(11*t),-dir);
        for(const [k,v] of [['ua'+side,grip.a1],['fa'+side,grip.a2]])
          p[k]+=((v-p[k]+540)%360-180)*reach;
      }
      f.frames.push(p);
    }
    scene.figures.push(f);
  }
  for(const shot of scene.shots)setSmart(shot,smartPlan(scene,shotRange(scene,shot.start,count)));
  return scene;
}

function goldenPark(c,w,h){
  c.save();c.translate(w/2,h/2);c.scale(h/960,h/960);c.translate(-270,-480);
  function band(y,z,a,b){
    const g=c.createLinearGradient(0,y,0,z);g.addColorStop(0,a);g.addColorStop(1,b);
    c.fillStyle=g;c.fillRect(-800,y,2140,z-y);
  }
  function shape(d,fill){c.fillStyle=fill;c.fill(new Path2D(d));}
  function dot(x,y,r,fill,ry=r){c.beginPath();c.ellipse(x,y,r,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();}
  band(-400,569,'#66b7dc','#fff3cb');
  dot(350,214,108,'#fff4c654');dot(350,214,81,'#fff6c770');dot(350,214,56,'#fff9d6');
  for(const x of [70,210,470]){
    const y=x===210?282:176;
    dot(x,y,60,'#fff9e58a',6);dot(x-16,y-5,26,'#fff9e585',9);
  }
  for(let i=-13;i<23;i++){
    const x=i*62,y=449-38*Math.cos(i*.67);
    dot(x,y+74,111,'#96b7a2',100);
    dot(x,y+113,87,'#629184',89);
  }
  band(550,1280,'#c0cf84','#769768');
  for(const x of [-385,-28,560,895]){
    c.save();c.translate(x,0);c.scale(x>270?-1:1,1);
    shape('M-31 637 Q7 416 -45 155 L25 150 L29 335 L114 225 L41 378 Q19 540 58 637Z','#674637');
    shape('M33 624 Q16 503 28 393 L38 389 Q24 562 54 633Z','#ad7650');
    for(let k=0;k<12;k++){
      const a=k*1.31;
      dot(Math.sin(a)*102,112+80*Math.cos(a),95-k*2,['#bf562a','#dd712c','#ee9936','#f7b93f'][k%4]);
    }
    c.restore();
  }
  band(675,1350,'#f6d395','#d8935d');
  dot(255,743,257,'#ba784c42',29);
  for(let k=0;k<96;k++){
    const x=270+Math.sin(k*59.2)*501,y=639+((k*83)%383);
    dot(x,y,3+k%8,['#9a54362e','#ffffff58','#d283325c'][k%3],1.2+k%3);
  }
  c.restore();
}
