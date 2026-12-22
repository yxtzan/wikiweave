import fs from 'node:fs'
import assert from 'node:assert/strict'
import {search} from '../impact.mjs'
import {evaluate} from '../graph.mjs'
import {run} from '../simulate.mjs'
const file=f=>new URL(f,import.meta.url)
const rows=f=>fs.readFileSync(file(f+'.tsv'),'utf8').trim().split(/\r?\n/).slice(1).map(x=>x.split('\t'))
const queries=rows('标注').map(([q,y,why])=>{
 const matches=search(q).result.filter(r=>r.title==='签到')
 const literal=matches.some(r=>r.keys.some(k=>k.startsWith('原词')))
 const graph=evaluate(q,'甲馆').hits?.some(h=>h.titles.includes('签到'))
 return [q,why,y,...[literal,matches.length,matches.length||graph].map(x=>x?'是':'否')]
})
const time=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
const cases=[]
for(const [site,b,c,d,y,why] of rows('时序')){
 const g=evaluate('闸机断电',site).status
 const prior={'存在风险':'阻断','有替代渠道':'未阻断','待核实':'待核实'}[g]
 for(const t of [540,719,865,1320]){
 const clocks=[0,b,c,d].map(x=>time(t+Number(x)))
 const r=run(site,...clocks)
 const actual={'无法按时签到':'阻断','到达已超时':'未阻断','有签到机会':'未阻断','临界待确认':'待核实','渠道待核实':'待核实'}[r.status]
 assert(prior&&actual)
 cases.push([site,...clocks,why,y,prior,actual,r.status])
 }}
assert.equal(queries.length,20)
assert.equal(cases.length,80)
const rate=(x,n)=>n?(100*x/n).toFixed(1)+'%':'—'
const table=(head,data)=>[head,head.map(()=> '---'),...data].map(r=>'| '+r.join(' | ')+' |').join('\n')
function score(name,data,i,j,pos){
 const n=(a,b)=>data.filter(r=>(r[i]===pos)===a&&(r[j]===pos)===b).length
 const tp=n(true,true),fp=n(false,true),fn=n(true,false),tn=n(false,false)
 assert.equal(tp+fp+fn+tn,data.length)
 return [name,tp,fp,fn,tn,rate(tp,tp+fp),rate(tp,tp+fn),rate(fp,fp+tn),rate(fn,fn+tp)]
}
const head=['方法','命中','误报','漏报','正确排除','精确率','召回率','误报率','漏报率']
const known=cases.filter(r=>r[6]!=='待核实')
let report=['# 第五课 · 森屿书房评测','100 次合成测试，包含 20 条通知和 20 个时间模板各跑 4 个时段。共 40 个基础样例。以下两项任务分开计分。',
'## 1　甲馆收到通知，需要复核签到时限或逾时释放规则吗？',
'只看是否找到签到页。以找到就提醒为策略，比较连续双字、再加业务词表、再并入图谱路径。图谱只按原始通知精确匹配事件名。',
table(head,['双字','加词表','再加图谱'].map((s,i)=>score(s,queries,2,i+3,'是'))),
'## 2　已知闸机断电，它是否让原本能签到的人失去机会？',
'只对有确定预期的 '+known.length+' 例计算阻断指标。图谱直接报警策略仅在全部渠道受阻时报警，不检查时间。待核实不触发阻断警报，单独统计。未阻断也包括本来就迟到。',
table(head,[score('图谱直接报警',known,6,7,'阻断'),score('加入时间计算',known,6,8,'阻断')]),
table(['方法','三分类正确','应复核且转复核','可判定却转复核'],[7,8].map(j=>[j===7?'图谱':'图谱与时间',cases.filter(r=>r[6]===r[j]).length+'/80',cases.filter(r=>r[6]==='待核实'&&r[j]===r[6]).length+'/'+(80-known.length),known.filter(r=>r[j]==='待核实').length+'/'+known.length])),
'## 通知逐条对照',table(['通知','依据','预期','双字','加词表','加图谱'],queries),
'## 时序逐条对照',table(['场馆','开始','断电','恢复','到达','依据','预期','图谱','加时间','解释'],cases)].join('\n\n')
fs.writeFileSync(file('评测报告.md'),report+'\n')
console.log(report.split('## 通知')[0])
