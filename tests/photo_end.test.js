// 拍照算輸贏・整套流程測試：每種常見路數（7、9、11、13、15、19）各做幾盤「下完的棋」
// （黑白兩道牆分地盤、對方地裡有死子），畫成斜拍的照片，跑：點四角（有偏差）→ 認子 → 猜死子 → 數子，
// 和正確答案比對。
const fs=require('fs');const h=fs.readFileSync(process.argv[2],'utf8');
const core=h.split('// ===CORE-START===')[1].split('// ===CORE-END===')[0];
eval(core.replace(/^(const|let) /gm,'var ')+`
function stars(n){if(n<7)return[(n*n-1)/2];const h=n>=13?3:2,a=[h,n-1-h],m=(n-1)/2,r=[];for(const y of a)for(const x of a)r.push(x+y*n);r.push(m+m*n);if(n>=15)for(const v of a)r.push(v+m*n,m+v*n);return r}
let seed=11;const rnd=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function endgame(n){const g=new Array(n*n).fill(0),b=[];let x=Math.round(n/2-1+(rnd()-.5)*2);
  for(let y=0;y<n;y++){if(y){const r=rnd();if(r<.3)x++;else if(r<.6)x--}x=Math.max(1,Math.min(n-3,x));b.push(x)}
  for(let y=0;y<n;y++){g[b[y]+y*n]=1;g[b[y]+1+y*n]=2;
    if(y){const p=b[y-1],c=b[y];if(c>p){for(let k=p;k<=c;k++)g[k+y*n]=1;for(let k=p+1;k<=c+1;k++)g[k+(y-1)*n]=2}
      else if(c<p){for(let k=c;k<=p;k++)g[k+(y-1)*n]=1;for(let k=c+1;k<=p+1;k++)g[k+y*n]=2}}}
  // 牆邊再長幾顆（活棋的一部分）
  for(let k=0;k<n;k++){const y=(rnd()*n)|0,i=b[y]+y*n;if(rnd()<.5){if(b[y]-1>=0&&!g[i-1])g[i-1]=1}else if(b[y]+2<n&&!g[i+2])g[i+2]=2}
  // 死子：放在對方地裡、四周兩格內沒有別的子
  const dead=new Set(),free=i=>{const x0=i%n,y0=(i/n)|0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const xx=x0+dx,yy=y0+dy;if(xx>=0&&yy>=0&&xx<n&&yy<n&&g[xx+yy*n])return false}return true};
  for(let t=0;t<60&&dead.size<(n>=13?4:2);t++){const i=(rnd()*n*n)|0;if(!free(i))continue;const x0=i%n,y0=(i/n)|0;g[i]=x0<b[y0]?2:1;dead.add(i)}
  return{g,dead}}
function render(n,g,opt){const IW=opt.w,IH=opt.h,data=new Uint8ClampedArray(IW*IH*4),inv=phHomog(opt.corners,[[0,0],[n-1,0],[n-1,n-1],[0,n-1]]),star=new Set(stars(n));
  for(let Y=0;Y<IH;Y++)for(let X=0;X<IW;X++){const[u,v]=phMap(inv,X,Y);let c;const light=opt.l0+(1.05-opt.l0)*(X/IW)-.06*(Y/IH);
    if(u<-.7||v<-.7||u>n-.3||v>n-.3){const wd=10*Math.sin(X*.02+Y*.005);c=[118+wd,95+wd,78+wd]}
    else{const gx=Math.round(u),gy=Math.round(v),du=u-gx,dv=v-gy,d=Math.hypot(du,dv),st=gx>=0&&gy>=0&&gx<n&&gy<n?g[gx+gy*n]:0;
      if(st&&d<.47){if(st===1){const hl=Math.max(0,1-Math.hypot(du+.15,dv+.18)/.15);c=[30+80*hl,30+80*hl,36+80*hl]}else{const sh=1-.22*(d/.47)**2;c=[240*sh,238*sh,230*sh]}}
      else{const gr=7*Math.sin(v*11+u*.8);c=[opt.bc[0]+gr,opt.bc[1]+gr*.8,opt.bc[2]+gr*.4];
        if((Math.abs(du)<.035&&v>-.04&&v<n-.96)||(Math.abs(dv)<.035&&u>-.04&&u<n-.96))c=[62,46,28];
        if(!st&&gx>=0&&gy>=0&&gx<n&&gy<n&&star.has(gx+gy*n)&&d<.08)c=[62,46,28]}}
    c=c.map(z=>z*light);const o=(Y*IW+X)*4;for(let k=0;k<3;k++)data[o+k]=c[k]+(rnd()-.5)*opt.noise;data[o+3]=255}
  return{data,width:IW,height:IH}}
const NS=[7,9,11,13,15,19],PER=4,KOMI={7:0,9:5.5,11:5.5,13:6.5,15:6.5,19:7.5};let boards=0,recBad=0,deadBad=0,scoreBad=0;const lines=[];
for(const n of NS){let re=0,de=0,se=0;
  for(let r=0;r<PER;r++){const{g,dead}=endgame(n);const IW=1200,IH=900,mx=150+rnd()*80,my=60+rnd()*50,sk=rnd()*100-50;
    const span=Math.min(IW-2*mx,IH-2*my),cx=IW/2,cy=IH/2;
    const corners=[[cx-span/2+sk*.4,cy-span/2],[cx+span/2+sk*.4,cy-span/2+rnd()*30],[cx+span/2+30+rnd()*20,cy+span/2],[cx-span/2-30,cy+span/2-rnd()*20]];
    const img=render(n,g,{w:IW,h:IH,corners,bc:[[222,186,122],[232,198,138],[208,166,100]][r%3],l0:.78+rnd()*.12,noise:20});
    const cell=span/(n-1),j=()=>(rnd()-.5)*cell*.3,tap=corners.map(([x,y])=>[x+j(),y+j()]);
    const R=phRecognize(img,tap,n),s=empty(n);s.g=R.g.slice();
    const e1=g.filter((v,i)=>v!==R.g[i]).length;re+=e1;if(e1)recBad++;
    const gd=phGuessDead(s),dd=[...new Set([...gd,...dead])].filter(i=>gd.has(i)!==dead.has(i)).length;de+=dd;if(dd)deadBad++;
    const t={n,g:g.slice()};const want=phScore(t,[...dead],KOMI[n]).diff,got=phScore(s,[...gd],KOMI[n]).diff;if(want!==got){se++;scoreBad++}
    if(process.env.SAVE&&r===0){const zlib=require('zlib'),crcT=[];for(let q=0;q<256;q++){let c=q;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;crcT[q]=c>>>0}
      const crc=b=>{let c=0xffffffff;for(const x of b)c=crcT[(c^x)&255]^(c>>>8);return(c^0xffffffff)>>>0},chunk=(t,d)=>{const L=Buffer.alloc(4);L.writeUInt32BE(d.length);const td=Buffer.concat([Buffer.from(t),d]),C=Buffer.alloc(4);C.writeUInt32BE(crc(td));return Buffer.concat([L,td,C])};
      const raw=Buffer.alloc((IW*4+1)*IH);for(let y=0;y<IH;y++)Buffer.from(img.data.buffer,y*IW*4,IW*4).copy(raw,y*(IW*4+1)+1);const ih=Buffer.alloc(13);ih.writeUInt32BE(IW,0);ih.writeUInt32BE(IH,4);ih[8]=8;ih[9]=6;
      fs.writeFileSync(process.env.SAVE+'/end'+n+'.png',Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]));
      fs.writeFileSync(process.env.SAVE+'/end'+n+'.json',JSON.stringify({tap,want:phScore({n,g:g.slice()},[...dead],KOMI[n])}))}
    boards++}
  lines.push(n+'路：認錯 '+re+' 子、死子判錯 '+de+' 子、輸贏算錯 '+se+'／'+PER+' 盤')}
console.log(lines.join('\\n'));console.log('endgame boards',boards,'認子有錯',recBad,'死子有錯',deadBad,'輸贏算錯',scoreBad);
if(recBad||scoreBad>Math.floor(boards*.1))process.exitCode=1;
`);
