import fs from 'node:fs'
import {spawn,execFileSync} from 'node:child_process'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
const root=fs.mkdtempSync(join(tmpdir(),'wikiui-'))
for(const dir of ['raw','drafts','wiki','lab','impact']){
 fs.mkdirSync(join(root,dir))
 for(const f of fs.readdirSync(dir))if((!['raw','drafts'].includes(dir)||/^S0[123]\./.test(f))&&fs.statSync(join(dir,f)).isFile()&&(dir!=='lab'||f.startsWith('S05')))fs.writeFileSync(join(root,dir,f),fs.readFileSync(join(dir,f)))
}
for(const f of ['lifecycle.mjs','organize.mjs','desk.mjs','desk.html','wiki.mjs','learn.mjs','impact.mjs','view.mjs'])fs.writeFileSync(join(root,f),fs.readFileSync(f))
if((process.argv.includes('--school')||process.argv.includes('--student'))){
 const {prepare}=await import('./school.mjs')
 const school=prepare(join(root,'school'))
 process.chdir(school)
}
else{
 for(const id of ['S01','S02','S03']){
  execFileSync(process.execPath,['wiki.mjs','apply',id],{cwd:root})
 }
}
const app=spawn(process.execPath,['desk.mjs'],{cwd:(process.argv.includes('--school')||process.argv.includes('--student'))?process.cwd():root,env:{...process.env,WIKI_PORT:'4388'},stdio:'inherit'})
const chrome=spawn(join(process.env.USERPROFILE,'AppData/Local/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-win64/chrome-headless-shell.exe'),['--remote-debugging-port=0','--user-data-dir='+join(root,'profile'),'about:blank'],{windowsHide:true})
chrome.on('error',console.error)
try{
const portfile=join(root,'profile/DevToolsActivePort')
for(let i=0;i<60&&!fs.existsSync(portfile);i++)await wait(150)
const port=fs.readFileSync(portfile,'utf8').split('\n')[0]
const target=(await (await fetch('http://127.0.0.1:'+port+'/json')).json())[0]
const ws=new WebSocket(target.webSocketDebuggerUrl)
await new Promise(r=>ws.onopen=r)
let n=0
const jobs={}
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id)jobs[m.id](m.result)}
const call=(method,params={})=>new Promise(r=>{jobs[++n]=r;ws.send(JSON.stringify({id:n,method,params}))})
const js=async expression=>(await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})).result.value
await call('Page.navigate',{url:'http://127.0.0.1:4388/'})
await wait(850)
const check=async s=>{const body=await js('document.body.innerText');assert(body.includes(s),body.slice(0,300));console.log('OK',s)}
if(process.argv.includes('--student')){
 await js("location.href='/student'")
 await wait(800)
 await check('待验证')
 await js('request("student-note")')
 console.log(await js('data.note||document.getElementById("msg").textContent'))
 assert(await js('!!data.note'))
 await js('document.querySelector("input").value="1.5";request("student-answer")')
 await check('需要复测')
 await js('document.querySelector("input").value="3/4";request("student-answer")')
 await check('暂不支持计算薄弱')
 await js('document.querySelector("select").value="practice";request()')
 await check('收集证据')
 assert.equal(await js('data.rows.length'),0)
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
 assert(await js('document.documentElement.scrollWidth<=innerWidth'))
 console.log('student mobile OK')
}else if(process.argv.includes('--school')){
 await check('两种补课办法')
 for(const j of [0,1,2]){
  await js('scenario('+j+');act("ask")')
  console.log(await js('answer||document.getElementById("msg").textContent'))
  assert(await js('answer.length>0'))
 }
 await js('act("period")')
 await check('已过期')
 await js('document.querySelectorAll("main button")[1].click()')
 await wait(400)
 await check('2026-06-30')
 await check('生效中')
 await js('show(0)')
 await check('S16')
}else{
await check('确认入库')
if(process.argv.includes('--auto')){
 await js('show(4);document.querySelector("textarea").value="新增场地：竹影室位于二楼，属于普通自习室，有十二个座位。";act("auto")')
 console.log((await js('document.body.innerText')).slice(0,400))
 await check('撤销这次发布')
 await check('竹影室')
 await js('window.confirm=()=>true;act("undo")')
 assert.equal(await js('Object.keys(db.pages).length'),6)
 await js('pick="S05";show(0)')
 console.log('自动发布和撤销通过')
}
await js('show(2);document.querySelector("g").click()')
await check('被引用于')
await js('show(3)')
await check('生成回答')
if(process.argv.includes('--online')){
 await js('document.querySelector("textarea").value="听雨室的投影仪2026年7月8日要送修吗？";act("ask")')
 console.log(await js('answer||document.getElementById("msg").textContent'))
 assert(await js('answer.length>0'))
}
await js('show(4);document.querySelector("textarea").value="新通知";act("save")')
await check('本地草稿')
if(process.argv.includes('--online')){
 await js('pick="S05";show(0);act("preview")')
 await check('确认入库')
 assert(await js('!document.getElementById("msg").textContent'))
}
await js('show(1);page=Object.keys(db.pages).indexOf("听雨室");show(1)')
assert(!(await js('document.body.innerText')).includes('送修'))
await js('pick="S05";show(0);window.confirm=()=>true;act("approve")')
await check('已入库')
await check('送修')
}
if(!process.argv.includes('--student')){
await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
await js('act("period")');for(let i=0;i<6;i++)assert(await js('show('+i+');document.documentElement.scrollWidth<=innerWidth'))
console.log('mobile OK')}
ws.close()
}finally{process.chdir(tmpdir());chrome.kill();app.kill();await wait(500);fs.rmSync(root,{recursive:true,force:true,maxRetries:3})}
