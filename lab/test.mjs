import fs from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync,execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const dir=fs.mkdtempSync(join(tmpdir(),'review-'))
const put=(p,x)=>fs.writeFileSync(join(dir,p),x)
const get=p=>fs.readFileSync(join(dir,p),'utf8')
const copy=f=>put(f,fs.readFileSync(new URL('../'+f,import.meta.url)))
try{
for(const f of ['raw','drafts','impact','wiki','lab'])fs.mkdirSync(join(dir,f))
for(const f of ['learn.mjs','lifecycle.mjs','wiki.mjs','view.mjs','impact.mjs','impact/词表.json','lab/S05.md','lab/S05.json'])copy(f)
for(const id of ['S01','S02','S03']){
 copy('raw/'+id+'.md');copy('drafts/'+id+'.json')
 execFileSync(process.execPath,['wiki.mjs','apply',id],{cwd:dir})
}
function run(op,expected){
 const r=spawnSync(process.execPath,['learn.mjs',op,'S05'],{cwd:dir,encoding:'utf8'})
 if(expected){assert.notEqual(r.status,0);assert.match(r.stderr,expected)}
 else assert.equal(r.status,0,r.stderr)
}
const orig=get('lab/S05.json'),p=JSON.parse(orig),db=get('state.json')
run('review')
p.proposal.changes[0].quote='不存在的引文'
put('lab/S05.json',JSON.stringify(p))
run('review',/引文不在原文/)
put('lab/S05.json',orig)
put('lab/S05.md','变更')
run('approve',/原文或知识库已变化/)
copy('lab/S05.md')
assert.equal(get('state.json'),db)
run('approve')
assert(get('wiki/听雨室.md').includes('送修'))
assert.deepEqual(JSON.parse(get('state.json')).log.at(-1).changed,['听雨室'])
console.log('伪引文、过期草稿、预览隔离、单页入库及回读通过')
}finally{fs.rmSync(dir,{recursive:true,force:true})}
