import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {letters} from './client.mjs'

test('client routes and rate limits without sending mail',async t=>{
  const key='a'.repeat(64)
  const mock=t.mock.method(globalThis,'fetch',async()=>Response.json({messages:[]}))
  await letters({message:'example'})
  await letters({key,message:'more'})
  await letters({key,after:4})
  const calls=mock.mock.calls.map(c=>c.arguments)
  assert.deepEqual(calls.map(([url])=>new URL(url).pathname+new URL(url).search),['/v1/letters','/v1/letters/replies','/v1/letters?after=4'])
  assert.equal(calls[0][1].headers.Authorization,undefined)
  assert.equal(calls[2][1].headers.Authorization,'Bearer '+key)
  mock.mock.mockImplementation(async()=>new Response(null,{status:429,headers:{'Retry-After':'100'}}))
  await assert.rejects(letters({key}),/100 seconds/)
})
test('MCP initializes, lists three tools and rejects invalid handles',()=>{
  const requests=[['initialize',{protocolVersion:'2025-06-18'}],['tools/list',{}],['tools/call',{name:'read_replies',arguments:{conversation:'../bad'}}]]
  const input=requests.map(([method,params],id)=>JSON.stringify({jsonrpc:'2.0',id,method,params})).join('\n')+'\n'
  const r=spawnSync(process.execPath,[new URL('./server.mjs',import.meta.url).pathname],{input,encoding:'utf8'})
  assert.equal(r.status,0)
  const results=r.stdout.trim().split('\n').map(line=>JSON.parse(line).result)
  assert.equal(results[0].protocolVersion,'2025-06-18')
  assert.equal(results[1].tools.length,3)
  assert.equal(results[2].isError,true)
})
