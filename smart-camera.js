'use strict';

// Measure the same reacted pose used by the stage, including hair, footwear,
// outstretched palms and the extra head movement of a nod.
function stageCast(scene,i){
  const [w,h]=PRESETS[scene.stage],cast=[];
  for(const actor of scene.figures){
    if(!actorOnStage(actor,i))continue;
    const p=poseAt(actor,i),face=visibleFace(actor,i,scene.fps);
    const j=actingJoints(p,actor.look,face),r=portraitRadius(actor.look);
    const comic=actor.look?.faceStyle==='Comic';
    const hair=comic?r*.4:actor.look?.hair==='Bald'?0:Math.max(15,r*.36);
    const box={l:Infinity,t:Infinity,r:-Infinity,b:-Infinity};
    function include(pt,rx,ry=rx){
      box.l=Math.min(box.l,pt.x-rx);box.r=Math.max(box.r,pt.x+rx);
      box.t=Math.min(box.t,pt.y-ry);box.b=Math.max(box.b,pt.y+ry);
    }
    include(j.headC,comic?r*1.36:r+5,r+7);box.t-=hair;
    include(j.chest,32);include(j.hip,39,18);
    for(const s of ['L','R']){
      include(j['el'+s],11);include(j['kn'+s],10);
      include(j['ft'+s],31,17);include(j['ha'+s],comic||p['palm'+s]?33:13);
    }
    if(box.r<0||box.l>w||box.b<0||box.t>h)continue;
    cast.push({actor,p,j,r,box,speaking:!!(p.talking||dialogueAt(actor,i)||p.mouth>.12)});
  }
  return cast;
}

function shotRange(scene,i,length){
  const shot=shotAt(i,scene)||firstShot();
  return {shot,start:shot.start,end:(scene.shots?.find(s=>s.start>i)?.start??length)-1};
}
function smartPlan(scene,range){
  const {start,end}=range,[w,h]=PRESETS[scene.stage],rows=[];
  const bound=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
  let hasSpeech=false,subtitles=false,hasTitle=false,hasActors=false;
  for(let i=start;i<=end;i++){
    const cast=stageCast(scene,i);
    const voices=cast.filter(a=>a.speaking);
    hasSpeech ||= !!voices.length;
    subtitles ||= !!frameCaption(i,scene)?.text || !!(scene.showDialogueSubs&&voices.length);
    hasTitle ||= !!titlesAt(i,scene).length;
    hasActors ||= !!cast.length;
    const l=Math.max(0,Math.min(...cast.map(a=>a.box.l),w));
    const r=Math.min(w,Math.max(...cast.map(a=>a.box.r),0));
    const t=Math.max(0,Math.min(...cast.map(a=>a.box.t),h));
    const b=Math.min(h,Math.max(...cast.map(a=>a.box.b),0));
    const speaker=voices.length===1 && cast.length>1?voices[0].j.headC.x:null;
    rows.push(cast.length?{l,r,t,b,speaker,count:cast.length}:
      {l:0,r:w,t:0,b:h,count:0,speaker:null});
  }
  if(!hasActors)return null;
  const top=hasTitle?h*.21:h*.085,bottom=subtitles?h*.17:h*.095;
  const margin=w*.036;
  // Hold a stable two-shot during dialogue. Reserve room for a gentle
  // horizontal move towards the speaker without losing the listener.
  const group={
    l:Math.min(...rows.map(a=>a.l)),r:Math.max(...rows.map(a=>a.r)),
    t:Math.min(...rows.map(a=>a.t)),b:Math.max(...rows.map(a=>a.b))
  };
  const fixed=rows.every(a=>a.count===rows[0].count && a.count &&
    a.l-group.l<w*.15 && group.r-a.r<w*.15);
  // Each candidate viewport contains its neighbours for half a move.
  // Averaging its four edges then preserves coverage of the current frame,
  // even on the first frame where a new actor peeks into the set.
  const radius=Math.max(1,Math.round(scene.fps*(fixed?.56:.83)));
  const views=rows.map((row,k)=>{
    const a=fixed?{...group}:{l:w,r:0,t:h,b:0};
    if(!fixed)for(let i=Math.max(0,k-radius);i<=Math.min(k+radius,rows.length-1);i++){
      const n=rows[i];
      a.l=Math.min(a.l,n.l);a.r=Math.max(a.r,n.r);
      a.t=Math.min(a.t,n.t);a.b=Math.max(a.b,n.b);
    }
    const pad=margin+(hasSpeech && row.count>1?w*.046:0);
    const zoom=bound(Math.min((w-2*pad)/Math.max(1,a.r-a.l),
      (h-top-bottom)/Math.max(1,a.b-a.t)),1,row.count===1?1.88:1.63);
    const mid=(a.l+a.r)/2;
    const x=mid+(row.speaker==null?0:bound((row.speaker-mid)*.23,-w*.034,w*.034));
    return {a,zoom,x};
  });
  const speed=.65/scene.fps;
  for(let k=1;k<views.length;k++)views[k].zoom=Math.min(views[k].zoom,views[k-1].zoom+speed);
  for(let k=views.length-2;k>=0;k--)views[k].zoom=Math.min(views[k].zoom,views[k+1].zoom+speed);
  for(const v of views){
    const {a,zoom}=v;
    function centre(aim,size,low,high,before,after){
      const half=size/(2*zoom);
      const min=Math.max(half,high-half+after/zoom);
      const max=Math.min(size-half,low+half-before/zoom);
      if(max<min)return bound(aim,Math.max(half,high-half),Math.min(size-half,low+half));
      return bound(aim,min,max);
    }
    v.x=centre(v.x,w,a.l,a.r,margin,margin);
    v.y=centre((a.t+a.b)/2+(bottom-top)*.5/zoom,h,a.t,a.b,top,bottom);
  }
  const samples=views.map((v,k)=>{
    let x=0,y=0,scale=0,total=0;
    for(let d=-radius;d<=radius;d++){
      const n=views[bound(k+d,0,views.length-1)],weight=1+Math.cos(Math.PI*d/radius);
      x+=n.x*weight;y+=n.y*weight;scale+=weight/n.zoom;total+=weight;
    }
    const i=start+k,base=sceneCameraAt(i,scene),adj=scene.frameFraming?.[i];
    return {x:x/total-w/2-base.camX-(adj?.x||0),y:y/total-h/2-base.camY-(adj?.y||0),
      zoom:total/scale/(base.camZoom*(adj?.zoom||1))};
  });
  return samples;
}

function setSmart(shot,samples){
  shot.smart=samples;shot.panX=shot.panY=0;shot.zoom=1;
  delete shot.follow;delete shot.push;
}
$('smartFrame').onclick=()=>{
  if(playing)stop();
  const range=shotRange(project,frameIndex,sceneLength());
  const samples=smartPlan(project,range);
  if(!samples)return setStatus('No visible characters in this shot. Camera unchanged.');
  pushUndo();project.shots??=[range.shot];setSmart(range.shot,samples);
  $('cameraMode').value='shot';renderAll();
  setStatus('Smart frame · '+range.shot.name+' · frames '+(range.start+1)+'–'+(range.end+1));
};

// Only compare silhouettes that can collide. Hand contact by itself is a
// valid gesture. It prevents automatic repositioning but is never a warning.
function spacingProblem(a,b){
  const near=(p,q,d)=>Math.hypot(p.x-q.x,p.y-q.y)<d;
  if(near(a.j.headC,b.j.headC,a.r+b.r+12))return 'heads';
  if(near(a.j.hip,b.j.hip,76)||near(a.j.chest,b.j.chest,62))return 'bodies';
  if(crossedLegs(a.j,b.j))return 'legs';
  for(const s of ['L','R'])for(const t of ['L','R']){
    if(near(a.j['kn'+s],b.j['kn'+t],20))return 'knees';
    const f=a.j['ft'+s],g=b.j['ft'+t];
    const toe=(p,side)=>p.benchDepth>.5?(side==='L'?-10:10):10*facingSign(p);
    if(Math.abs(f.y-g.y)<17 && Math.abs(f.x+toe(a.p,s)-g.x-toe(b.p,t))<38)return 'feet';
  }
  return '';
}
function firstCrowd(scene,range){
  for(let i=range.start;i<=range.end;i++){
    const actors=stageCast(scene,i);
    for(let k=0;k<actors.length;k++)for(const other of actors.slice(k+1)){
      const part=spacingProblem(actors[k],other);
      if(part)return {i,a:actors[k],b:other,part};
    }
  }
}
function spacingPlan(scene,range,problem){
  const {a,b}=problem,move=a.actor===curFig()?a:b;
  const actor=move.actor,[width]=PRESETS[scene.stage];
  if(actor.clips?.some(c=>!armFieldsFor(c)&&c.start<=range.end&&c.end>=range.start))return null;
  const frames=[];
  for(let i=range.start;i<=range.end;i++){
    if(!actorOnStage(actor,i))continue;
    const cast=stageCast(scene,i),one=cast.find(v=>v.actor===actor);
    if(!one)return null;
    const rest=cast.filter(v=>v!==one);
    if(scene.props?.some(p=>{
      const key=attachmentAt(p,i);
      return key && key.hand!=='stage' && key.actor===actor.id;
    }))return null;
    for(const other of rest){
      for(const s of ['L','R'])for(const t of ['L','R']){
        const u=one.j['ha'+s],v=other.j['ha'+t];
        if(Math.abs(one.p.hipX-other.p.hipX)>80 && Math.hypot(u.x-v.x,u.y-v.y)<13)return null;
      }
    }
    frames.push({i,one,rest});
  }
  const valid=(row,dx)=>{
    const {one,rest}=row;
    if(one.box.l+dx<0 || one.box.r+dx>width)return false;
    const j=Object.fromEntries(Object.entries(one.j).map(([k,p])=>[k,{x:p.x+dx,y:p.y}]));
    return !rest.some(other=>spacingProblem({...one,j},other));
  };
  const plan=[];
  if(move.p.seatedOn){
    // Move only to a real, unoccupied bench anchor. Keep the same side
    // through the whole shot, including untouched frames before a bad edit.
    const bench=scene.props.find(p=>p.id===move.p.seatedOn && p.kind==='bench');
    if(!bench)return null;
    const place=attachmentAt(bench,problem.i);
    if(!place)return null;
    const side=move.p.hipX<place.x?-1:1;
    for(const dir of [side,-side]){
      plan.length=0;
      for(const row of frames){
        const key=attachmentAt(bench,row.i);
        if(!key || row.one.p.seatedOn!==bench.id)break;
        const dx=key.x+dir*102*key.size-row.one.p.hipX;
        if(!valid(row,dx))break;
        plan.push({i:row.i,dx});
      }
      if(plan.length===frames.length)return {actor,plan};
    }
    return null;
  }
  if(frames.some(f=>f.one.p.seatedOn))return null;
  // One translation for the complete shot keeps strides and planted feet intact.
  const sign=move.p.hipX<(move===a?b:a).p.hipX?-1:1;
  for(let amount=4;amount<=width;amount+=4)for(const dx of [sign*amount,-sign*amount]){
    if(frames.every(row=>valid(row,dx)))return {actor,plan:frames.map(({i})=>({i,dx}))};
  }
  return null;
}
function checkSpacing(fix){
  if(playing)stop();
  const length=sceneLength(),range=shotRange(project,frameIndex,length);
  const hit=firstCrowd(project,range);
  $('fixSpacing').hidden=true;
  if(!hit)return setStatus('Spacing clear · '+range.shot.name+' · frames '+(range.start+1)+'–'+(range.end+1));
  const correction=spacingPlan(project,range,hit);
  if(!fix || !correction){
    gotoFrame(hit.i);
    $('fixSpacing').hidden=!correction;
    if(correction)$('fixSpacing').textContent='Space '+correction.actor.name;
    setStatus(hit.a.actor.name+' and '+hit.b.actor.name+' · '+hit.part+' too close on frame '+(hit.i+1)+
      (correction?'':' · adjust manually to protect the action.'));
    return;
  }
  const {actor,plan}=correction;
  pushUndo();
  const frames=actor.frames;
  // Materialise a held pose and restore it after the cut.
  while(frames.length<=Math.min(length-1,range.end+1))frames.push({...frames.at(-1),key:false});
  for(const {i,dx} of plan)frames[i].hipX+=dx;
  if(range.shot.smart)setSmart(range.shot,smartPlan(project,range));
  renderAll();setStatus(actor.name+' repositioned for this shot · Undo to restore.');
}
$('checkSpacing').onclick=()=>checkSpacing(false);
$('fixSpacing').onclick=()=>checkSpacing(true);
