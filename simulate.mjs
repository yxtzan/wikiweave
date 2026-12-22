import fs from 'node:fs'
import assert from 'node:assert/strict'
import {evaluate} from './graph.mjs'
const sites=Object.fromEntries(['甲馆','乙馆','丙馆'].map(k=>[k,evaluate('闸机断电',k)]))
for(const r of Object.values(sites))assert(r.proof.includes('S01 所有预约均须在开始后十五分钟内签到，逾时自动释放。'),'规则变化，请重新核对签到时限')
function simulate(sites,site,start,off,on,arrival=start){
 function minutes(s){
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(s))throw Error('时间格式应为 HH:MM')
  return +s.slice(0,2)*60 + +s.slice(3)
 }
 const [a,b,c,d]=[start,off,on,arrival].map(minutes)
 const end=a+15,first=Math.max(a,d)
 if(c<=b||end>=1440)throw Error('请选择同一天的时间，恢复须晚于断电，签到期限不能跨日')
 if(!Object.hasOwn(sites,site))throw Error('未知场馆')
 const graph=sites[site].status
 const clock=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')
 const result=(status,detail)=>({status,detail,deadline:clock(end),graph})
 if(first>end)return result('到达已超时','即使不断电，到达时也已超过期限。')
 const down=b<=first&&first<c
 const mobile=down&&graph==='有替代渠道'
 const earliest=down&&!mobile?c:first
 const uncertain=down&&!['存在风险','有替代渠道'].includes(graph)
 if(earliest<end)return result('有签到机会',clock(earliest)+' 可通过'+(mobile?'手机确认':'刷卡核验')+'，距截止还有 '+(end-earliest)+' 分钟。'+(uncertain?'其他渠道可能更早可用。':''))
 if(earliest===end)return result('临界待确认','已知渠道恰在截止时刻可用，需核对截止秒和释放顺序。'+(uncertain?'另需核实备用渠道。':''))
 if(uncertain)return result('渠道待核实','刷卡来不及，需核实是否可以代签或使用其他渠道。')
 return result('无法按时签到','到达后一直无法刷卡，恢复比期限晚 '+(c-end)+' 分钟。按原规则存在自动释放风险。')
}
export const run=(...args)=>simulate(sites,...args)
if(import.meta.main){
const args=process.argv.slice(2)
if(args[0]==='--test'){
 const test=(site,b,c,d)=>run(site,'09:00',b,c,d).status
 for(const [site,b,c,d,expected] of [
 ['甲馆','09:00','09:05','09:00','有签到机会'],
 ['甲馆','09:00','09:30','09:00','无法按时签到'],
 ['甲馆','09:20','09:40','09:00','有签到机会'],
 ['甲馆','09:00','09:15','09:00','临界待确认'],
 ['乙馆','09:00','09:30','09:00','有签到机会'],
 ['丙馆','09:00','09:30','09:00','渠道待核实'],
 ['甲馆','09:05','09:30','09:06','无法按时签到'],
 ['甲馆','09:05','09:30','09:00','有签到机会'],
 ['甲馆','09:05','09:30','09:16','到达已超时'],
 ['甲馆','08:30','09:00','08:50','有签到机会']
 ])assert.equal(test(site,b,c,d),expected)
 assert.throws(()=>test('甲馆','09:45','09:00'))
 assert.throws(()=>test('甲馆','25:00','09:00'))
 assert.throws(()=>run('甲馆','23:50','23:51','23:55'))
 console.log('10 个业务场景和 3 个异常输入通过')
}else if(args[0]==='--build'){
 const file=f=>new URL(f,import.meta.url)
 const html=fs.readFileSync(file('simulation/template.txt'),'utf8').replace('/*RULE*/',()=>simulate.toString()+'\nconst sites='+JSON.stringify(sites).replaceAll('<','\\u003c')+';')
 new Function(html.split('<script>')[1].split('</script>')[0])
 fs.writeFileSync(file('simulation/签到实验室.html'),html)
}else console.log(run(...(args.length?args:['甲馆','09:00','09:00','09:30'])))
}
