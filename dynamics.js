'use strict';

// Key the torso first, then solve each leg to its contact or swing target.
function athleticMotion(kind,base,look,x,fps){
  const rig=rigFor(look),length=rig.thigh+rig.shin,rest=computeJoints(base,look);
  const dx=x-base.hipX,dir=Math.sign(dx)||1;
  const strides=Math.max(2,Math.ceil(Math.abs(dx)/(.68*length)));
  const seconds=kind==='run'?strides*.29:kind==='jump'?1.25:2.2;
  const count=Math.max(12,Math.round(fps*seconds));
  const unit=v=>Math.min(1,Math.max(0,v));
  const pulse=v=>Math.sin(Math.PI*unit(v))**2;
  return Array.from({length:count+1},(_,i)=>{
    if(i===0||i===count)return {...base,hipX:i?x:base.hipX,key:true};
    const t=i/count,p={...base,key:true};
    function plant(side,travel,lift,bend=dir){
      const foot=rest['ft'+side];
      const root=legRoot(p,side);
      const ik=solveIK(root.x,root.y,rig.thigh,rig.shin,
        foot.x+travel,foot.y-length*lift,bend,true);
      p['th'+side]=ik.a1;p['sh'+side]=ik.a2;
    }
    if(kind==='run'){
      const phase=t*strides,step=Math.floor(phase),u=phase-step;
      const drive=Math.min(1,phase*2,(strides-phase)*2);
      const swing=Math.sin(Math.PI*phase)*drive;
      p.hipX+=dx*t;
      p.hipY+=length*drive*(.085-.16*pulse(u));
      p.torsoA-=dir*12*drive;p.headA+=dir*7*drive;
      p.twist=swing;
      for(const side of ['L','R']){
        const sign=side==='L'?1:-1,moving=(step%2===0)===(side==='L');
        // The supporting foot stays fixed until lift-off. Its next position
        // is also the end of the preceding swing, even at either endpoint.
        const contact=n=>unit(n/(strides-1));
        const progress=moving?blendNumber(contact(step-1),contact(step+1),easeInOut(u)):contact(step);
        plant(side,dx*progress,(moving?.32:.12)*pulse(u)*drive);
        const pump=dir*sign*Math.cos(Math.PI*phase);
        p['ua'+side]=blendNumber(base['ua'+side],48*pump-12*dir,drive);
        p['fa'+side]=blendNumber(base['fa'+side],42*pump+64*dir,drive);
        p['wrist'+side]=12*swing*sign;
      }
    }else if(kind==='jump'){
      const air=unit((t-.22)/.52),arc=4*air*(1-air);
      const bend=pulse(t/.22)+pulse((t-.74)/.26);
      p.hipX+=air*dx;p.hipY+=length*(.19*bend-.55*arc);
      p.torsoA-=dir*(19*bend+5*arc);
      for(const side of ['L','R']){
        const s=side==='L'?-1:1;
        plant(side,dx*air,(.72+s*.04)*arc);
        p['ua'+side]+=s*(133*arc+23*bend);
        p['fa'+side]+=s*(159*arc+15*bend);
        p['wrist'+side]=-s*18*arc;
      }
    }else{
      // Accelerate down, brace with both arms, then push through a squat.
      const drop=unit(t/.34)**2*(1-easeInOut(unit((t-.46)/.42)));
      const rise=pulse((t-.5)/.5);
      p.hipY+=length*(.77*drop+.17*rise);
      p.hipX-=dir*length*(.32*drop+.11*rise);
      p.torsoA-=dir*(85*drop+24*rise);p.headA+=dir*12*drop;
      for(const side of ['L','R']){
        plant(side,0,0);
        const shoulder=computeJoints(p,look)['sh'+side];
        const hand=solveIK(shoulder.x,shoulder.y,rig.upperArm,rig.forearm,
          shoulder.x+dir*length*.45,rest['ft'+side].y,-dir,true);
        const brace=unit(drop*1.6);
        p['ua'+side]=blendNumber(base['ua'+side],hand.a1,brace);
        p['fa'+side]=blendNumber(base['fa'+side],hand.a2,brace);
      }
    }
    return p;
  });
}
