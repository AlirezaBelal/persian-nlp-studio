import {analyzeText,compareTexts,exportableMetrics,normalizePersian,tokenize,assertSafeText} from './engine.mjs';
import {corpusExplorer,heKasrehReview,poetryStructure,evidenceFor,spellingMatches} from './features.mjs';
import {importCorpus,MAX_IMPORT_BYTES} from './corpus-import.mjs';

import {views as pages} from './views.mjs';
import {legacyRoutes} from './legacy-redirect.mjs';

const samples={
 sentiment:{text:'روایت روان بود، اما پایان ضعیف بود. موسیقی آزاردهنده نبود.'},
 generic:{text:'متفورمین'},
 analyze:{text:'باران آرام می‌بارد. بوی خاک در حیاط می‌پیچد. باران روی برگ‌ها می‌نشیند.'},
 compare:{text:'کتاب روی میز کنار پنجره است.',right:'دفتر روی میز کنار چراغ است.'},
 corpus:{text:'باد در را تکان داد. باد میان شاخه‌ها پیچید. پنجره بسته بود.',query:'باد'},
 review:{text:'پنجره ی کوچک رو به باغ باز شد. سایه‌ی برگ‌ها روی دیوار افتاد.'},
 verse:{text:'روی شیشه جا مانده یک غبار\nراه می‌افتد از دل باغ، بهار\nچراغ کنار پنجره خاموش است'}
};
const views=new Map();
const imports=new WeakMap();
function cancelImport(view){imports.delete(view);}
const fa=new Intl.NumberFormat('fa-IR');
const main=()=>document.querySelector('main');
const get=id=>main().querySelector('#'+id);
const val=id=>get(id)?.value??'';
function node(tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;}
function stats(rows){
 const list=node('dl');
 for(const [label,value] of rows){
  const pair=node('div');
  pair.append(node('dt',label),node('dd',typeof value==='number'?fa.format(value):value));
  list.append(pair);
 }
 return list;
}
function list(title,items){
 const block=node('section');
 block.append(node('h3',title));
 if(!items.length){block.append(node('p','موردی پیدا نشد.'));return block;}
 const ul=node('ul');
 for(const value of items)ul.append(node('li',value));
 block.append(ul);
 return block;
}
function notify(text,error=false){
 get('feedback').textContent=text;
 get('feedback').classList.toggle('error',error);
}
function download(metrics){
 const a=node('a');
 const url=URL.createObjectURL(new Blob([JSON.stringify(exportableMetrics(metrics),null,2)],{type:'application/json'}));
 a.href=url;
 a.download='persian-nlp-analysis.json';
 a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function items(title,records,render){
 const block=node('section');
 block.append(node('h3',title));
 if(!records.length){block.append(node('p','موردی پیدا نشد.'));return block;}
 for(const record of records){
  const item=node('article');
  item.className='result-item';
  item.append(...render(record));
  block.append(item);
 }
 return block;
}
function highlight(context,query){
 const paragraph=node('p');
 paragraph.dir='auto';
 const needle=normalizePersian(query).trim();
 if(!needle){paragraph.textContent=context;return paragraph;}
 const matched=new RegExp(needle.replace(/[.*+?^\${}()|[\]\\]/g,'\\$&'),'giu');
 let offset=0;
 for(const match of context.matchAll(matched)){
  paragraph.append(context.slice(offset,match.index),node('mark',match[0]));
  offset=match.index+match[0].length;
 }
 paragraph.append(context.slice(offset));
 return paragraph;
}
function calculate(){
 const text=val('text');
 const result=get('result');
 try{
  assertSafeText(text);assertSafeText(val('right'));assertSafeText(val('query'));
 if(!text.trim()||(main().dataset.page==='compare'&&(!tokenize(text).length||!tokenize(val('right')).length))){
  result.replaceChildren(node('p','برای محاسبه، ورودی لازم را کامل کنید.'));
  return;
 }
  const page=main().dataset.page;
  if(page==='analyze'){
   const data=analyzeText(text);
   if(!data.words){result.replaceChildren(node('p','واژهٔ قابل تحلیل پیدا نشد.'));return;}
   const normalized=node('details');
   normalized.append(node('summary','نمایش متن نرمال‌شده'),node('pre',normalizePersian(text)));
   const copy=node('button','کپی متن نرمال‌شده');
   copy.addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(normalizePersian(text));notify('متن کپی شد.');}
    catch{notify('متن را انتخاب و دستی کپی کنید.',true);}
   });
   normalized.append(copy);
   const button=node('button','دریافت شمارنده‌ها (JSON)');
   button.addEventListener('click',()=>download(data));
   result.replaceChildren(stats([['واژه‌ها',data.words],['واژهٔ یکتا',data.uniqueWords],['نقطه‌کد متن نرمال‌شده',data.characters],['نقطه‌کد بدون فضای سفید',data.charactersWithoutSpaces],['سطر غیرخالی',data.lines],['جملهٔ تقریبی',data.sentences],['بند',data.paragraphs]]),list('واژه‌های پرتکرار',data.topWords.map(x=>x.word+' · '+fa.format(x.count))),button,normalized);
  }else if(page==='compare'){
   const data=compareTexts(text,val('right'));
   const headline=node('p',fa.format(data.overlapPercent)+'٪');
   headline.className='result-number';
   result.replaceChildren(headline,stats([['واژهٔ یکتای متن نخست',data.leftUnique],['واژهٔ یکتای متن دوم',data.rightUnique],['واژهٔ مشترک',data.sharedCount]]),list('واژه‌های مشترک',data.sharedWords));
  }else if(page==='corpus'){
   const query=val('query');
   const data=corpusExplorer(text,query);
   result.replaceChildren(stats([['واژه‌ها',data.totalWords],['رخداد زیررشته',query.trim()?fa.format(data.occurrences):'عبارت وارد نشده']]),items('بافت رخدادها',data.contexts,value=>[highlight(value,query)]),list('زوج واژهٔ پی‌درپی در همان جمله',data.bigrams.map(x=>x.phrase+' · '+fa.format(x.occurrences))));
  }else if(page==='review'){
   const data=heKasrehReview(text);
   result.replaceChildren(stats([['نامزد مرور',data.totalCandidates]]),items('پیشنهادها',data.candidates,x=>[node('h3','مشاهده‌شده · '+x.observed),node('p','صورت پیشنهادی · '+x.alternative),node('p','دلیل · '+x.variant+' پس از «ه»')]));
  }else if(page==='sentiment'){
   const evidence=evidenceFor(text,val('aspect')||'all');
   const positive=evidence.filter(item=>item.sign>0).length;
   const negative=evidence.length-positive;
   const label=positive&&negative?'شاهدهای آمیخته':positive?'شاهد مثبت':negative?'شاهد منفی':'شاهد واژگانی پیدا نشد';
   result.replaceChildren(node('h3',label),stats([['مثبت',positive],['منفی',negative]]),items('شاهدهای قابل مرور',evidence.slice(0,30),item=>[
    node('h3',item.word+' · '+(item.sign>0?'مثبت':'منفی')),
    node('p',item.sentence),
    node('p',item.negation?'اثر نفی در همان جمله · '+item.negation:item.word!==item.stem?'صورت بررسی‌شده · '+item.stem:'بدون نفی نزدیک')
   ]));
  }else if(page==='generic'){
   const hits=spellingMatches(text);
   result.replaceChildren(items('صورت‌های مستند',hits,hit=>{
    const term=node('span',hit.entry.en);term.dir='ltr';term.lang='en';
    const heading=node('h3',hit.entry.fa+' · ');heading.append(term);
    const source=node('a','منبع نام انگلیسی');source.href=hit.entry.source;
    const faSource=node('a','شاهد نگارش فارسی');faSource.href=hit.entry.persianSource;
    const links=node('p');links.append(source,' · ',faSource);
    return [heading,node('p',hit.type),links];
   }));
  }else if(page==='verse'){
   const data=poetryStructure(text);
   result.replaceChildren(stats([['سطر غیرخالی',data.lines],['واژه‌ها',data.words]]),list('پایان نوشتاری تکرارشونده',data.repeatedEndings.map(x=>x.ending+' · '+fa.format(x.count))));
  }
 }catch(error){notify(error.message,true);}
}
function start(view){
 const page=view.dataset.page;
 if(!samples[page])return;
 get('run').addEventListener('click',()=>{notify('');calculate();});
 get('sample').addEventListener('click',()=>{
  cancelImport(view);
  for(const [id,value] of Object.entries(samples[page]))get(id).value=value;
  notify(page==='generic'?'نمونهٔ مستند برای جست‌وجوی املایی بارگذاری شد.':'نمونهٔ ساختگی بارگذاری شد.');
  calculate();
 });
 get('clear').addEventListener('click',()=>{
  cancelImport(view);
  if(get('aspect'))get('aspect').value='all';
  for(const id of ['text','right','query','file'])if(get(id))get(id).value='';
  notify('داده‌های این ابزار پاک شدند.');
  calculate();
  get('text').focus();
 });
 get('file')?.addEventListener('change',async event=>{
  const field=event.currentTarget;
  const request={};
  imports.set(view,request);
  const file=field.files[0];
  if(!file)return;
  const input=get('text');
  const message=get('feedback');
  try{
   if(file.size>MAX_IMPORT_BYTES)throw new Error('فایل باید حداکثر ۸۰٬۰۰۰ بایت باشد.');
   const suffix=file.name.split('.').pop().toLowerCase();
   if(!['txt','jsonl'].includes(suffix))throw new Error('فایل TXT یا JSONL انتخاب کنید.');
   const value=importCorpus(new Uint8Array(await file.arrayBuffer()),suffix==='jsonl'?'jsonl':'text');
   if(imports.get(view)!==request)return;
   input.value=value;
   message.textContent='فایل در همین برگه خوانده شد.';
   message.classList.remove('error');
   if(main()===view)calculate();
  }catch(error){if(imports.get(view)===request){message.textContent=error.message;message.classList.add('error');}}
  finally{if(imports.get(view)===request){cancelImport(view);field.value='';}}
 });
}
const keyFor=url=>url.pathname.split('/').pop()||'index.html';
const canonicalLink=document.querySelector('link[rel="canonical"]');
const canonicalBase=canonicalLink?new URL('.',canonicalLink.href):null;
window.addEventListener('pagehide',()=>{for(const {view} of views.values())cancelImport(view);});
const initial=new URL(location.href);
const legacy=keyFor(initial)==='index.html'&&legacyRoutes[initial.hash.slice(1)];
views.set(keyFor(initial),{view:main(),title:document.title});
start(main());
function navigate(url,mode){
 const key=keyFor(url);
 const outgoing=main();
 if(key!==keyFor(new URL(location.href))&&outgoing.querySelector('#file'))outgoing.querySelector('#file').value='';
 let destination=views.get(key);
 if(!destination){
  const page=pages[key];
  const template=node('template');
  template.innerHTML=page.html;
  destination={view:template.content.firstElementChild,title:page.title};
  cancelImport(main());
  main().replaceWith(destination.view);
  views.set(key,destination);
  start(destination.view);
 }else if(main()!==destination.view){
  cancelImport(main());
  main().replaceWith(destination.view);
 }
 if(mode==='push')history.pushState(null,'',key+url.hash);
 if(mode==='replace')history.replaceState(null,'',key+url.hash);
 document.title=destination.title;
 if(canonicalBase)canonicalLink.href=new URL(key==='index.html'?'':key,canonicalBase).href;
 document.querySelectorAll('nav a').forEach(a=>{
  const href=new URL(a.href);
  if(!href.hash&&keyFor(href)===key)a.setAttribute('aria-current','page');
  else a.removeAttribute('aria-current');
 });
 window.scrollTo(0,0);
 const target=url.hash==='#specialized'?document.getElementById('specialized'):null;
 if(target){target.focus();target.scrollIntoView();}
 else destination.view.focus();
}
if(legacy)navigate(new URL(legacy,initial),'replace');
document.addEventListener('click',event=>{
 const a=event.target.closest('a[href]');
 if(!a||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
 const url=new URL(a.href);
 if(url.origin!==location.origin||url.pathname.slice(0,url.pathname.lastIndexOf('/')+1)!==location.pathname.slice(0,location.pathname.lastIndexOf('/')+1)||!Object.hasOwn(pages,keyFor(url))||(url.hash&&url.hash!=='#specialized'))return;
 event.preventDefault();
 navigate(url,'push');
});
window.addEventListener('popstate',()=>navigate(new URL(location.href)));
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
