const {JSDOM}=require('jsdom');const fs=require('fs');
const errs=[];const dom=new JSDOM(fs.readFileSync(process.argv[2],'utf8'),{runScripts:'dangerously',url:'https://x.test/',pretendToBeVisual:true,
 beforeParse(w){w.scrollTo=()=>{};w.addEventListener('error',e=>errs.push(e.message))}});
const w=dom.window,d=w.document;const wait=ms=>new Promise(r=>setTimeout(r,ms||40));const app=()=>d.getElementById('app');
const click=a=>{const b=app().querySelector(`[data-act=${a}]`);if(b&&!b.disabled){b.click();return true}return false};
(async()=>{
 console.log('home',d.querySelectorAll('#lessonList li').length,d.querySelectorAll('#videoList li').length,d.querySelectorAll('#tierPick button').length,d.querySelectorAll('.lv a,.lv span').length,d.querySelectorAll('#cast li').length);for(const t of ['lessons','videos','levels','home']){w.location.hash=t;await wait();console.log(t,[...d.querySelectorAll('.tab')].filter(x=>!x.hidden).map(x=>x.dataset.tab).join(),d.querySelector('.tabs .on').textContent,d.getElementById('v-app').hidden)};d.querySelector('[data-tier="3"]').click();console.log('tier',d.querySelector('.tier b').textContent);
 for(const h of ['lesson-1','lesson-8','practice','practice-0','practice-4','video-4','level-1','level-25','level-95','play']){w.location.hash=h;await wait();console.log(h,app().innerHTML.length,!!app().querySelector('svg.board'),app().querySelector('.bar h2').textContent)}
 // 題庫逐題用提示解
 w.location.hash='practice-0';await wait();let solved=0;
 for(let k=0;k<32;k++){w.eval(`deck.si=${k};loadStep();(function(){const st=deck.steps[deck.si],t=st.task;if(t.type==='choice'||t.type==='count')pickDeck(ansOf(t));else tapDeck(solutions(t,cur.s)[0])})()`);if(w.eval('cur.done'))solved++}
 console.log('practice solved',solved);
 // 影片
 w.location.hash='video-4';await wait();for(let i=0;i<25;i++)click('pl-next');console.log('video end',app().querySelector('.pg').textContent,app().querySelector('.say p').textContent);click('pl-play');click('pl-play');click('pl-speak');
 // 闖關 1：解題→對戰
 w.location.hash='level-1';await wait();w.eval('tapDeck(solutions(deck.steps[0].task,cur.s)[0])');click('next');await wait();
 console.log('battle',app().querySelector('.bar h2').textContent,w.eval('VIEW'));
 for(let k=0;k<40&&!w.eval('G.over');k++){w.eval(`(function(){if(G.busy)return;const bc=bestCapture(G.s,B);let i=bc.at;if(i<0){const m=aiMove(G.s,B,2,0);i=m?m.i:-1}tapGame(i)})()`);await wait(80)}
 console.log('L1 result',w.eval('G.over'),'lv',w.eval('store.lv'));click('review');console.log('review',app().querySelector('.pg').textContent,app().querySelector('.say p').textContent);click('pl-next');click('pl-back');console.log('back',w.eval('VIEW'));
 // 圍地關
 w.location.hash='level-21';await wait();w.eval('tapDeck(solutions(deck.steps[0].task,cur.s)[0])');click('next');await wait();
 for(let k=0;k<30;k++){w.eval(`(function(){if(G.busy||G.over)return;const m=aiMove(G.s,B,1,1);tapGame(m.i)})()`);await wait(150)}
 w.eval('if(!G.busy&&!G.over)passGame()');await wait(600);w.eval('if(!G.busy&&!G.over)passGame()');await wait(600);
 console.log('L21',w.eval('G.over||G.msg'),'moves',w.eval('G.recs.length'));click('undo');
 // 自由對戰 19 路
 w.location.hash='play';await wait();const sel=d.getElementById('f-n');sel.value='19';sel.dispatchEvent(new w.Event('change',{bubbles:true}));const g=d.getElementById('f-goal');g.value='0';g.dispatchEvent(new w.Event('change',{bubbles:true}));app().querySelector('[data-act=opp][data-k="9"]').click();click('start');await wait();
 const t0=Date.now();w.eval('tapGame(60)');while(w.eval('G.busy')&&Date.now()-t0<12000)await wait(200);console.log('19路 AI ms',Date.now()-t0,w.eval('G.msg'),w.eval('G.recs.length'));
 w.location.hash='home';await wait();console.log('home lv',d.getElementById('lvProg').textContent);
 console.log('errors',errs);process.exit(0)
})();
