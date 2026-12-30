import {operations} from './operations.mjs'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
import {lookup} from './lifecycle.mjs'
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'study-preflight-'))
process.env.LAB_ROOT=dir
const {start,pathFor}=await import('./libraries.mjs')
const home=pathFor('study')
const run=(...args)=>execFileSync(process.execPath,args,{encoding:'utf8',env:{...process.env,WIKI_HOME:home}})
const read=p=>fs.readFileSync(path.join(home,p),'utf8')
const cwd=process.cwd()
try{
 start()
 const db=JSON.parse(read('state.json'))
 assert.equal(Object.keys(db.sources).length,24)
 start()
 assert.deepEqual(JSON.parse(read('state.json')),db)
 console.log(run('wiki.mjs','lint'))
 process.chdir(home)
 const view=lookup(db,'2026-06-18')
 process.chdir(cwd)
 for(const [id,title,links,origin,...lines] of operations.flatMap(o=>o.docs)){
   const hits=run('impact.mjs',lines.join(' ')).match(/^## [^ ·]+/gm)||[]
   const text=read('raw/'+id+'.md')
   assert.equal(text,[origin,...lines].join('\n'))
   assert.deepEqual(view.pages[title]?.facts.map(f=>f.text),lines)
   console.log(id,title,hits.slice(0,3).join(' '))
 }
}finally{process.chdir(cwd);fs.rmSync(dir,{recursive:true,force:true})}
