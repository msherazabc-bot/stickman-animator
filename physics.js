'use strict';

// Fixed substeps make results repeatable when the editor or encoder is slow.
function simulateProps(scene,start,settings){
  const {count,gravity,speed,bounce,friction,floor}=settings;
  const width=PRESETS[scene.stage][0],end=start+count-1;
  const bodies=[];
  for(const [index,prop] of (scene.props||[]).entries()){
    const key=attachmentAt(prop,start);
    if(!key||key.hand!=='stage'||key.support||stageOnlyProp(prop))continue;
    if(prop.keys.some(k=>k.frame>start&&k.frame<=end))
      throw Error('Choose a range without placement changes for '+prop.name+'.');
    const box=propFootprint(prop,key);
    if(!box)throw Error('Wait for the prop image to load.');
    const w=(box.right-box.left)/2,h=(box.bottom-box.top)/2;
    const dx=box.left+w,dy=box.top+h;
    if(!(w>0&&h>0&&w*2<=width&&h*2<=floor))throw Error('Check the prop size and floor.');
    bodies.push({prop,key,w,h,dx,dy,x:key.x+dx,y:key.y+dy,vx:index===propIndex?speed:0,vy:0,keys:[]});
  }
  if(!bodies.length)throw Error('Add a loose stage prop. Held and supported objects stay fixed.');
  if(bodies.length>40)throw Error('Use at most 40 loose props per pass.');
  const steps=Math.ceil(120/scene.fps),dt=1/(scene.fps*steps);
  function walls(b){
    if(b.x<b.w||b.x>width-b.w){
      b.x=Math.min(width-b.w,Math.max(b.w,b.x));
      if((b.x===b.w)===(b.vx<0))b.vx*=-bounce;
    }
    if(b.y+b.h>=floor){
      b.y=floor-b.h;
      if(b.vy>0){
        const impact=b.vy;
        b.vy=impact>gravity*dt*2?-impact*bounce:0;
        b.vx=Math.sign(b.vx)*Math.max(0,Math.abs(b.vx)-friction*impact);
      }
    }
  }
  function collide(a,b){
    const x=a.w+b.w-Math.abs(a.x-b.x),y=a.h+b.h-Math.abs(a.y-b.y);
    if(x<=0||y<=0)return;
    const axis=x<y?'x':'y',v='v'+axis,sign=b[axis]>=a[axis]?1:-1;
    const depth=Math.min(x,y)*sign/2;
    a[axis]-=depth;b[axis]+=depth;
    const relative=(a[v]-b[v])*sign;
    if(relative>0){
      const impulse=relative*(1+bounce)*sign/2;
      a[v]-=impulse;b[v]+=impulse;
    }
  }
  for(let i=1;i<count;i++){
    for(let sub=0;sub<steps;sub++){
      for(const b of bodies){
        b.vy+=gravity*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;walls(b);
      }
      for(let j=0;j<bodies.length;j++)for(let k=0;k<j;k++)collide(bodies[j],bodies[k]);
      for(const b of bodies)walls(b);
    }
    for(const b of bodies)b.keys.push({...b.key,frame:start+i,x:b.x-b.dx,y:b.y-b.dy});
  }
  for(const b of bodies)b.prop.keys=b.prop.keys.concat(b.keys).sort((a,b)=>a.frame-b.frame);
  return end;
}

// Verlet particles joined by length constraints. Convert the solved points
// back to bone rotations, so the result remains editable with normal handles.
function ragdollFrames(base,look,fps,settings){
  const {gravity,speed,floor,friction,bounce,count}=settings;
  const j=computeJoints(base,look),nodes={},edges=[];
  for(const key of ['hip','chest','headC','elL','elR','haL','haR','knL','knR','ftL','ftR']){
    const {x,y}=j[key],radius=key==='headC'?portraitRadius(look):9;
    const momentum=key.startsWith('ft')?0:key==='headC'?1.6:1;
    nodes[key]={x,y,vx:speed*momentum,vy:0,radius};
  }
  function link(a,b){
    const p=nodes[a],q=nodes[b];edges.push([p,q,Math.hypot(p.x-q.x,p.y-q.y)]);
  }
  link('hip','chest');link('chest','headC');
  for(const s of ['L','R']){
    link('hip','kn'+s);link('kn'+s,'ft'+s);
    link('chest','el'+s);link('el'+s,'ha'+s);
  }
  const points=Object.values(nodes),steps=Math.ceil(90/fps),dt=1/(steps*fps);
  const frames=[{...base,key:true}];
  for(let i=1;i<count;i++){
    for(let sub=0;sub<steps;sub++){
      for(const p of points){
        p.oldX=p.x;p.oldY=p.y;p.x+=p.vx*dt;p.y+=(p.vy+gravity*dt)*dt;
      }
      for(let pass=0;pass<10;pass++){
        for(const [a,b,len] of edges){
          const x=b.x-a.x,y=b.y-a.y,d=Math.hypot(x,y)||.001,k=(d-len)/(2*d);
          a.x+=x*k;a.y+=y*k;b.x-=x*k;b.y-=y*k;
        }
        for(const p of points)p.y=Math.min(p.y,floor-p.radius);
      }
      for(const p of points){
        const hit=p.y>=floor-p.radius-.001;
        p.vx=(p.x-p.oldX)/dt*(hit?1-friction:.998);
        p.vy=hit&&p.vy>0?-p.vy*bounce:(p.y-p.oldY)/dt*.998;
      }
    }
    const angle=(a,b)=>angleTo(nodes[a].x,nodes[a].y,nodes[b].x,nodes[b].y);
    const torsoA=angle('hip','chest'),head=angle('chest','headC');
    const p={...base,hipX:nodes.hip.x,hipY:nodes.hip.y,torsoA,
      headA:Math.max(-50,Math.min(50,((head-torsoA+540)%360)-180)),key:true};
    for(const s of ['L','R']){
      p['ua'+s]=angle('chest','el'+s);p['fa'+s]=angle('el'+s,'ha'+s);
      p['th'+s]=angle('hip','kn'+s);p['sh'+s]=angle('kn'+s,'ft'+s);
    }
    const solved=computeJoints(p,look);
    const bottom=Math.max(...Object.keys(nodes).map(k=>solved[k].y+nodes[k].radius));
    p.hipY-=Math.max(0,bottom-floor);
    frames.push(p);
  }
  return frames;
}

function plantFeet(poses,look,floor){
  const rig=rigFor(look),reach=rig.thigh+rig.shin,anchors={};
  for(const p of poses){
    const j=computeJoints(p,look),contact=[];
    for(const side of ['L','R']){
      const foot=j['ft'+side];
      if(foot.y<floor-11-reach*.05){delete anchors[side];continue;}
      anchors[side]??=foot.x;contact.push(side);
    }
    if(!contact.length)continue;
    const xs=contact.map(s=>anchors[s]),center=(Math.min(...xs)+Math.max(...xs))/2;
    // Shift weight back over the supporting feet before straightening legs.
    const margin=reach*.18+(Math.max(...xs)-Math.min(...xs))/2;
    p.hipX=Math.max(center-margin,Math.min(center+margin,p.hipX));
    for(const s of contact){
      const root=legRoot(p,s),dx=anchors[s]-root.x;
      if(Math.abs(dx)>=reach)throw Error('Choose a shorter planted interval.');
      p.hipY+=Math.max(0,floor-11-root.y-Math.sqrt(reach*reach-dx*dx));
    }
    for(const s of contact){
      const root=legRoot(p,s);
      const bend=Math.sin((p['th'+s]-p['sh'+s])*DEG)<0?-1:1;
      const leg=solveIK(root.x,root.y,rig.thigh,rig.shin,anchors[s],floor-11,bend,true);
      p['th'+s]=leg.a1;p['sh'+s]=leg.a2;
    }
    p.key=true;
  }
}

function physicsPlan(scene,index,start,mode,settings){
  const {count,floor}=settings,end=start+count-1;
  if(end>=86400)throw Error('Use an earlier start or fewer frames.');
  if(mode==='Loose props')return simulateProps(scene,start,settings);
  const actor=scene.figures[index],cloth=mode==='Hair and clothing';
  if(actor.look?.species==='lion')throw Error('Choose a human actor.');
  if(cloth&&!actor.look?.wardrobe)throw Error('Enable Layered character in Character designer first.');
  if(!cloth&&lockTips.some(t=>actor.constraints?.[t]))throw Error('Release limb locks before simulating.');
  if(!cloth&&conflicts(actor.clips||[],null,start,end))throw Error('Choose poses outside action blocks.');
  const frames=poseTrackThrough(actor,end);
  for(let i=start;i<=end;i++){
    const p=frames[i];
    if(!actorOnStage(actor,i)||(!cloth&&(p.seatedOn||p.onBicycle||p.climbing)))throw Error('Choose visible standing poses.');
  }
  if(cloth){
    let prior=poseAt(actor,start),speed=0,swing=0,velocity=0;
    for(let i=start;i<=end;i++){
      const p=poseAt(actor,i),v=(p.hipX-prior.hipX)*scene.fps;
      velocity-=.15*(v-speed);
      const steps=Math.ceil(90/scene.fps),dt=1/(scene.fps*steps);
      for(let k=0;k<steps;k++){
        velocity+=(-65*swing-8*velocity-.45*v)*dt;
        swing=Math.min(32,Math.max(-32,swing+velocity*dt));
      }
      frames[i]={...frames[i],fabricSwing:swing,key:true};prior=p;speed=v;
    }
  }else{
    const poses=mode==='Plant feet'?frames.slice(start,end+1).map(p=>({...p})):
      ragdollFrames(frames[start],actor.look,scene.fps,settings);
    if(mode==='Plant feet')plantFeet(poses,actor.look,floor);
    for(let i=start;i<=end;i++){
      const p=poses[i-start],next={...frames[i],key:true};
      for(const field of ['hipX','hipY',...motionFields])next[field]=p[field];
      frames[i]=next;
    }
  }
  actor.frames=frames;return end;
}
