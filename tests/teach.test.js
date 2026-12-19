const fs=require('fs');const h=fs.readFileSync(process.argv[2],'utf8');
const core=h.split('// ===CORE-START===')[1].split('// ===CORE-END===')[0];
eval(core+`
for(const [i,want] of [[0,'吃子'],[7,'逃跑'],[12,'雙叫吃'],[14,'雙叫吃'],[15,'征子'],[16,'征子'],[18,'門吃'],[21,'連接'],[22,'連接']]){const s=parse(POOL[i].board);const t0=Date.now();const t=teachTip(s,B,3,10);console.log(i+1,POOL[i].tag,'->',t&&t.tag,t&&t.at>=0?'('+t.at%s.n+','+((t.at/s.n)|0)+')':'',Date.now()-t0+'ms',t&&t.tag===want?'OK':'CHECK')}
console.log('empty9',JSON.stringify(teachTip(empty(9),B,0,0)));console.log('empty9 cap mode',teachTip(empty(9),B,3,0));
// 19路中盤耗時
let s=empty(19),turn=B;for(let k=0;k<160;k++){const m=aiMove(s,turn,1,1);s=m.t;turn=3-turn}let t0=Date.now();const t=teachTip(s,B,0,160);console.log('19路 tip',t&&t.tag,Date.now()-t0+'ms');
`);
eval(core+`
for(const [i,want] of [[19,'撲'],[20,'撲'],[24,'點眼'],[25,'點眼'],[26,'做眼'],[27,null],[28,null]]){const s=parse(POOL[i].board);const t=teachTip(s,B,3,10);console.log(i+1,POOL[i].tag,'->',t&&t.tag,t&&t.at>=0?'('+t.at%s.n+','+((t.at/s.n)|0)+')':'',(t&&t.tag)===want?'OK':'CHECK')}
{let s=parse(['.......','..XO...','.XO.O..','..XO...','.......','.......','.......']);const a=teachTip(s,B,3,10);console.log('ko take',a.tag,a.at);const t=move(s,3+2*7,B);const b=teachTip(t,W,3,10);console.log('ko wait',b.tag,b.tri,t.ko)}
`);
