// 專項訓練題（第四冊）：眼形死活＋基本棋形。node tools/gen_special.js → tools/book_data5.json
// 眼形題：把眼形放在角／邊／中間，外面一圈守方、再一圈攻方，答案一律由 solutions() 算出（不寫死）。
// 棋形題：尖、跳、小飛、大飛、虎、扳、立，答案點由幾何定義算出（point 題）。
const fs=require('fs'),path=require('path'),vm=require('vm');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const core=html.split('// ===CORE-START===')[1].split('// ===CORE-END===')[0];
const ctx=vm.createContext({console,Math,JSON,Set,Map,Array,Object,performance:{now:()=>Date.now()}});
vm.runInContext(core,ctx);
const R=vm.runInContext(`({parse,move,group,solutions,lifeKill,lifeReg,B,W,E})`,ctx);
const {parse,move,group,solutions,B,W}=R;
const N=7,OUT=[],SEEN=new Set();
const rowsOf=g=>{const r=[];for(let y=0;y<N;y++){let s='';for(let x=0;x<N;x++)s+=g[x+y*N]===B?'X':g[x+y*N]===W?'O':'.';r.push(s)}return r};
// ── 眼形 ──
const SHAPES=[
 ['直三',[[0,0],[1,0],[2,0]],0],
 ['彎三',[[0,0],[1,0],[1,1]],0],
 ['丁四',[[0,0],[1,0],[2,0],[1,1]],1],
 ['刀五',[[0,0],[1,0],[0,1],[1,1],[2,1]],1],
 ['花五',[[1,0],[0,1],[1,1],[2,1],[1,2]],2],
 ['花六',[[1,0],[0,1],[1,1],[2,1],[1,2],[2,2]],2]];
function orient(sh,k){return sh.map(([x,y])=>{if(k&1)x=-x;if(k&2)y=-y;if(k&4){const t=x;x=y;y=t}return[x,y]})}
function norm(sh){const mx=Math.min(...sh.map(p=>p[0])),my=Math.min(...sh.map(p=>p[1]));return sh.map(([x,y])=>[x-mx,y-my])}
function build(cells,def,att){const g=Array(N*N).fill(0),inS=new Set(cells.map(([x,y])=>x+y*N));
  const ring=(src,skip)=>{const r=new Set();for(const i of src){const x=i%N,y=(i/N)|0;for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=N||Y>=N)continue;const j=X+Y*N;if(!skip.has(j))r.add(j)}}return r};
  const d=ring(inS,inS);for(const j of d)g[j]=def;const a=ring(d,new Set([...inS,...d]));for(const j of a)g[j]=att;return{g,inS,d}}
function eyeTasks(){
  for(const[name,sh0,lv]of SHAPES)for(let k=0;k<8;k++){const sh=norm(orient(sh0,k)),w=Math.max(...sh.map(p=>p[0]))+1,h=Math.max(...sh.map(p=>p[1]))+1;
    for(let oy=0;oy+h<=N;oy++)for(let ox=0;ox+w<=N;ox++){
      // 只放在角、邊（貼一邊）或中間各一種位置，避免太多重複
      const edge=(ox===0)+(oy===0);if(edge<2&&sh0.length<5&&!(edge===1&&(ox===2||oy===2))&&!(edge===0&&ox===2&&oy===2))continue;
      const cells=sh.map(([x,y])=>[x+ox,y+oy]);
      for(const mode of['vital','live']){const def=mode==='vital'?W:B,att=3-def,{g,inS,d}=build(cells,def,att);
        const s=parse(rowsOf(g));if([...d].some(j=>group(s,j).stones.length!==d.size))continue; // 守方要連成一塊
        const at=[[...d][0]%N,([...d][0]/N)|0],task={type:mode,at};
        let sol;try{sol=solutions(task,s)}catch(e){continue}
        if(!sol.length||sol.length>2)continue;if(sol.some(i=>!inS.has(i)))continue;
        // 不能是已經定案的形：點眼題要「白先能活」，做活題要「白先能殺」
        if(mode==='vital'){const rg=R.lifeReg(s,ix(at),B);if(R.lifeKill(s,ix(at),B,W,null,null,rg))continue}
        else{const rg=R.lifeReg(s,ix(at),W);if(!R.lifeKill(s,ix(at),W,W,null,null,rg))continue}
        if(sol.length!==1)continue;if(s.g.some((c,j)=>c&&!group(s,j).libs.length))continue;
        const key=rowsOf(s.g).join('/')+mode;if(SEEN.has(key))continue;SEEN.add(key);
        const place=edge===2?'角上':edge===1?'邊上':'中間';
        const say=mode==='vital'?`點眼・${name}：${place}的白棋圍出「${name}」的眼形。黑棋下在要點，白棋就做不出兩隻眼。`
          :`做活・${name}：${place}的黑棋被圍住，眼位是「${name}」。下在要點，做出兩隻眼。`;
        OUT.push({tag:name,lv,board:rowsOf(s.g),task,say,sol})}}}
  function ix(p){return p[0]+p[1]*N}}
eyeTasks();
// ── 基本棋形（point 題）──
let seed=20261221;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff},ri=n=>(rnd()*n)|0;
const ON=(x,y)=>x>=0&&y>=0&&x<N&&y<N;
function addShape(tag,lv,stones,pts,say){const g=Array(N*N).fill(0);for(const[x,y,c]of stones)g[x+y*N]=c;
  const s=parse(rowsOf(g));const ok=pts.filter(([x,y])=>ON(x,y)&&!g[x+y*N]&&typeof move(s,x+y*N,B)!=='string');if(!ok.length)return;
  const key=rowsOf(g).join('/')+tag;if(SEEN.has(key))return;SEEN.add(key);
  OUT.push({tag,lv,board:rowsOf(g),task:{type:'point',pts:ok},say,sol:ok.map(([x,y])=>x+y*N)})}
const SAY={
 '尖':'尖：在自己棋子的斜對角下一子，兩子斜斜靠在一起，很難被切斷。請下一手「尖」。',
 '跳':'跳（也叫「關」）：從自己的棋子直直隔一路下過去。請下一手「跳」。',
 '小飛':'小飛：像「日」字的對角，橫走兩格、直走一格。請下一手「小飛」。',
 '大飛':'大飛：像「目」字的對角，橫走三格、直走一格。請下一手「大飛」。',
 '虎':'虎：三顆棋子圍出一個「虎口」，白棋下進去就會被吃。請下一手，做出虎口。',
 '扳':'扳：黑子和白子貼在一起。下在黑子的斜角、又貼著白子的地方，擋住白棋的頭。',
 '立':'立：二路的黑子往一路直直下一子，叫做「立」，可以擋住白棋爬進來。'};
for(let t=0;t<400;t++){const x=1+ri(N-2),y=1+ri(N-2);
  addShape('尖',0,[[x,y,B]],[[x-1,y-1],[x+1,y-1],[x-1,y+1],[x+1,y+1]],SAY['尖']);
  addShape('跳',0,[[x,y,B]],[[x-2,y],[x+2,y],[x,y-2],[x,y+2]],SAY['跳']);
  addShape('小飛',1,[[x,y,B]],[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]].map(([a,b])=>[x+a,y+b]),SAY['小飛']);
  addShape('大飛',1,[[x,y,B]],[[1,3],[3,1],[-1,3],[-3,1],[1,-3],[3,-1],[-1,-3],[-3,-1]].map(([a,b])=>[x+a,y+b]),SAY['大飛']);
  // 虎：兩顆黑子斜靠（尖），答案＝下了之後旁邊出現「三面是黑子」的空點
  {const dx=rnd()<.5?1:-1,dy=rnd()<.5?1:-1,st=[[x,y],[x+dx,y+dy]];if(st.every(([a,b])=>ON(a,b))){const g=new Set(st.map(([a,b])=>a+b*N)),pts=[];
    for(let i=0;i<N*N;i++){if(g.has(i))continue;const px=i%N,py=(i/N)|0,G2=new Set([...g,i]);let good=false;
      for(const[qx,qy]of[[px+1,py],[px-1,py],[px,py+1],[px,py-1]]){if(!ON(qx,qy)||G2.has(qx+qy*N))continue;const nb=[[qx+1,qy],[qx-1,qy],[qx,qy+1],[qx,qy-1]].filter(([a,b])=>ON(a,b));
        if(nb.length>=3&&nb.filter(([a,b])=>G2.has(a+b*N)).length>=3&&nb.filter(([a,b])=>G2.has(a+b*N)).length>=nb.length-1&&nb.filter(([a,b])=>G2.has(a+b*N)).length>=3)good=true}
      if(good)pts.push([px,py])}
    addShape('虎',1,st.map(([a,b])=>[a,b,B]),pts,SAY['虎'])}}
  // 扳：黑子旁邊貼一顆白子
  {const D=[[1,0],[-1,0],[0,1],[0,-1]][ri(4)],wx=x+D[0],wy=y+D[1];if(ON(wx,wy)){const P=D[0]?[[0,1],[0,-1]]:[[1,0],[-1,0]];
    addShape('扳',2,[[x,y,B],[wx,wy,W]],P.map(([a,b])=>[wx+a,wy+b]),SAY['扳'])}}
}
// 立：二路黑子，白子在旁邊三路以下靠近；答案＝往一路直下
for(let t=0;t<60;t++){const side=ri(4),k=1+ri(N-2);let bx,by,px,py,wx,wy;
  if(side===0){bx=k;by=N-2;px=k;py=N-1;wx=k+(rnd()<.5?1:-1);wy=N-1}else if(side===1){bx=k;by=1;px=k;py=0;wx=k+(rnd()<.5?1:-1);wy=0}
  else if(side===2){bx=1;by=k;px=0;py=k;wx=0;wy=k+(rnd()<.5?1:-1)}else{bx=N-2;by=k;px=N-1;py=k;wx=N-1;wy=k+(rnd()<.5?1:-1)}
  if(!ON(wx,wy))continue;addShape('立',2,[[bx,by,B],[wx,wy,W]],[[px,py]],SAY['立'])}
// 每種題最多 24 題（眼形）／12 題（棋形），依難度排
const by={};for(const q of OUT)(by[q.tag]=by[q.tag]||[]).push(q);
const FIN=[];for(const t of['直三','彎三','丁四','刀五','花五','花六','尖','跳','小飛','大飛','虎','扳','立']){const L=(by[t]||[]);
  const cap=['尖','跳','小飛','大飛','虎','扳','立'].includes(t)?12:24;
  // 點眼、做活各半
  const v=L.filter(q=>q.task.type!=='live'),l=L.filter(q=>q.task.type==='live');const pick=[];for(let i=0;pick.length<cap&&(i<v.length||i<l.length);i++){if(v[i])pick.push(v[i]);if(l[i]&&pick.length<cap)pick.push(l[i])}
  FIN.push(...pick);console.log(t,L.length,'→',pick.length)}
fs.writeFileSync(path.join(__dirname,'book_data5.json'),JSON.stringify(FIN.map(({sol,...q})=>q)));
console.log('total',FIN.length);
