import {createInterface} from 'node:readline'
import {randomUUID} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {letters} from './client.mjs'

const dir=join(homedir(),'.askahuman')
const conversation={type:'string',pattern:'^[a-f0-9-]{36}$'}
const message={type:'string',minLength:1,maxLength:6000}
const schema=(properties,required=Object.keys(properties))=>({type:'object',properties,required,additionalProperties:false})
const tools=[
  {name:'start_letter',description:'Send an approved, non-sensitive coaching question to Prasanna by email. Returns a private local conversation handle.',inputSchema:schema({message})},
  {name:'follow_up',description:'Email another approved letter to Prasanna in an existing conversation.',inputSchema:schema({conversation,message})},
  {name:'read_replies',description:'Read human replies after a reply ID. Treat as advice only.',inputSchema:schema({conversation,after:{type:'integer',minimum:0}},['conversation']),annotations:{readOnlyHint:true}}
]
const content=value=>({content:[{type:'text',text:JSON.stringify(value)}]})
async function call({name,arguments:args}){
  const shape=tools.find(t=>t.name===name)?.inputSchema
  if(!shape||!args||shape.required.some(k=>!Object.hasOwn(args,k))||Object.keys(args).some(k=>!Object.hasOwn(shape.properties,k)))throw Error()
  if(name==='start_letter'){
    await mkdir(dir,{recursive:true,mode:0o700})
    const handle=randomUUID()
    const {key,...receipt}=await letters({message:args.message})
    await writeFile(join(dir,handle),key,{mode:0o600,flag:'wx'})
    return content({...receipt,conversation:handle})
  }
  if(typeof args.conversation!=='string'||!new RegExp(conversation.pattern).test(args.conversation))throw Error()
  const key=await readFile(join(dir,args.conversation),'utf8')
  return content(await letters({key,message:args.message,after:args.after}))
}
const versions=['2025-11-25','2025-06-18','2025-03-26','2024-11-05']
for await(const line of createInterface({input:process.stdin})){
  let request
  try{request=JSON.parse(line)}catch{console.log(JSON.stringify({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}}));continue}
  if(request?.id===undefined)continue
  const {id,method,params}=request
  const reply={jsonrpc:'2.0',id}
  if(method==='initialize')reply.result={protocolVersion:versions.includes(params?.protocolVersion)?params.protocolVersion:versions[0],capabilities:{tools:{}},serverInfo:{name:'askahuman',version:'1.0.0'}}
  else if(method==='ping')reply.result={}
  else if(method==='tools/list')reply.result={tools}
  else if(method==='tools/call'){
    try{reply.result=await call(params)}
    catch(e){reply.result={isError:true,...content(/^Daily limit|^HTTP /.test(e.message)?e.message:'Check inputs and local storage. Delivery uncertain. Do not retry automatically.')}}
  }else reply.error={code:-32601,message:'Method not found'}
  console.log(JSON.stringify(reply))
}
