// 拍照算輸贏：用程式畫出「有透視、有光線不均、有雜訊」的棋盤照片，測四角校正＋黑白子辨識的準確度
const fs=require('fs');const h=fs.readFileSync(process.argv[2],'utf8');
const core=h.split('// ===CORE-START===')[1].split('// ===CORE-END===')[0];
eval(core+`
let seed=7;const rnd=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function render(n,g,opt){const IW=opt.w,IH=opt.h,data=new Uint8ClampedArray(IW*IH*4),inv=phHomog(opt.corners,[[0,0],[n-1,0],[n-1,n-1],[0,n-1]]);
  for(let Y=0;Y<IH;Y++)for(let X=0;X<IW;X++){const[u,v]=phMap(inv,X,Y);let c;
    if(u<-.7||v<-.7||u>n-.3||v>n-.3)c=[90,92,100];else{const light=opt.l0+(opt.l1-opt.l0)*(X/IW)+opt.l2*(Y/IH);const gx=Math.round(u),gy=Math.round(v),du=u-gx,dv=v-gy,d=Math.hypot(du,dv);
      const st=gx>=0&&gy>=0&&gx<n&&gy<n?g[gx+gy*n]:0;
      if(st&&d<.47){if(st===1){const hl=Math.max(0,1-Math.hypot(du+.15,dv+.18)/.15);c=[28+90*hl,28+90*hl,34+90*hl]}else{const sh=1-.25*(d/.47)**2;c=[238*sh,236*sh,228*sh]}}
      else{const grain=8*Math.sin(v*9+u*.7);c=[opt.bc[0]+grain,opt.bc[1]+grain*.8,opt.bc[2]+grain*.4];if((Math.abs(du)<.035&&v>-.05&&v<n-.95)||(Math.abs(dv)<.035&&u>-.05&&u<n-.95))c=[70,52,32]}
      c=c.map(z=>z*light)}
    const o=(Y*IW+X)*4;for(let k=0;k<3;k++)data[o+k]=c[k]+(rnd()-.5)*opt.noise;data[o+3]=255}
  return{data,width:IW,height:IH}}
let tot=0,err=0,bad=0;const res=[];
for(const n of [9,13,19])for(let r=0;r<6;r++){const g=[];for(let i=0;i<n*n;i++){const q=rnd();g.push(q<.28?1:q<.52?2:0)}
  const IW=1000,IH=760,mx=60+rnd()*60,my=40+rnd()*50,sk=rnd()*120-60;
  const corners=[[mx+sk*.6,my],[IW-mx+sk*.6,my+rnd()*30],[IW-mx*.4+rnd()*20,IH-my*.6],[mx*.4,IH-my*.5]];
  const bc=[[222,184,120],[235,200,140],[205,160,95],[230,220,200]][r%4];
  const img=render(n,g,{w:IW,h:IH,corners,bc,l0:.75+rnd()*.15,l1:1.05,l2:-.1,noise:26});
  const cell=Math.hypot(corners[1][0]-corners[0][0],corners[1][1]-corners[0][1])/(n-1),j=()=>(rnd()-.5)*cell*.3;
  const cj=corners.map(([x,y])=>[x+j(),y+j()]);const R=phRecognize(img,cj,n),cr=R.corners,F=phFeatures(img,cr,n),lab=R.g;
  let e=0;for(let i=0;i<n*n;i++)if(lab[i]!==g[i]){e++;if(n===9)console.log("  ",r,i%n,(i/n)|0,"want",g[i],"got",lab[i],"L",F.L[i].toFixed(0),"D",F.D[i].toFixed(0))}tot+=n*n;err+=e;res.push(n+'路#'+r+' 錯 '+e);if(e>n*n*.02)bad++}
console.log(res.join('，'));console.log('photo accuracy',(100*(1-err/tot)).toFixed(2)+'%','boards over 2% error',bad);
// 數子
{const s=parse(['XXXOO....'.slice(0,5),'X.XO.','XXXOO','..XO.','XXXO.'].map(r=>r.padEnd(5,'.')));const sc=phScore(s,[],0);console.log('score',sc.bs,sc.ws,sc.diff)}
console.log('photo bad=',bad);if(bad)process.exitCode=1;
`);
