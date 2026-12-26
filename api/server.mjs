import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createApi,ApiError} from './model.mjs';
const snapshot=JSON.parse(readFileSync(new URL('./v1/corpus.json',import.meta.url)));
const spec=JSON.parse(readFileSync(new URL('./openapi.json',import.meta.url)));
export function makeServer() {
 const handle=createApi(snapshot,spec);
 return createServer((req,res)=>{
   const headers={'Content-Type':'application/json; charset=utf-8','Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, HEAD, OPTIONS','X-Content-Type-Options':'nosniff','Cache-Control':'no-store'};
   if(req.method==='OPTIONS'){res.writeHead(204,headers);res.end();return;}
   try {
     if(req.url.length>4096)throw new ApiError(414,'URL too long');
     const result=handle(new URL(req.url,'http://localhost'),req.method);
     res.writeHead(200,headers);res.end(req.method==='HEAD'?undefined:JSON.stringify(result));
   }catch(error){
     const status=error instanceof ApiError?error.status:500;
     if(status===405)headers.Allow='GET, HEAD, OPTIONS';
     res.writeHead(status,headers);res.end(req.method==='HEAD'?undefined:JSON.stringify({error:{status,message:status===500?'Internal server error':error.message}}));
   }
 });
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url) {
 const port=Number(process.env.PORT||8787),host=process.env.HOST||'127.0.0.1';
 makeServer().listen(port,host,()=>console.log(`Public research API listening on ${host}:${port}`));
}
