'use strict';

// Keep quoted dialogue out of action parsing. Punctuation, case and words such
// as "coffee" in speech must not change the stage or create additional actions.
function splitDirectorScript(text,lead,friend){
  const lines=[];
  const actions=text.split(/\r?\n/).map(row=>{
    const match=row.match(/^\s*([^:\n]+):\s*(.*)$/);
    if(!match)return row;
    const name=match[1].trim().toLowerCase();
    const second=name==='friend'||name===friend.toLowerCase();
    if(!second&&name!=='lead'&&name!==lead.toLowerCase())return row;
    const words=match[2].trim();
    if(!words||words.length>180)throw Error('Use 1–180 characters per spoken line.');
    lines.push({friend:second,text:words});
    return 'dialoguecue'+(lines.length-1);
  }).join('\n');
  return {actions,lines};
}

function installLocalPlanner(dialog,reset,preview){
  const model=$('localModel'),draft=$('localDraft'),review=$('localReview'),status=$('plannerStatus');
  const moves=['walk left','walk right','run left','run right','jump','jump left','jump right','fall and recover',
    'walk into a coffee shop','enter a restaurant','find an empty table','sit down','pick up the cup',
    'take a sip','call the waiter','order coffee','read a newspaper','notice a friend','wave','nod','wait','smile','laugh'];
  let request;
  function busy(active){
    $('findLocalModels').disabled=active;
    model.disabled=active||!model.length;
    $('planLocalStory').disabled=model.disabled;
    $('stopLocalPlan').hidden=!active;
  }
  function invalidate(){
    request?.abort();request=null;busy(false);
    review.hidden=true;draft.value='';status.textContent='';
  }
  function names(){return [$('leadName').value.trim(),$('friendName').value.trim()];}
  function checkLocal(info){
    return info?.details?.format==='gguf'&&!info.remote_model&&!info.remote_host;
  }
  async function api(path,signal,body){
    const options={signal,redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'};
    if(body)Object.assign(options,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    let response;
    try{response=await fetch('http://127.0.0.1:11434/api/'+path,options);}
    catch{throw Error('Cannot reach local Ollama. Check the app and browser access, or preview offline.');}
    if(!response.ok)throw Error('Local Ollama returned '+response.status+'. Check the model or preview offline.');
    return response.json();
  }
  async function run(discover){
    invalidate();reset();
    const controller=new AbortController(),signal=controller.signal;
    request=controller;busy(true);
    status.textContent=discover?'Checking this computer…':'Planning locally…';
    const timeout=setTimeout(()=>controller.abort(),discover?8000:120000);
    try{
      if(discover){
        model.replaceChildren();
        const data=await api('tags',signal);
        if(request!==controller||signal.aborted)return;
        for(const item of data.models||[]){
          if(checkLocal(item)&&typeof item.name==='string'&&/^[a-z0-9._:/-]+$/i.test(item.name)&&!/cloud/i.test(item.name))
            model.add(new Option(item.name,item.name));
        }
        status.textContent=model.length?'Choose a local text model.':'No local GGUF models found. Offline preview is available.';
        return;
      }
      const selected=model.value,story=$('story').value.trim(),[lead,friend]=names();
      if(!story||!selected)throw Error('Enter a story and select a model first.');
      const film=$('filmMode').checked,limit=film?64:30;
      const cast=[lead,friend,$('thirdName').value.trim()];
      const script=film?splitFilmScript(story,cast):splitDirectorScript(story,lead,friend);
      const lines=script.lines.map((_,i)=>'dialoguecue'+i);
      const choices=(film?filmActions:moves).concat(lines);
      const info=await api('show',signal,{model:selected});
      if(request!==controller||signal.aborted)return;
      if(!checkLocal(info)||info.capabilities&&!info.capabilities.includes('completion'))
        throw Error('Choose a local GGUF text model. The story was not sent.');
      const schema={type:'object',additionalProperties:false,required:['actions'],
        properties:{actions:{type:'array',minItems:1,maxItems:limit,items:{type:'string',enum:choices}}}};
      const system=film?'Plan up to 10 connected scenes using only the listed commands. Return JSON with an actions array. '+
        'Start each location with scene followed by its name. Two friends arrive at a restaurant already creates two scenes. '+
        'The lead starts on the left, friend in the middle. Waiter is the third actor. '+
        'Use coffee commands only in the restaurant. Keep each dialoguecue token exactly once in order. '+
        'Use gestures, reactions and simultaneous actions to tell the story. Commands: '+choices.join(', '):
        'Plan a short animated scene using only the listed commands. Output JSON with an actions array. '+
        'Use park motion OR cafe/restaurant actions, never both. Start in the centre and stay within one lateral step. '+
        'In the restaurant, sit before calling the waiter, call before ordering, read last. '+
        'Keep every dialoguecue token once in order. Before a friend speaks, use notice a friend or call the waiter. '+
        'Commands: '+choices.join(', ');
      const data=await api('generate',signal,{model:selected,stream:false,format:schema,system,
        prompt:JSON.stringify({story:script.actions,...(film?{cast}:{}),lines:script.lines.map(l=>({speaker:l.speaker||(l.friend?'friend':'lead'),text:l.text}))}),
        options:{temperature:0,num_predict:film?1536:768}});
      if(request!==controller||signal.aborted)return;
      const actions=JSON.parse(data.response).actions;
      if(!Array.isArray(actions)||!actions.length||actions.length>limit||actions.some(a=>!choices.includes(a))||
        actions.filter(a=>lines.includes(a)).join()!==lines.join())
        throw Error('Unsupported plan or missing dialogue. Try again or use Preview scene.');
      const suggestion=actions.map(a=>{
        const line=script.lines[lines.indexOf(a)];
        if(line&&film)return line.speaker+': '+line.text;
        return line?(line.friend?'Friend: ':'Lead: ')+line.text:a;
      }).join('\n');
      draft.value=suggestion;review.hidden=false;
      status.textContent='Review and edit these commands before previewing.';
    }catch(e){
      if(request===controller&&!signal.aborted)status.textContent=e instanceof SyntaxError?'Invalid model response. Try again or use Preview scene.':e.message;
    }finally{
      clearTimeout(timeout);
      if(request===controller){
        if(signal.aborted)status.textContent='Local request timed out. Preview scene still works.';
        request=null;busy(false);
      }
    }
  }
  $('findLocalModels').onclick=()=>run(true);
  $('planLocalStory').onclick=()=>run(false);
  $('stopLocalPlan').onclick=()=>{invalidate();status.textContent='Planning stopped.';};
  $('previewLocal').onclick=()=>preview(draft.value);
  draft.oninput=reset;
  $('useLocal').onclick=()=>{
    if(draft.value.length>$('story').maxLength){status.textContent='Shorten the suggestion to fit Story.';return;}
    $('story').value=draft.value;invalidate();reset();
  };
  $('scriptExample').onclick=()=>{
    invalidate();reset();
    $('story').value='Notice a friend\nLead: Ready for a walk?\nFriend: Yes, let’s go!\nWave';
  };
  for(const id of ['story','leadName','friendName','thirdName','storyPace','localModel','filmMode'])
    $(id).addEventListener('input',()=>{invalidate();reset();});
  $('restaurantExample').addEventListener('click',invalidate);
  $('spillExample').addEventListener('click',invalidate);
  dialog.addEventListener('close',invalidate);
}
