'use strict';

(async()=>{
  const checks=[];
  function check(ok,message){if(!ok)throw Error(message);checks.push(message);}
  function chooseActor(i){$('figureSel').selectedIndex=i;$('figureSel').dispatchEvent(new Event('change'));}
  function place(name,frames,repeat,mirror=false){
    $('actions').selectedIndex=Array.from($('actions').options).findIndex(o=>o.text===name);
    $('actionLength').value=frames;$('repeatMotion').checked=repeat;$('mirror').checked=mirror;
    $('applyAction').click();
  }
  try{
    await $('sampleBtn').onclick();$('playBtn').click();
    chooseActor(1);seekFrame(54);
    const line=curFig().dialogue[0].start;
    place('Wave',56,true);
    const wave=selectedBlock;
    check(wave.repeat && wave.start===54 && wave.end===109,'Two waves fit frames 55–110');
    for(let i=0;i<28;i++){
      const a=poseAt(curFig(),54+i),b=poseAt(curFig(),82+i);
      if(a.hipX!==b.hipX || a.hipY!==b.hipY || a.faL!==b.faL || a.faL!==wave.frames[i].faL)throw Error('Wave differs at '+i);
    }
    check(curFig().dialogue[0].start===line,'Wave repeats at source cadence and preserves dialogue timing');
    $('loopBlock').click();check(playing && frameIndex===54,'Loop selection previews the repeating block');stop();
    seekFrame(83);const edit=curPose();edit.faL+=21;storeJointEdit(edit);
    check(curPose().faL===edit.faL && poseAt(curFig(),55).faL!==edit.faL,'Joint edit affects only the edited repetition');
    const before=exportCanvas(270,480,83).toDataURL();
    await openProject(JSON.parse(snapshot()));chooseActor(1);
    check(exportCanvas(270,480,83).toDataURL()===before && poseAt(curFig(),83).faL===edit.faL,'Repeated pose survives portable save and export');
    const button=Array.from(document.querySelectorAll('.time-block.motion')).find(b=>b.textContent.includes('↻'));
    const delta=14*button.parentElement.clientWidth/sceneLength();
    button.setPointerCapture=()=>{};
    const pointer=(name,x)=>new PointerEvent(name,{pointerId:7,button:0,clientX:x,bubbles:true});
    button.lastElementChild.dispatchEvent(pointer('pointerdown',500));
    button.dispatchEvent(pointer('pointermove',500-delta));button.dispatchEvent(pointer('pointerup',500-delta));
    check(selectedBlock.end===95 && poseAt(curFig(),95).faL===wave.frames[13].faL,'Trimming the block keeps its cadence through the partial wave');
    chooseActor(0);seekFrame(0);place('Walk',18,true,true);
    const walk=selectedBlock,first=curPose();
    for(let i=0;i<18;i++){
      const p=poseAt(curFig(),i);
      if(p.hipX!==first.hipX-i*22 || p.hipY!==poseAt(curFig(),i%8).hipY)throw Error('Stride at '+i);
    }
    check(walk.repeat && walk.mirror,'Mirrored walk crosses cycle boundaries and plays a partial final stride');
    $('undoBtn').click();chooseActor(0);seekFrame(0);place('Walk',16,false);
    check(!selectedBlock.repeat && poseAt(curFig(),1).hipX===curPose().hipX &&
      poseAt(curFig(),8).hipX===curPose().hipX+88,'Undo and original stretch timing');
    await openProject(phonePickupDemo());
    const actor=curFig(),hello=actor.clips[0];
    document.querySelector('.time-block.motion').click();
    function scope(value){
      $('actionScope').value=value;$('actionScope').dispatchEvent(new Event('change'));
    }
    const raw=structuredClone(hello);delete raw.blendEdges;
    const plainActor={...actor,clips:[raw]};
    for(let frame=40;frame<=58;frame++){
      const p=poseAt(actor,frame),a=actor.frames[frame],b=poseAt(plainActor,frame);
      const w=[0,2/9,7/9][Math.min(frame-40,58-frame)]??1;
      const delta=(b.uaL-a.uaL+540)%360-180;
      if(Math.abs(p.uaL-(a.uaL+w*delta))>1e-8 || p.faR!==a.faR)throw Error('Edge pose at '+frame);
    }
    check(true,'Both ramps preserve the scene pose at the ends and the exact wave in the middle');
    const mini={...hello,start:0,end:2,repeat:true};
    check(edgeWeight(mini,0)===0 && edgeWeight(mini,1)===1 && edgeWeight(mini,2)===0 &&
      edgeWeight({...mini,end:0},0)===1 && edgeWeight({...mini,end:1},1)===1,
      'Short clips keep a full-strength pose');
    check(edgeWeight({...mini,end:55},28)===1,'A repeated action blends only at its outer boundaries');
    const turning=Array.from({length:7},(_,i)=>({...defaultPose(200+i,570),headA:170,mouth:.1*i}));
    const overlay=turning.map(p=>({...p,headA:-170,hipX:p.hipX+20,mouth:0}));
    const full={frames:turning,clips:[{start:0,end:6,frames:overlay,blendEdges:true}]};
    const near=poseAt(full,1);
    check(Math.abs(near.headA-(170+20*2/9))<1e-8 && near.mouth===turning[1].mouth &&
      poseAt(full,3).headA===-170 && poseAt(full,6).hipX===turning[6].hipX,
      'Whole-body blending follows the shorter rotation and preserves mouth timing');
    seekFrame(41);const adjustment=curPose();adjustment.uaL-=7;storeJointEdit(adjustment);
    check(curPose().uaL===adjustment.uaL && !hello.frameEdits[2],'A dragged joint stays under the handle on a partially blended frame');
    $('blendEdges').click();
    check(!hello.blendEdges && poseAt(actor,40).uaL===raw.frames[0].uaL,'Turning blending off restores the authored first pose');
    scope('right');seekFrame(46);
    const base=actor.frames[46],sample=actionSample(hello,6),source=hello.frames[sample];
    check(curPose().uaR===source.uaR && curPose().faR===source.faR && curPose().uaL===base.uaL &&
      curPose().wristR===base.wristR,'Right arm uses its source angles and preserves an unanimated wrist');
    hello.repeat=true;hello.mirror=true;
    hello.frames[6].wristR=23;
    check(curPose().faR===-hello.frames[6].faR && curPose().wristR===-23,'Arm scope respects repeat sampling, mirroring and recorded wrists');
    const edited=curPose();edited.faR=28;edited.hipX+=11;storeJointEdit(edited);
    check(base.hipX===edited.hipX && curPose().faR===28 && base.faR!==28 &&
      !('hipX' in hello.edits[6]),'Outside-arm edits go to the scene pose and arm edits stay on the clip');
    scope('left');
    check(curPose().faR===base.faR && curPose().wristR===base.wristR,'Switching arms filters previously saved clip edits');
    $('undoBtn').click();
    check(curFig().clips[0].scope==='right','Undo restores the previous arm scope');
    $('redoBtn').click();
    check(curFig().clips[0].scope==='left','Redo restores the selected arm');
    document.querySelector('.time-block.motion').click();scope('whole');
    check(!Object.hasOwn(curFig().clips[0],'scope') && curPose().uaR!==curFig().frames[40].uaR,'Whole body restores legacy clip behaviour');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  }catch(e){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,error:e.stack,checks})});}
})();
