import asyncio,base64,io
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':930,'height':1240});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        ov="(()=>{const g=document.querySelector('.page');return g.scrollHeight-g.clientHeight})()"
        U='file://'+__import__('os').path.abspath('../index.html')
        await pg.goto(U);await pg.wait_for_timeout(400);print('home overflow',await pg.evaluate(ov),await pg.evaluate("[document.getElementById('goDaily').textContent,document.getElementById('goAdapt').textContent]"))
        await pg.screenshot(path='home2.png')
        # 今日三題
        await pg.evaluate("location.hash='daily'");await pg.wait_for_timeout(300)
        for k in range(3):
            await pg.evaluate("(()=>{const st=deck.steps[deck.si],t=st.task;if(t.type==='choice'||t.type==='count')pickDeck(ansOf(t));else tapDeck(solutions(t,cur.s)[0]);nextDeck()})()")
        print('daily',await pg.evaluate("[deck.fin,store.daily,document.querySelector('.fin h2')&&document.querySelector('.fin h2').textContent]"))
        # 程度挑戰
        await pg.evaluate("location.hash='adapt'");await pg.wait_for_timeout(300)
        await pg.evaluate("(()=>{for(let k=0;k<4;k++){const st=deck.steps[0],t=st.task;if(t.type==='choice'||t.type==='count')pickDeck(ansOf(t));else tapDeck(solutions(t,cur.s)[0]);nextDeck()}})()")
        print('adapt pl',await pg.evaluate("[store.pl,document.querySelector('.bar h2').textContent]"),await pg.evaluate(ov))
        await pg.evaluate("hintDeck()");print('after hint pl',await pg.evaluate("store.pl"))
        # 自由對戰：NN 讓子
        await pg.evaluate("location.hash='play'");await pg.wait_for_timeout(300)
        await pg.evaluate("store.hc={'24:9':3};F.opp=24;renderSetup()");print('setup',await pg.evaluate("[document.querySelector('#f-hc').textContent,document.querySelector('#f-hc').disabled]"),await pg.evaluate(ov))
        await pg.click('[data-act=start]')
        for _ in range(100):
            await pg.wait_for_timeout(200)
            if await pg.evaluate("VIEW")=='game' and not await pg.evaluate("G.busy"):break
        print('hc game',await pg.evaluate("[G.hc,G.s.g.filter(v=>v===1).length,G.recs.length,G.recs[0]&&G.recs[0].c,G.turn]"))
        for i in [30,50,22,58,40,12]:
            await pg.evaluate(f"(()=>{{let i={i};while(G.s.g[i])i++;tapGame(i)}})()")
            for _ in range(100):
                await pg.wait_for_timeout(50)
                if not await pg.evaluate("G.busy"):break
        await pg.evaluate("countGame()");print('count',await pg.evaluate("[G.msg,G.own.filter(v=>v).length]"),await pg.evaluate(ov))
        await pg.screenshot(path='count.png')
        await pg.evaluate("passGame()");await pg.wait_for_timeout(800)
        if not await pg.evaluate("!!G.over"):
            await pg.evaluate("passGame()");await pg.wait_for_timeout(800)
        print('over',await pg.evaluate("[G.over,store.hc,store.log.length,store.log[store.log.length-1].m.slice(0,18)]"))
        # 講解 + 深度
        await pg.click('[data-act=review]');await pg.wait_for_timeout(200);await pg.click('[data-act=deep]')
        for _ in range(100):
            await pg.wait_for_timeout(200)
            if await pg.evaluate("PL&&PL.deep"):break
        print('deep',await pg.evaluate("[PL.deep,PL.frames[0].cap,PL.frames[1].cap]"))
        # 匯出
        await pg.click('[data-act=export]');await pg.wait_for_timeout(200)
        print('export',await pg.evaluate("[VIEW,document.getElementById('sgf').value.slice(0,90),mp4Type()]"),await pg.evaluate(ov))
        gif=await pg.evaluate("(async()=>{const b=await makeGif(XS,()=>{});const a=new Uint8Array(await b.arrayBuffer());let s='';for(const x of a)s+=String.fromCharCode(x);return btoa(s)})()")
        open('out.gif','wb').write(base64.b64decode(gif))
        from PIL import Image
        im=Image.open('out.gif');print('gif',im.size,im.n_frames,len(base64.b64decode(gif)));im.seek(im.n_frames-1);im.convert('RGB').save('gif-last.png')
        mp4=await pg.evaluate("(async()=>{if(!mp4Type())return '';const b=await makeMp4(XS,()=>{});const a=new Uint8Array(await b.arrayBuffer());let s='';for(const x of a)s+=String.fromCharCode(x);return btoa(s)})()")
        raw=base64.b64decode(mp4);open('out.mp4','wb').write(raw);print('mp4',len(raw),raw[4:12])
        await pg.click('[data-act=x-txt]');await pg.wait_for_timeout(300);print('save msg',await pg.evaluate("XMSG"))
        await pg.click('[data-act=x-back]');await pg.wait_for_timeout(100);print('back to',await pg.evaluate("VIEW"))
        # 紀錄
        await pg.evaluate("location.hash='records'");await pg.wait_for_timeout(300);print('records',await pg.evaluate("[document.querySelectorAll('.recs li').length,document.querySelector('.score').textContent]"))
        await pg.click('.recs button');await pg.wait_for_timeout(200);print('replay',await pg.evaluate("[VIEW,PL.frames.length,PL.src.recs.length]"));await pg.click('[data-act=pl-back]');print(await pg.evaluate("VIEW"))
        # 改名
        await pg.evaluate("location.hash='home'");await pg.wait_for_timeout(200);await pg.fill('#pname','阿福');await pg.click('#renameP');print('rename',await pg.evaluate("[SAVE.cur,Object.keys(SAVE.profiles),store.log.length]"))
        # 闖關 51（神經網路）
        await pg.evaluate("location.hash='levels'");await pg.wait_for_timeout(200);print('tiers',await pg.evaluate("[document.querySelectorAll('#tierPick button').length,document.querySelectorAll('.lv a,.lv span').length]"),await pg.evaluate(ov))
        await pg.screenshot(path='levels.png')
        await pg.evaluate("location.hash='level-51'");await pg.wait_for_timeout(300);await pg.evaluate("(()=>{const t=deck.steps[0].task;if(t.type==='choice'||t.type==='count')pickDeck(ansOf(t));else tapDeck(solutions(t,cur.s)[0]);nextDeck()})()");await pg.wait_for_timeout(500)
        print('L51',await pg.evaluate("[VIEW,G.n,G.goal,!!G.ai.nn,OPP[G.opp].n]"))
        print(errs);await b.close()
asyncio.run(main())
