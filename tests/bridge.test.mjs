import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
const script='scripts/claude-mcp-bridge.mjs';
test('Claude bridge initializes over stdio without exposing its credential',()=>{const result=spawnSync(process.execPath,[script],{encoding:'utf8',env:{...process.env,EMPLOYMENT_SITE_URL:'https://test.chatgpt.site',EMPLOYMENT_SITE_TOKEN:'test-not-a-real-token'},input:JSON.stringify({jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:'2024-11-05'}})+'\n'});assert.equal(result.status,0);assert.equal(JSON.parse(result.stdout).result.serverInfo.name,'employment-transition-bridge');assert.ok(!(result.stdout+result.stderr).includes('test-not-a-real-token'));});
test('Claude bridge fails closed without private service access',()=>{const result=spawnSync(process.execPath,[script],{encoding:'utf8',env:{...process.env,EMPLOYMENT_SITE_URL:'',EMPLOYMENT_SITE_TOKEN:''},input:''});assert.equal(result.status,1);assert.equal(result.stdout,'');});
