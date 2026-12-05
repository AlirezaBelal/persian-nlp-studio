import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizePersian,analyzeText,compareTexts,tokenize} from '../src/engine.mjs';
import {corpusExplorer,heKasrehReview,evidenceFor} from '../src/features.mjs';
import {importCorpus} from '../src/corpus-import.mjs';
const bytes=value=>new TextEncoder().encode(value);
test('F06 NBSP is a normal space',()=>assert.equal(normalizePersian('یک\u00a0دو'),'یک دو'));
test('F07 embedded BOM is removed',()=>assert.equal(normalizePersian('یک\ufeffدو'),'یکدو'));
test('F08 direction override is rejected and ZWNJ preserved',()=>{
 assert.throws(()=>normalizePersian('الف\u202eب'),TypeError);
 assert.equal(normalizePersian('می‌روم'),'می‌روم');
});
test('F09 direct NUL is rejected',()=>assert.throws(()=>analyzeText('سلام\0دنیا'),TypeError));
test('F11 clearly distinguishes UTF-16, code points and graphemes',()=>{
 const emoji='👩‍💻';
 assert.deepEqual([emoji.length,analyzeText(emoji).characters,[...new Intl.Segmenter('fa',{granularity:'grapheme'}).segment(emoji)].length],[5,3,1]);
});
test('F17 decimal point does not split a sentence',()=>{
 for(const text of ['نسخه ۱.۲ آماده است.','نسخه ١.٢ آماده است.','نسخه 1.2 آماده است.'])assert.equal(analyzeText(text).sentences,1);
});
test('F18 whitespace produces zero metrics',()=>{
 const {topWords,...counts}=analyzeText(' \n ');
 assert.deepEqual(topWords,[]);
 assert(Object.values(counts).every(value=>value===0));
});
test('F21 empty and punctuation-only sets remain unavailable',()=>{
 assert.equal(compareTexts('','').overlapPercent,null);
 assert.equal(compareTexts('!!!','باغ').overlapPercent,null);
 assert.equal(compareTexts('باغ','رود').overlapPercent,0);
});
test('F22 word boundaries of spaced and ZWNJ spellings stay explicit',()=>{
 assert.deepEqual(tokenize('می‌توان می توان'),['می‌توان','می','توان']);
 assert.equal(compareTexts('می‌توان','می توان').sharedCount,0);
});
test('F24 corpus bigrams do not cross sentences or lines',()=>assert.deepEqual(corpusExplorer('الف. ب\nج','ب').bigrams,[]));
test('F26 unsupported orthography is left for manual reading',()=>assert.equal(heKasrehReview('خانهی زیبا').totalCandidates,0));
test('F31 negation cannot cross sentences',()=>{
 const hit=evidenceFor('خوب بود. نه، نمی‌دانم.')[0];
 assert.equal(hit.sign,1);assert.equal(hit.negation,undefined);
 assert.equal(evidenceFor('داستان خوب نیست')[0].sign,-1);
});
test('F33 suffix normalization preserves the observed form',()=>{
 assert.deepEqual(evidenceFor('بازیگری عالی‌ست').map(x=>[x.word,x.stem,x.sign]),[['عالی‌ست','عالی',1]]);
 assert.equal(evidenceFor('خوبی سر واژه بود').length,0);
});
test('F43 TXT and JSONL reject direction override',()=>{
 assert.throws(()=>importCorpus(bytes('الف\u202eب')),TypeError);
 assert.throws(()=>importCorpus(bytes(JSON.stringify({text:'الف\u202eب'})),'jsonl'),TypeError);
});
