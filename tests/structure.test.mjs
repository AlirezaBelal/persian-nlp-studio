import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {assets,pages} from '../scripts/pages-manifest.mjs';
import {exportableMetrics,analyzeText} from '../src/engine.mjs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('all nine independent production documents have RTL, static resources and restrictive CSP',()=>{
 assert.equal(pages.length-1,9);
 for(const name of pages){
  const html=read(name+'.html');
  assert.match(html,/<html lang="fa" dir="rtl">/);
  assert.match(html,/connect-src 'none'/);
  assert.match(html,/script-src 'self'/);
  assert.doesNotMatch(html,/https?:\/\/[^"'<>]+(?:\.js|\.css)/);
 }
 assert.match(read('corpus.html'),/id="file"/);
 assert.match(read('compare.html'),/id="right"/);
 assert.match(read('sentiment.html'),/id="aspect"/);
 assert.match(read('generic.html'),/safety/);
});
test('runtime has no persistence or outbound transport and the JSON schema is fixed',()=>{
 for(const name of assets.filter(x=>x.startsWith('src/')))
  assert.doesNotMatch(read(name),/\bfetch\s*\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage/);
 const exported=exportableMetrics(analyzeText('متن آزمون'));
 assert.equal(Object.keys(exported).length,8);
 assert.equal(exported.format,'persian-nlp-studio-metrics-v1');
 assert(!JSON.stringify(exported).includes('آزمون'));
 assert.equal(JSON.parse(read('package.json')).private,true);
});

test('in-memory navigation templates match every direct HTML route',async()=>{
 const {views}=await import('../src/views.mjs');
 for(const name of pages.filter(page=>page!=='tools')){
  const html=read(name+'.html');
  assert.equal(views[name+'.html'].html,html.match(/<main\b.*?<\/main>/s)[0]);
  assert.equal(views[name+'.html'].title,html.match(/<title>(.*?)<\/title>/)[1]);
 }
});
