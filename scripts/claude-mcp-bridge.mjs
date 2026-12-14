#!/usr/bin/env node
// Stdio adapter for clients that cannot authenticate using ChatGPT Sites dispatch.
// Credentials stay in process environment; never log request bodies or tokens.
import readline from 'node:readline';
const site=process.env.EMPLOYMENT_SITE_URL;
const token=process.env.EMPLOYMENT_SITE_TOKEN;
if(!site||!token) {process.stderr.write('Set EMPLOYMENT_SITE_URL and EMPLOYMENT_SITE_TOKEN privately.\n');process.exit(1);}
const url=new URL('/agent/mcp',site);
if(url.protocol!=='https:'||!url.hostname.endsWith('.chatgpt.site')) {process.stderr.write('Use the exact HTTPS ChatGPT Site origin.\n');process.exit(1);}
async function dispatch(msg) {
  if(msg.id===undefined) return;
  const reply={jsonrpc:'2.0',id:msg.id};
  try {
    if(msg.method==='initialize') reply.result={protocolVersion:msg.params?.protocolVersion??'2024-11-05',capabilities:{tools:{}},serverInfo:{name:'employment-transition-bridge',version:'1.0.0'}};
    else if(msg.method==='ping') reply.result={};
    else if(['tools/list','tools/call'].includes(msg.method)) {
      const response=await fetch(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(60000),headers:{'content-type':'application/json','OAI-Sites-Authorization':'Bearer '+token},body:JSON.stringify(msg)});
      if(!response.ok) throw new Error('Private site returned HTTP '+response.status+'. Check your site URL and service credential.');
      const remote=await response.json(); if(remote.error) reply.error=remote.error;else reply.result=remote.result;
    } else reply.error={code:-32601,message:'Method not supported'};
  } catch(e) {reply.error={code:-32603,message:e.message};}
  process.stdout.write(JSON.stringify(reply)+'\n');
}
const lines=readline.createInterface({input:process.stdin,crlfDelay:Infinity});
let queue=Promise.resolve();
lines.on('line',line=>{if(!line.trim())return;queue=queue.then(async()=>{try{await dispatch(JSON.parse(line));}catch{process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Invalid JSON'}})+'\n');}});});
