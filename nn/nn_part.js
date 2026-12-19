// ───────── 神經網路棋力引擎（開源 KataGo g170e-b10c128 權重；特徵與前向計算依其公開規格重寫）─────────
const NN={ready:false,loading:null,mem:null,conv:null,bnrelu:null,off:null,arch:null,P:null};
function nnHalf(u16,out){for(let i=0;i<u16.length;i++){const h=u16[i],e=(h>>10)&31,f=h&1023;let v=e===0?f*5.9604644775390625e-8:e===31?Infinity:(1+f/1024)*Math.pow(2,e-15);out[i]=h&32768?-v:v}}
function nnConvJS(m,ip,wp,op,H,W,IC,OC,k){const p=k>>1;m.fill(0,op,op+H*W*OC);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const o=op+(y*W+x)*OC;
    for(let dy=0;dy<k;dy++){const yy=y+dy-p;if(yy<0||yy>=H)continue;
      for(let dx=0;dx<k;dx++){const xx=x+dx-p;if(xx<0||xx>=W)continue;const ib=ip+(yy*W+xx)*IC,wb=wp+(dy*k+dx)*IC*OC;
        for(let ic=0;ic<IC;ic++){const v=m[ib+ic];if(v===0)continue;const ww=wb+ic*OC;for(let oc=0;oc<OC;oc++)m[o+oc]+=v*m[ww+oc]}}}}}
function nnBnJS(m,ip,ap,bp,op,HW,C){for(let i=0;i<HW;i++)for(let c=0;c<C;c++){const v=m[ip+i*C+c]*m[ap+c]+m[bp+c];m[op+i*C+c]=v>0?v:0}}
async function nnInit(K){const A=K.arch,bin=atob(K.w),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);
  const u16=new Uint16Array(u8.buffer),nW=u16.length,HWmax=361,bufF=HWmax*A.C,need=nW+HWmax*22+bufF*5+4096;let base=0,mem=null;
  try{const wb=atob(K.wasm),w8=new Uint8Array(wb.length);for(let i=0;i<wb.length;i++)w8[i]=wb.charCodeAt(i);
    const inst=(await WebAssembly.instantiate(w8,{})).instance,ex=inst.exports,old=ex.memory.buffer.byteLength;ex.memory.grow(Math.ceil(need*4/65536)+1);
    mem=new Float32Array(ex.memory.buffer);base=old/4;NN.conv=(a,b,c,H,W,IC,OC,k)=>ex.conv(a*4,b*4,c*4,H,W,IC,OC,k);NN.bnrelu=(a,b,c,d,HW,C)=>ex.bnrelu(a*4,b*4,c*4,d*4,HW,C);NN.wasm=true}
  catch(e){mem=new Float32Array(need);base=0;NN.conv=(a,b,c,H,W,IC,OC,k)=>nnConvJS(mem,a,b,c,H,W,IC,OC,k);NN.bnrelu=(a,b,c,d,HW,C)=>nnBnJS(mem,a,b,c,d,HW,C);NN.wasm=false}
  nnHalf(u16,mem.subarray(base,base+nW));
  // 權重在記憶體裡的位置（順序與匯出檔一致）
  let p=base;const take=n=>{const q=p;p+=n;return q},C=A.C,o={blocks:[]};
  o.conv1=take(A.k1*A.k1*22*C);o.ginput=take(19*C);
  for(const kind of A.kinds){const b={kind,bn1a:take(C),bn1b:take(C)};
    if(kind===0)b.c1=take(9*C*C);else{b.c1a=take(9*C*A.reg);b.c1b=take(9*C*A.gp);b.ga=take(A.gp);b.gb=take(A.gp);b.c1r=take(3*A.gp*A.reg)}
    const mid=kind===0?C:A.reg;b.mid=mid;b.bn2a=take(mid);b.bn2b=take(mid);b.c2=take(9*mid*C);o.blocks.push(b)}
  o.ta=take(C);o.tb=take(C);o.p1=take(C*32);o.g1=take(C*32);o.g1a=take(32);o.g1b=take(32);o.g2=take(96*32);o.p1a=take(32);o.p1b=take(32);o.p2=take(32);o.ppass=take(96);
  o.v1=take(C*32);o.v1a=take(32);o.v1b=take(32);o.v2=take(96*80);o.v2b=take(80);o.v3=take(240);o.v3b=take(3);o.sv3=take(320);o.sv3b=take(4);o.own=take(32);
  if(p-base!==A.n)throw new Error('weights layout mismatch');
  NN.P={in:take(HWmax*22),x:take(bufF),a:take(bufF),r:take(bufF),t:take(bufF),g:take(bufF)};NN.mem=mem;NN.off=o;NN.arch=A;NN.ready=true}
function nnPool(m,p,HW,C,n,value){const out=new Float32Array(3*C),d=Math.sqrt(HW)-14;
  for(let c=0;c<C;c++){let s=0,mx=-1e30;for(let i=0;i<HW;i++){const v=m[p+i*C+c];s+=v;if(v>mx)mx=v}const mean=s/HW;out[c]=mean;out[C+c]=mean*d*.1;out[2*C+c]=value?mean*(d*d*.01-.1):mx}
  return out}
function nnMat(m,vec,wp,IC,OC){const out=new Float32Array(OC);for(let ic=0;ic<IC;ic++){const v=vec[ic];if(v===0)continue;for(let oc=0;oc<OC;oc++)out[oc]+=v*m[wp+ic*OC+oc]}return out}
// sp: Float32Array(n*n*22)（HWC），gl: Float32Array(19)。回傳 {pol[n*n], pass, val[3], own[n*n]}（都是「輪到下的一方」的視角）
function nnForward(sp,gl,n){const m=NN.mem,o=NN.off,P=NN.P,A=NN.arch,C=A.C,HW=n*n;
  m.set(sp,P.in);NN.conv(P.in,o.conv1,P.x,n,n,22,C,A.k1);
  const g0=nnMat(m,gl,o.ginput,19,C);for(let i=0;i<HW;i++)for(let c=0;c<C;c++)m[P.x+i*C+c]+=g0[c];
  for(const b of o.blocks){NN.bnrelu(P.x,b.bn1a,b.bn1b,P.a,HW,C);
    if(b.kind===0)NN.conv(P.a,b.c1,P.r,n,n,C,C,3);
    else{NN.conv(P.a,b.c1a,P.r,n,n,C,A.reg,3);NN.conv(P.a,b.c1b,P.g,n,n,C,A.gp,3);NN.bnrelu(P.g,b.ga,b.gb,P.t,HW,A.gp);
      const bias=nnMat(m,nnPool(m,P.t,HW,A.gp,n,false),b.c1r,3*A.gp,A.reg);for(let i=0;i<HW;i++)for(let c=0;c<A.reg;c++)m[P.r+i*A.reg+c]+=bias[c]}
    NN.bnrelu(P.r,b.bn2a,b.bn2b,P.a,HW,b.mid);NN.conv(P.a,b.c2,P.r,n,n,b.mid,C,3);
    for(let i=0,e=HW*C;i<e;i++)m[P.x+i]+=m[P.r+i]}
  NN.bnrelu(P.x,o.ta,o.tb,P.a,HW,C);
  NN.conv(P.a,o.p1,P.r,n,n,C,32,1);NN.conv(P.a,o.g1,P.g,n,n,C,32,1);NN.bnrelu(P.g,o.g1a,o.g1b,P.t,HW,32);
  const pg=nnPool(m,P.t,HW,32,n,false),pb=nnMat(m,pg,o.g2,96,32);for(let i=0;i<HW;i++)for(let c=0;c<32;c++)m[P.r+i*32+c]+=pb[c];
  NN.bnrelu(P.r,o.p1a,o.p1b,P.t,HW,32);NN.conv(P.t,o.p2,P.g,n,n,32,1,1);
  const pol=Float32Array.from(m.subarray(P.g,P.g+HW)),pass=nnMat(m,pg,o.ppass,96,1)[0];
  NN.conv(P.a,o.v1,P.r,n,n,C,32,1);NN.bnrelu(P.r,o.v1a,o.v1b,P.t,HW,32);
  const v2=nnMat(m,nnPool(m,P.t,HW,32,n,true),o.v2,96,80);for(let i=0;i<80;i++){const v=v2[i]+m[o.v2b+i];v2[i]=v>0?v:0}
  const val=nnMat(m,v2,o.v3,80,3);for(let i=0;i<3;i++)val[i]+=m[o.v3b+i];
  NN.conv(P.t,o.own,P.g,n,n,32,1,1);const own=Float32Array.from(m.subarray(P.g,P.g+HW));
  return{pol,pass,val,own}}
// 棋盤特徵：22 個平面 + 19 個全域值。hist: [{c,i,before,after}]，s: 目前盤面，c: 輪到誰
function nnLadder(s,mark,work,opp){const n=s.n,seen=new Set();
  for(let i=0;i<s.g.length;i++){if(!s.g[i]||seen.has(i))continue;const g=group(s,i);g.stones.forEach(z=>seen.add(z));const L=g.libs.length;if(L!==1&&L!==2)continue;
    const def=s.g[i],att=3-def;let lad=false;const wm=[];
    if(L===1)lad=kills(s,i,att,def,40,{n:56000});
    else for(const l of g.libs){const t=move(s,l,att);if(typeof t!=='string'&&kills(t,i,att,def,40,{n:57000})){lad=true;wm.push(l)}}
    if(lad){for(const z of g.stones)mark(z);if(work&&def===opp&&L>1)for(const l of wm)work(l)}}}
function nnFeatures(s,c,hist){const n=s.n,HW=n*n,sp=new Float32Array(HW*22),gl=new Float32Array(19),o=3-c,seen=new Set();
  for(let i=0;i<HW;i++){sp[i*22]=1;const v=s.g[i];if(!v)continue;sp[i*22+(v===c?1:2)]=1}
  for(let i=0;i<HW;i++){if(!s.g[i]||seen.has(i))continue;const g=group(s,i),L=g.libs.length;for(const z of g.stones){seen.add(z);if(L>=1&&L<=3)sp[z*22+2+L]=1}}
  if(s.ko>=0)sp[s.ko*22+6]=1;
  const own=territory(s);for(let i=0;i<HW;i++){const v=s.g[i]||own[i];if(v===c)sp[i*22+18]=1;else if(v===o)sp[i*22+19]=1}
  const last=hist[hist.length-1],endPass=!!(last&&last.i<0&&last.c===o);   // 對手剛虛手：比照官方「保守虛手」，不給歷史、也不告訴網路虛手會結束
  let inc=0;if(!endPass)for(let k=1;k<=5;k++){const m=hist[hist.length-k];if(!m||m.c!==(k%2?o:c))break;inc=k;if(m.i<0)gl[k-1]=1;else sp[m.i*22+8+k]=1}
  nnLadder(s,z=>sp[z*22+14]=1,z=>sp[z*22+17]=1,o);
  const p1=inc<1?s:hist[hist.length-1].before,p2=inc<2?p1:hist[hist.length-2].before;
  nnLadder(p1,z=>sp[z*22+15]=1,null,o);nnLadder(p2,z=>sp[z*22+16]=1,null,o);
  return{sp,gl}}
function nnEval(s,c,hist){const f=nnFeatures(s,c,hist),r=nnForward(f.sp,f.gl,s.n),n=s.n,HW=n*n,legal=[];let mx=r.pass;
  for(let i=0;i<HW;i++){const ok=s.g[i]===E&&typeof move(s,i,c)!=='string';legal.push(ok);if(ok&&r.pol[i]>mx)mx=r.pol[i]}
  const pr=new Float32Array(HW+1);let sum=0;for(let i=0;i<HW;i++){if(legal[i]){pr[i]=Math.exp(r.pol[i]-mx);sum+=pr[i]}}pr[HW]=Math.exp(r.pass-mx);sum+=pr[HW];for(let i=0;i<=HW;i++)pr[i]/=sum;
  const m=Math.max(r.val[0],r.val[1],r.val[2]),e=[Math.exp(r.val[0]-m),Math.exp(r.val[1]-m),Math.exp(r.val[2]-m)],win=e[0]/(e[0]+e[1]+e[2]);
  return{pr,win,own:r.own.map(v=>Math.tanh(v)),legal}}
