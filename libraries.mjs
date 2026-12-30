import {operations} from './operations.mjs'
import {cases} from './cases.mjs'
import fs from 'node:fs'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
const read=f=>fs.readFileSync(f,'utf8')
const json=f=>JSON.parse(read(f))
export const root=process.env.LAB_ROOT||'.libraries'
export const pathFor=id=>join(root,id)
const seeds=[
 ['project','产品研发档案','项目实录','从实验到产品，哪些已经发布，哪些仍是设想？','为什么保留教育版，却把主入口换成通用知识库？'],
 ['study','森屿自习室','虚构案例','同一房间、同一时段，两条预约上限相互冲突。','2026年6月18日，松风室能预约三小时吗？'],
 ['space','太阳系档案','NASA 公开资料','冥王星的分类变了。过去的资料应该如何保留？','为什么早期资料把冥王星称作第九大行星？']
]
function init([id,name,kind,description,question]){
 const dir=pathFor(id)
 for(const d of ['wiki','raw','drafts','lab','impact'])fs.mkdirSync(join(dir,d),{recursive:true})
 const save=(f,s)=>{if(!fs.existsSync(join(dir,f)))fs.writeFileSync(join(dir,f),s,{flag:'wx'})}
 save('meta.json',JSON.stringify({id,name,kind,description,question}))
 save('impact/词表.json',id==='study'?read('impact/词表.json'):'{}')
 save('state.json',JSON.stringify({sources:{},pages:{},log:[]}))
 const wiki=(...a)=>execFileSync(process.execPath,['wiki.mjs',...a],{env:{...process.env,WIKI_HOME:dir}})
 if(!fs.existsSync(join(dir,'wiki/index.md')))wiki('build')
 function add(k,src,draft){
  if(json(join(dir,'state.json')).sources[k])return
  save('raw/'+k+'.md',src);save('drafts/'+k+'.json',JSON.stringify(draft,null,2));wiki('apply',k)
 }
 function entry(k,reason,lines,items){
  add(k,lines.join('\n'),{source:k,reason,pages:items.map(([title,links,idx])=>({title,links,facts:idx.map(i=>({text:lines[i],refs:[[k,lines[i]]]}))}))})
 }
 if(id==='project'){
  const history=read('product-history.txt').trim().split(/\r?\n/)
  entry('S01','按 Git 版本记录建立能力索引。早期标签为回溯重建。',history,[
    ['知识维护',['效果评测','产品入口'],[0,1,2,5,7]],['效果评测',['知识维护'],[3,4]],['产品入口',['知识维护'],[6,8,9]]])
  const lines=read('decisions.md').trim().split(/\r?\n/).filter(l=>l.startsWith('**'))
  entry('S02','将产品决策与已实现功能分开记录。',lines,[['产品定位',['产品入口','知识维护','待验证问题'],[0,1]],['待验证问题',['效果评测'],[2]]])
  const latest='产品决定更新：教育版停止维护并移出主产品，仅保留 Git 历史。主入口采用通用知识库，产品研发档案、自习室与公开资料作为首批示例。'
  const page=json(join(dir,'state.json')).pages.产品定位
  add('S05',latest,{source:'S05',reason:'产品负责人明确终止教育版，替代早期保留专项实验的设想。',pages:[{...page,facts:[page.facts[0],{text:latest,refs:[['S05',latest]]}]}]})
  save('lab/S03.md','研发讨论稿（尚未决定）：是否只保留教育入口，删除其他知识库？请勿将讨论稿当作已生效决策。')
 }else if(id==='study'){
  for(const k of ['S01','S02','S03'])add(k,read('raw/'+k+'.md'),json('drafts/'+k+'.json'))
  save('lab/S04.md','2026年6月1日至6月30日，松风室每天最多预约三小时。此通知未注明优先级或是否替代原通知。')
 }else if(id==='space'){
  entry('S01','NASA 资料中文摘编，历史分类与当前结论并列。',[
   '1930 年发现的冥王星曾长期被视为太阳系第九大行星。',
   '2006 年，国际天文学联合会将冥王星重新归类为矮行星。',
   '资料来源 https://science.nasa.gov/dwarf-planets/pluto/facts/'],[['分类沿革',['冥王星'],[0,1]],['冥王星',['分类沿革'],[1]]])
  save('lab/S02.md','冥王星位于海王星轨道之外的柯伊伯带。\nNASA 中文摘编 https://science.nasa.gov/dwarf-planets/pluto/')
 }
 if(Object.hasOwn(cases,id)){
  const docs=[...cases[id].docs,...(id==='study'?operations.flatMap(x=>x.docs):[])]
  const db=json(join(dir,'state.json'))
  for(const [k,title] of docs){
   if(db.sources[k]){if(!db.pages[title]?.facts.some(f=>f.refs.some(r=>r[0]===k)))return;continue}
   if(db.pages[title]||['raw/'+k+'.md','drafts/'+k+'.json','lab/'+k+'.md'].some(f=>fs.existsSync(join(dir,f))))return
  }
  for(const [k,title,links,origin,...lines] of docs)
   entry(k,origin,[origin,...lines],[[title,links,lines.flatMap((line,i)=>line.startsWith("https://")?[]:[i+1])]])
 }
}
export function list(){
 return fs.readdirSync(root).filter(id=>/^[a-z0-9-]+$/.test(id)&&fs.existsSync(join(root,id,'meta.json'))).map(id=>{
 const dir=pathFor(id),db=json(join(dir,'state.json'))
 const waiting=fs.readdirSync(join(dir,'lab')).filter(f=>/^S\d+\.md$/.test(f)&&!db.sources[f.slice(0,-3)])
 const names={'project/S03':'产品方向讨论稿','study/S04':'松风室六月预约上限','space/S02':'冥王星与柯伊伯带'}
 const pending=waiting.map(f=>{
  const k=f.slice(0,-3)
  const label=read(join(dir,'lab',f)).replace(/^[#*\s]+/,'').split(/[。\n]/)[0]
  return {id:k,title:names[id+'/'+k]||label.slice(0,35)+(label.length>35?'…':'')||k}
 })
 const story=Object.hasOwn(cases,id)&&cases[id].docs.every(([k,t])=>db.pages[t]?.facts.some(f=>f.refs.some(r=>r[0]===k)))?cases[id]:null
 const episodes=id==='study'&&story?operations.filter(x=>x.docs.every(([k,t])=>db.pages[t]?.facts.some(f=>f.refs.some(r=>r[0]===k)))):[]
 return {episodes,...json(join(dir,'meta.json')),...(story?{story,question:story.question}:{}),pending,count:Object.keys(db.pages).length,docs:Object.keys(db.sources).length,waiting:waiting.length}
 }).sort((a,b)=>['project','study','space','custom'].indexOf(a.kind==='自建'?'custom':a.id)-['project','study','space','custom'].indexOf(b.kind==='自建'?'custom':b.id))
}
export function start(){seeds.forEach(init)}
export function create(name){
 assert(typeof name==='string'&&name.trim()&&name.length<=40&&!list().some(x=>x.name===name.trim()),'名称为空、重复或超过40字')
 const id=randomUUID()
 init([id,name.trim(),'自建','独立存储原文、页面、关系与历史。',''])
 return id
}
