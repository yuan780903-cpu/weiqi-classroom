// 練習本出題程式：用 index.html 的 CORE（走子、吃子、讀棋）隨機擺題，只留「唯一解」而且技巧判斷相符的題目。
// 用法：node tools/gen_book.js [每類目標數倍率]  → 輸出 tools/book_data.json
const fs=require('fs'),path=require('path');
const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const core=h.split('// ===CORE-START===')[1].split('// ===CORE-END===')[0];
eval(core.replace(/^const /gm,'var ').replace(/^let /gm,'var '));
let seed=+process.env.SEED||20261220;function rnd(){seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}  // mulberry32
const ri=n=>Math.floor(rnd()*n),pick=a=>a[ri(a.length)];
const rows=s=>{const r=[];for(let y=0;y<s.n;y++){let t='';for(let x=0;x<s.n;x++){const v=s.g[x+y*s.n];t+=v===B?'X':v===W?'O':'.'}r.push(t)}return r};
const xy=(n,i)=>[i%n,(i/n)|0];
function legal(s){for(let i=0;i<s.g.length;i++)if(s.g[i]&&!group(s,i).libs.length)return false;return true}
function groups(s,c){const seen=new Set(),out=[];for(let i=0;i<s.g.length;i++)if(s.g[i]===c&&!seen.has(i)){const g=group(s,i);g.stones.forEach(z=>seen.add(z));g.at=i;out.push(g)}return out}
function minLibs(s,c){return Math.min(99,...groups(s,c).map(g=>g.libs.length))}
function near(s,stones,d){const n=s.n,r=new Set();for(const p of stones){const[x,y]=xy(n,p);for(let dy=-d;dy<=d;dy++)for(let dx=-d;dx<=d;dx++){const X=x+dx,Y=y+dy;if(X>=0&&Y>=0&&X<n&&Y<n&&s.g[X+Y*n]===E)r.add(X+Y*n)}}return[...r]}
function poly(n,size,start){const st=[start],set=new Set([start]);let guard=0;while(set.size<size&&guard++<50){const p=pick([...set]),q=pick(nb(n,p));if(!set.has(q))set.add(q)}return[...set]}
const key=s=>{// 正規化（8 種對稱取最小），避免重複題
  const n=s.n,r=rows(s);let best=null;for(let k=0;k<8;k++){const g=Array.from({length:n},()=>Array(n).fill('.'));r.forEach((row,y)=>[...row].forEach((ch,x)=>{const q=symPt(k,n,[x,y]);g[q[1]][q[0]]=ch}));const t=g.map(z=>z.join('')).join('/');if(!best||t<best)best=t}return best};
const SEEN=new Set(),OUT=[];
function add(tag,lv,s,task,extra){const k=key(s)+'|'+task.type;if(SEEN.has(k))return false;
  const sol=solutions(task,s);if(sol.length!==1)return false;
  SEEN.add(k);OUT.push(Object.assign({tag,lv,board:rows(s),task},extra||{}));return true}
function randomFill(s,cnt,avoid){for(let k=0;k<cnt;k++){const i=ri(s.g.length);if(s.g[i]!==E||(avoid&&avoid.has(i)))continue;s.g[i]=rnd()<.5?B:W}}
// ── 吃子：白棋一塊剩一口氣
function genCapture(lv){const n=7,s=empty(n),size=lv===1?1+ri(2):2+ri(3);let at=ri(n*n);if(lv===1&&rnd()<.5){const e=[0,n-1,n*(n-1),n*n-1];at=rnd()<.5?pick(e):ri(n)}
  const st=poly(n,size,at);if(st.length!==size)return;st.forEach(p=>s.g[p]=W);const L=group(s,st[0]).libs;if(L.length<2)return;const keep=pick(L);
  for(const p of L)if(p!==keep)s.g[p]=B;
  if(lv>=2){const av=new Set([keep,...near(s,st,1)]);randomFill(s,3+ri(4),av)}
  if(!legal(s))return;if(minLibs(s,B)<2)return;
  // 其他白塊不能也剩一口氣（除非是「吃大的」題）
  if(groups(s,W).filter(g=>g.libs.length===1).length!==1)return;
  const say=size===1?(lv===1?'白子只剩一口氣。黑棋下一手，吃掉它。':'找到白子的最後一口氣。'):`${size} 顆白子連在一起，只剩一口氣。吃掉它們。`;
  add('吃子',lv,s,{type:'capture'},{say})}
// ── 逃跑：黑子被叫吃
function genEscape(lv){const n=7,s=empty(n),size=lv===1?1:1+ri(2),at=7+ri(35);const st=poly(n,size,at);if(st.length!==size)return;st.forEach(p=>s.g[p]=B);
  const L=group(s,st[0]).libs;if(L.length<3)return;const keep=pick(L);for(const p of L)if(p!==keep)s.g[p]=W;
  if(lv>=2)randomFill(s,2+ri(4),new Set([keep,...near(s,st,1)]));
  if(!legal(s))return;const wg=groups(s,W);if(groups(s,B).filter(g=>g.libs.length===1).length!==1)return;
  const task={type:'escape',at:xy(n,st[0])},sol=solutions(task,s);if(sol.length!==1)return;
  const t=move(s,sol[0],B);if(group(t,st[0]).libs.length<3)return;if(kills(t,st[0],W,W,14,{n:0}))return;
  const capOpt=wg.some(g=>g.libs.length===1);
  add('逃跑',lv,s,task,{say:capOpt?'黑子被叫吃了。逃跑，或是吃掉叫吃你的白子。':'黑子被叫吃了。往哪裡長，才能多出好幾口氣？'})}
// ── 連接：兩塊黑棋斜對角，有一個斷點
function genConnect(lv){const n=7,s=empty(n),x=1+ri(n-3),y=1+ri(n-3),a=x+y*n,b=a+n+1;s.g[a]=B;s.g[b]=B;const c1=a+1,c2=a+n;const cut=rnd()<.5?c1:c2,con=cut===c1?c2:c1;s.g[cut]=W;
  randomFill(s,2+ri(lv*2),new Set([con,a,b,cut]));if(!legal(s)||minLibs(s,B)<2||minLibs(s,W)<2)return;
  const task={type:'connect',a:xy(n,a),b:xy(n,b)};const sol=solutions(task,s);if(sol.length!==1)return;const t=move(s,sol[0],B);if(group(t,a).libs.length<3)return;
  add('連接',lv,s,task,{say:'兩塊黑棋快被切斷了。下一手把它們連起來。'})}
// ── 吃大的：兩塊白棋都剩一口氣
function genBig(lv){const n=7,s=empty(n);const make=size=>{const st=poly(n,size,ri(n*n));if(st.length!==size||st.some(p=>s.g[p]!==E))return null;st.forEach(p=>s.g[p]=W);return st};
  const A=make(1),Bb=make(2+ri(2));if(!A||!Bb)return;for(const st of[A,Bb]){const L=group(s,st[0]).libs;if(L.length<2)return;const keep=pick(L);for(const p of L)if(p!==keep&&s.g[p]===E)s.g[p]=B}
  if(!legal(s)||minLibs(s,B)<2)return;const a1=groups(s,W).filter(g=>g.libs.length===1);if(a1.length!==2)return;if(a1[0].libs[0]===a1[1].libs[0])return;
  const big=Math.max(...a1.map(g=>g.stones.length));if(big===Math.min(...a1.map(g=>g.stones.length)))return;
  add('吃大的',lv,s,{type:'capture',min:big},{say:'兩塊白棋都只剩一口氣。先吃大的那一塊。'})}
// ── 雙叫吃
function genDouble(lv){const n=7,s=empty(n),p=8+ri(33);const nbs=nb(n,p);if(nbs.length<4&&lv<3)return;const two=[];const opts=nbs.slice().sort(()=>rnd()-.5);two.push(opts[0],opts[1]);
  for(const w of two){s.g[w]=W;if(lv>=3&&rnd()<.5){const q=pick(nb(n,w).filter(z=>z!==p&&s.g[z]===E));if(q!=null)s.g[q]=W}}
  for(const w of two){const g=group(s,w),L=g.libs.filter(z=>z!==p);if(!L.length)return;const keep=pick(L);for(const z of L)if(z!==keep)s.g[z]=B}
  if(lv>=2)randomFill(s,1+ri(3),new Set([p,...near(s,two,1)]));
  if(!legal(s)||minLibs(s,B)<2||minLibs(s,W)<2)return;
  const task={type:'double'};const sol=solutions(task,s);if(sol.length!==1)return;const t=move(s,sol[0],B);const sk=skillOf(s,t,sol[0],B);if(!sk||sk.k!=='雙叫吃')return;
  if(groups(t,B).some(g=>g.libs.length===1))return;
  add('雙叫吃',lv,s,task,{say:'下一手同時叫吃兩塊白棋，白棋只能救一邊。'})}
// ── 讀棋題（征子、門吃、撲、對殺）：隨機擺子，找唯一能吃掉白塊的一手
function genKill(want,lv){const n=want==='征子'?9:7,s=empty(n);
  if(want==='征子'){const x=2+ri(n-4),y=2+ri(n-4),w=x+y*n;s.g[w]=W;const ns=nb(n,w);const i0=ri(4);const dirs=[[-1,0],[0,-1],[1,0],[0,1]];const a=dirs[i0],b=dirs[(i0+1)%4];s.g[(x+a[0])+(y+a[1])*n]=B;s.g[(x+b[0])+(y+b[1])*n]=B;
    // 讓白多一個鄰子或黑多一顆，增加變化
    if(lv>=2)randomFill(s,1+ri(4),new Set(near(s,[w],1)));}
  else{const cx=1+ri(n-2),cy=1+ri(n-2),R=2;const cnt=want==='撲'?8+ri(6):6+ri(6);for(let k=0;k<cnt;k++){const X=Math.max(0,Math.min(n-1,cx-R+ri(2*R+1))),Y=Math.max(0,Math.min(n-1,cy-R+ri(2*R+1)));if(want==='撲'&&rnd()<.5){/* 撲多半在邊角 */}s.g[X+Y*n]=rnd()<.5?B:W}
    if(want==='撲'){/* 往邊上靠 */}}
  if(!legal(s))return;if(minLibs(s,W)<2)return;if(want!=='對殺'&&minLibs(s,B)<2)return;if(want==='對殺'&&minLibs(s,B)<2)return;
  if(bestCapture(s,B).b)return;
  for(const g of groups(s,W)){if(g.libs.length!==2&&!(want==='對殺'&&g.libs.length===3))continue;if(g.stones.length>6)continue;
    const cand=near(s,g.stones,2),ok=[];let bad=false;
    for(const i of cand){const t=move(s,i,B);if(typeof t==='string')continue;if(kills(t,g.at,B,W,want==='征子'?30:14,{n:0})){ok.push(i);if(ok.length>1){bad=true;break}}}
    if(bad||ok.length!==1)continue;const t=move(s,ok[0],B),sk=skillOf(s,t,ok[0],B);const k=sk?sk.k:'對殺';
    if(k!==want)continue;if(want==='對殺'){const adjB=sideGroups(s,g,B);if(!adjB.some(h=>h.libs.length<=g.libs.length))continue}
    if(want==='征子'){let st=t,steps=0,a=g.at;for(;steps<12;steps++){const gg=group(st,a);if(gg.libs.length!==1)break;const L=gg.libs[0];const e=move(st,L,W);if(typeof e==='string')break;const gl=group(e,L).libs;if(gl.length!==2)break;let nx=null;for(const q of gl){const s2=move(e,q,B);if(typeof s2!=='string'&&kills(s2,L,B,W,30,{n:0})){nx=s2;break}}if(!nx)break;st=nx;a=L}if(steps<2)continue}
    const say={征子:'征子：一路叫吃，把白子趕到邊上。第一手從哪邊叫吃？',門吃:'門吃：白子用征子跑得掉。先把門關起來，讓它逃不出去。',撲:'撲：先送一顆給白棋吃，再把它們一起吃掉。',對殺:'對殺：黑白兩塊互相包圍，誰先把對方的氣緊完誰贏。'}[want];
    if(add(want,lv,s,{type:'kill',at:xy(n,g.at),d:want==='征子'?30:14},{say}))return}}
// ── 門吃：征子起手形，但路上有白子接應，只能把門關上
function genNet(lv){const n=9,s=empty(n),x=2+ri(n-4),y=2+ri(n-4),w=x+y*n;s.g[w]=W;const dirs=[[-1,0],[0,-1],[1,0],[0,1]];const i0=ri(4),a=dirs[i0],b=dirs[(i0+1)%4];
  s.g[(x+a[0])+(y+a[1])*n]=B;if(rnd()<.6)s.g[(x+b[0])+(y+b[1])*n]=B;
  const dx=-(a[0]+b[0]),dy=-(a[1]+b[1]);for(let k=0;k<1+ri(2);k++){const d=2+ri(3),X=x+dx*d+ri(3)-1,Y=y+dy*d+ri(3)-1;if(X>=0&&Y>=0&&X<n&&Y<n&&s.g[X+Y*n]===E)s.g[X+Y*n]=W}
  randomFill(s,ri(3),new Set(near(s,[w],1)));
  if(!legal(s)||minLibs(s,W)<2||minLibs(s,B)<2)return;const g=group(s,w);if(g.libs.length!==2)return;
  const cand=near(s,g.stones,2),ok=[];for(const i of cand){const t=move(s,i,B);if(typeof t!=='string'&&kills(t,w,B,W,14,{n:0})){ok.push(i);if(ok.length>1)return}}
  if(ok.length!==1)return;const t=move(s,ok[0],B),sk=skillOf(s,t,ok[0],B);if(!sk||sk.k!=='門吃')return;
  add('門吃',lv,s,{type:'kill',at:[x,y],d:14},{say:'門吃：白子用征子跑得掉。先把門關起來，讓它逃不出去。'})}
// ── 撲（倒撲）：p 四周都是白子，只有 q 一口氣；黑撲進 p，白提了以後整塊只剩 p 一口氣
function genDense(want,lv){const n=7,s=empty(n),w=3+ri(3),hh=2+ri(2),edge=rnd()<.5;const ox=edge?1+ri(n-w-1):0;
  // 在角上或邊上擺一團很密的棋（撲多半出現在邊角）
  for(let y=0;y<hh;y++)for(let x=0;x<w;x++)if(rnd()<.78)s.g[(ox+x)+y*n]=rnd()<.5?B:W;
  for(let x=0;x<w+2;x++){const X=ox+x-1,Y=hh;if(X>=0&&X<n&&rnd()<.6)s.g[X+Y*n]=B}
  const tf=ri(8);if(tf){const r=rows(s),g=Array.from({length:n},()=>Array(n).fill('.'));r.forEach((row,y)=>[...row].forEach((ch,x)=>{const q=symPt(tf,n,[x,y]);g[q[1]][q[0]]=ch}));const t=parse(g.map(z=>z.join('')));s.g=t.g}
  if(!legal(s)||minLibs(s,W)<2||minLibs(s,B)<2)return;if(bestCapture(s,B).b)return;
  for(const g of groups(s,W)){if(g.libs.length!==2||g.stones.length>8)continue;const cand=near(s,g.stones,2),ok=[];let bad=false;
    for(const i of cand){const t=move(s,i,B);if(typeof t!=='string'&&kills(t,g.at,B,W,14,{n:0})){ok.push(i);if(ok.length>1){bad=true;break}}}
    if(bad||ok.length!==1)continue;const t=move(s,ok[0],B),sk=skillOf(s,t,ok[0],B);if(!sk||sk.k!==want)continue;
    if(add(want,lv,s,{type:'kill',at:xy(n,g.at),d:14},{say:SAY[want]}))return}}
const SAY={撲:'撲：先送一顆給白棋吃，再把它們一起吃掉。',門吃:'門吃：白子想逃，先把門關起來，讓它逃不出去。'};
const PLAN=[[genCapture,[1],50],[genCapture,[2],40],[genEscape,[1],25],[genEscape,[2],25],[genConnect,[1],20],[genBig,[2],20],
  [genDouble,[2],40],[genDouble,[3],30],[()=>genKill('征子',2),[],35],[()=>genKill('征子',3),[],25],[()=>genKill('對殺',3),[],40],[genDense,['門吃',3],40],[genDense,['撲',3],30]];
const mul=+process.argv[2]||1;
for(const[f,args,want]of PLAN){const before=OUT.length,t0=Date.now();let tries=0;while(OUT.length-before<want*mul&&tries<3000000&&Date.now()-t0<(f===genDense?400000:90000)){tries++;f(...args)}
  console.log((OUT[before]||{}).tag||'?',args,'got',OUT.length-before,'/',want*mul,'tries',tries,'ms',Date.now()-t0)}
fs.writeFileSync(path.join(__dirname,process.env.OUT||'book_data.json'),JSON.stringify(OUT));console.log('total',OUT.length);
