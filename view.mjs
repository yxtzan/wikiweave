export function render(db){
return `<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${process.env.WIKI_HOME?'知识工作台':'森屿书房'} · 知识地图</title>
<style>*{box-sizing:border-box}body{background:#f5f4ed;color:#193e35;font:16px/1.75 system-ui;margin:auto;max-width:1110px;padding:4vw}header{border-bottom:1px solid #b6c4b9;display:flex;justify-content:space-between;align-items:center;padding-bottom:20px;flex-wrap:wrap}small{font:13px monospace;letter-spacing:1px;color:#59756a}h1{font: bold 36px serif;margin:12px 0}main{display:grid;grid-template-columns:225px 1fr;gap:4vw;margin:30px 0}button,a{color:#216354;font:inherit;cursor:pointer}button{border:none;background:transparent;padding:8px 14px;border-radius:7px}nav button{display:block;width:100%;text-align:left}button:hover,.on{background:#195845;color:white}input{background:#fffefa;width:100%;border:1px solid #c3cbc1;padding:12px;margin-bottom:12px;border-radius:6px}article{background:#fffefa;border:1px solid #dce0d6;border-radius:12px;padding:3vw}blockquote{border-left:3px solid #d99f59;margin:8px 0 22px;padding-left:16px;font-size:14px;color:#556861}h2{margin:0;font-size:29px}h3{font-size:15px;border-top:1px solid #ddd;padding-top:18px}summary{cursor:pointer;margin-top:12px}footer{color:#687a71;font-size:14px}@media(max-width:650px){main{display:block}nav button{display:inline-block;width:auto}article{margin-top:18px;padding:20px}}</style>
<header><div><small>FOREST LIBRARY　/　LLM WIKI　01</small><h1>${process.env.WIKI_HOME?'知识工作台':'森屿书房'} · 知识地图</h1></div><div id="stat"></div></header>
<main><nav><input placeholder="搜索页面或事实" aria-label="搜索" id="search"><div id="list"></div></nav><article id="page"></article></main><footer>本地快照 · 虚构教学资料　/　搜索在本机完成，无模型调用。<details><summary>编译记录与来源</summary><div id="historyList"></div></details></footer>
<script>
const db=${JSON.stringify(db).replaceAll('<','\\u003c')},P=db.pages,K=Object.keys(P),el=id=>document.getElementById(id)
function add(a,b,c){let e=document.createElement(b);e.textContent=c;a.append(e);return e}
function btn(a,k){let b=add(a,'button',k);b.onclick=()=>show(k);return b}
let now
function menu(){let a=el('list');a.replaceChildren();for(let k of K)if(JSON.stringify(P[k]).includes(el('search').value.trim()))btn(a,k).className=now===k?'on':'';if(!a.children.length)a.textContent='没有匹配页'}
function show(k){if(!k)return;now=k;menu();let a=el('page');a.replaceChildren();add(a,'small','知识页　/　'+P[k].facts.length+' 条事实');add(a,'h2',k)
for(let f of P[k].facts){add(a,'p',f.text);for(let [id,q] of f.refs){let b=add(a,'blockquote','');add(b,'a',id).href='raw/'+id+'.md';add(b,'span','　'+q)}}
for(let [name,ks] of [['关联页面',P[k].links],['链接到这里',K.filter(t=>P[t].links.includes(k))]]){add(a,'h3',name);if(!ks.length)add(a,'small','暂无');ks.forEach(t=>btn(a,t))}}
el('stat').textContent=db.log.length+' 份原文　/　'+K.length+' 个页面'
for(let l of db.log){let a=add(el('historyList'),'p','');add(a,'a',l.id).href='raw/'+l.id+'.md';add(a,'span','　'+l.reason);l.changed.forEach(k=>btn(a,k))}
el('search').oninput=menu;show(P['松风室']?'松风室':K[0])
</script></html>`
}
