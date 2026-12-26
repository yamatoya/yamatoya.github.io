// Integrate archived reference material into the deployed registry.
import {readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const hash=s=>createHash('sha256').update(s).digest('hex').slice(0,12);
const documents=JSON.parse(readFileSync(resolve(root,'docs/mof/fy2026/documents.json'),'utf8'));
let html=readFileSync(resolve(root,'index.html'),'utf8');
const entry=html.match(/src="\/assets\/(index-[^"/]+\.js)"/)[1];
let code=readFileSync(resolve(root,'assets',entry),'utf8');
// Embed JSON in the registry so the existing registry reader and worker share it.
const start='/* MOF_REFERENCE_START */',end='/* MOF_REFERENCE_END */';
if(code.includes(start))code=code.replace(/\/\* MOF_REFERENCE_START \*\/[\s\S]*?\/\* MOF_REFERENCE_END \*\//,'');
if(!code.includes('Rd={'))throw new Error('Document registry missing');
code=code.replace('Rd={',`Rd={${start}...${JSON.stringify(documents)},${end}`);
if(!/mm=`[^`]+`/.test(code))throw new Error('Data version missing');
code=code.replace(/mm=`[^`]+`/,'mm=`__DATA_VERSION__`');
code=code.replace('mm=`__DATA_VERSION__`',`mm=\`${hash(code)}\``);
const next=`index-${hash(code)}.js`;
writeFileSync(resolve(root,'assets',next),code);
writeFileSync(resolve(root,'index.html'),html.replace(`/assets/${entry}`,`/assets/${next}`));
if(entry!==next)unlinkSync(resolve(root,'assets',entry));
console.log(`Integrated MOF reference into ${next}`);
