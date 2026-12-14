import {Store,Conflict} from './store.js';
import {initial,emptyProfile,emptyShortlist,cleanPlan,cleanProfile,tools,callTool} from './domain.js';
import {assets,instructions} from './generated-assets.js';
const headers={'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'};
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers});
export default {async fetch(request,env) {
  const url=new URL(request.url),path=url.pathname;
  try {
    if(path==='/mcp'||path==='/agent/mcp') {
      // Sites dispatch authenticates MCP callers and enforces the owner-private audience.
      // Do not publish this shared owner-workspace Worker publicly.
      if(request.method!=='POST') return json({error:'POST required'},405);
      if(!request.headers.get('content-type')?.includes('application/json')) return json({error:'JSON required'},415);
      const msg=await body(request),id=msg.id??null;
      let result;
      try {
        if(msg.method==='server/discover') result={supportedVersions:['2026-07-28'],capabilities:{tools:{}}};
        else if(msg.method==='initialize') result={protocolVersion:'2024-11-05',capabilities:{tools:{}},serverInfo:{name:'employment-transition',version:'1.0.0'}};
        else if(msg.method==='notifications/initialized') return new Response(null,{status:202});
        else if(msg.method==='ping') result={};
        else if(msg.method==='tools/list') result={tools};
        else if(msg.method==='tools/call') {
          try { const data=await callTool(new Store(env.DB),msg.params.name,msg.params.arguments??{},instructions); result={content:[{type:'text',text:JSON.stringify(data)}]}; }
          catch(e) {result={content:[{type:'text',text:e.message}],isError:true};}
        } else return json({jsonrpc:'2.0',id,error:{code:-32601,message:'Method not found'}});
        return json({jsonrpc:'2.0',id,result});
      } catch {return json({jsonrpc:'2.0',id,error:{code:-32602,message:'Invalid request'}});}
    }
    if(path.startsWith('/api/')||path==='/shortlist.json') {
      if(!request.headers.get('oai-authenticated-user-id')&&!env.DEV_AUTH) return json({error:'Sign in with ChatGPT to open your workspace.'},401);
      const store=new Store(env.DB);
      if(request.method==='GET') {
        if(path==='/api/plan') return json(await store.read('plan',initial));
        if(path==='/api/profile') return json(await store.read('profile',emptyProfile));
        if(path==='/shortlist.json') return json((await store.read('shortlist',emptyShortlist)).data);
      }
      if(request.method==='PUT'&&['/api/plan','/api/profile'].includes(path)) {
        if(request.headers.get('origin')!==url.origin) return json({error:'Same-origin request required.'},403);
        if(!request.headers.get('content-type')?.includes('application/json')) return json({error:'JSON required'},415);
        const incoming=await body(request),key=path.endsWith('plan')?'plan':'profile';
        const data=key==='plan'?cleanPlan(incoming.data):cleanProfile(incoming.data);
        return json(await store.write(key,data,incoming.expectedRevision));
      }
      return json({error:'Not found'},404);
    }
    const asset=assets[path==='/'?'/index.html':path];
    if(!asset||!['GET','HEAD'].includes(request.method)) return new Response('Not found',{status:404});
    return new Response(request.method==='HEAD'?null:asset.content,{headers:{'content-type':asset.type,'cache-control':'no-cache','x-content-type-options':'nosniff','referrer-policy':'same-origin','content-security-policy':"default-src 'self'; script-src 'self'; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'"}});
  } catch(e) { return json({error:e instanceof Conflict?e.message:'Unable to process request. '+(e.message??'')},e instanceof Conflict?409:400); }
}};
async function body(request) {
  const reader=request.body?.getReader(); let size=0,chunks=[];
  if(!reader) throw new Error('Request body required.');
  while(true) { const {done,value}=await reader.read(); if(done) break; size+=value.length; if(size>1100000) {await reader.cancel();throw new Error('Request too large.');} chunks.push(value); }
  const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
  return JSON.parse(new TextDecoder().decode(bytes));
}
