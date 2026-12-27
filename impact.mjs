import {join} from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=f=>JSON.parse(fs.readFileSync(process.env.WIKI_HOME?join(process.env.WIKI_HOME,f):new URL(f,import.meta.url),'utf8'))
const dict=read('impact/词表.json')
const {pages}=read('state.json')
function extract(text){
 const tags=new Map()
 for(const [kind,groups] of Object.entries(dict))for(const group of groups){
 const words=group.split('|'),word=words.find(w=>text.includes(w))
 if(word)tags.set(kind+'·'+words[0],word)
 }
 for(const [,g] of text.matchAll(/(?=(\p{L}\p{L}))/gu))tags.set('原词·'+g,g) 
 return tags
}
const index=new Map(),rows=[]
for(const [title,page] of Object.entries(pages))for(const fact of page.facts){
 const id=rows.length
 rows.push({title,...fact})
 for(const key of extract(title+' '+fact.text).keys()){
 if(!index.has(key))index.set(key,new Set())
 index.get(key).add(id)
 }
}
export function search(input){
 const tags=extract(input),hits=new Map()
 for(const key of tags.keys())for(const id of index.get(key)||[]){
 if(!hits.has(id))hits.set(id,[])
 hits.get(id).push(key)
 }
 const result=[...hits].map(([id,keys])=>({...rows[id],keys}))
 return {tags,result}
}
if(import.meta.main){
const sample='2026年6月18日09:00至09:30，全馆唯一的到馆确认通道停机。'
const input=process.argv.slice(2).join(' ').trim()
if(input==='--test'){
 const a=search(sample).result.find(r=>r.title==='签到')
 assert(a?.keys.includes('动作·签到'))
 assert(!a.keys.some(k=>k.startsWith('原词')))
 for(const [q,key] of [['听雨室','对象·听雨室'],['时长','条件·时长'],['七天','原词·七天']])assert(search(q).result.some(r=>r.keys.includes(key)))
 assert.equal(search('闸机断电').result.length,0)
 console.log('通过：动作别名、对象、条件、原词、未知表达')
}else{
 const q=input||sample,{tags,result}=search(q)
 const labels=[...tags].filter(([k])=>!k.startsWith('原词')).map(([k,v])=>v+' → '+k)
 console.log('# 影响范围预检\n\n'+q+'\n\n识别到 '+(labels.join('、')||'无已知标签')+'\n')
 console.log('共 '+rows.length+' 条页面陈述。原词命中 '+result.filter(r=>r.keys.some(k=>k.startsWith('原词'))).length+' 条，合并后 '+result.length+' 条。仅供复核，未修改知识库。\n')
 for(const r of result){
 console.log('## '+r.title+' · '+r.keys.join('、')+'\n\n'+r.text+'\n')
 for(const [id,quote] of r.refs)console.log('> '+id+'　'+quote+'\n')
 }
 if(!result.length||!labels.length)console.log('覆盖不足，请人工核对术语和业务依赖。不能据此认定无影响。')
}
}
