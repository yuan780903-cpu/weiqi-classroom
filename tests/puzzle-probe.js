const fs=require('fs');const h=fs.readFileSync('../index.html','utf8');
const core=h.split('// ===CORE-START===')[1].split('// ===CORE-END===')[0];
eval(core+`
const P=(s,i)=>'('+i%s.n+','+((i/s.n)|0)+')';
const Q=[
 ['征子短',['.......','.......','.......','...X...','..XO...','.......','.......'],{type:'kill',at:[3,4],d:14}],
 ['對殺',['.XXXOOO..','..OOXX...','.........','.........','.........','.........','.........','.........','.........'],{type:'kill',at:[4,0],d:12}],
 ['對殺b',['.XXXOOO..','.OOOXXX..','.........','.........','.........','.........','.........','.........','.........'],{type:'kill',at:[4,0],d:12}],
 ['叫吃方向',['.......','.......','.......','.......','..X....','..OX...','.......'],{type:'kill',at:[2,5],d:10}],
];
for(const [n,b,t] of Q){const s=parse(b);for(let i=0;i<s.g.length;i++)if(s.g[i]&&!group(s,i).libs.length)console.log('NOLIB');console.log(n,solutions(t,s).map(i=>P(s,i)).join(''))}
`);
