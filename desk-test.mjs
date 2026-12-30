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
{
 for(const id of ['S01','S02','S03']){
  execFileSync(process.execPath,['wiki.mjs','apply',id],{cwd:root})
 }
}
const hub=process.argv.includes('--hub')
const app=spawn(process.execPath,[hub?'hub.mjs':'desk.mjs'],{cwd:hub?process.cwd():root,env:{...process.env,LAB_ROOT:join(root,'libraries'),WIKI_PORT:'4388'},stdio:'inherit'})
const chrome=spawn(join(process.env.USERPROFILE,'AppData/Local/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-win64/chrome-headless-shell.exe'),['--remote-debugging-port=0','--user-data-dir='+join(root,'profile'),'about:blank'],{windowsHide:true})
chrome.on('error',console.error)
try{
if(hub)for(let i=0;i<100;i++){
 if(await fetch('http://127.0.0.1:4388/').then(r=>r.ok,()=>false))break
 await wait(160)
}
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
await call('Emulation.setDeviceMetricsOverride',{width:1280,height:810,deviceScaleFactor:1,mobile:false})
await call('Page.navigate',{url:'http://127.0.0.1:4388/'})
await wait(850)
const check=async s=>{const body=await js('document.body.innerText');assert(body.includes(s),body.slice(0,300));console.log('OK',s)}
if(hub){
 await check('产品研发档案')
 assert(await js('document.querySelectorAll("#grid article").length===3'))
 await js('document.querySelector("button").click();document.getElementById("name").value="独立实验";document.querySelector("form").requestSubmit()')
 await wait(1350)
 await check('放入收件箱')
 await js('document.querySelector("textarea").value="新设云杉展厅，位于东楼三层。";act("save")')
 await check('云杉展厅')
 await js('document.querySelector(".actions button").click()')
 assert(await js('document.querySelector("dialog").open'))
 await js('document.querySelector("dialog").close()')
 if(process.argv.includes('--online')){
  await js('act("organize")')
  console.log((await js('document.body.innerText')).slice(0,320))
  await check('撤销更新')
  await js('window.confirm=()=>true;act("undo")')
  assert.equal(await js('db.log.length'),0)
 }
 for(const [path,label] of [['project/','知识维护'],['space/','冥王星'],['study/#pending','分析影响']]){
  await call('Page.navigate',{url:'http://127.0.0.1:4388/b/'+path})
  await wait(850);await check(label)
  if(path.startsWith('study'))assert(await js('document.querySelector(".actions>.go").textContent==="分析影响"'))
  assert(!(await js('document.body.innerText')).includes('云杉展厅'))
  if(path.startsWith('study')){
   const db=JSON.parse(fs.readFileSync(join(root,'libraries/study/state.json'),'utf8'))
   const {promptFor}=await import('./lifecycle.mjs')
   const cwd=process.cwd()
   try{
    process.chdir(join(root,'libraries/study'))
    assert(promptFor(db,'A17 和 B09','2026-06-18').includes('松风室 09:00 开始的预约'))
   }finally{process.chdir(cwd)}
  }
  await js('show(7)')
  await check('查看参考判断')
  for(let i=0;i<2;i++)await js('document.querySelector("article .go").click()')
  await check('换一份材料再试')
  await js('document.querySelector("article .go").click()')
  assert(await js('document.querySelector("textarea").value===db.meta.story.question'))
 }
 await js('show(7)')
 assert.equal(await js('document.querySelectorAll(".episodes button").length'),7)
 for(let j=1;j<=6;j++){
  await js('document.querySelectorAll(".episodes button")['+j+'].click()')
  for(let k=0;k<3;k++){
   assert(await js('document.querySelector(".related") && document.body.innerText.includes(currentStory().docs[step][0])'))
   await js('document.querySelector("article .go").click()')
  }
  assert(await js('document.querySelector("textarea").value===currentStory().question'))
  await js('show(7)')
 }
 console.log('study episodes OK')
}else{
await check('确认入库')
if(process.argv.includes('--auto')){
 await js('show(4);document.querySelector("textarea").value="新增场地：竹影室位于二楼，属于普通自习室，有十二个座位。";act("auto")')
 console.log((await js('document.body.innerText')).slice(0,400))
 await check('撤销更新')
 await check('竹影室')
 await js('window.confirm=()=>true;act("undo")')
 assert.equal(await js('Object.keys(db.pages).length'),6)
 await js('pick="S05";show(0)')
 console.log('自动发布和撤销通过')
}
await js('show(2);document.querySelector("g").click()')
await check('被引用于')
await js('show(3)')
await check('提问')
if(process.argv.includes('--online')){
 await js('document.querySelector("textarea").value="听雨室的投影仪2026年7月8日要送修吗？";act("ask")')
 console.log(await js('answer||document.getElementById("msg").textContent'))
 assert(await js('answer.length>0'))
}
await js('show(4);document.querySelector("textarea").value="新通知";act("save")')
await check('待整理')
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
{
await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
if(hub)assert(await js('show(7);document.documentElement.scrollWidth<=innerWidth'))
await js('act("period")');for(let i=0;i<6;i++)assert(await js('show('+i+');document.documentElement.scrollWidth<=innerWidth'))
console.log('mobile OK')}
ws.close()
}finally{process.chdir(tmpdir());chrome.kill();app.kill();await wait(500);fs.rmSync(root,{recursive:true,force:true,maxRetries:3})}
