// 練習本第三批題型（v1.24.0）：接不歸、點眼、做活。只往後加：node tools/gen_book3.js → book_data4.json → python3 tools/append_book.py book_data4.json
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'gen_book.js'),'utf8');
eval(src.split('const PLAN=')[0].split('\n').filter(l=>!l.startsWith('const fs=')).join('\n').replace(/^const /gm,'var ').replace(/^let /gm,'var '));
seed=+process.argv[2]||20261223;
const hh=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');const OLD=JSON.parse(hh.match(/const WBQ=(\[.*?\]);\n/s)[1]);
for(const q of OLD){const s=parse(q[2].split('/'));SEEN.add(key(s)+'|'+q[3].type)}
function tfRand(s){const n=s.n,tf=ri(8);if(!tf)return;const r=rows(s),g2=Array.from({length:n},()=>Array(n).fill('.'));r.forEach((row,y)=>[...row].forEach((ch,x)=>{const q=symPt(tf,n,[x,y]);g2[q[1]][q[0]]=ch}));s.g=parse(g2.map(z=>z.join(''))).g}
// 眼位：靠角或靠邊的一小塊空點，外面一圈防守方，再外面一圈攻方
function eyeShape(def,size){const n=7,s=empty(n),att=3-def;const st=rnd()<.6?ri(n):(ri(3))*n;const set=new Set([st]);let guard=0;
  while(set.size<size&&guard++<60){const p=pick([...set]);const q=pick(nb(n,p));if(((q/n)|0)<=3&&(q%n)<=n-1)set.add(q)}
  if(set.size!==size)return null;
  const ring=new Set();for(const p of set){const x=p%n,y=(p/n)|0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=n||Y>=n)continue;const q=X+Y*n;if(!set.has(q))ring.add(q)}}for(const p of ring)s.g[p]=def;
  for(const p of ring)for(const q of nb(n,p))if(!set.has(q)&&!ring.has(q))s.g[q]=att;
  return{s,set:[...set]}}
function genVital(lv){const r=eyeShape(W,3+ri(lv>=3?5:3));if(!r)return;const s=r.s,n=7;
  if(rnd()<(lv>=3?.45:.2)){const p=pick(r.set);s.g[p]=rnd()<.5?B:W}
  tfRand(s);if(!legal(s))return;const wg=groups(s,W);if(wg.length!==1)return;if(groups(s,B).some(g=>g.libs.length<3))return;
  const a=wg[0].at;if(!lifeKill(s,a,B,B))return;if(lifeKill(s,a,B,W))return;// 黑先殺、白先活
  add('點眼',lv,s,{type:'vital',at:xy(n,a)},{say:'點眼：白棋的眼位還不夠大。下在眼位的要點，白棋就做不出兩隻眼。'})}
function genLive(lv){const r=eyeShape(B,3+ri(lv>=3?5:3));if(!r)return;const s=r.s,n=7;
  if(rnd()<(lv>=3?.45:.2)){const p=pick(r.set);s.g[p]=rnd()<.5?W:B}
  tfRand(s);if(!legal(s))return;const bg=groups(s,B);if(bg.length!==1)return;if(groups(s,W).some(g=>g.libs.length<3))return;
  const a=bg[0].at;if(!lifeKill(s,a,W,W))return;if(lifeKill(s,a,W,B))return;// 白先殺、黑先活
  add('做活',lv,s,{type:'live',at:xy(n,a)},{say:'做活：黑棋被包圍了。下在眼位的要點，做出兩隻眼。'})}
// 接不歸：叫吃以後，白棋接上去還是只剩一口氣
function genOio(lv){const n=7,s=empty(n),w=3+ri(3),hh=2+ri(2),ox=rnd()<.5?1+ri(n-w-1):0;
  for(let y=0;y<hh;y++)for(let x=0;x<w;x++)if(rnd()<.8)s.g[(ox+x)+y*n]=rnd()<.55?W:B;
  for(let x=0;x<w+2;x++){const X=ox+x-1,Y=hh;if(X>=0&&X<n&&rnd()<.65)s.g[X+Y*n]=B}
  tfRand(s);if(!legal(s)||minLibs(s,W)<2||minLibs(s,B)<2)return;if(bestCapture(s,B).b)return;
  for(const g of groups(s,W)){if(g.libs.length!==2||g.stones.length>8)continue;const cand=near(s,g.stones,2),ok=[];let bad=false;
    for(const i of cand){const t=move(s,i,B);if(typeof t!=='string'&&kills(t,g.at,B,W,12,{n:0})){ok.push(i);if(ok.length>1){bad=true;break}}}
    if(bad||ok.length!==1)continue;const t=move(s,ok[0],B);if(t.captured.length)continue;const tg=group(t,g.at);if(tg.libs.length!==1)continue;if(group(t,ok[0]).libs.length<1)continue;
    const L=tg.libs[0],e=move(t,L,W);if(typeof e==='string')continue;const eg=group(e,L);if(eg.libs.length!==1)continue;
    const sk=skillOf(s,t,ok[0],B);if(sk&&(sk.k==='征子'||sk.k==='撲'))continue;
    if(add('接不歸',lv,s,{type:'kill',at:xy(n,g.at),d:12},{say:'接不歸：叫吃白棋。白棋就算接上去，還是只剩一口氣，整串被吃掉。'}))return}}
const PLAN=[[genOio,[3],40],[genVital,[2],20],[genVital,[3],25],[genLive,[2],20],[genLive,[3],25]];
for(const[f,args,want]of PLAN){const before=OUT.length,t0=Date.now();let tries=0;while(OUT.length-before<want&&tries<3000000&&Date.now()-t0<(+process.argv[3]||120000)){tries++;f(...args)}
  console.log((OUT[before]||{}).tag||f.name,args,'got',OUT.length-before,'/',want,'tries',tries,'ms',Date.now()-t0)}
fs.writeFileSync(path.join(__dirname,process.env.OUT||'book_data4.json'),JSON.stringify(OUT));console.log('total',OUT.length);
