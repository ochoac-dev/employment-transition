import {readFile,writeFile,mkdir,cp,rm} from 'node:fs/promises';
import {build} from 'esbuild';
const files={'/index.html':['public/index.html','text/html; charset=utf-8'],'/app.js':['public/app.js','text/javascript; charset=utf-8'],'/schema.js':['public/schema.js','text/javascript; charset=utf-8'],'/style.css':['public/style.css','text/css; charset=utf-8'],'/vendor/pdf.mjs':['node_modules/pdfjs-dist/build/pdf.mjs','text/javascript'],'/vendor/pdf.worker.mjs':['node_modules/pdfjs-dist/build/pdf.worker.mjs','text/javascript'],'/vendor/mammoth.js':['node_modules/mammoth/mammoth.browser.min.js','text/javascript']};
const assets={};for(const [route,[path,type]] of Object.entries(files)) assets[route]={content:await readFile(path,'utf8'),type};
await writeFile('server/generated-assets.js','export const assets='+JSON.stringify(assets)+';\nexport const instructions='+JSON.stringify(await readFile('docs/AGENT_RUNBOOK.md','utf8'))+';\n');
await rm('dist',{recursive:true,force:true});await mkdir('dist/server',{recursive:true});
await build({entryPoints:['server/worker.js'],outfile:'dist/server/index.js',bundle:true,format:'esm',platform:'browser',target:'es2022'});
await cp('.openai','dist/.openai',{recursive:true});await cp('drizzle','dist/drizzle',{recursive:true});
console.log('Built private Worker, embedded assets and migrations.');
