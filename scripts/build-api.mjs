import {writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {readDeployedDocuments} from './read-deployed-documents.mjs';
import {buildCatalog,TOPICS} from '../features/research-model.mjs';
import {plainText} from '../api/model.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
export async function buildSnapshot() {
 const published=await readDeployedDocuments(root),catalog=buildCatalog(published,plainText),origin='https://yamatoya.github.io';
 const items=catalog.rows.map(row=>({id:`${row.docId}/${row.item.id}`,documentId:row.docId,itemId:row.item.id,documentTitle:plainText(row.doc.displayName),index:plainText(row.item.index),heading:plainText(row.trail),text:row.text,kind:row.kind,provider:row.provider||null,topics:Object.keys(row.topics),url:`${origin}/document/${encodeURIComponent(row.docId)}/${encodeURIComponent(row.item.id)}`,apiPath:`/api/v1/documents/${encodeURIComponent(row.docId)}/items/${encodeURIComponent(row.item.id)}`,sourceUrl:row.doc.url||null,archiveUrl:row.doc.source?.localUrl?new URL(row.doc.source.localUrl,origin).href:null,sourcePages:row.item.sourcePages||null,fetchedAt:row.doc.company?.fetchedAt||row.doc.source?.fetchedAt||null,enforcementDate:row.doc.law?.enforcementDate||null}));
 const documents=Object.entries(published).filter(([,d])=>d?.displayName&&!Array.isArray(d)&&(d.tweets||d.questions)).map(([id,d])=>{const rows=items.filter(i=>i.documentId===id);return {id,documentId:id,title:plainText(d.displayName),description:plainText(d.description),kind:rows[0]?.kind||(d.company?'company':d.law?'law':d.jvcea?'jvcea':d.compareGroup?'guideline':'reference'),provider:d.company?.name||null,sourceUrl:d.url||null,fetchedAt:d.company?.fetchedAt||d.source?.fetchedAt||null,itemCount:rows.length,url:`${origin}/document/${encodeURIComponent(id)}`};});
 return {version:createHash('sha256').update(JSON.stringify({documents,items})).digest('hex').slice(0,16),scope:'published-corpus-snapshot',limitations:['収録済みの本文スナップショットです。最新の法令・規約であることは保証しません。','過去時点の全文検索、意味検索、法的判断には対応しません。複数語は空白区切りAND検索です。','分類は機械的な候補です。適用範囲・適合性を示しません。取得日不明はnullです。'],topics:TOPICS.map(({id,name})=>({id,name})),documents,items};
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
const snapshot=await buildSnapshot();
writeFileSync(resolve(root,'api/v1/corpus.json'),JSON.stringify(snapshot)+'\n');
console.log(`API snapshot: ${snapshot.documents.length} documents, ${snapshot.items.length} items`);
}
