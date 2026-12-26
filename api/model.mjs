// Public snapshot only. This module never reads browser records.
export function plainText(value) {
  const entities = {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
  return String(value || '').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'')
    .replace(/<\/(?:p|div|li|tr|h[1-6])\s*>|<br\s*\/?>/gi,'\n').replace(/<[^>]*>/g,'')
    .replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(whole,key)=>{
      if(key[0]!=='#')return entities[key.toLowerCase()];
      const n=key[1].toLowerCase()==='x'?parseInt(key.slice(2),16):Number(key.slice(1));
      return n>0&&n<=0x10ffff&&!(n>=0xd800&&n<=0xdfff)?String.fromCodePoint(n):'�';
    }).trim();
}
export const normalize = value => String(value).normalize('NFKC').toLowerCase().replace(/\s+/g,'');
export class ApiError extends Error {
  constructor(status, message) { super(message); this.status=status; }
}
export function createApi(snapshot, spec) {
  const indexed=snapshot.items.map(item=>({item,body:normalize(item.text),heading:normalize(item.index+' '+item.heading),title:normalize(item.documentTitle)}));
  const kinds=new Set(snapshot.documents.map(d=>d.kind)), providers=new Set(snapshot.documents.map(d=>d.provider).filter(Boolean));
  function pagination(p) {
    const number=(name,fallback,max)=>{const raw=p.get(name);if(raw===null)return fallback;if(!/^\d+$/.test(raw)||Number(raw)>max)throw new ApiError(400,`Invalid ${name}`);return Number(raw);};
    const limit=number('limit',10,50);if(!limit)throw new ApiError(400,'limit must be 1–50');
    return {limit,offset:number('offset',0,1000000)};
  }
  function filters(p) {
    for(const key of ['kind','provider','documentId','topic'])if(p.has(key)) {
      const valid=key==='kind'?kinds:key==='provider'?providers:key==='documentId'?new Set(snapshot.documents.map(d=>d.id)):new Set(snapshot.topics.map(t=>t.id));
      if(!valid.has(p.get(key)))throw new ApiError(400,`Unknown ${key}`);
    }
    return item=>(!p.has('kind')||item.kind===p.get('kind'))&&(!p.has('provider')||item.provider===p.get('provider'))&&(!p.has('documentId')||item.documentId===p.get('documentId'))&&(!p.has('topic')||item.topics.includes(p.get('topic')));
  }
  return function handle(url,method='GET') {
    if(method!=='GET'&&method!=='HEAD')throw new ApiError(405,'Use GET');
    const p=url.searchParams,path=url.pathname;
    const permitted=path==='/api/v1/search'?['q','kind','provider','documentId','topic','limit','offset']:path==='/api/v1/documents'?['limit','offset','kind','provider']:[];
    for(const key of p.keys())if(!permitted.includes(key)||p.getAll(key).length>1)throw new ApiError(400,`Unsupported or repeated parameter: ${key}`);
    if(path==='/health')return {status:'ok',snapshotVersion:snapshot.version};
    if(path==='/api/openapi.json')return spec;
    if(path==='/api/v1/meta')return {version:snapshot.version,scope:snapshot.scope,documents:snapshot.documents.length,items:snapshot.items.length,kinds:[...kinds],providers:[...providers],topics:snapshot.topics,limitations:snapshot.limitations};
    if(path==='/api/v1/search') {
      const q=(p.get('q')||'').trim();
      if(!q||q.length>200)throw new ApiError(400,'q must contain 1–200 characters');
      const words=q.split(/\s+/).map(normalize),filter=filters(p),{limit,offset}=pagination(p);
      const hits=indexed.filter(r=>filter(r.item)&&words.every(w=>(r.body+r.heading+r.title).includes(w)))
        .map(r=>({item:r.item,score:words.reduce((s,w)=>s+(r.heading.includes(w)?8:0)+(r.title.includes(w)?4:0)+(r.body.includes(w)?2:0),0)}))
        .sort((a,b)=>b.score-a.score||a.item.id.localeCompare(b.item.id));
      return {snapshotVersion:snapshot.version,query:q,total:hits.length,limit,offset,nextOffset:offset+limit<hits.length?offset+limit:null,results:hits.slice(offset,offset+limit).map(({item,score})=>{
        const at=Math.max(0,item.text.toLowerCase().indexOf(words[0])-60);
        return {...item,text:undefined,excerpt:item.text.slice(at,at+450),score};
      })};
    }
    if(path==='/api/v1/documents') {
      const filter=filters(p),{limit,offset}=pagination(p),all=snapshot.documents.filter(filter);
      return {snapshotVersion:snapshot.version,total:all.length,limit,offset,nextOffset:offset+limit<all.length?offset+limit:null,results:all.slice(offset,offset+limit)};
    }
    const match=path.match(/^\/api\/v1\/documents\/([^/]+)(?:\/items\/([^/]+))?$/);
    if(match) {
      let docId,itemId;try{docId=decodeURIComponent(match[1]);itemId=match[2]&&decodeURIComponent(match[2]);}catch{throw new ApiError(400,'Invalid path encoding');}
      const doc=snapshot.documents.find(d=>d.id===docId);if(!doc)throw new ApiError(404,'Document not found');
      if(!itemId)return {snapshotVersion:snapshot.version,...doc,items:snapshot.items.filter(i=>i.documentId===docId).map(i=>({id:i.itemId,index:i.index,url:i.url,apiPath:i.apiPath}))};
      const item=snapshot.items.find(i=>i.documentId===docId&&i.itemId===itemId);if(!item)throw new ApiError(404,'Item not found');
      return {snapshotVersion:snapshot.version,...item};
    }
    throw new ApiError(404,'Endpoint not found');
  };
}
