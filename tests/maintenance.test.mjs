import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {assets,stage} from '../scripts/pages-manifest.mjs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('the Pages and preview manifest stages every allowlisted byte and transitively validates references',async()=>{
 const base=mkdtempSync(join(tmpdir(),'textnama-pages-'));
 await stage(base);
 for(const name of assets)assert.deepEqual(readFileSync(join(base,name)),readFileSync(new URL('../'+name,import.meta.url)));
 const flow=read('.github/workflows/pages.yml');
 assert.match(flow,/scripts\/pages-manifest\.mjs/);
 assert.match(flow,/artifact_name: pages-\$\{\{ github\.run_id \}\}-\$\{\{ github\.run_attempt \}\}/);
 assert.doesNotMatch(flow,/pull_request/);
});
test('public landing, README and maintainer guidance stay product-oriented',()=>{
 assert.doesNotMatch(read('index.html'),/دانشگاه|دانشجویی|درس پردازش زبان/);
 assert.doesNotMatch(read('README.md'),/university|coursework|class assignments/i);
 assert.match(read('README.md'),/MAINTENANCE\.md/);
 assert.match(read('MAINTENANCE.md'),/npm run check/);
 assert.match(read('MAINTENANCE.md'),/npm test/);
});
