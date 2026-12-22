import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8')
const model=JSON.parse(read('graph/关系.json'))
const evidence=read('graph/设备说明.md')
const {pages}=JSON.parse(read('state.json'))
const verify=(s,q)=>assert(q.trim()&&s.includes(q),'缺少证据 '+q)
export function evaluate(event,site){
 const s=model.场景[site]
 assert(Object.hasOwn(model.场景,site),'场景不存在')
 verify(evidence,site+'：'+s.引文)
 const edges=new Map()
 function link(a,b,why){
  if(!edges.has(a))edges.set(a,[])
  edges.get(a).push({b,why})
 }
 for(const [a,b,q] of model.故障){
  verify(evidence,q)
  link(a,b,q)
 }
 for(const channel of s.任选)link(channel,s.动作,s.引文)
 const targets=new Map()
 for(const [action,risk,id,q] of model.规则){
  assert(/^S\d+$/.test(id))
  verify(read('raw/'+id+'.md'),q)
  link(action,risk,id+' '+q)
  targets.set(risk,Object.entries(pages).filter(([,p])=>p.facts.some(f=>f.refs.some(([k,v])=>k===id&&v.includes(action)&&q.includes(v)))).map(([t])=>t))
 }
 const paths=new Map([[event,[event]]]),proof=[]
 for(const [node,path] of paths){
  for(const {b,why} of edges.get(node)||[]){
   if(paths.has(b))continue
   paths.set(b,[...path,b])
   proof.push(why)
  }
 }
 const hits=[...targets].filter(([k])=>paths.has(k))
 if(!hits.length)return {status:'未覆盖',detail:'未找到通往规则的路径，请核对事件名称和缺失关系。'}
 const backup=s.可用.find(c=>s.任选.includes(c)&&!paths.has(c))
 const blocked=s.完整&&s.任选.length>0&&s.任选.every(c=>paths.has(c))
 const [status,detail]=backup?['有替代渠道',backup+'仍可用，无法据此认定签到中断。']:
 blocked?['存在风险','已知全部渠道受阻。若故障覆盖完整签到窗口，未签到的预约有被释放的风险。']:
 ['待核实','请确认是否存在可用的其他签到渠道。']
 return {status,detail,proof,hits:hits.map(([k,titles])=>({path:paths.get(k),titles}))}
}
if(import.meta.main){
const arg=process.argv[2]
if(arg==='--test'){
 const run=k=>evaluate('闸机断电',k)
 const a=run('甲馆')
 assert.equal(a.status,'存在风险')
 assert.deepEqual(a.hits[0].path,['闸机断电','刷卡核验','签到','预约释放风险'])
 assert(a.hits[0].titles.includes('签到'))
 assert.equal(run('乙馆').status,'有替代渠道')
 assert.equal(run('丙馆').status,'待核实')
 assert.equal(evaluate('闸机未断电','甲馆').status,'未覆盖')
 assert.throws(()=>verify(evidence,'无效引用'))
 console.log('图遍历、页面定位、备用渠道、信息不足、未知事件、引文校验通过')
}else{
 const event=arg||'闸机断电'
 console.log('# 依赖分析 · '+event+'\n\n以下为互斥的虚构场景。路径表示可能关联，是否受阻见各馆判断。')
 for(const site of process.argv[3]?[process.argv[3]]:Object.keys(model.场景)){
  const r=evaluate(event,site)
  console.log('\n## '+site+' · '+r.status+'\n\n'+r.detail+'\n')
  for(const h of r.hits||[])console.log('候选路径　'+h.path.join(' → ')+'\n\n关联页面　'+(h.titles.join('、')||'未定位，请复核来源')+'\n')
  for(const q of r.proof||[])console.log('- '+q)
 }
}
}
