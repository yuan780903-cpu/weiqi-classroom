const fs=require('fs');const h=fs.readFileSync(process.argv[2],'utf8');
const core=h.split('// ===CORE-START===')[1].split('// ===CORE-END===')[0];
eval(core+`
let bad=0;const P=(s,i)=>'('+i%s.n+','+((i/s.n)|0)+')';
function chk(name,st){const s=parse(st.board),t=st.task;let info='';
 if(t.type==='libs')info='libs='+group(s,ix(s,t.at)).libs.length;
 else if(t.type==='count'){const c=count(s,t.color);info='count='+c;if(!t.opts.includes(c))bad++}
 else if(['capture','escape','atari','point','kill','double','connect'].includes(t.type)){const t0=Date.now();const so=solutions(t,s);info=t.type+' sol='+so.map(i=>P(s,i)).join('')+' '+(Date.now()-t0)+'ms';if(!so.length)bad++;
   for(const k of [1,2,3,4,5,6,7]){const q=tfPuzzle(st,k),n2=solutions(q.task,parse(q.board)).length;if(n2!==so.length){bad++;info+=' SYM'+k+'!='+n2}}}
 else info=t.type;
 // 盤面合法：每塊棋都有氣
 for(let i=0;i<s.g.length;i++)if(s.g[i]&&!group(s,i).libs.length){bad++;info+=' NOLIB'+P(s,i)}
 console.log(name,st.tag||'',info)}
LESSONS.forEach((L,i)=>L.steps.forEach((st,j)=>chk('L'+(i+1)+'.'+(j+1),st)));
POOL.forEach((p,i)=>chk('P'+(i+1),p));
POOL.filter(p=>p.task.chk).forEach(p=>{const s=parse(p.board);for(const q of p.task.pts){const t=move(s,ix(s,q),B);const k=kills(t,ix(s,p.task.chk),B,W,8,{n:0});if(!k)bad++;console.log('撲 verify',q,k)}});
{const pz=POOL.find(p=>p.tag==='征子'),s=parse(pz.board);const k=solutions({type:'kill',at:[3,3],d:24},s);console.log('ladder kill sols',k.map(i=>P(s,i)).join(''));
 const pz2=POOL.filter(p=>p.tag==='征子')[1],s2=parse(pz2.board);console.log('breaker kill sols',solutions({type:'kill',at:[3,3],d:24},s2).map(i=>P(s2,i)).join('')||'none')}
{const pz=POOL.find(p=>p.tag==='打劫'),s=parse(pz.board);console.log('ko stone libs',group(s,3+2*7).libs.length, 'W recapture then B?',typeof move(s,2+2*7,W))}
VIDEOS.forEach((v,k)=>{let s=parse(v.board),cap=0,ok=true;for(const[c,x,y]of v.steps){const r=move(s,x+y*s.n,c);if(typeof r==='string'){ok=false;console.log('VIDEO',k+1,'illegal',x,y,r);bad++;break}s=r;cap+=r.captured.length}console.log('video',k+1,v.t,'ok',ok,'captured',cap)});
// AI 煙霧測試
for(let lv=0;lv<3;lv++)for(let g=0;g<6;g++){let s=empty(g%2?13:9),turn=B;for(let k=0;k<150;k++){const m=aiMove(s,turn,turn===B?1:lv,.5);if(!m)break;s=m.t;turn=3-turn}}
function game(n,P,cb){let s=empty(n),turn=B,passes=0,mv=0;const t0=Date.now();(function step(){if(passes>=2||mv>n*n*2){const e=estimate(s,turn,100);return cb({mv,b:e.b,w:e.w,ms:Date.now()-t0})}
  if(turn===B){const m=aiMove(s,B,1,1);if(m&&mv<n*n*.8){s=m.t;passes=0}else passes++;turn=W;mv++;step()}
  else mcSearch(s,W,P,5000,m=>{if(m){s=m.t;passes=0}else passes++;turn=B;mv++;step()})})()}
const t1=Date.now();{const s=empty(19),b=mcFrom(s);let n=0;while(Date.now()-t1<1000){MO.ko=-1;mcPlayout(b.slice(),B,null);n++}console.log('19x19 playouts/s',n)}
const t2=Date.now();{const s=empty(9),b=mcFrom(s);let n=0;while(Date.now()-t2<1000){MO.ko=-1;mcPlayout(b.slice(),B,null);n++}console.log('9x9 playouts/s',n)}
game(9,300,r=>{console.log('MC300(W) vs heuristic(B) 9x9',JSON.stringify(r));game(9,30,r2=>{console.log('MC30(W) vs heuristic(B) 9x9',JSON.stringify(r2));
 const cm=commentary([{c:B,i:40,before:empty(9),after:move(empty(9),40,B)}],'你','啾啾');console.log('commentary',cm.length,cm[1].cap);console.log('bad=',bad)})});
`);
