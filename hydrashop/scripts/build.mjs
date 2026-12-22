import {readFileSync,writeFileSync,mkdirSync,rmSync,cpSync} from 'node:fs';
const files={'/index.html':'text/html; charset=utf-8','/style.css':'text/css; charset=utf-8','/app.mjs':'text/javascript; charset=utf-8','/store.mjs':'text/javascript; charset=utf-8','/hero.webp':'image/webp','/products.webp':'image/webp'};
const assets=Object.fromEntries(Object.entries(files).map(([path,type])=>[path,{type,data:readFileSync('public'+path).toString('base64')}]));
rmSync('dist',{recursive:true,force:true});mkdirSync('dist/server',{recursive:true});mkdirSync('dist/.openai',{recursive:true});
const logic=readFileSync('public/store.mjs','utf8').replace(/^export /gm,'');
const worker=readFileSync('worker/index.js','utf8').replace(/^import.*\n/gm,'');
writeFileSync('dist/server/index.js',logic+'\nconst assets='+JSON.stringify(assets)+';\n'+worker);
cpSync('.openai/hosting.json','dist/.openai/hosting.json');
