import {readFile,mkdir,copyFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
export const pages=['index','analyze','compare','corpus','review','verse','sentiment','generic','about','tools'];
export const assets=[
  ...pages.map(name=>name+'.html'),
  'styles.css','favicon.svg','assets/fonts/Vazirmatn-Variable.woff2',
  'assets/fonts/OFL-Vazirmatn.txt','assets/brand/textnema.svg','assets/icons.svg',
  'src/app.mjs','src/engine.mjs','src/features.mjs','src/views.mjs',
  'src/corpus-import.mjs','src/legacy-redirect.mjs',
];
export async function stage(dir){
  for(const name of assets){
    const path=resolve(dir,name);
    await mkdir(dirname(path),{recursive:true});
    await copyFile(new URL('../'+name,import.meta.url),path);
  }
  for(const name of pages){
    const html=await readFile(resolve(dir,name+'.html'),'utf8');
    if(!html.includes("connect-src 'none'"))throw Error(name+' has no network-denying CSP');
    for(const [,target] of html.matchAll(/(?:src|href)="([^":#]+)(?:#[^"]*)?"/g)){
      if(!assets.includes(target))throw Error(name+' links to an unstaged asset: '+target);
    }
  }
  for(const filename of assets.filter(name=>name.endsWith('.mjs'))){
    const source=await readFile(resolve(dir,filename),'utf8');
    for(const [,target] of source.matchAll(/from ['"]\.\/([^'"]+)['"]/g)){
      if(!assets.includes(dirname(filename)+'/'+target))throw Error('Missing import: '+target);
    }
  }
}
if(process.argv[2]&&import.meta.url===pathToFileURL(process.argv[1]).href)await stage(process.argv[2]);
