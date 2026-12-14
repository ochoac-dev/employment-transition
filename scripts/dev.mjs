import http from 'node:http';
import {Readable} from 'node:stream';
import {database} from '../tests/helpers.mjs';
import worker from '../dist/server/index.js';
const env={DB:database(),DEV_AUTH:true};
const port=Number(process.env.PORT||8001);
http.createServer(async(req,res)=>{
  try {
    const origin='http://127.0.0.1:'+port;
    const request=new Request(origin+req.url,{method:req.method,headers:req.headers,...(['GET','HEAD'].includes(req.method)?{}:{body:Readable.toWeb(req),duplex:'half'})});
    const response=await worker.fetch(request,env);res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
  }catch{res.writeHead(500);res.end('Preview error');}
}).listen(port,'127.0.0.1',()=>console.log('Local private-workspace simulation: http://127.0.0.1:'+port+' (temporary in-memory data; no hosted authentication)'));
