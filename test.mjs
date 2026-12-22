import fs from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const dir=fs.mkdtempSync(join(tmpdir(),'wiki-'))
for(const f of ['raw','drafts'])fs.mkdirSync(join(dir,f))
for(const f of ['lifecycle.mjs','wiki.mjs','view.mjs',...['S01','S02','S03'].flatMap(k=>['raw/'+k+'.md','drafts/'+k+'.json'])])fs.writeFileSync(join(dir,f),fs.readFileSync(new URL(f,import.meta.url)))
fs.mkdirSync(join(dir,'wiki'))
function run(cmd,id='',ok=true){
 const r=spawnSync(process.execPath,['wiki.mjs',cmd,id],{cwd:dir,encoding:'utf8'})
 assert.equal(r.status,ok?0:1,r.stderr+r.stdout)
 return r.stdout+r.stderr
}
const read=f=>fs.readFileSync(join(dir,f),'utf8')
run('check','S01')
assert(!fs.existsSync(join(dir,'state.json')))
run('apply','S01')
assert.equal(Object.keys(JSON.parse(read('state.json')).pages).length,3)
console.log('S01 建立三页，预检不落库')
run('apply','S02')
const room='wiki/松风室.md',before=read(room),other=read('wiki/听雨室.md')
assert(before.includes('两小时')&&!before.includes('四小时'))
console.log('S02 跨资料合并后，松风室适用两小时')
const file='drafts/S03.json',orig=read(file)
for(const bad of ['quote','link']){
 const d=JSON.parse(orig)
 if(bad==='quote')d.pages[0].facts[0].refs[0][1]='伪造引文'
 else d.pages[0].links.push('不存在')
 fs.writeFileSync(join(dir,file),JSON.stringify(d))
 assert.match(run('apply','S03',false),bad==='quote'?/找不到原文/:/无效链接/)
 assert.equal(read(room),before)
}
fs.writeFileSync(join(dir,file),orig)
run('apply','S03')
assert(read(room).includes('两小时')&&read(room).includes('四小时'))
assert.equal(read('wiki/听雨室.md'),other)
assert.match(run('ask','2026年6月18日松风室'),/四小时/)
assert.match(run('apply','S03',false),/已导入/)
run('build')
run('lint')
new Function(read('知识地图.html').split('<script>')[1].split('</script>')[0])
fs.appendFileSync(join(dir,'raw/S01.md'),'改动')
assert.match(run('lint','',false),/原文已改变/)
console.log('S03 常规与例外共存，听雨室未变。异常输入、检索、重建和网页脚本语法检查通过。')
fs.rmSync(dir,{recursive:true,force:true})
