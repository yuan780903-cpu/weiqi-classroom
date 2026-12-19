const fs=require('fs'),cp=require('child_process');const h=fs.readFileSync('../index.html','utf8');
const core=h.split('// ===CORE-START===')[1].split('// ===CORE-END===')[0];
global.window={};eval(fs.readFileSync('../kata.js','utf8'));global.atob=s=>Buffer.from(s,'base64').toString('binary');
eval(core+''+`(async()=>{
 await nnInit(window.KATA);console.log('wasm',NN.wasm);
 const GT='ABCDEFGHJKLMNOPQRST';
 function kata(n,recs,toMove){let cmd='boardsize '+n+'\\nkomi 0\\nkata-set-rules chinese\\n';for(const r of recs)cmd+='play '+(r.c===B?'b':'w')+' '+(r.i<0?'pass':GT[r.i%n]+(n-((r.i/n)|0)))+'\\n';
   cmd+='kata-raw-nn 0\\nquit\\n';const out=cp.execSync('./kg/katago gtp -model b10.txt.gz -config kg/default_gtp.cfg 2>/dev/null',{input:cmd,env:Object.assign({},process.env,{LD_LIBRARY_PATH:process.cwd()+'/libs/x/usr/lib/x86_64-linux-gnu'}),maxBuffer:1e8}).toString();
   const ww=+/whiteWin ([0-9.e-]+)/.exec(out)[1];const pol=out.split('policy\\n')[1].split('policyPass')[0].trim().split(/\\s+/).map(v=>v==='NAN'?0:+v);const pp=+/policyPass ([0-9.e-]+)/.exec(out)[1];return{ww,pol,pp}}
 function cmp(n,recs,label){const s=recs.length?recs[recs.length-1].after:empty(n),c=recs.length?3-recs[recs.length-1].c:B;const t0=Date.now();const e=nnEval(s,c,recs),dt=Date.now()-t0;const k=kata(n,recs,c);
   let md=0,arg=0,karg=0;for(let i=0;i<n*n;i++){md=Math.max(md,Math.abs(e.pr[i]-k.pol[i]));if(e.pr[i]>e.pr[arg])arg=i;if(k.pol[i]>k.pol[karg])karg=i}
   const ww=c===W?e.win:1-e.win;console.log(label,'n',n,'moves',recs.length,'ms',dt,'maxPolDiff',md.toFixed(4),'passDiff',Math.abs(e.pr[n*n]-k.pp).toFixed(4),'winDiff',Math.abs(ww-k.ww).toFixed(4),'argmax same',arg===karg);return md}
 function play(n,k,seed){let s=empty(n),turn=B;const recs=[];for(let j=0;j<k;j++){const m=aiMove(s,turn,j%7===3?0:1,1);if(!m)break;recs.push({c:turn,i:m.i,before:s,after:m.t});s=m.t;turn=3-turn}return recs}
 cmp(9,[{c:B,i:40,before:empty(9),after:move(empty(9),40,B)}],'one-move');
 for(const [n,k] of [[9,12],[9,30],[9,55],[13,40],[13,90],[19,60],[19,150]])cmp(n,play(n,k),'selfplay');
 // 征子盤面
 {let s=empty(9),recs=[];for(const [c,x,y] of [[B,3,2],[W,3,3],[B,2,3],[W,7,1],[B,2,4],[W,6,1]]){const t=move(s,x+y*9,c);recs.push({c,i:x+y*9,before:s,after:t});s=t}cmp(9,recs,'ladder');
  const t=move(s,4+3*9,B);recs.push({c:B,i:4+3*9,before:s,after:t});cmp(9,recs,'ladder2')}
 // 有虛手
 {let s=empty(9),recs=[];for(const [c,i] of [[B,40],[W,30],[B,-1],[W,50],[B,22],[W,-1]]){const t=i<0?s:move(s,i,c);recs.push({c,i,before:s,after:t});s=t}cmp(9,recs,'passes')}
})().catch(e=>{console.error(e);process.exit(1)});`);
