// 真人語音：①網站不得使用電腦合成語音 ②要錄的句子不重複、不空白 ③沒錄音時不出聲、按鈕收起來 ④VOX_FILES 指到的檔案都在
const fs=require('fs'),path=require('path'),{JSDOM}=require('jsdom');const f=process.argv[2]||'../index.html',h=fs.readFileSync(f,'utf8');let bad=0;const T=(n,v)=>{if(!v){bad++;console.log('錯：'+n)}};
T('不可以呼叫合成語音',!/new\s+SpeechSynthesisUtterance|speechSynthesis\s*\./.test(h));
const d=new JSDOM(h,{runScripts:'dangerously',url:'http://localhost/',pretendToBeVisual:true,beforeParse(w){w.matchMedia=()=>({matches:false,addEventListener(){},addListener(){}});w.scrollTo=()=>{};w.HTMLCanvasElement.prototype.getContext=()=>null;w.speechSynthesis={speak(){w.TTS=1},cancel(){},getVoices(){return[]}}}}),w=d.window,E=x=>w.eval(x);
setTimeout(()=>{const G=JSON.parse(E('JSON.stringify(voxGroups())')),K=[].concat(...G.map(g=>g.L)).map(t=>E(`hvK(${JSON.stringify(t)})`));
  T('句子重複',new Set(K).size===K.length);T('空句子',K.every(k=>k&&k!=='undefined'));T('九類都有句子',G.length===9&&G.every(g=>g.L.length));
  // 程式會念的句子都要在錄音清單裡
  const all=new Set(K),must=E(`JSON.stringify([...CH_OK,...CH_NO,...Object.values(CH_STK),...RCSAY,...INTRO,...SIG.map(x=>x.m),...OPP.map(o=>o.hi),'雙叫吃','征子','門吃','撲','大吃','讀秒開始','最後一次讀秒','還有 9 次','10','5','1','黑棋時間到','白棋時間到','開始，黑棋先下'].map(hvK))`);
  JSON.parse(must).forEach(k=>T('清單少了 '+k,all.has(k)));
  const files=JSON.parse(E('JSON.stringify(VOX_FILES)')),dir=path.join(path.dirname(f),'voice');for(const k in files){T('多餘的錄音 '+k,all.has(k));T('錄音檔不見 '+k,fs.existsSync(path.join(dir,files[k])))}
  if(!Object.keys(files).length){E("hv('太神啦！')");T('沒錄音不該出聲',!E('HV.on'));T('陪下按鈕要收起來',E("$('tkBtn').hidden"))}
  T('用到合成語音',!w.TTS);console.log(`voice 句子 ${K.length}，網站已有錄音 ${Object.keys(files).length} 句，bad= ${bad}`);process.exit(bad?1:0)},1500);
