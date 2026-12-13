'use strict';

const animatorUsage=(()=>{
  const base='https://abacus.jasoncameron.dev';
  const namespace='msherazabc-bot.stickman-animator';
  const events=['editor-opens','video-exports','device-shares'];
  const liveEditor=location.origin==='https://msherazabc-bot.github.io'&&
    ['/stickman-animator/','/stickman-animator/index.html'].includes(location.pathname);
  const options={credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'};

  function count(event){
    if(!liveEditor||!events.includes(event)||navigator.globalPrivacyControl===true||navigator.doNotTrack==='1')return;
    // Never retry a hit: the service may have incremented it even if delivery of the response failed.
    void fetch(base+'/hit/'+namespace+'/'+event,{...options,keepalive:true}).catch(()=>{});
  }
  async function total(event){
    if(!events.includes(event))throw Error('Unknown counter');
    const response=await fetch(base+'/get/'+namespace+'/'+event,{...options,signal:AbortSignal.timeout(12000)});
    if(!response.ok)throw Error('Counter unavailable');
    const {value}=await response.json();
    if(!Number.isSafeInteger(value)||value<0)throw Error('Invalid counter value');
    return value;
  }
  return {count,total};
})();

animatorUsage.count('editor-opens');
