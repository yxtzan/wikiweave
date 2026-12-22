import fs from 'node:fs'
import assert from 'node:assert/strict'
const graph={
 '函数变化率':['求两个量的比','辨认变化量'],
 '图形相似比':['求两个量的比','对应边顺序'],
 '平均速度':['求两个量的比','路程与时间'],
 '求两个量的比':['分数除法'],
 '分数除法':[],'辨认变化量':[],'对应边顺序':[],'路程与时间':[]
}
// Edges apply to the selected items, not every problem in a subject.
const bank=[
 ['F1','函数变化率','x 增加 1/4，y 增加 3/4。求一次函数的斜率。','3','斜率 = Δy ÷ Δx = 3/4 ÷ 1/4 = 3。'],
 ['G1','图形相似比','甲、乙两幅相似图形的对应边长分别是 2/3 米、1/3 米。求甲与乙的相似比，用数值表示。','2','按甲与乙的顺序，2/3 ÷ 1/3 = 2。'],
 ['V1','平均速度','骑行 3/5 千米用时 1/10 小时，平均速度是多少千米每小时？','6','路程 ÷ 时间 = 3/5 ÷ 1/10 = 6。'],
 ['D1','分数除法','计算 3/4 ÷ 1/2。','3/2','除以 1/2 等于乘 2，得 3/2。'],
 ['D2','分数除法','计算 2/5 ÷ 4/15。','3/2','2/5 × 15/4 = 3/2。'],
 ['D3','分数除法','计算 5/6 ÷ 10/9。','3/4','5/6 × 9/10 = 3/4。'],
 ['R1','求两个量的比','红绳长 8 米，蓝绳长 2 米。红绳长度是蓝绳的几倍？','4','求红绳相对蓝绳的倍数，用 8 ÷ 2。'],
 ['R2','求两个量的比','有 3 杯果汁和 9 杯水，果汁杯数是水的几倍？','1/3','先确定比较顺序，果汁杯数 ÷ 水杯数。'],
 ['F2','函数变化率','x 增加 2/3，y 增加 5/6。求一次函数的斜率。','5/4','Δy ÷ Δx = 5/6 × 3/2 = 5/4。'],
 ['G2','图形相似比','甲、乙两张相似照片宽分别为 3/8 米和 1/4 米。求甲与乙的宽度比，用数值表示。','3/2','甲宽 ÷ 乙宽 = 3/8 × 4 = 3/2。'],
 ['V2','平均速度','步行 5/8 千米用时 1/4 小时，平均速度是多少千米每小时？','5/2','路程 ÷ 时间 = 5/8 × 4 = 5/2。']
].map(([id,topic,text,key,why])=>({id,topic,text,key,why}))
const get=id=>bank.find(q=>q.id===id)
const learners={demo:'样例 A',practice:'自主练习'}
function fraction(s){
 assert(typeof s==='string'&&/^-?\d{1,7}(?:[./]\d{1,7})?$/.test(s),'请输入数字、小数或分数，例如 3/2')
 if(s.includes('.'))return [BigInt(s.replace('.','')),10n**BigInt(s.split('.')[1].length)]
 const [a,b='1']=s.split('/')
 assert(+b!==0,'分母不能为零')
 return [BigInt(a),BigInt(b)]
}
function grade(id,value){
 const q=get(id)
 assert(q,'题号无效')
 const [a,b]=fraction(value),[c,d]=fraction(q.key)
 return a*d===b*c
}
function prerequisites(t,seen=new Set()){
 for(const next of graph[t])if(!seen.has(next)){seen.add(next);prerequisites(next,seen)}
 return seen
}
export function analyze(events){
 const rows=events.map((e,i)=>{
  const q=get(e.id)
  return {...e,...q,ref:'E'+(i+1),ok:grade(e.id,e.value)}
 })
 const latest=new Map(rows.map(e=>[e.id,e]))
 const unique=[...latest.values()]
 const wrong=[...new Set(unique.filter(e=>!e.ok&&/^[FGV]/.test(e.id)).map(e=>e.topic))]
 const common=Object.keys(graph).filter(t=>wrong.filter(w=>prerequisites(w).has(t)).length>=2)
 const probes=unique.filter(e=>e.id.startsWith('D'))
 const n=probes.length,bad=probes.filter(e=>!e.ok).length
 const ratio=unique.filter(e=>e.id.startsWith('R'))
 const transfer=unique.filter(e=>/^[FGV]2/.test(e.id))
 let status='收集证据',reason='先做三道不同情境的应用题。单个错误可能来自读题、列式或计算。'
 if(common.length){status='待验证';reason='至少两类错题都要确定比较顺序并完成分数除法。先去掉题目情境，单独检查计算。'}
 if(n===1){status='需要复测';reason='目前只有一道独立计算题，换一道题再看。同一题重复作答只计最新一次。'}
 if(n>=2){
  if(bad>=2){status='优先复习分数除法';reason='至少两道不同的纯计算题答错。先检查有没有把除数换成倒数，再回到应用题。'}
  else if(!bad){status='暂不支持计算薄弱';reason='独立计算题都答对了。接下来检查能否选对被除数和除数。'}
  else{status='计算表现有波动';reason='计算题有对有错，证据不足以断定原因。可再做一道不同的计算题。'}
 }
 if(ratio.length)reason+=ratio.some(e=>!e.ok)?' 比较顺序练习也出现错误，建议先标清“谁是谁的几倍”。':' 已答的比较顺序题正确，可以回到具体情境验证。'
 if(transfer.length)reason+=' 新情境题答对 '+transfer.filter(e=>e.ok).length+'/'+transfer.length+' 道。'
 const order=common.length||n?['D1','D3',...(bad?['D2']:[]),'R1','R2','V2','F2','G2','F1','G1','V1','D2']:bank.map(q=>q.id)
 const next=order.find(id=>!latest.has(id))||unique.find(e=>!e.ok)?.id||'F1'
 if(n>=2&&!bad&&ratio.length>=2&&ratio.every(e=>e.ok)){
  status='回到应用题验证'
  reason='独立计算与比较顺序练习均答对。检查能否把文字条件转为算式，再验证新题。'
  if(transfer.length)reason+=' 新情境答对 '+transfer.filter(e=>e.ok).length+'/'+transfer.length+' 道。'
 }
 return {rows,wrong,common,status,reason,next,latest:unique,graph,questions:bank.map(({id,topic,text})=>({id,topic,text}))}
}
const base='students'
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'))
function write(p,s){fs.writeFileSync(p+'.tmp',s);fs.renameSync(p+'.tmp',p)}
export async function student({op,profile,id,value,revision},run){
 assert(Object.hasOwn(learners,profile)&&typeof profile==='string','无效档案')
 const dir=base+'/'+profile
 fs.mkdirSync(dir,{recursive:true})
 const file=dir+'/events.json'
 if(!fs.existsSync(file)){
  const seed=profile==='demo'?[['F1','1/3'],['G1','1/2'],['V1','1/6']].map(([id,value])=>({id,value,time:'虚构样例'})):[]
  write(file,JSON.stringify(seed))
 }
 const events=read(file)
 if(op!=='student')assert(revision===events.length,'记录已更新，请刷新页面')
 if(op==='student-answer'){
  grade(id,value)
  events.push({id,value,time:new Date().toISOString()})
  write(file,JSON.stringify(events,null,2))
 }
 const data=analyze(events)
 const noteFile=dir+'/note.json'
 let note=fs.existsSync(noteFile)?read(noteFile):null
 if(op==='student-note'){
  assert(events.length,'请先答题')
  const prompt='你是教学助理，只做数据归纳，禁止使用工具。用中文输出严格 JSON {"finding":"观察","uncertainty":"还缺少的证据","suggestion":"一条具体练习建议","refs":["E1"]}。仅根据最新作答，区分事实、假设与反证，尤其留意答错时是否反复取倒数，不推断学生身份，不下能力定论。refs 只用实际的最新记录编号。不要泄露未答题答案。'+JSON.stringify({latest:data.latest,common:data.common})
  const result=await run(process.env.WIKI_CLI||'codex.exe',['exec','--ignore-user-config','--ephemeral','--skip-git-repo-check','--sandbox','read-only','-c','features.shell_tool=false','-c','model_reasoning_effort="low"','-'],prompt)
  const x=JSON.parse(result.replace(/^\x60{3}(json)?|\x60{3}$/g,'').trim())
  assert([x.finding,x.uncertainty,x.suggestion].every(t=>typeof t==='string'&&t.trim())&&Array.isArray(x.refs)&&x.refs.length&&x.refs.every(r=>data.latest.some(e=>e.ref===r)),'模型引用无法验证')
  assert(read(file).length===events.length,'作答已经变化，需重新整理')
  note={finding:x.finding,uncertainty:x.uncertainty,suggestion:x.suggestion,refs:x.refs,revision:events.length}
  write(dir+'/review-'+events.length+'.json',JSON.stringify(note,null,2))
  write(noteFile,JSON.stringify(note,null,2))
 }
 const md=['# '+learners[profile]+' · 个人知识页',data.status,data.reason,'## 知识点与证据',...Object.keys(graph).map(t=>'### '+t+'\n\n先修：'+(graph[t].join('、')||'无')+'\n\n'+(data.latest.filter(e=>e.topic===t).map(e=>e.ref+' '+e.text+' 作答 '+e.value+' '+(e.ok?'正确':'错误')).join('\n\n')||'暂无直接作答'))]
 if(note?.revision===events.length)md.push('## 模型复盘',note.finding,note.uncertainty,note.suggestion,note.refs.join('、'))
 md.push('## 历史',...data.rows.map(e=>e.ref+' · '+e.id+' · '+e.value+' · '+e.time))
 write(dir+'/个人知识页.md',md.join('\n\n'))
 return {...data,note,profile,markdown:md.join('\n\n')}
}
