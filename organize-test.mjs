import {organize,undo,latest,recover} from './organize.mjs'
import fs from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const root=process.cwd(),dir=fs.mkdtempSync(join(tmpdir(),'organize-'))
const read=f=>fs.readFileSync(f,'utf8')
const put=fs.writeFileSync
try{
for(const d of ['raw','wiki','lab','drafts'])fs.mkdirSync(join(dir,d))
for(const f of ['lifecycle.mjs','wiki.mjs','state.json','view.mjs',...['raw','wiki'].flatMap(d=>fs.readdirSync(d).map(f=>d+'/'+f))])put(join(dir,f),read(f))
process.chdir(dir)
const before=read('state.json'),source='竹影室属于普通自习室。松风室新增白板。'
put('lab/S06.md',source)
const change={reason:'新增房间并补充设备',questions:[],edits:[
 {title:'竹影室',facts:[{text:'竹影室属于普通自习室。',quote:'竹影室属于普通自习室。',merge:[]}],links:['普通自习室']},
 {title:'松风室',facts:[{text:'二楼的普通自习室，24 座，新增白板。',quote:'松风室新增白板。',merge:[0]}],links:[]}]}
const check={ok:true,questions:[]}
function tryPlan(p,a=check){
 const replies=[p,a,p,a]
 return organize('S06',async()=>JSON.stringify(replies.shift()))
}
const invalid=structuredClone(change)
invalid.edits[0].facts[0].quote='伪造'
await assert.rejects(tryPlan(invalid),/引文/)
invalid.edits[0]= {...change.edits[0],links:['不存在']}
await assert.rejects(tryPlan(invalid),/链接/)
assert((await tryPlan(change,{ok:false,questions:['哪个房间？']})).questions.length)
assert((await tryPlan({questions:['日期？'],edits:[]})).questions.length)
assert.equal(before,read('state.json'))
await tryPlan(change)
assert(read('wiki/普通自习室.md').includes('竹影室'))
const db=JSON.parse(read('state.json'))
assert.equal(db.pages.松风室.facts.at(-1).refs.length,2)
assert.throws(()=>undo('S06','旧版本'))
undo('S06',latest(db).version)
assert.equal(before,read('state.json'))
assert(!fs.existsSync('wiki/竹影室.md'))
await tryPlan(change)
put('.history/pending.json',read('.history/S06.json'))
recover()
assert.equal(before,read('state.json'))
console.log('引文、断链、两轮疑问拦截、新建、合并、反链、版本保护、撤销、恢复通过')
}finally{process.chdir(root);fs.rmSync(dir,{recursive:true,force:true})}
