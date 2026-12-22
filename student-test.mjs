import fs from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {student,analyze} from './student.mjs'
const dir=fs.mkdtempSync(join(tmpdir(),'learner-')),root=process.cwd()
try{
 process.chdir(dir)
 const profile='demo'
 const view=()=>student({profile,op:'student'})
 const first=await view()
 assert.deepEqual(first.common,['求两个量的比','分数除法'])
 assert.equal(first.next,'D1')
 const answer=(id,value,revision)=>student({profile,op:'student-answer',id,value,revision})
 await assert.rejects(answer('D1','3/0',3))
 await assert.rejects(answer('D1','2',2))
 await assert.rejects(student({op:'student',profile:'../'}))
 const note=refs=>student({profile,op:'student-note',revision:3},async()=>JSON.stringify({refs,finding:'倒数',uncertainty:'过程未知',suggestion:'对照题'}))
 await assert.rejects(note(['E8']))
 assert((await note(['E1'])).markdown.includes('模型复盘'))
 const a=await answer('D1','1.5',3)
 assert(!a.markdown.includes('模型复盘'))
 assert(a.rows.at(-1).ok)
 const b=await answer('D1','6/4',4)
 assert.equal(b.latest.length,4)
 assert.equal(b.status,'需要复测')
 const c=await answer('D3','3/4',5)
 assert.equal(c.status,'暂不支持计算薄弱')
 assert.equal(c.next,'R1')
 const d=await answer('R1','4',6)
 const e=await answer('R2','1/3',7)
 assert.equal(e.status,'回到应用题验证')
 assert.equal(e.next,'V2')
 assert.equal((await view()).rows.length,8)
 assert.equal((await student({op:'student',profile:'practice'})).rows.length,0)
 assert.equal(analyze([{id:'D1',value:'2'},{id:'D3',value:'4'}]).status,'优先复习分数除法')
 console.log('图谱、分数判分、证据去重、错误引用、旧结论失效、迁移、新旧版本、档案隔离通过')
}finally{process.chdir(root);fs.rmSync(dir,{recursive:true,force:true})}
