import http from 'node:http'
import fs from 'node:fs'
import {fork} from 'node:child_process'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {start,list,create,pathFor} from './libraries.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const host='127.0.0.1:'+(process.env.WIKI_PORT||4392)
start()
const locks=new Set()
function call(id,input){
 return new Promise((ok,no)=>{
  const child=fork('./desk.mjs',[],{env:{...process.env,WIKI_HOME:resolve(pathFor(id)),WIKI_WORKER:'1'},windowsHide:true})
  child.once('message',r=>r.error?no(Error(r.error)):ok(r.value))
  child.once('error',no)
  child.once('exit',()=>no(Error('未收到处理结果，请检查本地文件。')))
  child.send(input)
 })
}
http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
 if(req.headers.host!==host)return res.writeHead(403).end()
 const route=req.url.match(/^\/b\/([a-z0-9-]+)\/(api)?$/)
 let key
 try{
 const meta=route&&list().find(x=>x.id===route[1])
 if(req.method==='GET'&&(req.url==='/'||meta&&!route[2]))return res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'}).end(fs.readFileSync(meta?'desk.html':'hub.html'))
 if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return res.writeHead(403).end()
 res.setHeader('Content-Type','application/json')
 let buf=''
 req.setEncoding('utf8')
 for await(const piece of req){buf+=piece;if(buf.length>80000)throw Error('资料过长')}
 const input=JSON.parse(buf)
 if(req.url==='/api'&&input.op==='list')return res.end(JSON.stringify(list()))
 if(req.url==='/api'&&input.op==='create')return res.end(JSON.stringify({id:create(input.name)}))
 if(!meta||!route[2])throw Error('未知知识库')
 if(locks.has(meta.id))throw Error('当前库正在处理，请稍后再试。')
 key=meta.id;locks.add(key)
 const value=await call(key,input)
 if(input.op==='list')value.meta=meta
 res.end(JSON.stringify(value))
 }catch(e){res.end(JSON.stringify({error:e.message.slice(0,250)}))}
 finally{if(key)locks.delete(key)}
}).listen(Number(host.split(':')[1]),'127.0.0.1',()=>console.log('http://'+host))
