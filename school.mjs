import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
export function prepare(dir){
 const root=fileURLToPath(new URL('.',import.meta.url))
 const read=f=>fs.readFileSync(join(root,f),'utf8')
 for(const folder of ['raw','drafts','wiki','lab','impact'])fs.mkdirSync(join(dir,folder),{recursive:true})
 for(const f of ['student.mjs','student.html','desk.mjs','desk.html','wiki.mjs','learn.mjs','impact.mjs','view.mjs','organize.mjs','lifecycle.mjs']){
  let s=read(f)
  if(['desk.html','wiki.mjs','view.mjs'].includes(f))s=s.replaceAll('森屿书房','知夏教务').replaceAll('森屿','知夏教务').replaceAll('FOREST LIBRARY','K12 SCHOOL').replaceAll('松风室可以约三小时吗？','七年级一班科学课几点开始？')
  fs.writeFileSync(join(dir,f),s)
 }
 fs.writeFileSync(join(dir,'impact/词表.json'),read('education/词表.json'))
 const wiki=(...args)=>execFileSync(process.execPath,['wiki.mjs',...args],{cwd:dir,stdio:'pipe'})
 const seed=JSON.parse(read('education/课程.json'))
 const save=(f,s)=>{
  const p=join(dir,f)
  if(!fs.existsSync(p))fs.writeFileSync(p,s,{flag:'wx'})
 }
 for(const {id,lines,pages,reason} of seed){
  if(fs.existsSync(join(dir,'state.json'))&&JSON.parse(fs.readFileSync(join(dir,'state.json'))).sources[id])continue
  save('raw/'+id+'.md',lines.join('\n'))
  const draft={source:id,reason,pages:pages.map(([title,links,indices])=>({title,links,facts:indices.map(i=>({text:lines[i],refs:[[id,lines[i]]]}))}))}
  save('drafts/'+id+'.json',JSON.stringify(draft,null,2))
  wiki('apply',id)
 }
 const db=JSON.parse(fs.readFileSync(join(dir,'state.json')))
 if(!db.sources.S16)save('lab/S16.md',read('education/新通知.md'))
 return dir
}
if(import.meta.main){
 const dir=prepare(fileURLToPath(new URL('./.school/',import.meta.url)))
 process.env.WIKI_PORT||='4391'
 await import('./.school/desk.mjs')
}
