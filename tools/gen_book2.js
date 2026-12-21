// 練習本第二批題型（v1.23.0 起）：切斷、打劫、枷吃、假眼。只「往後加」到 WBQ，不動舊題（舊題號是存檔編號）。
// 用法：node tools/gen_book2.js → 輸出 tools/book_data2.json，再用 tools/append_book.py 加進 index.html
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'gen_book.js'),'utf8');
eval(src.split('const PLAN=')[0].split('\n').filter(l=>!l.startsWith('const fs=')).join('\n').replace(/^const /gm,'var ').replace(/^let /gm,'var ').replace(/^function /gm,'function '));
seed=+process.env.SEED||20261221;
// 舊題的盤面先記起來，避免重複
const hh=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');const OLD=JSON.parse(hh.match(/const WBQ=(\[.*?\]);\n/s)[1]);
for(const q of OLD){const s=parse(q[2].split('/'));SEEN.add(key(s)+'|'+q[3].type)}
// ── 切斷：兩顆白子斜對角，黑棋已佔一個斷點，下另一個
function genCut(lv){const n=7,s=empty(n),x=1+ri(n-3),y=1+ri(n-3),a=x+y*n,b=a+n+1;s.g[a]=W;s.g[b]=W;const c1=a+1,c2=a+n;const own=rnd()<.5?c1:c2,cut=own===c1?c2:c1;s.g[own]=B;
  randomFill(s,2+ri(lv*2+1),new Set([cut,a,b,own,...near(s,[cut],1)]));if(!legal(s)||minLibs(s,B)<2||minLibs(s,W)<2)return;
  if(bestCapture(s,B).b)return;
  add('切斷',lv,s,{type:'cut',a:xy(n,a),b:xy(n,b)},{say:'兩顆白子斜斜站著，黑棋已經佔了一個斷點。下另一個斷點，把白子切開。'})}
// ── 打劫：黑棋提掉一顆白子，形成劫
function genKo(lv){const n=7,s=empty(n),x=ri(n),y=ri(n),w=x+y*n;const ns=nb(n,w);if(ns.length<3&&lv<3)return;const p=pick(ns);s.g[w]=W;
  for(const q of ns)if(q!==p)s.g[q]=B;for(const q of nb(n,p))if(q!==w)s.g[q]=W;
  randomFill(s,2+ri(4),new Set([p,w,...near(s,[p,w],1)]));if(!legal(s)||minLibs(s,B)<2)return;
  if(group(s,w).libs.length!==1)return;if(groups(s,W).filter(g=>g.libs.length===1).length!==1)return;
  const t=move(s,p,B);if(typeof t==='string'||t.captured.length!==1||group(t,p).libs.length!==1)return;
  add('打劫',lv,s,{type:'capture'},{say:'打劫：黑棋可以提掉一顆白子。找到它。提完以後，白棋不能馬上提回來。'})}
// ── 枷吃：不貼著叫吃，在遠一點的地方把白子罩住
function genGeta(lv){const n=9,s=empty(n),x=2+ri(n-4),y=2+ri(n-4),w=x+y*n;s.g[w]=W;const dirs=[[-1,0],[0,-1],[1,0],[0,1]];const i0=ri(4),a=dirs[i0],b=dirs[(i0+1)%4];
  s.g[(x+a[0])+(y+a[1])*n]=B;s.g[(x+b[0])+(y+b[1])*n]=B;
  const dx=-(a[0]+b[0]),dy=-(a[1]+b[1]);for(let k=0;k<1+ri(2);k++){const d=2+ri(4),X=x+dx*d+ri(3)-1,Y=y+dy*d+ri(3)-1;if(X>=0&&Y>=0&&X<n&&Y<n&&s.g[X+Y*n]===E)s.g[X+Y*n]=W}
  {const g0=group(s,w),av=near(s,[w],2).filter(q=>!g0.libs.includes(q));for(let k=0;k<1+ri(3);k++){const q=pick(av);if(s.g[q]===E)s.g[q]=B}}
  if(lv>=3)randomFill(s,ri(3),new Set(near(s,[w],1)));
  if(!legal(s)||minLibs(s,W)<2||minLibs(s,B)<2)return;const g=group(s,w);if(g.libs.length!==2)return;
  const cand=near(s,g.stones,2),ok=[];for(const i of cand){const t=move(s,i,B);if(typeof t!=='string'&&kills(t,w,B,W,14,{n:0})){ok.push(i);if(ok.length>1)return}}
  if(ok.length!==1)return;const t=move(s,ok[0],B);if(group(t,w).libs.length<2)return;if(nb(n,ok[0]).some(q=>g.stones.includes(q)))return;
  add('枷吃',lv,s,{type:'kill',at:[x,y],d:14},{say:'枷吃：白子用征子跑得掉。不要貼著叫吃，在遠一點的地方把它罩住。'})}
// ── 假眼：殺白棋，要點在白棋眼的斜角，讓眼變成假眼
function genFalse(lv){const n=7,s=empty(n),w=3+ri(3),h=2+ri(2),ox=rnd()<.5?0:1+ri(n-w-1);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(rnd()<.82)s.g[(ox+x)+y*n]=rnd()<.62?W:B;
  for(let x=0;x<w+2;x++){const X=ox+x-1,Y=h;if(X>=0&&X<n&&rnd()<.7)s.g[X+Y*n]=B}
  const tf=ri(8);if(tf){const r=rows(s),g2=Array.from({length:n},()=>Array(n).fill('.'));r.forEach((row,y)=>[...row].forEach((ch,x)=>{const q=symPt(tf,n,[x,y]);g2[q[1]][q[0]]=ch}));s.g=parse(g2.map(z=>z.join(''))).g}
  if(!legal(s)||minLibs(s,W)<2||minLibs(s,B)<2)return;if(bestCapture(s,B).b)return;
  for(const g of groups(s,W)){if(g.stones.length<3||g.stones.length>10)continue;
    const eyes=g.libs.filter(e=>nb(n,e).every(q=>g.stones.includes(q)));if(!eyes.length)continue;
    const cand=near(s,g.stones,1),ok=[];let bad=false;for(const i of cand){const t=move(s,i,B);if(typeof t!=='string'&&kills(t,g.at,B,W,12,{n:0})){ok.push(i);if(ok.length>1){bad=true;break}}}
    if(bad||ok.length!==1)continue;if(kills(s,g.at,B,W,12,{n:0})&&false)continue;
    const i=ok[0],[ix0,iy0]=xy(n,i);const diag=eyes.some(e=>{const[ex,ey]=xy(n,e);return Math.abs(ex-ix0)===1&&Math.abs(ey-iy0)===1});if(!diag)continue;
    // 不下的話白棋是活的（白先能活），才算破眼題
    if(add('假眼',lv,s,{type:'kill',at:xy(n,g.at),d:12},{say:'假眼：白棋看起來有眼。下在眼的斜角，把它變成假眼，白棋就活不了。'}))return}}
const PLAN=[[genCut,[1],15],[genCut,[2],15],[genKo,[2],20],[genKo,[3],15],[genGeta,[2],20],[genGeta,[3],20],[genFalse,[3],30]];
const mul=+process.argv[2]||1;
for(const[f,args,want]of PLAN){const before=OUT.length,t0=Date.now();let tries=0;while(OUT.length-before<want*mul&&tries<3000000&&Date.now()-t0<(f===genFalse?150000:60000)){tries++;f(...args)}
  console.log((OUT[before]||{}).tag||f.name,args,'got',OUT.length-before,'/',want*mul,'tries',tries,'ms',Date.now()-t0)}
fs.writeFileSync(path.join(__dirname,process.env.OUT||'book_data2.json'),JSON.stringify(OUT));console.log('total',OUT.length);
