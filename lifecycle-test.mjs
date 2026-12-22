import assert from 'node:assert/strict'
import {scope,valid,lookup,questionDate,promptFor} from './lifecycle.mjs'
import {prepare} from './school.mjs'
import fs from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
const root=process.cwd()
const dir=fs.mkdtempSync(join(tmpdir(),'teaching-'))
const read=f=>fs.readFileSync(f,'utf8')
const json=f=>JSON.parse(read(f))
try{
 const db=json('state.json')
 const evidence=d=>promptFor(db,'松风室',d)
 for(const [d,expected] of [['05-31',false],['06-01',true],['06-30',true],['07-01',false]]){
  const input=evidence('2026-'+d)
  assert.equal(input.includes('四小时'),expected)
  assert(input.includes('两小时'))
 }
 assert.equal(valid('2026-02-29'),false)
 assert.equal(valid('2028-02-29'),true)
 assert.throws(()=>questionDate('2026年6月30日','2026-07-01'))
 assert.equal(questionDate('2026年6月30日'),'2026-06-30')
 const sample=read('lab/S05.md')
 const facts=[sample,'临时调课，时间待定。','2026年6月30日至6月1日，暂停。'].map(text=>({text,refs:[]}))
 const check=d=>scope({pages:{a:{facts}}},d)
 assert.equal(check('2026-07-08').pages.a.facts.length,1)
 assert.equal(check('2026-07-10').pages.a.facts.length,1)
 assert.equal(check('2026-07-11').pages.a,undefined)
 assert.equal(check('2026-07-11').items[1].status,'待核实')
 prepare(dir);process.chdir(dir)
 const school=json('state.json')
 assert.equal(Object.keys(school.pages).length,7)
 assert.equal(lookup(school,'2026-06-30').items.filter(x=>x.eligible).length,7)
 assert(!promptFor(school,'教室','2026-07-07').includes('305'))
 assert(promptFor(school,'教室','2026-06-30').includes('305'))
 assert(!promptFor(school,'教室','2026-07-07').includes('306'))
 console.log('书房及教育库日期边界、无效日期、时间冲突、未发布隔离与模型输入通过')
}finally{process.chdir(root);fs.rmSync(dir,{recursive:true,force:true})}
