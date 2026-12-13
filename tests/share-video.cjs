// Pass the knock-knock MP4 path; add --live to check GitHub Pages.
const assert=require('node:assert/strict');
const {readFile}=require('node:fs/promises');
const {createHash}=require('node:crypto');
const {chromium,devices}=require('playwright');
const editor=process.argv.includes('--live')?'https://msherazabc-bot.github.io/stickman-animator/':'http://127.0.0.1:4178/';

async function check(browser,clip,mobile){
  const context=await browser.newContext(mobile?devices['Pixel 7']:{viewport:{width:1366,height:850}});
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  const page=await context.newPage();
  const issues=[];
  page.on('pageerror',e=>issues.push(e.message));
  page.on('request',r=>{if(/\/api\/publisher\/|\/publish\.js$/.test(r.url()))issues.push(r.url());});
  // Exercise native-share outcomes without sending test media to an external app.
  if(mobile)await page.addInitScript(()=>{
    Object.defineProperty(navigator,'canShare',{value:data=>data.files?.length===1&&!(window.fileOnlyShare&&data.text)});
    Object.defineProperty(navigator,'share',{value:async data=>{
      if(window.cancelTestShare)throw new DOMException('Cancelled','AbortError');
      const hash=await crypto.subtle.digest('SHA-256',await data.files[0].arrayBuffer());
      window.sharedTestFile={text:data.text,hash:[...new Uint8Array(hash)].map(n=>n.toString(16).padStart(2,'0')).join('')};
    }});
  });
  else await page.addInitScript(()=>Object.defineProperty(navigator,'canShare',{value:()=>false}));
  await page.goto(editor);
  await page.locator('#closeWelcome').click();
  async function find(label){
    await page.locator('#openTools').click();
    await page.locator('#toolQuery').fill(label);
    await page.locator('#toolGroups').getByRole('button',{name:label,exact:true}).click();
  }
  const dialog=page.getByRole('dialog',{name:'Share video'});
  if(!mobile){
    await find('Share video');
    await dialog.waitFor({timeout:120000});
    const download=page.waitForEvent('download');
    await dialog.getByRole('button',{name:'Save MP4'}).click();
    const file=await download;
    assert((await readFile(await file.path())).subarray(0,32).includes(Buffer.from('ftyp')));
    await dialog.getByRole('button',{name:'Close'}).click();
  }
  const chooser=page.waitForEvent('filechooser');
  await find('Open finished MP4');
  if(await page.locator('#mp4Choose').isVisible())await page.locator('#mp4Choose').click();
  await (await chooser).setFiles(clip);
  await dialog.waitFor();
  const actions=dialog.locator('.share-actions button');
  assert.deepEqual(await actions.allTextContents(),['Save MP4','Share via device','Copy caption']);
  assert.equal(await dialog.getByText(/Facebook|Destinations|Connect account|Publish to/).count(),0);
  if(!mobile)assert(await dialog.getByRole('button',{name:'Share via device'}).isDisabled());
  await page.waitForFunction(()=>document.getElementById('mp4SharePreview').readyState>=1);
  await page.locator('#mp4SharePreview').evaluate(v=>v.play());
  await page.waitForFunction(()=>document.getElementById('mp4SharePreview').currentTime>0.25);
  const audio=await page.evaluate(async()=>{
    const ctx=new AudioContext();
    try{
      const buffer=await ctx.decodeAudioData(await shareFile.arrayBuffer());
      const channel=buffer.getChannelData(0);
      return {duration:buffer.duration,rms:Math.sqrt(channel.reduce((sum,x)=>sum+x*x,0)/channel.length)};
    }finally{await ctx.close();}
  });
  assert(Math.abs(audio.duration-10.75)<0.1&&audio.rms>0.001);
  const caption='Knock, knock. What joke should Mina tell Jules next?\n\nhttps://msherazabc-bot.github.io/stickman-animator/';
  await dialog.getByLabel('Post caption').fill(caption);
  await dialog.getByRole('button',{name:'Copy caption'}).click();
  assert.equal((await page.evaluate(()=>navigator.clipboard.readText())).replaceAll('\r\n','\n'),caption);
  const download=page.waitForEvent('download');
  await dialog.getByRole('button',{name:'Save MP4'}).click();
  const original=await readFile(clip);
  assert.deepEqual(await readFile(await (await download).path()),original);
  if(mobile){
    for(const width of [320,393]){
      await page.setViewportSize({width,height:800});
      assert(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      assert(await actions.evaluateAll(nodes=>nodes.every(el=>el.getBoundingClientRect().height>=44)));
    }
    const share=dialog.getByRole('button',{name:'Share via device'});
    await page.evaluate(()=>window.cancelTestShare=true);await share.click();
    await dialog.getByText('Sharing cancelled.').waitFor();
    assert.equal(await dialog.getByLabel('Post caption').inputValue(),caption);
    await page.evaluate(()=>window.cancelTestShare=false);await share.click();
    await page.waitForFunction(()=>window.sharedTestFile);
    assert.deepEqual(await page.evaluate(()=>window.sharedTestFile),{text:caption,hash:createHash('sha256').update(original).digest('hex')});
    await page.evaluate(()=>{window.fileOnlyShare=true;window.sharedTestFile=null;});await share.click();
    await page.waitForFunction(()=>window.sharedTestFile);
    assert.equal(await page.evaluate(()=>window.sharedTestFile.text),undefined);
    assert.equal(await dialog.getByLabel('Post caption').inputValue(),caption);
  }
  assert.deepEqual(issues,[]);console.log(mobile?'Android layout with simulated share':'Windows Edge',audio);
  await context.close();
}
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{for(const mobile of [false,true])await check(browser,process.argv[2],mobile);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
