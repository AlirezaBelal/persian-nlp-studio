import {chromium,firefox,webkit} from 'playwright';
import assert from 'node:assert/strict';
import AxeBuilder from '@axe-core/playwright';
import { mkdir,writeFile,readFile } from 'node:fs/promises';
const root=process.env.TEXTNAMA_URL || 'http://127.0.0.1:8765/';
const base=process.env.TEXTNAMA_EVIDENCE || 'browser-evidence';
const engine=process.argv[2]||'chromium';
const driver={chromium,firefox,webkit}[engine];
const browser=await driver.launch({executablePath:process.env.TEXTNAMA_BROWSER});
const evidence=[];
const folder=base+'/screenshots/'+engine;
await mkdir(folder,{recursive:true});
try{
 for(const width of [320,375,390,768,1024,1440,1920]){
 const ctx=await browser.newContext({viewport:{width,height:width<=390?844:900},acceptDownloads:true});
 const page=await ctx.newPage(), requests=[], errors=[];
 const elapsed={};
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push([r.method(),r.url(),r.postData()]));
 const shot=async label=>{await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:folder+'/'+width+'-'+label+'.png',fullPage:true});};
 for(const name of ['index','analyze','compare','corpus','review','verse','sentiment','generic','about']){
  const response=await page.goto(root+name+'.html');
  assert(response.ok());
  assert.deepEqual(await page.locator('nav a').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),['analyze.html','compare.html','corpus.html','review.html','about.html']);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await shot(name+'-initial');
  if(width===320&&name==='index'){
   if(engine==='webkit')await page.locator('.skip').focus(); else await page.keyboard.press('Tab'); assert.equal(await page.evaluate(()=>document.activeElement.className),'skip');
   await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>document.activeElement.id),'main');
  }
  if(['index','about'].includes(name))continue;
  await page.locator('#sample').click();
  assert.match(await page.locator('#feedback').textContent(),name==='generic'?/نمونهٔ مستند/:/نمونهٔ ساختگی/);
  assert(await page.locator('#result dt,#result article').count());
  await shot(name+'-sample');
  if(name==='analyze'){
   const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'دریافت شمارنده‌ها (JSON)'}).click()]);
   const payload=JSON.parse(await readFile(await download.path(),'utf8'));
   assert.equal(Object.keys(payload).length,8);
   assert.equal(typeof payload.words,'number');
   await page.locator('nav a[href="compare.html"]').click();
   await page.waitForURL(/compare\.html/);
   assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),'https://alirezabelal.ir/persian-nlp-studio/compare.html');
   await page.goBack();
   assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),'https://alirezabelal.ir/persian-nlp-studio/analyze.html');
   assert.match(await page.locator('#text').inputValue(),/باران/);
   await page.locator('#text').fill('متن '.repeat(5000));
   const start=Date.now();await page.locator('#run').click();
   assert.match(await page.locator('#result').textContent(),/۵٬۰۰۰/);
   elapsed.maxTextMs=Date.now()-start;
   assert(elapsed.maxTextMs<5000);
   await page.locator('#text').fill(' متنی <b>نمونه</b> ');
   await page.locator('#run').click();
   assert.match(await page.locator('#result pre').textContent(),/<b>/);
   assert.equal(await page.locator('#result pre b').count(),0);

  }
  if(name==='compare'){
   await page.locator('#right').fill('');
   await page.locator('#run').click();
   assert.equal(await page.locator('.result-number').count(),0);
   await shot('compare-incomplete');
   await page.locator('#text').fill('باغ');
   await page.locator('#right').fill('دریا');
   await page.locator('#run').click();
   assert.equal(await page.locator('.result-number').textContent(),'۰٪');
   await shot('compare-zero');
  }
  if(name==='sentiment'){
   assert.match(await page.locator('#result').textContent(),/آمیخته/);
   assert.match(await page.locator('#result').textContent(),/اثر نفی/);
   await page.locator('#text').fill('فردا باران می‌بارد.');
   await page.locator('#run').click();
   assert.match(await page.locator('#result').textContent(),/پیدا نشد/);
   await shot('sentiment-no-evidence');
  }
  if(name==='generic'){
   assert.match(await page.locator('#result').textContent(),/تطبیق دقیق/);
   assert.doesNotMatch(await page.locator('#result').textContent(),/[%٪]/u);
   await page.locator('#text').fill('متف');
   await page.locator('#run').click();
   assert.match(await page.locator('#result').textContent(),/پیشوند/);
   await shot('generic-prefix');
   await page.locator('#text').fill('MetformiNn');
   await page.locator('#run').click();
   assert.match(await page.locator('#result').textContent(),/شباهت املایی/);
   await shot('generic-spelling');
   await page.locator('#text').fill('چراغ');
   await page.locator('#run').click();
   assert.match(await page.locator('#result').textContent(),/پیدا نشد/);
   await shot('generic-empty');
  }
  if(name==='corpus'){
   assert(await page.locator('#result mark').count());
   await page.locator('#file').setInputFiles({name:'fixture.jsonl',mimeType:'application/json',buffer:Buffer.from('{"text":"باد نرم وزید."}\n')});
   await page.waitForFunction(()=>document.querySelector('#text').value==='باد نرم وزید.');
   await shot('corpus-import');
   await page.locator('#file').setInputFiles({name:'invalid.jsonl',mimeType:'application/json',buffer:Buffer.from('{')});
   await page.waitForFunction(()=>document.querySelector('#feedback').classList.contains('error'));
   assert.equal(await page.locator('#text').inputValue(),'باد نرم وزید.');
   await shot('corpus-error');
   await page.locator('#file').setInputFiles({name:'control.txt',mimeType:'text/plain',buffer:Buffer.from('پیش\u202eنویس')});
   await page.waitForFunction(()=>document.querySelector('#feedback').textContent.includes('کنترلی'));
   assert.equal(await page.locator('#text').inputValue(),'باد نرم وزید.');
   await page.evaluate(()=>{
    const real=File.prototype.arrayBuffer;
    File.prototype.arrayBuffer=function(){
     return new Promise(resolve=>{window.releaseImport=()=>resolve(real.call(this));});
    };
   });
   for(const action of ['clear','navigate']){
    await page.locator('#file').setInputFiles({name:'delayed.txt',buffer:Buffer.from('متن دیررس'),mimeType:'text/plain'});
    await page.waitForFunction(()=>typeof window.releaseImport==='function');
    if(action==='clear')await page.locator('#clear').click();
    else await page.locator('nav a[href="review.html"]').click();
    await page.evaluate(async()=>{window.releaseImport();delete window.releaseImport;await new Promise(r=>setTimeout(r,40));});
    if(action==='navigate')await page.goBack();
    assert.equal(await page.locator('#text').inputValue(),'');
   }
   await page.reload();
   const large='€'.repeat(19000)+'متن پیکره';
   const start=Date.now();
   await page.locator('#file').setInputFiles({name:'large.txt',buffer:Buffer.from(large),mimeType:'text/plain'});
   await page.waitForFunction(()=>document.querySelector('#feedback').textContent.includes('خوانده شد'));
   elapsed.largeImportMs=Date.now()-start;
   assert(elapsed.largeImportMs<5000);

  }
  if([320,1440].includes(width)){
   const {violations}=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
   assert.deepEqual(violations.map(v=>v.id),[]);
  }
  await page.locator('#clear').click();
  assert.equal(await page.locator('#text').inputValue(),'');
  if(name==='review')await shot('review-cleared');
 }
 await page.goto(root+'index.html#hekasreh');
 await page.waitForURL('**/review.html');
 await page.locator('#text').fill('متن برای آزمون بازنشانی');
 await page.reload();
 assert.equal(await page.locator('#text').inputValue(),'');
 await page.goto(root+'tools.html#medicine');
 await page.waitForURL('**/generic.html');
 await page.locator('a.brand').click();
 await page.waitForURL('**/index.html');
 assert.equal(await page.evaluate(()=>document.activeElement.id),'main');
 for(const route of ['verse.html','sentiment.html','generic.html']){
  await page.locator('#specialized a[href="'+route+'"]').click();
  await page.waitForURL('**/'+route);
  assert.equal(await page.locator('nav a[aria-current]').count(),0);
  await page.locator('a.brand').click();
  await page.waitForURL('**/index.html');
 }
 await page.goto(root+'index.html#specialized');
 assert.equal(await page.locator('#specialized .landing-card').count(),3);
 assert(!errors.length,errors.join('\n'));
 assert(requests.every(([method,url,data])=>method==='GET'&&url.startsWith(root)&&data===null));
 assert(await page.evaluate(async()=>localStorage.length===0&&sessionStorage.length===0&&
  (await indexedDB.databases()).length===0&&(await caches.keys()).length===0));
 assert.deepEqual(await ctx.cookies(),[]);
 assert(!await page.evaluate(()=>window.history.state));
 if(width===768){
  await page.setViewportSize({width:640,height:900});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }

 evidence.push({engine,width,pages:9,requests:requests.length,privacy:'PASS',functional:'PASS',elapsed,axe:[320,1440].includes(width)?7:0});
 await ctx.close();
 }
}finally{await writeFile(base+'/preview-'+engine+'.json',JSON.stringify(evidence,null,2));await browser.close();}
