const fs=require('fs');const h=fs.readFileSync('../index.html','utf8');
const core=h.split('// ===CORE-START===')[1].split('// ===CORE-END===')[0];
global.window={};eval(fs.readFileSync('../kata.js','utf8'));global.atob=s=>Buffer.from(s,'base64').toString('binary');
eval(core+`(async()=>{await nnInit(window.KATA);
 function nnPlay(s,c,recs,cfg){const e=nnEval(s,c,recs),cs=nnCands(s,c,e);if(!cs.list.length||e.pr[s.n*s.n]>cs.maxp)return -1;if(cfg.T)return nnSample(e,cs,cfg);let p=cs.list[0];for(const i of cs.list)if(e.pr[i]>e.pr[p])p=i;return p}
 function game(n,blackFn,whiteFn){return new Promise(res=>{let s=empty(n),turn=B,passes=0;const recs=[];(function step(){if(passes>=2||recs.length>n*n*2){const e=nnScore(nnEval(s,turn,recs),s,turn);return res({moves:recs.length,b:e.b,w:e.w})}
   (turn===B?blackFn:whiteFn)(s,turn,recs,i=>{const t=i<0?s:move(s,i,turn);recs.push({c:turn,i,before:s,after:t});if(i<0)passes++;else passes=0;s=t;turn=3-turn;setImmediate(step)})})()})}
 const mc=P=>(s,c,recs,cb)=>mcSearch(s,c,P,4000,m=>cb(m?m.i:-1));
 const nn=cfg=>(s,c,recs,cb)=>cb(nnPlay(s,c,recs,cfg));
 console.log('MC3500(B) vs NN三段(W) 9路',JSON.stringify(await game(9,mc(3500),nn({T:0}))));
 console.log('NN三段(B) vs MC3500(W) 9路',JSON.stringify(await game(9,nn({T:0}),mc(3500))));
 console.log('MC3500(B) vs NN15級(W) 9路',JSON.stringify(await game(9,mc(3500),nn({T:1.6,cut:.002}))));
 console.log('NN15級(B) vs NN1級(W) 9路',JSON.stringify(await game(9,nn({T:1.6,cut:.002}),nn({T:.26,cut:.03}))));
 console.log('NN1級(B) vs NN三段(W) 13路',JSON.stringify(await game(13,nn({T:.26,cut:.03}),nn({T:0}))));
})().catch(e=>{console.error(e);process.exit(1)});`);
