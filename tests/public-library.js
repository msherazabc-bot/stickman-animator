'use strict';
(async()=>{
  const checks=[];
  function check(ok,label){if(!ok)throw Error(label+' '+$('status').textContent);checks.push(label);}
  try{
    $('newBtn').closest('details').open=true;
    for(const [id,name,n] of [['classroomDemo','First Lesson',192],['eveningDemo','Welcome Home',192],['forestDemo','Up the Tree',192],['hillDemo','The Hill Ride',120],['interviewDemo','The Funniest Interview',288],['benchDemo','Two Strangers, One Bench',672],['phoneDemo','The Call',96],['sampleBtn','Right on Time',96],['handoverDemo','Cup handover',96],['coffeeDemo','Coffee Break',81]]){
      await $(id).onclick();
      check(project.name===name && playing && sceneLength()===n,name+' plays from the public library');
      $('stopBtn').click();
    }
    seekFrame(57);
    const frame=exportCanvas(270,480,57).toDataURL();
    check(curPose().facing==='right' && curPose().sipping>.99 && attachmentAt(project.props[2],57).hand==='right','Right-hand coffee close-up');
    $('projectName').value='Local edit';$('projectName').dispatchEvent(new Event('change'));
    $('newBtn').closest('details').querySelector('.project-library').open=true;
    while(libraryBusy)await new Promise(done=>setTimeout(done,25));
    $('libraryName').value='My coffee';await $('libraryCreate').onclick();
    await $('coffeeDemo').onclick();$('stopBtn').click();
    check(project.name==='Coffee Break' && exportCanvas(270,480,57).toDataURL()===frame,'Opening a fresh example resets the scene');
    await $('libraryOpen').onclick();check(project.name==='Local edit','Named edit stays separate');
    $('sequencePanel').open=true;
    $('sequenceSource').value='coffee';await $('sequenceAdd').onclick();
    const added=sequenceState.entries.at(-1);
    check(added.demo==='coffee' && added.seconds===6.75 && (await prepareSequenceScene(added)).count===81,'Sequence keeps the correct duration');
    await fetch('/report',{method:'POST',body:JSON.stringify({ok:true,checks})});
  }catch(e){await fetch('/report',{method:'POST',body:JSON.stringify({ok:false,checks,error:String(e.stack||e)})});}
})();