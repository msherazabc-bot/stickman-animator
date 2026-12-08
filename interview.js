'use strict';

const interviewCast=[
  {name:'Mina',speechVoice:'mina',color:'#241d32',look:{style:'Cartoon',faceStyle:'Comic',body:'Classic',outfit:'Dress',
    hair:'Long',head:'Round',skin:'#be724b',hat:'None',coat:'#a53362',trim:'#ffcf86'}},
  {name:'Jules',color:'#241d32',look:{style:'Cartoon',faceStyle:'Comic',body:'Classic',outfit:'Coat',
    hair:'Tufts',head:'Square',skin:'#ffbf8e',hat:'Cap',coat:'#d84a35',trim:'#ffbf45'}}
];

function interviewDemo(){
  const fps=24,at=t=>Math.round(fps*t);
  const lines=[
    [0,.45,2.5,'What’s your biggest strength?'],
    [1,3,4.65,'I finish things early.'],
    [0,5.625,6.95,'And your biggest weak—'],
    [1,6.95,8.45,'Interrupting.'],
    [0,10.125,11.25,'When can you sta—'],
    [1,11.25,12,'Monday!']
  ];
  const scene={name:'The Funniest Interview',version:2,fps,motionRate:30,stage:'1:1',scenery:'interview',bgBlur:3,
    camera:[{camZoom:1,camX:0,camY:0}],bgColor:'#ffe8cf',media:{},actions:[],figures:[],
    captions:lines.map(([who,start,end,text],i)=>({text,speaker:who?'jules':'mina',bubble:true,size:31,start:at(start),
      end:at(Math.min(end,lines[i+1]?.[1]??12))-1})),
    shots:[{start:0,name:'Interview',zoom:1,panX:0,panY:0}],
    titles:[
      {id:'intro',style:'banner',text:'The Funniest Interview',centered:true,x:.1,y:.854,size:36,start:0,end:60},
      {id:'pause',style:'reaction',text:'…',x:.23,y:.126,size:33,start:208,end:224},
      {id:'finish',style:'reaction',text:'?!',x:.12,y:.072,size:68,start:275,end:287}
    ],
    props:[{id:'notes',name:'Notebook',kind:'notebook',keys:[{...stageKey(0,0,0),hand:'right',
      actor:'mina',lockAngle:true,gripX:-29,gripY:16,angle:12,size:.87}]}]};
  // Independent clips allow each line to be trimmed or replaced.
  scene.dialogueAssets={};
  function sound(index,start,name,volume){
    const asset=interviewVoices[index],source='interview-'+index;
    scene.dialogueAssets[source]={...asset};
    return {source,name,start,end:start+Math.ceil(asset.duration*fps)-1,offset:0,volume};
  }
  for(const who of [0,1]){
    const d=who?-1:1,x=360-180*d,y=433,seat='seat-'+who;
    scene.props.push({kind:'chair',name:who?'Guest chair':'Host chair',id:seat,mirror:!!who,
      keys:[stageKey(0,x-22*d,y-62)]});
    const actor={...structuredClone(interviewCast[who]),id:who?'jules':'mina',autoBlink:true,eyeDrift:true,frames:[],face:[]};
    scene.figures.push(actor);
    actor.dialogue=[];
    lines.forEach(([speaker,start,,text],i)=>{
      if(speaker===who)actor.dialogue.push(sound(i,at(start),text,[.73,.99,.54,.86,.59,.96][i]));
    });
    const beats=who?[[.7,'Listen'],[2.8,'Sarcasm'],[5.15,'Listen'],[6.75,'Point'],[8.04,'Embarrassed']]:
      [[2.99,'Disbelief'],[4.46,'Lean back'],[7.04,'Shock']];
    for(const [t,name] of beats){
      const reaction=reactionCue(name,fps);
      // Finish the glance before the answering smile starts.
      reaction.frames=Math.min(reaction.frames,at(who?8.9:8.42)-at(t));
      putFaceCue(actor,at(t),{reaction});
    }
    const moods=who?[[0,'Nervous'],[1.8,'Thinking',-.15,-.85],[2.97,'Happy'],[4.94,'Neutral'],
      [6.45,'Happy'],[6.96,'Surprised'],[7.53,'Happy'],[8.7,'Nervous'],[9.1,'Happy'],[9.75,'Happy',-.65,.45],[10.3,'Thinking',-.1,-.6],[11.22,'Happy']]:
      [[0,'Happy'],[2.55,'Neutral'],[3.48,'Thinking'],[4.48,'Happy',.35,.98],[5.1,'Happy'],
       [7.25,'Surprised'],[8.16,'Neutral'],[8.63,'Happy'],[9.26,'Thinking',.42,.94],
       [9.9,'Happy'],[11.5,'Surprised'],[11.94,'Happy']];
    for(const [t,name,gx=d*.84,gy=0] of moods)
      putFaceCue(actor,at(t),{expression:expressionPreset(name),look:{x:gx,y:gy,brow:'Automatic'}});
    for(const t of who?[1.13,5.37,8.63,9.75,10.1]:[2.79,4.66,8.38,9.13,9.62])putFaceCue(actor,at(t),{blink:5});
    for(let i=0;i<12*fps;i++){
      const t=i/fps,ramp=(a,b)=>easeInOut(Math.min(1,Math.max(0,(t-a)/(b-a))));
      const beat=(a,b,c,e)=>ramp(a,b)*(1-ramp(c,e));
      const smile=who?beat(9.14,9.4,9.69,10.2):beat(8.47,8.72,9.19,9.81);
      const notes=who?0:beat(9.05,9.37,9.68,10.05);
      const point=who?ramp(10.93,11.23):0;
      const offer=who?beat(2.68,3.19,4.08,4.75):beat(.03,.52,1.69,2.51)+beat(4.8,5.37,6.9,7.42)+beat(9.86,10.24,11.04,11.48);
      const line=lines.find(([speaker,a,b])=>speaker===who && t>=a && t<b);
      const u=line?(t-line[1])/(line[2]-line[1]):0;
      const talk=line?Math.sin(Math.PI*u)**.45*Math.abs(Math.sin((t-line[1])*13)) :0;
      const p={...standingPose(),hipX:x,hipY:y,facing:who?'left':'right',seatedOn:seat,key:i%12===0,
        torsoA:180-d*(3+5*offer+8*point+.9*smile+3*notes+1.2*Math.sin(3*t)),
        headA:d*(2-3*talk-4*notes),mouth:0,
        handR:who?'Relaxed':'Grip',handL:point>.6?'Point':offer>.48?'Open':'Relaxed'};
      for(const side of ['L','R']){
        const front=(side==='R')!==!!who;
        p['th'+side]=d*(front?83:77);
        p['sh'+side]=d*(front?7+4*point:-22);
        const shoulder=computeJoints(p,actor.look)['sh'+side];
        let dx,dy;
        if(!who&&side==='R'){dx=85+12*offer-5*smile-12*notes;dy=-60-21*offer+4*smile-22*notes;}
        else if(front){dx=91+47*point+20*offer-8*smile;dy=-14-134*point-91*offer-5*smile;}
        else if(!who){dx=22+19*offer-5*smile+20*notes;dy=-20-83*offer-4*smile-28*notes;}
        else{dx=-12+4*smile;dy=-21-6*smile;}
        const arm=solveIK(shoulder.x,shoulder.y,95,85,x+d*dx,y+dy,-d);
        p['ua'+side]=arm.a1;p['fa'+side]=arm.a2;
      }
      actor.frames.push(p);
    }
  }
  return scene;
}

// A quiet, warm set. Furniture and hand props remain separate, editable objects.
function interviewStudio(c,w,h){
  c.save();c.translate(w/2,h/2);c.scale(h/720,h/720);c.translate(-360,-360);
  const rect=(x,y,a,b,r,col)=>{c.fillStyle=col;c.beginPath();c.roundRect(x,y,a,b,r);c.fill();};
  const oval=(x,y,a,b,col,rot=0)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,a,b,rot,0,Math.PI*2);c.fill();};
  const wall=c.createLinearGradient(0,0,600,490);
  wall.addColorStop(0,'#f4c9a1');wall.addColorStop(.6,'#fff1d8');wall.addColorStop(1,'#edbd9e');
  rect(-1000,-900,2720,1600,0,wall);
  rect(-1000,482,2720,1100,0,'#ce9072');rect(-1000,469,2720,14,0,'#f9d9b5');
  for(let x=-700;x<1500;x+=99)rect(x,484,3,800,1,'#bd7e6444');
  rect(289,130,142,167,6,'#c68c6444');rect(284,124,142,167,6,'#aa6a49');
  rect(290,130,130,155,3,'#fffae7');rect(300,140,110,135,2,'#96c9c5');
  oval(371,180,22,22,'#ffe689');rect(300,222,110,53,0,'#519394');
  rect(300,201,64,74,[34,34,0,0],'#448287');rect(332,234,78,41,[39,39,0,0],'#317073');
  for(const x of [-122,650]){
    rect(x,31,196,341,7,'#fff4db');rect(x+9,40,178,323,1,'#bfe2da');
    rect(x+8,147,181,9,0,'#fffaeb');rect(x-8,367,212,14,4,'#d79a76');
    for(const s of [-1,1])oval(x+97+s*34,371,18,59,'#619580',s*.65);
    oval(x+96,352,15,56,'#81b190');rect(x+60,399,72,95,12,'#ae654e');
  }
  oval(360,559,353,62,'#ad645640');oval(360,553,348,57,'#e6a365');
  oval(360,553,326,49,'#ffcd88');oval(360,553,312,44,'#efad6c');
  c.restore();
}
