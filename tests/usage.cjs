// NODE_PATH must include Playwright. The default run serves the checkout and simulates counters.
// Pass --live for one real editor open, one scene export and one simulated device handoff.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const origin='https://msherazabc-bot.github.io/stickman-animator/';
const service='https://abacus.jasoncameron.dev/';
const live=process.argv.includes('--live');
const names=['editor-opens','video-exports','device-shares'];

async function verify(){
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{
    const context=await browser.newContext();
    const seen=[],values=Object.fromEntries(names.map(n=>[n,0]));
    if(!live){
      await context.route(origin+'**',async route=>{
        const rel=decodeURIComponent(new URL(route.request().url()).pathname.slice('/stickman-animator/'.length))||'index.html';
        await route.fulfill({path:path.join(__dirname,'..',rel)}).catch(()=>route.fulfill({status:404}));
      });
      await context.route(service+'**',route=>{
        const [,action,namespace,name]=new URL(route.request().url()).pathname.split('/');
        assert.equal(namespace,'msherazabc-bot.stickman-animator');assert(names.includes(name));
        if(action==='hit')values[name]++;
        return route.fulfill({json:{value:values[name]},headers:{'Access-Control-Allow-Origin':'*'}});
      });
    }
    context.on('request',req=>{
      if(req.url().startsWith(service+'hit/')){
        seen.push(req.url().split('/').at(-1));
        assert.equal(req.headers().referer,undefined);assert.equal(req.postData(),null);
      }
    });
    await context.addInitScript(()=>{
      Object.defineProperty(navigator,'canShare',{value:()=>true});
      Object.defineProperty(navigator,'share',{value:async()=>{
        if(window.cancelShare)throw new DOMException('Cancelled','AbortError');
      }});
    });
    const page=await context.newPage(),dashboard=await context.newPage();
    await dashboard.goto(origin+'usage.html');
    async function totals(){
      await dashboard.getByRole('button',{name:'Refresh totals'}).click();
      await dashboard.waitForFunction(()=>document.getElementById('status').textContent.startsWith('Updated'));
      return dashboard.locator('[data-counter]').evaluateAll(els=>els.map(e=>Number(e.textContent.replaceAll(',',''))));
    }
    const before=await totals();
    assert.deepEqual(seen,[]);
    await page.goto(origin);
    await page.locator('#closeWelcome').click();
    await page.getByRole('button',{name:'Share video',exact:true}).click();
    const dialog=page.getByRole('dialog',{name:'Share video'});
    await dialog.waitFor({timeout:120000});
    const download=page.waitForEvent('download');
    await dialog.getByRole('button',{name:'Save MP4'}).click();await download;
    await page.evaluate(()=>window.cancelShare=true);
    const share=dialog.getByRole('button',{name:'Share via device'});
    await share.click();await dialog.getByText('Sharing cancelled.').waitFor();
    const hit=page.waitForResponse(r=>r.url().startsWith(service+'hit/')&&r.url().endsWith('/device-shares'));
    await page.evaluate(()=>window.cancelShare=false);await share.click();
    assert((await hit).ok());
    assert.deepEqual(seen,names);
    const after=await totals();
    assert(after.every((n,i)=>n>=before[i]+1),JSON.stringify({before,after}));
    if(!live){
      await context.addInitScript(()=>Object.defineProperty(navigator,'globalPrivacyControl',{value:true}));
      await page.reload();assert.deepEqual(seen,names);
    }
    console.log(JSON.stringify({live,before,after,events:seen,deviceHandoff:'simulated'}));
  }finally{await browser.close();}
}
verify().catch(e=>{console.error(e.message);process.exitCode=1;});
