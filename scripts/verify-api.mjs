import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createApi,plainText} from '../api/model.mjs';
import {buildSnapshot} from './build-api.mjs';
import {makeServer} from '../api/server.mjs';
const snapshot=JSON.parse(readFileSync(new URL('../api/v1/corpus.json',import.meta.url)));
const spec=JSON.parse(readFileSync(new URL('../api/openapi.json',import.meta.url)));
assert.deepEqual(snapshot,await buildSnapshot(),'Published snapshot must be regenerated after data changes');
const api=createApi(snapshot,spec),get=path=>api(new URL(path,'http://localhost'));
assert.equal(snapshot.documents.length,150);assert.equal(snapshot.items.length,11401);
assert.equal(plainText('<p>A&amp;B</p><br>&#x65e5;&#26412;&lt;script&gt;'),'A&B\n\n日本<script>');
const hits=get('/api/v1/search?'+new URLSearchParams({q:'分別管理 信託',provider:'SBI VCトレード',limit:'2'}));
assert(hits.total>0);assert(hits.results.length<=2);assert(hits.results.every(i=>i.provider==='SBI VCトレード'));
const found=hits.results[0],full=get(found.apiPath);
assert(full.text.includes('分別管理')&&full.text.includes('信託'));assert(full.sourceUrl.startsWith('https://www.sbivc.co.jp/'));assert.equal(full.fetchedAt,'2026-11-21');
assert(full.sourcePages.length>0);assert(full.archiveUrl.startsWith('https://yamatoya.github.io/docs/'));assert.equal(hits.results[0].text,undefined);
assert.deepEqual(get('/api/v1/search?q='+encodeURIComponent('ＦＩＮＭＡＣ')).results,get('/api/v1/search?q=finmac').results);
const first=get('/api/v1/search?q=暗号資産&limit=1'),second=get('/api/v1/search?q=暗号資産&limit=1&offset=1');assert.notEqual(first.results[0].id,second.results[0].id);assert.equal(first.nextOffset,1);
assert.equal(get('/api/v1/search?q=存在しない文章abcdef0123456789').total,0);
assert(get('/api/v1/documents?provider='+encodeURIComponent('メルコイン')).results.every(d=>d.provider==='メルコイン'));
assert(get('/api/v1/documents/mercoin_tos').items.some(i=>i.id==='mc-tos-1-1'));
for(const path of ['/api/v1/search','/api/v1/search?q=a&limit=0','/api/v1/search?q=a&offset=-1','/api/v1/search?q=a&limit=51','/api/v1/search?q=a&q=b','/api/v1/search?q=a&asof=2020-01-01','/api/v1/search?q=a&provider=invalid','/api/v1/search?q=a&topic=invalid','/api/v1/search?q=a&documentId=invalid'])assert.throws(()=>get(path),e=>e.status===400,path);
for(const path of ['/api/v1/documents/unknown','/api/v1/documents/mercoin_tos/items/unknown','/api/v1/unknown'])assert.throws(()=>get(path),e=>e.status===404);
assert.throws(()=>api(new URL('http://localhost/api/v1/search?q=a'),'POST'),e=>e.status===405);
assert(snapshot.items.every(i=>!Object.keys(i).some(k=>['owner','note','impact','checklist','researchMappings'].includes(k))));
assert.equal(spec.openapi,'3.0.3');assert.equal(Object.keys(spec.paths).length,5);
if(process.env.API_HTTP_TEST==='1') {
 const server=makeServer();await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 try {
  const base=`http://127.0.0.1:${server.address().port}`;
  const response=await fetch(base+'/api/v1/search?'+new URLSearchParams({q:'分別管理',provider:'SBI VCトレード'}));assert.equal(response.status,200);assert.equal(response.headers.get('access-control-allow-origin'),'*');assert((await response.json()).total>0);
  assert.equal((await fetch(base+'/api/v1/meta',{method:'HEAD'})).status,200);
  assert.equal((await fetch(base+'/api/v1/meta',{method:'OPTIONS'})).status,204);
  assert.equal((await fetch(base+'/api/v1/meta',{method:'POST'})).status,405);
  assert.equal((await fetch(base+'/api/v1/search')).status,400);
  assert.equal((await fetch(base+'/api/v1/documents/unknown')).status,404);
  assert.equal((await (await fetch(base+'/api/openapi.json')).json()).info.version,'1.0.0');
 } finally {await new Promise(resolve=>server.close(resolve));}
}
console.log('API verification passed'+(process.env.API_HTTP_TEST==='1'?' including HTTP requests':''));
