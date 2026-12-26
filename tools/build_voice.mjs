// 把「真人語音」頁匯出的語音包（圍棋真人語音包.json）變成網站的錄音檔，讓所有人都聽得到。
// 用法：node tools/build_voice.mjs ~/Downloads/圍棋真人語音包.json   （需要 ffmpeg）
// 做的事：每一句轉成單聲道 m4a、去頭尾空白、音量拉齊 → voice/<內容雜湊>.m4a，並更新 index.html 的 VOX_FILES。
// 可以分批跑，同一句以最後一次為準。發布前要確定錄音的人（未成年由家長）同意公開。
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import crypto from 'node:crypto';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),src=process.argv[2];
if(!src){console.error('請給語音包檔案路徑');process.exit(1)}
const pack=JSON.parse(fs.readFileSync(src,'utf8'));
if(pack.app!=='weiqi-classroom-voice'||!Array.isArray(pack.items)){console.error('不是圍棋小教室的語音包');process.exit(1)}
const file=path.join(root,'index.html'),html=fs.readFileSync(file,'utf8'),re=/\/\*VOX_FILES-START\*\/([\s\S]*?)\/\*VOX_FILES-END\*\//,m=re.exec(html);
if(!m){console.error('index.html 找不到 VOX_FILES');process.exit(1)}
const map=JSON.parse('{'+m[1]+'}'),dir=path.join(root,'voice'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'voice-'));fs.mkdirSync(dir,{recursive:true});
let n=0,bad=0;
for(const it of pack.items){if(!it||typeof it.k!=='string'||!it.k||it.k.length>300||/[<>"\\]/.test(it.k)||typeof it.d!=='string'){bad++;continue}
  const a=path.join(tmp,'in'),b=path.join(tmp,'out.m4a');fs.writeFileSync(a,Buffer.from(it.d,'base64'));
  try{execFileSync('ffmpeg',['-v','error','-y','-i',a,'-vn','-map_metadata','-1','-ac','1','-ar','44100','-af','highpass=f=80,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.1,areverse,loudnorm=I=-18:TP=-2','-c:a','aac','-b:a','56k','-movflags','+faststart',b],{stdio:['ignore','ignore','pipe']});
    const d=fs.readFileSync(b),h=crypto.createHash('sha1').update(d).digest('hex').slice(0,12)+'.m4a';fs.writeFileSync(path.join(dir,h),d);map[it.k]=h;n++}
  catch(e){bad++;console.error('轉檔失敗：',it.k)}}
fs.rmSync(tmp,{recursive:true,force:true});
const used=new Set(Object.values(map));for(const f of fs.readdirSync(dir))if(/^[0-9a-f]{12}\.m4a$/.test(f)&&!used.has(f))fs.unlinkSync(path.join(dir,f));
const body=JSON.stringify(map).slice(1,-1);fs.writeFileSync(file,html.replace(re,()=>`/*VOX_FILES-START*/${body}/*VOX_FILES-END*/`));
console.log(`完成 ${n} 句，失敗 ${bad} 句，網站共有 ${Object.keys(map).length} 句真人錄音`);
