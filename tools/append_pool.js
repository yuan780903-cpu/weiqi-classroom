// 技巧題庫（POOL）加題：從出題程式的新輸出挑題，去掉和練習本／技巧題重複的（含 8 種翻轉），
// 確認 8 種翻轉都只有唯一解，再「接在 POOL 最後面」（POOL 題號是存檔用的，不能插隊、不能重排）。
// 用法：node tools/append_pool.js pool_a.json pool_b.json pool_c.json
const fs=require('fs'),path=require('path');
const F=path.join(__dirname,'..','index.html');let h=fs.readFileSync(F,'utf8');
eval(h.split('// ===CORE-START===')[1].split('// ===CORE-END===')[0].replace(/^(const|let) /gm,'var '));
const pStart=h.indexOf('const POOL=['),pEnd=h.indexOf('\n];\n// 影片教學',pStart);
// POOL 在 CORE 裡，上面 eval 已經載入
// WBQ 也在 CORE 裡
const QUOTA={'吃子':8,'逃跑':6,'連接':5,'吃大的':5,'雙叫吃':8,'征子':7,'門吃':6,'撲':5,'對殺':6,'切斷':6,'打劫':4,'枷吃':6,'接不歸':5,'點眼':6,'做活':4};
const ORDER=Object.keys(QUOTA);
function skey(board,task){const n=board.length;let best=null;for(let k=0;k<8;k++){const g=Array.from({length:n},()=>Array(n).fill('.'));board.forEach((r,y)=>[...r].forEach((ch,x)=>{const q=symPt(k,n,[x,y]);g[q[1]][q[0]]=ch}));const s=g.map(r=>r.join('')).join('/');if(best===null||s<best)best=s}return best+'|'+task.type}
const SEEN=new Set([...POOL.map(p=>skey(p.board,p.task)),...WBQ.map(q=>skey(q[2].split('/'),q[3]))]);
const cand=[].concat(...process.argv.slice(2).map(f=>JSON.parse(fs.readFileSync(path.join(__dirname,f),'utf8'))));
const want={'雙叫吃':'雙叫吃','征子':'征子','門吃':'門吃','撲':'撲'};
const got={},out=[];
// 難度由淺到深各挑一些：同一類先挑 lv 小的，再挑大的，平均分配
for(const tag of ORDER){const pool=cand.filter(q=>q.tag===tag).sort((a,b)=>a.lv-b.lv);const lvs=[...new Set(pool.map(q=>q.lv))];let i=0;got[tag]=0;
  const byLv=lvs.map(l=>pool.filter(q=>q.lv===l));
  while(got[tag]<QUOTA[tag]&&byLv.some(a=>a.length)){const a=byLv[i++%byLv.length];if(!a.length)continue;const q=a.shift();
    const k=skey(q.board,q.task);if(SEEN.has(k))continue;
    let ok=true;for(let t=0;t<8;t++){const z=tfPuzzle(q,t);if(solutions(z.task,parse(z.board)).length!==1){ok=false;break}}
    if(ok&&want[tag]){const s=parse(q.board);for(const i2 of solutions(q.task,s)){const sk=skillOf(s,move(s,i2,B),i2,B);if(!sk||(sk.k!==want[tag]&&!(tag==='征子'&&sk.k==='門吃')))ok=false}}
    if(!ok)continue;SEEN.add(k);got[tag]++;out.push(q)}}
const lit=o=>JSON.stringify(o).replace(/"([a-z]+)":/g,'$1:').replace(/"/g,"'");
const txt=out.map(q=>` {tag:'${q.tag}',say:${JSON.stringify(q.say).replace(/^"|"$/g,"'")},board:${lit(q.board)},task:${lit(q.task)}}`).join(',\n');
h=h.slice(0,pEnd)+',\n'+txt+h.slice(pEnd);
fs.writeFileSync(F,h);console.log('old',POOL.length,'added',out.length,'total',POOL.length+out.length,JSON.stringify(got));
