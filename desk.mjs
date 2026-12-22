import {today,lookup,promptFor} from './lifecycle.mjs'
import http from 'node:http'
import fs from 'node:fs'
import {execFile} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {organize,latest,undo,recover} from './organize.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
recover()
const host='127.0.0.1:'+(process.env.WIKI_PORT||4389)
const read=f=>fs.readFileSync(f,'utf8')
const exists=fs.existsSync
const json=f=>JSON.parse(read(f))
const digest=x=>createHash('sha256').update(x).digest('hex')
const run=(bin,args,input='')=>new Promise((ok,no)=>{
 const child=execFile(bin,args,{timeout:125000,windowsHide:true},(err,out,log)=>err?no(Error(log.match(/ERROR:.*/)?.[0]||'操作失败，请检查 CLI 登录、网络、资料格式或草稿是否过期。')):ok(out.trim()))
 child.stdin.on('error',()=>{})
 child.stdin.end(input)
})
let busy=false
async function action({op,id,value,token,date}){
 const db=json('state.json')
 const docs=fs.readdirSync('lab').filter(x=>/^S\d+\.md$/.test(x)).map(x=>x.slice(0,-3)).filter(k=>!Object.hasOwn(db.sources,k))
 const packet=k=>{
  const base='lab/'+k
  const source=read(base+'.md')
  if(exists(base+'.hold.json')){
   const hold=json(base+'.hold.json')
   if(hold.revision===digest(read('state.json')+source.trim()))return {id:k,source,questions:hold.questions}
  }
  if(!exists(base+'.review.json'))return {id:k,source}
  const p=json(base+'.review.json')
  const stale=JSON.stringify(db.pages)!==JSON.stringify(p.context.pages)||p.context.source!==source.replaceAll('\r','').trim()||read(base+'.json')!==read(base+'.review.json')
  return {id:k,source,stale,token:digest(JSON.stringify(p)),hits:p.context.candidates,p:p.proposal}
 }
 if(op==='period')return lookup(db,date||today())
 if(op==='list')return {...db,today:today(),last:latest(db),docs:docs.map(packet).reverse(),raw:Object.fromEntries(Object.keys(db.sources).map(k=>[k,read('raw/'+k+'.md')]))}
 if(op==='undo')return undo(id,token)
 if(op==='ask'){
  assert(typeof value==='string'&&value.trim()&&value.length<=800)
  const answer=await run(process.env.WIKI_CLI||'codex.exe',['exec','--ignore-user-config','--ephemeral','--skip-git-repo-check','--sandbox','read-only','-c','features.shell_tool=false','-c','model_reasoning_effort="low"','-'],promptFor(db,value,date))
  assert(answer)
  return {answer}
 }
 if(op==='save'){
  assert(typeof value==='string'&&value.trim()&&value.length<=12000,'请填写 1 到 12000 字')
  let n=6
  while([...docs,...Object.keys(db.sources)].includes('S'+String(n).padStart(2,'0')))n++
  id='S'+String(n).padStart(2,'0')
  fs.writeFileSync('lab/'+id+'.md',value.trim(),{flag:'wx'})
  return {id}
 }
 assert(docs.includes(id),'资料已更新，请刷新')
 if(op==='organize')return organize(id,input=>run(process.env.WIKI_CLI||'codex.exe',['exec','--ignore-user-config','--ephemeral','--skip-git-repo-check','--sandbox','read-only','-c','features.shell_tool=false','-c','model_reasoning_effort="low"','-'],input))
 if(op==='approve'){
  const d=packet(id)
  assert(d.p&&!d.stale&&token===d.token,'请刷新并重新审核')
 }else assert(op==='preview')
 await run(process.execPath,['learn.mjs',op,id])
 return {id}
}
http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
 if(req.headers.host!==host)return res.writeHead(403).end()
 if(req.url==='/student'&&req.method==='GET'&&exists('student.html')&&exists('raw/S11.md'))return res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'}).end(read('student.html'))
 if(req.url==='/'&&req.method==='GET')return res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'}).end(read('desk.html'))
 if(req.url!=='/api'||req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return res.writeHead(403).end()
 res.setHeader('Content-Type','application/json')
 let lock=false
 try{
  let buf=''
  req.setEncoding('utf8')
  for await(const part of req){buf+=part;assert(buf.length<=80000)}
  const data=JSON.parse(buf)
  assert(!busy,'正在执行任务，请稍后再试')
  busy=lock=true
  if(['student','student-answer','student-note'].includes(data.op)&&exists('raw/S11.md')){
   const {student}=await import('./student.mjs')
   res.end(JSON.stringify(await student(data,run)))
  }else res.end(JSON.stringify(await action(data)))
 }catch(e){res.end(JSON.stringify({error:e.message.slice(0,200)}))}
 finally{if(lock)busy=false}
}).listen(Number(host.split(':')[1]),'127.0.0.1',()=>console.log('http://'+host))
