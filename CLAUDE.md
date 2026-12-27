# 圍棋小教室（weiqi-classroom）

給完全沒學過圍棋的小朋友用的互動教室，單一網頁 App。原本以 Claude artifact 形式發佈，主要在文石 Boox Go 10.3 電子紙閱讀器上使用（也要能在手機直向使用）。

## 線上網址與部署

- 正式網址（GitHub Pages）：https://yuan780903-cpu.github.io/weiqi-classroom/
- Repo：https://github.com/yuan780903-cpu/weiqi-classroom （帳號 yuan780903-cpu，main 分支根目錄直接發佈）
- 更新上線：改完先跑 `cd tests && npm test`，再 `git add -A && git commit -m "說明" && git push`，約 1 分鐘後生效。改到 `kata.js`、圖示或快取規則記得把 `sw.js` 的 `V` 加一。
- **兩個網址要同步部署**：GitHub push 之後，也要把 `index.html`（以及有改到的 `kata.js`、圖示、`manifest.webmanifest`）發佈到原本的 Claude artifact：https://claude.ai/artifact/PBnckve8AM3SVJu8xEp8wG （公開分享中，發佈時要帶 shared_live=public 與標題「圍棋小教室」）。artifact 裡不會註冊 service worker，雲端存檔與下載仍走 `claude.use`。
- **每次新版本部署完成都要產生交接包上傳大遠雲端硬碟**（使用者 2026-12-20 定的）：push＋artifact 都好了之後執行 `bash tools/更新雲端交接包.command`。它讀 `APP_VER` 當版號，打包整個專案（不含 .git、node_modules、設計樣稿），附上 Claude 記憶 `project_weiqi_classroom.md`，放到大遠帳號 Google 雲端硬碟 `claude重要檔案/圍棋小教室備份/`（最新版覆蓋、`歷史版本/` 留 10 版，CLAUDE.md、版本紀錄.md 也另外放一份免解壓）。
- 注意：Claude App 內建瀏覽器不讓外部網站註冊 service worker，驗證離線功能要用一般的 Chrome。

## 檔案

| 路徑 | 說明 |
|---|---|
| `index.html` | 整個 App：樣式、資料、邏輯都在這一個檔（未打包、未壓縮，直接編輯） |
| `kata.js` | 神經網路引擎資料（約 8 MB）：`window.KATA={arch,wasm,w}`，選到人物／機器人角色或按「AI 深度講解」時才動態載入 |
| `tests/` | Node 與瀏覽器測試（見下） |
| `nn/` | 產生 `kata.js` 的工具與和官方 KataGo 比對的腳本 |

## index.html 的結構（由上而下）

1. `<style>`：色票與共用樣式在最上面的 `:root`；之後每個區塊的樣式緊接在該區塊 HTML 前。`.fs` 開頭的規則是「全螢幕／放大版面」。
2. `#v-home`：首頁四個分頁（home／lessons／videos／levels），`#v-app`：課程、題目、對戰、播放器、紀錄、匯出都畫在 `#app` 裡。底部 `nav.tabs` 是固定的模式列。
3. `<script>` 內 `// ===CORE-START===` 到 `// ===CORE-END===` 是**不碰 DOM 的核心**，測試會直接 `eval` 這一段：
   - 規則引擎：`parse`、`move`（回傳新盤面或錯誤字串）、`group`、`territory`
   - 讀棋：`kills`（征子／門吃／撲的判定）、`attempt`、`solutions`、`tfPuzzle`（題目翻轉旋轉）
   - AI：`aiMove`（吃子棋規則式）、`mcSearch`／`estimate`（圍地棋蒙地卡羅）、`teachTip`（教學提示）、`commentary`（逐手講解）
   - 神經網路：`nnInit`、`nnFeatures`（22 平面＋19 全域特徵）、`nnForward`、`nnEval`、`nnCands`、`nnSample`、`nnScore`
   - 資料：`LESSONS`（8 課）、`POOL`（35 題技巧題）、`VIDEOS`（7 支棋盤示範）
4. 核心之後是 UI：角色美術（`ART`、`HUM`、`ROBO`）、`OPP`（32 位對手；顯示順序看 `OPP_ORDER`，新角色一律加在陣列最後，舊存檔的對手編號才不會變）、`lvCfg`（100 關設定）、存檔（`SAVE`／`store`）、雲端同步、音效與背景音樂、各 `render*` 函式、`route()` 與事件處理。

## 離線 App（PWA）與版面

- `manifest.webmanifest`、`sw.js`、`icon-192.png`／`icon-512.png`／`icon-180.png`：讓安卓、Mac（Chrome／Edge／Safari）、iPhone 能「安裝」成 App，離線也能用。
- `sw.js`：`index.html` 先上網拿新的（3 秒沒回應或離線才用快取）；`kata.js`、圖示、字型用快取優先。**改了 `kata.js`、圖示或快取規則時，把 `sw.js` 裡的 `V` 加一**；只改 `index.html` 不用動。
- service worker 只在一般網站（https 或 localhost）註冊，在 Claude artifact 裡不註冊。註冊後 10 秒，若不是省流量／行動網路，會在背景先把 `kata.js` 存進快取。
- `saveFile`：不在 Claude artifact 時改用瀏覽器下載（`<a download>`），匯出的 SGF／GIF／MP4 會存到裝置的「下載」資料夾。
- 版面（`<style>` 最後的「版面最佳化」區塊）：直向時棋盤頁左右只留 8px；橫向（寬高比 ≥ 5:4 且寬 ≥ 900px）時棋盤在左邊佔滿高度，說明與按鈕在右欄；手機（≤600px）模式列分兩排。
- 本機預覽：`python3 -m http.server 8765`，開 `http://localhost:8765/`。

## 重要慣例

- **畫面切換**：用 `location.hash`（`#home #lessons #videos #levels #practice #play #daily #adapt #records #lesson-N #video-N #level-N`）。`VIEW` 變數記錄目前在 `#app` 裡的是哪一種畫面，棋盤點擊靠它分派。
- **一屏版面**：`html,body{height:100%;overflow:hidden}`，棋盤容器 `.bw` 用 flex 吃掉剩餘高度。新增元件後請確認 930×1240（Boox 直向）不需捲動。
- **電子紙**：不要加 CSS 轉場或動畫（最上面有全域關閉）；資訊不能只靠顏色區分，要有形狀（虛線圈、叉、方塊、三角）。
- **存檔**：localStorage key `weiqi-classroom-v2`，`SAVE={cur,profiles:{名字:{L,P,lv,all,mute,bgm,daily,pl,hc,log}}}`。改結構時要能讀舊資料。
- **Claude artifact 能力**：`claude.use('db'|'user'|'downloads')` 只有在 artifact 環境、且開啟者有登入與權限時才有；在一般網站（例如 GitHub Pages）會是沒有的，程式已處理成「只存本機／不能存檔」。搬到自己的主機若要雲端存檔與下載，需改寫 `cloudInit`、`cloudPush`、`saveFile`。
- **用語**：台灣繁體中文、對象是小朋友；課文與提示用短句。
- **誠實標示**：角色的「教室級位／段位」是依設定強弱排的估計值，沒有檢定。請不要改成宣稱正式段位。

## 測試

```bash
cd tests && npm install
npm test                       # 規則、題目答案唯一性、影片手順、教學提示、UI 流程（jsdom）
python3 browser.test.py        # 需要 playwright 與 Chrome：實際點過每日題、讓子、算地、講解、匯出、紀錄
```

`core.test.js` 會列出每一題的解；新增題目後請確認只有預期的解、且 `bad= 0`。題目若用 `kill` 類型，答案由 `kills` 讀棋判定，不是寫死的座標。

## 神經網路引擎（nn/）

- 權重：開源 KataGo `g170e-b10c128-s1141046784-d204142634`（10 個區塊、128 通道），來源
  `https://github.com/lightvector/KataGo/releases/download/v1.3/g170e-b10c128-s1141046784-d204142634.txt.gz`
- `kgmodel.py`：解析權重檔，並有 numpy 版前向計算可對照。
- `conv.c` → `conv.wasm`：卷積核心。編譯：
  `clang --target=wasm32 -O3 -msimd128 -ffast-math -fno-builtin -nostdlib -Wl,--no-entry -Wl,--export-memory -Wl,--initial-memory=2097152 -Wl,-z,stack-size=65536 -o conv.wasm conv.c`
- `export.py`：把權重（半精度）與 wasm 打包成 `kata.js`。需要先把上面的權重檔下載成 `b10.txt.gz`。
- `verify-katago.js`：把同一批盤面交給官方 KataGo（GTP 的 `kata-raw-nn`，規則 chinese、komi 0）和這裡的 `nnEval` 比較。上次結果：9／13／19 路、含征子與虛手，落點機率差距都在千分之二以內。需要自行準備 KataGo 執行檔，並把腳本裡的路徑改成你的位置。
- `nn_part.js`：引擎原始片段（已併入 `index.html` 的核心區，改引擎時以 `index.html` 為準）。

## 角色強度（2026-12）

- 動物角色：規則式（吃子棋）與蒙地卡羅（圍地棋）。人物 15 級～1 級、初段：神經網路直覺加溫度取樣（`nn.T`）。
- 二段～七段：`nnSearch` 搜尋，`nn.V` 評估局面數 8／16／32／64／128／256，`nn.ms` 思考上限 2～10 秒（慢的裝置會少算，Boox 上高段差距會縮小）。
- 實測方式：用 Node 讓角色互下，9 路、`NN.komi=7.5` 計分、黑白輪流。結果見 `index.html` 中 `nnCands` 上方的註解。級位之間（T 取樣）差距較小。

## 教學模式：下錯引導與必殺技（2026-12）

- 教學開關（`F.teach`）現在自由對戰和闖關對戰都能用。開著時，小朋友下錯會先停下來：棋盤畫三角形（建議位置）或打叉（危險位置），貓老師說原因，按「退回重下」或「繼續下」對手才下。
- 判斷順序（`coachCheck`）：先用規則 `coachRule`（CORE 內，錯過吃子／沒有逃跑／自己送吃／錯過必殺技／沒看到威脅），圍地棋有引擎時，規則抓到的錯要引擎確認真的差 3 點以上（19 路 5 點）才說；再用 `nnCoach` 比較引擎最想下的那手，差 8／10／12 點（9／13／19 路）或勝率掉 0.2 以上才提醒。同一件事一盤只說一次（`G.coachSeen`）。門檻是為了不要一直打斷，調低前先實測。
- 必殺技：`skillOf`（CORE 內）認出雙叫吃、征子、門吃、撲、一次吃 4 顆以上（大吃），只認「對方已經逃不掉」的。用出來時蓋上印章（`.sk-stamp`，不會動，下一手才拿掉，會避開被抓的棋子），播放音效。每位角色一組 `SIG[角色編號]`：招式名、印章外框（`FR`，13 種形狀）、音效配方（`sigPlay`）。小朋友自己是 `SIG_ME`。新增角色要同時在 `SIG` 尾端加一組，順序和 OPP 一樣。
- 教學提示 `coachTip`：先找自己能用的技巧，再看對方的威脅（三角形），圍地棋有引擎時提示「大場」與所在區域。
- 注意：`.stamp` 是「入門」「完成」用的舊樣式，印章用 `.sk-stamp`，不要合併。

## 角色外觀（2026-12）

- 人物頭像用 `PER({...})` 畫半身像（頭在 (32,29) 半徑 17，下面有肩膀與衣服）。選項：`st` 髮型、`eye` 眼睛、`mo` 嘴巴、`brow` 眉毛、`gl` 眼鏡、`top` 衣服（dogi 道服、suit 西裝、stripe 水手條紋、track 運動服…）、`prop` 道具、`clip` 髮飾。機器人在 `BOT`（豆豆圓頂、阿布方箱、鐵心尖角）。每位輪廓都不同，黑白電子紙也分得出來；新角色請用不同的髮型或衣服。
- 選角卡頭像 64 px（手機每排 5 個、46 px）。段位徽章 `rkBadge`：級是圓形外框，段是方形黑底，不靠顏色分辨。
- 選好對手後的角色卡 `charCard`：大頭像、棋風（`STY[角色編號]`，只是個性描述）、必殺技名、你和他的戰績（從 `store.log` 算）、這盤讓幾子。新增角色要在 `STY`、`SIG` 尾端各加一筆。

## 講解（回顧）模式（2026-12）

- 規則講解（`commentary`，CORE 內）：錯過吃子時用三角形標「這裡下更好」（frame 的 `tri`）。
- AI 深度講解 `deepReview`：每個局面算黑棋勝率與「黑棋領先幾點」（地盤 own 總和）。每手少的點數＝下之前的領先 − 下之後的領先；沒貼目時勝率常常卡在 0% 或 100%，所以主要看點數。挑 3～5 個關鍵手（9／13／19 路至少少 4／6／8 點，或勝率掉 8% 以上），三角形標引擎最想下的位置，並說出差最多的區域。`PL.keys` 是關鍵手，畫面上有「△ 第○手」按鈕直接跳過去。
- 試下看看 `tryStart`／`tapTry`：回到目前這一手之前，小朋友自己下，對方自動回一手（圍地棋用引擎，吃子棋用 `aiMove`）。第一手會和原本的下法比較，點數和勝率**都同意**才說「比原本好／少」，否則說「差不多」（單看點數有 ±2 點的雜訊）。實測：照三角形下，31 次有 28 次判為比原本好。

## 安裝頁（#install，2026-12）

- 首頁「📲 安裝成 App」→ `renderInstall`。分頁：安卓／iPhone・iPad／Mac／Windows，`devOf()` 自動選這台。
- 瀏覽器有給 `beforeinstallprompt`（安卓、Windows、Mac 的 Chrome／Edge）時顯示「立即安裝」大按鈕（`installNow`）；iPhone 和 Safari 不支援，只顯示步驟。已安裝（standalone）時顯示「已經安裝好了」，首頁按鈕也會隱藏。
- 在 Claude artifact 裡不能安裝，會顯示連到 GitHub 網址（`APP_URL`）的連結。
- 安裝程式要放在第一次 `route()` 之前（否則直接打開 #install 會因為 INST 還沒宣告而空白）；`matchMedia` 要包 try（jsdom 測試沒有）。

## 安卓 App（APK，2026-12）

- 原生殼專案在 `~/Downloads/weiqi-app`（Capacitor 6，**不在這個 repo**），先讀那裡的 README.md。
- App 打開的是線上網址，所以改網站照常 git push 就好，App 自動同步；只有改 App 名稱／圖示／版本號才要雙擊 `建置Android.command` 重做，產出會放到這個 repo 的 `weiqi-classroom.apk`，再 push。
- 安裝頁安卓分頁有「下載 APK 安裝檔」（`APK_URL`）。App 的瀏覽器字串含 `WeiqiApp`，`isApp()` 判斷後當作已安裝。
- sw.js 不快取 `.apk`（否則永遠拿到舊安裝檔）。
- 簽章金鑰在 `~/Downloads/weiqi-app/signing/`，絕對不要放進這個公開 repo。

## 全站部署原則（使用者 2026-12-20 定的，每一頁都要照做）

1. **一覽無遺**：每一頁在電腦、Boox、手機都是一個畫面看完，不上下捲、也不左右滑（包括頁面裡的橫向捲動列）。
2. **兩邊不留大片空白**：寬螢幕用滿整個視窗，不要限制最大寬度後置中。
3. **棋盤最大、文字欄窄**：橫向螢幕棋盤寬＝可用高度，右邊文字欄 300～360px；模式按鈕在橫向時放左邊直排，把高度讓給棋盤。
4. **保護眼睛、方便操作**：字不能為了塞進畫面縮到太小（內文至少約 14px），按鈕至少約 44px 高；沒有動畫、深色粗線、不靠顏色傳達資訊。
5. **不要太 AI 化**：不用表情符號當圖示，用語像老師說話，不要制式說明句。
5b. **講義風（v1.8.0 起的設計語言）**：米白紙 `#f4efe2`、墨黑 `#1c1b19`、朱紅只用在印章；按鈕不加浮起陰影，主要鈕黑底白字（黑子）、一般鈕白底黑框（白子）；清單用共用框線的格子表，不用分開的圓角卡片；標題下用雙線；不在按鈕加 → 裝飾。這些覆寫樣式都在 index.html 檔尾的 `<style id="kogi">`，新元件照這套寫。
6. **版本號**：`APP_VER`／`APP_DATE` 每次上線都加一，並在 `版本紀錄.md` 補一行；首頁「給爸媽的說明」右邊會顯示。

驗收方法：用瀏覽器量 1333×855、1024×700、1920×1080、930×1240（Boox）、375×812（手機）五種尺寸，每個分頁與畫面（首頁四個分頁、選角、紀錄、安裝、上課、題目、闖關、影片、對戰）`.page`、`#v-app`、`#app` 都沒有多出來的高度，也沒有任何 overflow-x 會捲動的元素。另外要檢查按鈕、棋盤有沒有超出右邊或被模式列蓋住（body 是 overflow:hidden，超出不會產生捲動，只量捲動會漏掉）。畫面太矮時可以收起裝飾（例如首頁朋友列用 `@container (max-height:740px)` 收起）。

## 版面原則：棋盤最大

- 任何模式（對戰、闖關、講解、試下、影片、題目）的棋盤都要撐滿視窗、放到最大。說明文字可以縮小、收合或隱藏，讓位給棋盤。新增畫面或改版面時，先在 930×1240（Boox）、375×812（手機）、1280×800（電腦）量棋盤尺寸，而且頁面不能捲動。

## 已知限制與待辦

- 題庫 35 題，尚缺接不歸、定石，對殺與官子各只有一題。
- 「影片教學」是棋盤自動播放的示範，不是錄影。
- MP4 匯出依賴瀏覽器的 MediaRecorder；不支援時只能用 GIF。
- 圍地棋不貼目；動物角色的終局與算地是蒙地卡羅估算，死子判斷偶有誤差。
- 沒有在 Boox 實機上測過效能與音效。

## 錯題本（#wrong，v1.9.0）

- 存在 `store.W`：鑰匙是「POOL 題號:轉向」（例如 `8:1`），值 `{d:下次考的日期, n:複習連續答對次數, c:答錯次數}`。舊存檔沒有 W，用到才建立。
- 題目都來自 POOL＋`tfPuzzle` 轉向，所以出題要用 `wkPz(題號,轉向)`（會帶 `_k`），不要直接呼叫 `tfPuzzle`，不然那題收不進錯題本。
- 上課（lesson）不收。答錯或按提示 → `wkMiss()` 收進來、明天到期；之後一次就答對 → `wkWin()` 三天後再考（`WK_GAP`），連續答對兩次（`WK_OK`）拿掉。
- 一輪最多 10 題，先出最早到期、錯最多次的。

## 座標、手數、對局心得（v1.10.0）

- `store.coord`／`store.mvn` 是開關（對戰與講解控制列的「座標」「手數」鈕）。`boardSVG` 收 `o.coord`（邊距 64→104，座標字母用 `COLS`，跳過 I）和 `o.nums`（陣列：每個點的手數，`numsOf(recs,s)` 產生）。
- 點擊換算 `tapIndex` 讀 svg 的 `data-m`，新增棋盤畫法時邊距要寫進 `data-m`。
- 講解第 fi 格對應 `src.recs.slice(0,fi)`（第 0 格是空盤）。
- 心得存在對局紀錄 `store.log[k].note`；`srcOfGame()`／`srcOfLog()` 帶 `log` 參照；`sgfOf` 把心得寫成根節點 `C[]`（`]`、`\` 要跳脫）。

## 形勢判斷（v1.11.0）

- `judge(s,下一手顏色,recs)`：引擎已載入用 KataGo（`nnScore`），否則用蒙地卡羅 `estimate`。19 路約 35ms。
- 對戰：「形勢」鈕開關 `G.own`／`G.form`；下一手會自動收起。講解：`PL.form` 開關，每一格結果存在 `PL.fc`。
- `leadWords()` 開局（手數 < 路數²÷6）只說「估計不太準」，不下結論；`formHTML()` 是黑白長條（中間虛線＝一半，兩端寫點數）。
- 吃子棋不顯示形勢（沒有地盤的概念）。

## 每週任務與徽章（#week，v1.12.0）

- 存檔：`store.qt = {w:這週一, t:[三個任務代號], c:{事件:次數}, ok}`，`store.bdg = [拿到徽章那週的週一…]`。舊存檔沒有這兩個欄位，`qtCur()` 用到時才建立；換週自動重選。
- 任務表 `QT`（代號→文字、事件、次數、「去做」連結）。`qtPick(w)` 依週數輪流、依進度挑：沒上完課先給「上完 1 堂課」；第 10 關前不給形勢、心得（吃子棋用不到）；闖完 100 關不給「過新關」。
- 計數一律呼叫 `qtEv(事件, 安靜)`：回傳要接在訊息後面的字（題目答對、對局結束、形勢）；安靜模式存到 `QTM`，由完成畫面的 `qtFin()` 顯示（上完一課、今日三題）。
- 事件接點：`win()`→pz（上課不算）、上課完成→ls、`dailyDone()`→daily、`gOver()`→game/win/lv、`openReview()`→rv、`countGame()`／`pl-form`→form、心得第一次寫→note（log 上記 `nq`）。新增事件要加在這些地方，不要另外掃紀錄。
- 徽章字 `SEAL` 十二個圍棋字輪流；任務頁最多顯示最近 11 枚＋下一枚，橫向固定一排 12 格（不會長高）。

## 講義出圖（#handout，v1.13.0）

- 一頁是一張 1240×1754 的 SVG（A4、150dpi），`hoPage(題目陣列, 是否解答)` 產生；畫面預覽、列印、下載 PNG 都用同一份（`HO.pages`）。
- 講義棋盤用 `hoBoard()` 自己畫（白底黑線，列印與電子紙清楚），不要改用 `boardSVG`（那個有木紋色、CSS 依賴）。
- 解答一律用 `solutions(task,s)` 算（點題、吃子、征子、殺棋都適用），選擇題用 `opts[ans]`；不要手寫答案。
- 列印：`#prt` 放在 body 最後，`@media print` 只印它；在講義頁時 `#prt` 隨時存在（用瀏覽器選單列印也對），離開講義頁 `route()` 會移除。
- 題目不夠時開「翻轉方向」會用 `SYMS` 補，每題最多 5 種方向，不會重複同一方向。

## 匯入 SGF 打譜（#sgf，v1.14.0）

- `sgfParse(text)` 回傳主線節點陣列（每個分支只走第一條；屬性名去掉小寫字母，相容舊格式）。`sgfSrc(text)` 轉成講解用的 src：`{n,init,recs,pb,pw,result,title,imp:true,notes,stop}`。
- 支援：SZ 5–19、AB/AW/AE（含 `aa:cc` 壓縮）、B/W 落子、空值或 `tt` 虛手、C 註解（`notes[k]` 對應講解第 k 格，在 `openReview` 併進文字）。
- 落子用 `move()` 檢查，不合規則（打劫、已有子、自殺）就停在前一手，`stop` 說明原因，講解第一格與最後一格會寫出來。
- 檔案編碼 `sgfDecode()`：先試 UTF-8，再試 CA 屬性、Big5、GB18030。
- 最近看過存在 `store.sgf`（最多 8 筆，原文超過 60000 字會截斷）。

## 實戰錯題（#mist，v1.15.0）

- `mistScan(before,mine,cap,nextRec)` 依序檢查三種錯手，只看黑棋（小朋友）的手：
  1. 漏吃 `cap`：有白棋只剩一口氣、吃得到卻沒吃（或吃得比較少）→ 題型 capture。
  2. 沒逃 `esc`：自己被叫吃、有救法、沒救，而且下一手真的被吃 → 題型 escape。
  3. 漏掉雙叫吃 `dbl`：只試白棋兩口氣群的氣點，用 `attempt({type:'double'})` 判斷。
- `mistOf(logEntry)`：每盤最多 3 題，同一個機會連續錯過只算一次；結果快取在 `MIST_C[e.t]`。只看 `e.o>=0`（對 AI）的對局。
- `mistPz(e,m)` 轉成一般題目物件（board/task/mark/ok/no），`_g='時間:手數'`；做對記在 `store.GM[_g]=1`，沒做對的排前面。
- 題目正解一律由 `solutions()`／`attempt()` 判斷，不寫死答案。
- 入口：對戰紀錄頁「實戰錯題・N 題要練」、對局結束的「練錯題」（`G.mk`）。

## 限時挑戰（#timed，v1.16.0）

- `renderTimed()` 選時間頁；`openTimed(sec)` 開始：`deck={kind:'timed',steps,si,T:{sec,end,ok,miss,skip,bag}}`，題目由 `tmNext()` 從 POOL 洗牌袋子抽、隨機轉向，答完一輪再洗。
- 計時器 `TM`（setInterval 1 秒）只改 `#tmr` 的文字，不重畫整頁；`route()` 一開頭 `stopTimed()`，所以離開頁面一定停表。頁面在背景時把 `end` 往後延（等於暫停）。
- 答對走一般 `win()` → `tmWin()`，0.7 秒後換題；答錯走 `missed()`（T.miss++，也照常進錯題本）；「跳過」T.skip++。限時模式沒有提示鈕。
- 時間到 `tmEnd()`：更新 `store.TT[秒數]` 最好成績與 `runs`，顯示結算畫面（新紀錄蓋章）。

## 題庫依級分（#practice，v1.17.0）

- `BANK` 四級（入門／初級／中級／高級）用 `PLV`（由 `TAGLV` 技巧難度算出）的範圍分題；`bankIdx(t)` 取該級的 POOL 題號。新增題目時只要 tag 在 `TAGLV` 裡就會自動分級。
- `#practice` 是選級別頁 `renderBank()`；`#practice-1`～`4` 開該級、`#practice-0` 全部照順序（ui.test.js 用這個逐題解）。
- 題組的 step 帶 `_pi`（POOL 題號），`store.P[_pi]` 記做對、錯題本鍵 `_pi:0`，所以舊存檔不用轉換。
- `bankRec()` 依 `store.pl`（程度挑戰等級）建議級別，該級全做對就往下一級。卡片上的「適合教室 N 級」是估計，頁面上有註明不是正式認證。

## 必殺技升級（#skill，v1.18.0）
- 印章 `stampHTML(st,n,still)`：viewBox -80 -70 560 320，放射線 `stampRays`（樣式依 `sig.v` 角色編號），代表色 `sigCol`（`sig.c` 或依外框 `FRC`），頭像 `stampAv`（`sig.a` 對 `ART`）。`still`＝必殺技頁的預覽（不浮在棋盤上）。
- 招式路線 `skillPath(t,i,c,sk)` → `{arrows}`（雙叫吃）或 `{path}`（征子，模擬追到底，挑會轉彎的那邊）；boardSVG 選項 `skp` 畫出來。stamp 物件多了 `p`。
- 題目也蓋章：tapDeck 成功時 `skillOf(b0,r.t,i,B)` → `cur.stamp`，`.bw` 內放 stampHTML。
- 音效 `sigPlay` 前奏＋本體＋收尾和弦；`sayMove(text)` 用 speechSynthesis 喊招式名，`store.mute` 或 `store.nv` 時不念。
- 小棋手招式 `meSig()` 讀 `store.me={n,c,f}`；`MECOL` 8 色、`MEFR` 13 外框、`meUnlocked()`＝3＋用過次數÷2。`store.sk` 技巧次數（只算對 AI 的棋和題目），`store.ssn` 見過的角色必殺技。
- 目前印章都是靜止的；要加動態特效得先問過（只給手機電腦，Boox 不動）。

## 網頁模板（#theme，v1.19.0）
- `<style id="theme">` 緊接在 kogi 後面。`[data-skin="A～E"]` 定義變數（--bg --card --ink --soft --pri --prid --tint --acc --sun，--kaki＝--acc、--rule＝--pri）；套色規則一律寫成 `html[data-skin] 選擇器`。經典＝html 沒有 data-skin（只用 kogi）；`[data-skin="K"]` 只給選擇頁的預覽卡用。
- 存在 localStorage `weiqi-theme`（裝置層級，不在 SAVE 裡），`<head>` 裡的小 script 先套上避免閃；`setTheme(k)` 換並改 meta theme-color；`THEMES` 是名稱和說明。
- 新元件要配色時用 var(--pri)/var(--tint)/var(--acc)，並在 `html[data-skin]` 下寫；經典模式要照樣能看。字不要放在主色以外的彩色底上，資訊不能只靠顏色。

## 練習本（#book，v1.20.0）
- 題目在 CORE 的 `// ===BOOK-START===` 到 `// ===BOOK-END===`：`WBQ=[[本(0-2),技巧,盤面'/'分隔,任務,說明],...]`。**題號＝WBQ 的位置，存檔 store.BK 用它記做對、錯題本用 'b題號:0'。上線後只能在後面加題，不要重排或刪題。**
- 出題：`node tools/gen_book.js` → tools/book_data.json（亂數種子固定、mulberry32；每類有目標數；只收唯一解且 skillOf 判斷相符的題）；`python3 tools/build_book.py` 依 ORDER 排序寫進 index.html。**重新跑會整批換題、題號全變**，要加題得改成只把新題接在 WBQ 後面。
- core.test.js 會檢查每題唯一解、8 種轉向解數不變、盤面合法。
- 畫面：`renderBooks`（三本卡片，WBK 有名稱、級位、範例題 ex）、`renderBookUnits(b)`（UNIT=10 題一單元）、`openDeck('book',{b,u})`；路由 #book、#book-N、#book-N-U；`bookPz(i)` 讀棋題（kill）自動加三角形標目標。`keyPz(k)` 讓錯題本認得 'b' 開頭的題。

## 文石實際可視尺寸（v1.20.2）
- Boox Go 10.3 在 Chrome 約 930×1240（DPR 2），扣掉系統列、網址列後直向約 930×1000～1100、橫向約 1240×800；顯示大小調大時可能到 702×860 或 936×600。驗收時這幾個尺寸也要量。
- 直向矮螢幕用 `@container (orientation:portrait) and (max-height:...)`（#v-home 是 size container）；選對手頁直向 ≥601 用頭像十欄（人物十一欄）。
- 橫向高度 ≤660 用 `zoom:.86` 整頁縮小（點棋盤用 getScreenCTM，縮放下位置正確，已驗證）。
- 量測：SCR15 只查上下溢出；左右被切到要另外查每個元素 right 是否超過 innerWidth（localStorage `__hxc` 的 HXC()）。

## 拍照算輸贏（#count，v1.21.0）
- 入口：對戰設定頁 bar 右邊「拍照算輸贏」。流程 pick（選路數 7/9/11/13/15/19＋拍照/選照片）→ corner（依序點左上、右上、右下、左下）→ result（改棋子／標死子／對照照片＋分數）。
- CORE（不碰 DOM）：`phHomog` 透視轉換、`phFeatures`（亮度 L、彩度 S、格線被遮的程度 D）、`phClassify`（D 分有子/空，L 分黑白）、`phLineScore`＋`phRefine`（四角在 ±0.4 格內網格搜尋再微調）、`phRecognize`（原始角與微調角取品質高的）、`phEnclosed`（≤5 子被對方完全圍住當死子）、`phGuessDead`（黑先白先形勢判斷都說死＋被圍小塊）、`phScore`（數子法）。
- 畫面：`PH` 狀態、`phLoad`（長邊縮到 1400px）、`phRun`、`phTap`（前四下是角，之後點哪裡就換最近的角重算）、`phDraw`（canvas #phc）、`renderCount`。貼目預設 `PH_KOMI`，路數清單 `PH_NS`。
- 測試：`tests/photo.test.js`（各路數合成照片認子正確率）、`tests/photo_end.test.js`（6 種路數×4 盤終局：認子、猜死子、輸贏都要對；`SAVE=目錄` 可輸出測試照片）。都在 npm test 裡。
- 只用合成照片驗證過；拿到真照片辨識不好時，先調 `phClassify` 門檻或 `phFeatures` 取樣帶寬，改完一定要兩支照片測試都過。

## 手機矮螢幕（v1.21.1）
- iPhone 在 LINE 內建瀏覽器實際可視約 375×636（扣掉上方標題列、下方工具列），小手機可到 375×560。驗收一定要跑 375×560、375×636、390×700、430×760、375×812。
- 規則在 `@media (max-aspect-ratio:5/4) and (max-width:600px) and (max-height:780px)` 那幾段：底部選單 44＋32px；`#v-home`、`#v-app:not(:has(.bw))` 依高度 zoom .9/.84/.8/.72；有棋盤的頁面 bar/say/ctl 緊縮、空的 fb 隱藏、`.bw` 最小 170px。
- 必殺技圖樣 `stampHTML` 包一層：非 still 的圖樣第一次畫出記 `t0`，0.75 秒後移除，之後重畫也不再出現。玩家有取名時 who「你」改顯示 `SAVE.cur`。

## 上課延伸（v1.22.0 起，大綱在 設計樣稿/課程延伸大綱.md）
- `LESSONS` 只能往後加，不能插隊：完成紀錄 `store.L` 用索引存。復習課加 `rv:1`，標籤由 `lessonLabel(i)` 算（第N課／復習N），列表卡片 `li.rv` 顯示「復」。
- 步驟可放 `{drill:'吃子',k:4}` 或 `{drill:['吃子','逃跑'],k:[3,3]}`：`lessonSteps()` 開課時從練習本 `WBQ` 隨機抽同技巧題。core.test 會檢查 drill 的技巧名在 WBQ 存在。
- 做錯講解：`explainWrong(st,s,i)`（依題型算出白話原因＋`XP_TIP[技巧]`；kill 題找白棋逃跑點 `rf`，棋盤用 `esc` 畫虛線「逃」）。開關 `store.xp`（預設開）、朗讀 `store.rd`（預設關，`speakTxt`）。

## 第二階段（v1.23.0）
- 練習本只能「往後加題」：`tools/gen_book2.js`（切斷、打劫、枷吃）、`tools/gen_false.js`（假眼，結構式出題）→ `python3 tools/append_book.py book_data2.json|book_data3.json` 接到 WBQ 最後；同盤面會略過。不要再跑 build_book.py 重排（會打亂舊題號＝存檔編號）。
- 新題型 `cut`（切斷）：attempt 判斷下完兩顆白子不能被連回、自己不被吃。
- 課程分頁：`LSTAGE`（規則／吃子技巧／死活對殺／下一盤棋，a＝起始課索引），課程頁標題一律用 `lessonLabel()`。
- 鼓勵卡：`cheer(ok)` 在 win() 與答錯處觸發，`cheerHTML()` 畫金章卡（CHSTYLE='b'），0.75 秒消失；`cheerSnd` 號角＋掌聲＋人聲，跟著 store.mute。上課（lesson）不跳。

## 第三階段（v1.24.0）
- 死活讀棋 `lifeKill(s,a,c,tm,d,memo,reg)`（CORE）：a 那塊被 c 包住、在封閉眼位（`lifeReg`，空點 ≤10）裡完整搜尋，防守方可停一手。memo 的 key 要含劫 `s.ko`（漏掉會讓翻轉後答案數不同）。
- 題型 `vital`（點眼，黑先殺）、`live`（做活，黑先活），attempt 用下子前的 `lifeReg` 當區域。
- 出題：`tools/gen_book3.js`（接不歸、點眼、做活）→ book_data4.json → append_book.py。core.test 會檢查翻轉 8 種方向答案數一致。

## 第四階段＋首頁排版（v1.25.0）
- 第二十二～二十五課接在復習四之後（LSTAGE「下一盤棋」a:25）。第二十五課是 5 步跟下（mark 三角形＋point）＋1 題選擇；改棋譜要讓每步的說明和下法一致。
- 首頁 `.cta` 在直向是填滿剩下空間的格子（手機 2 欄、平板 3 欄、矮螢幕 4 欄）；按鈕的 `data-sub` 用 ::after 顯示副標。
- `fitCta()`（renderHome 後與 resize 時跑）實測：有擠字或被「給爸媽的說明」蓋住 → 加 `.tight`（收副標）→ 還不夠 hero 加 `.tight`（收介紹文字）→ 再不夠加 `.tight2`（開始上課縮成一格）。按鈕文字請保持短（手機兩欄約 8 個字內）。

## 技巧題庫 120 題（v1.26.0）
- 加題流程：`SEED=新數字 OUT=pool_a.json node tools/gen_book.js`、`SEED=… OUT=pool_b.json node tools/gen_book2.js`、`OUT=pool_c.json node tools/gen_book3.js 種子 60000` → `node tools/append_pool.js pool_a.json pool_b.json pool_c.json`（配額改 QUOTA）→ 刪掉 pool_*.json。
- append_pool.js 只往 POOL 最後面加（store.P／錯題本用 POOL 題號），會排除和 POOL、WBQ 重複（含翻轉）的題。
- 注意：闖關 `lvPuzzle` 與每日三題用 `POOL.length` 取餘數，加題後各關對到的題會換，這是預期的。

## 比賽棋鐘（v1.27.0）
- 路由 `#clock`，`renderClock()`／`ckAct()`；狀態 `CK`（設定存 store.CK，下完一盤 store.CKn+1，之後賽前準備清單要用）。
- 時間用 performance.now 實算，100ms tick 只更新數字（ckPaint），換邊才整頁重畫。route() 離開 #clock 會 ckPause()。
- 跑的時候 html 加 `.ckRun` 藏分頁列，並用 Wake Lock 讓螢幕不暗。
- 比賽功能後續（樣稿在 設計樣稿/比賽功能/）：模擬比賽、我的比賽＋倒數清單、比賽紀錄、建議組別、找比賽（使用者要求直接帶入資料，不要只開別的網站 → 需 Worker／排程抓公開公告，不抄棋時整理的資料）。

## 找比賽（v1.28.0）
- 資料：`tools/fetch_competitions.mjs` 讀中華民國圍棋協會 RaceList／RaceDetail（簡章連結）與 PlayGo（tpego.hyplaygo.com，SearchResult CertfiType 1/2/3/4/5/99＋ResultDetail）→ 同日期、名稱相近就合併 → `competitions.json`（網站根目錄）。只讀公開頁、每頁隔 0.6 秒。不抄「棋時」整理的資料。
- 排程：`.github/workflows/competitions.yml` 每天 UTC 22:00（台灣 06:00）跑，有變才 commit；可在 GitHub Actions 手動「Run workflow」。來源網站改版時，看 Actions 紀錄的錯誤，再改解析規則。
- App：`renderCmp`（列表）、`renderCmpD`（詳情）、`cmpAct`；sw.js 不快取 competitions.json，App 存一份在 localStorage `weiqi-cmp` 供離線看。
- 分頁 `cmpFit`：先把全部卡片排進去量 offsetHeight（不要用 getBoundingClientRect，頁面有縮放時會量錯），再照列表高度切頁。
- 我的比賽存在 store.MC；首頁 goCmp 會變成「比賽倒數・N 天」。之後做「我的比賽＋賽前準備清單」可接著用。

## 我的比賽（v1.29.0）
- `renderMyCmp`／`mcItems`／`mcAct`，路由 `#mycmp`；store.MC 每場多存 at（加入時間）、ck0（加入時 store.CKn）、ok（手動勾）。
- 自動項目：store.log 中 t>=at 且 o>=0 的對局數；store.CKn-ck0；store.DD（今日三題完成日期，dailyDone 會記，最多 120 筆）中 >= 加入日的天數。
- 比賽功能剩：模擬比賽、比賽紀錄（比完後記名次／感想）。

## v1.30.0 健檢修正（2026-12-21）
- 打劫：`put()` 虛手時把 `G.s` 換成 ko=-1 的複本（after 也存這份，悔棋一致）；SGF 匯入的虛手同樣清 ko。`move()` 本身沒改。
- 終局：`finish()` 不再直接用估算定輸贏。估算（nnScore 或 estimate）只拿來提議死子：一塊棋過半的點被估成對方的，就整塊標死子 → `G.cnt={dead,est}`。
  畫面顯示打叉（boardSVG 的 `dead`），點棋子 `cntTap` 整塊切換，`cntOk` 用 `phScore` 數子（貼目 0，雙方都沒圍住的空點用估算歸屬補）後才 `gOver`；`cntBack` 回到對局（passes=0，輪到最後一手的對方）。
  `tapGame` 在 G.cnt 時改成切換死子。
- 第 7 課第 3 步 pts 改成 (2,4)(3,4)(4,4) 都算對（lifeKill 驗過都活）；第 11 課第 5 步盤面改成左下角有真眼、上面是假眼（lifeKill 驗過殺得死）。
- 技巧題庫（>24 題）題號一次列 20 個，`.dg` 按鈕換組。
- 矮手機（max-width 600、max-height 780 直向）整頁 zoom 排除 .cmp/.cmpd/.myc/.cks/.ck，改用樣式最後的緊湊規則；對手格子級位字 11.5／13px。

## v1.31.0 輕微建議（2026-12-21）
- manifest orientation any、theme/background #f4efe2；sw.js V 換 weiqi-v2（讓已安裝 App 拿新 manifest），`?ver=` 請求不進快取。
- 新版提示：`updCheck()` 在回到畫面（最多 10 分鐘一次）、每 30 分鐘、開啟 15 秒後抓 `./?ver=時間` 比 APP_VER（`verNum`），較新顯示 `#upd`；「更新」=save+reload，「等一下」該版不再提示。artifact 裡不跑。
- `mergeSave` 其餘欄位交給 `mergeRest`：設定類（MG_KEEP）保留本機；qt 取較新週；其他 `mgVal` 數字取大、布林 or、陣列去重（有 id/t 照它）且不超過較長那份、物件逐項合併。
- route：`#level-N` 超過 store.lv+1（且非全開）就換成目前能玩的關。
- `save()`：寫不進去先把每位玩家 sgf 縮到 2 份、log 40 筆再試，再失敗 alert 一次（SAVE_WARN）。
- 第 28 課第 3 步改問「會多圍到地嗎」，並說明數子法下補單官多 1 點。

## v1.32.0 模擬比賽 #mock（2026-12-21）
- 程式在 `function ckTick` 前面（MK_POOL、mkPair、mkSim、mkResult、mtInit/mtTick、renderMatch、renderMock、mkAct）。
- 進度 `store.MK={gi,n,R,m,pool,ms,rs,st:'pre'|'post'|'done',at,saved}`；`rs[k]` 是那一輪的 [黑,白,勝者]（勝者 -1 未下、-2 和）；選手 0＝你、1～7＝pool 角色。完賽成績存 `store.MR`（最多 50 筆，給之後的「比賽紀錄」用）。
- 分組：`cmpGrp()` 的 BANK 組別 → MK_POOL 取 OPP_ORDER 的 7 個角色；角色強度 `mkStr`（30 級=1…1 級=30、段=30+段）；其他桌勝負 logistic((a-b)/2.5)。
- 配對：勝場排序後回溯找不重複的配對，你一定執黑。排名：勝場→對手分（對手勝場加總）。
- 對局：`launch(cfg)` 的 cfg 帶 `mt:{ms,r,R}`，畫在 #mock 頁（不換網址）；`startGame` 有 mt 就 `mtInit`；`renderGame` 有 G.mt 就改用 `renderMatch`（沒有悔棋、形勢、教學、提示）；`gOver` 開頭呼叫 `mkResult`；計時 250ms 一次，數子確認時停錶，時間到 GT++ 中止電腦再判輸。
- 獎狀列印：複製 #mkcert 到 #prt（class mkprt），print 樣式在最後。

## v1.33.0 比賽紀錄（2026-12-21）
- `#cmprec` 列表／`#cmprec-new`（手動記一場）／`#cmprec-new-<我的比賽id>`（帶入比賽）／`#cmprec-<id>` 詳細（正式 r…、模擬 m+時間）。
- 資料：正式 `store.CR=[{id,cid,name,d,place,grp,w,l,rk(1優勝/2/3/…/0參賽),mood,note,prep,t}]`；模擬沿用 `store.MR`（mkResult 另存每輪 rr）。程式在 ckTick 前的 cr* 區塊，data-act 前綴 `cr-`。
- 列表分頁靠實測：CRN={k:尺寸+筆數,n:每頁}，逐張試排；進頁面後再量一次（字型載入）。
- 我的比賽：比賽日過了 60 天內、還沒記成績的，最上面一行提醒（crPend）。矮手機直向清單排緊。
- 備份檔：bfOut 整份 SAVE.profiles 存 JSON（navigator.share 可選雲端硬碟，否則下載）；bfIn 讀回用 mergeSave 合併，不會刪這台的。注意合併後刪掉的紀錄會從備份回來。
- 同 hash 存檔要用 crGo（hash 一樣時直接 route）。

## v1.34.0 線上對弈（2026-12-21）
- 伺服器：`tools/online-server`（Cloudflare 免費帳號 yuan780903，Worker `weiqi-room` + SQLite Durable Object `Room`），網址 `wss://weiqi-room.yuan780903.workers.dev/ws/<4位數>`。改完在該資料夾 `npx -y wrangler@4 deploy`。
  伺服器不懂圍棋：只記座位（0 開房、1 加入，用 store.olPid 認人）、依序存事件並加 s/ts/q、轉播；hello 給整份 log 讓斷線的人重建。房間 24 小時沒動靜自動刪。err：taken（換號）/nohost/full/long。
- 網頁：程式在 ckTick 前「線上對弈」區塊，全域 `OLN`（注意 `OL` 已被 SVG 外框常數用掉）、`#online`、`#online-join`，data-act `ol-`，棋盤點擊 VIEW==='online' → olTap。
- 棋局 = olRebuild 從 log 依序 olApply，兩邊算法一樣；有隨機的（猜先、死子提議 estimate）由送出的一方算好放進事件（st.b、mv.dead/est）。
- 棋鐘用伺服器時間 ts 推算（OLN.off 校時），時間到由任一邊送 to（3 秒內可重送）。數子時棋鐘停。
- 只在 VIEW==='online' 時動 G；在別頁收到事件只存 log，回到線上頁再重建。
- 測試兩台：同一瀏覽器要用 localhost 和 127.0.0.1 兩個網址（localStorage 分開，olPid 才不同）。
- Claude 分享頁可能擋外部連線，連不上會提示改用網站版。

## v1.35.0 影片教學 14 支（2026-12-21）
- VIDEOS 只能往後加（#video-N 用位置）。新影片要放進 `VSTAGE` 的某一組（用編號列），清單圓圈用 counter-set 顯示真正編號。
- 看過：`store.Vw[k]=1`（openVideo 時記）。
- 驗證：新影片先寫成帶檢查的版本（{cap}/{libs}/{no:[色,x,y,'ko'|'suicide']}），用引擎跑過才放進來；正式測試 core.test.js 會再檢查每一手合法。
- 經典模板（style#kogi）格子表要 `.rows,.rows.two{gap:0}`，不然手機的 gap:8px 會讓格線斷掉。
- 還沒做影片的課：真眼假眼、大眼小眼、雙活、收官、守角掛角拆邊、誰贏了（數地）、接不歸、枷吃。

## v1.36.0 榮譽榜（2026-12-21）
- `HONOR` 陣列（k,g 組,c 印字,n 名,u 單位,a 三階門檻,v 算目前值,how）。新增徽章直接往後加，記得每組最多 4 個（版面 1 欄組名＋4 欄）。
- 拿到的階數 `store.HN[k]=[階,時間]` 只升不降；`store.HNnew` 未看新徽章數（進榮譽榜歸零）。
- 對局次數另記 `store.HC`（gm 下完、aw 贏電腦、bg 13/19 路贏電腦、ol 線上），取它和 store.log 重算的較大值，舊存檔也算得到。
- `hnCheck()` 在 save() 一開始跑（try 包住）；gOver／olOver 把回傳句子接在結束訊息後。路由 `#honor`，委派 `hn-`。

## v1.36.1 總檢查修正（2026-12-21）
- 新 class 名稱前先 grep 有沒有被用過（`.hon` 是講義頁的按鈕列，榮譽榜改 `.hnr`）。
- 橫向對戰設定 `.sgL .pick.opp` 要用 `minmax(0,1fr)`，不然角色卡內容把格子撐寬、蓋到右欄。
- 檢查整站一頁一畫面：在瀏覽器跑全路由，找 doc 高度＞視窗、或 overflow 容器 scrollHeight＞clientHeight（375×636、936×600、1280×800）。

## v1.37.0 影片 22 支（2026-12-21）
- 每堂主題課都有對應影片。VSTAGE 四組（吃子／吃子技巧／死活／圍地），每組最多 6 支（手機一頁 2×3）。再加影片要開新組或調整分組。
- 驗證腳本做法：每手可帶檢查 {cap 吃幾顆, libs [x,y,氣], no [色,x,y,'ko'|'suicide'], kill [x,y] 下完後必殺, region [[x,y,空點數]] 數地}；雙活另外確認黑先緊氣也會被吃。
- 彎三點眼用 solutions(kill) 證不出來（搜尋會卡在打劫變化），主線已逐手驗證；不要把它放進「唯一解」檢查。

## v1.37.1 對戰紀錄分頁（2026-12-21）
- renderRecords 先設 VIEW='records'。`RCN={k,n}` 一頁幾盤：先全部放進 .recs（含分頁列）量 li 底邊有幾個在框內，再分頁；key＝視窗大小＋盤數＋錯題列/新徽章列有無。`RCP` 目前頁；委派 `rcpg`。
- 路由進來時 120ms 後和 fonts.ready 後各重量一次；resize 也重畫。.recs 改 overflow:hidden。

## v1.37.2 常用按鈕放大（2026-12-21）
- 縮放頁（直向 zoom .9/.84/.8/.72、橫向 .86）裡 .btn 與 select 的 min-height 補成 44÷縮放（49/53/55/62，橫向 52），畫面上才有 44px。改縮放倍率要一起改這些數字。
- 直向縮放時首頁 .cta 三欄；橫向 .86 的首頁按鈕高度規則放在最後一個 style 結尾（前面有 42px 的規則會蓋掉）。
- 極矮直向（max-height:600）：首頁 .btn.sm（安裝鈕）藏起、改在說明裡出現 .hoapp；對戰角色卡藏 p；線上下棋藏 .mkno；棋鐘 .ckp 四欄。
- 驗收：375×560／636／740、936×600、1280×800 全路由跑「doc 高度＋overflow 容器」檢查。

## v1.38.0 榮譽榜接週任務（2026-12-21）
- hnNext()：只挑 HN_GO 有連結的徽章（不含週任務本身、線上、正式比賽），算「還差多少÷這一階的距離」最小的一個。新增徽章要能自己做的話，記得加進 HN_GO。
- 週任務頁 .qhn 一列：徽章章、說明、去做、榮譽榜（有新徽章時 .due）。
- qtEv 拿到週任務徽章時接 hnCheck() 的訊息。首頁 goQuest 在 store.HNnew>0 時加 .due 並改 data-sub。

## v1.39.0 視覺整理（2026-12-21）
- 首頁選單按鈕文字一律用 ctaT(el,主名,次要)：產生 .c1 包住「主名・次要」；手機三欄（直向寬≤600、高≤780）時藏「・」、用 br.cb 換行置中。別再直接設 textContent。
- 橫向（≥900 寬）首頁 .cta 改三欄 grid、撐滿左欄（grid-template-rows 第 4 列 1fr）；高≤900 時藏 .cast。
- 沒有錯題本時「對戰紀錄」佔兩格補滿最後一排（手機兩欄時相反）。
- 首頁 .btn.sm（安裝）全部藏起，改由說明裡的 .hoapp 提供。
- 闖關頁解鎖改 .unl/.unlk 小字連結（id 仍是 unlock）。

## v1.40.0 其他頁視覺整理（2026-12-21）
- 手機 .bar:has(.rbt)：右側按鈕列佔整行（grid-column:1/-1），.rbt 三欄。
- 手機 .flt 不換行、.chip 平分。.bkn 兩欄。.bk row-gap:0、overflow:hidden。
- 榮譽榜 .hngrid 撐滿（grid-auto-rows minmax(0,1fr)）；寬≥900 且高≥700 時 .hs 76px。
- 橫向 .rows.two 依張數排欄（:has(>li:nth-child(n):last-child)）：5/6/9→3 欄、10→5 欄、4→2 欄。上課或影片分組張數改了要檢查。

## v1.40.1 安裝頁、拍照頁按鈕補高（2026-12-21）
- 四個直向縮放 media 各加一條：#app[data-view="install"] .itabs .btn、#app .icard .ibig、#app .phgo .btn 補到 49/53/55/62px。.phgo .btn 舊規則有 !important，所以這裡也用 !important。

## v1.40.2 棋盤大小統一（2026-12-21）
- 全站可選棋盤只有 9／13／19 路：對戰、線上下棋、拍照算輸贏（PH_NS=[9,13,19]）。教學用的 5、7 路小棋盤（技巧題、練習本、上課、影片）照舊，使用者決定保留。
- photo_end.test 仍測 7／11／15 路辨識（辨識程式本身支援），不影響畫面。

## v1.41.0 底部選單 9 個分頁（2026-12-21）
- #tabs：首頁、上課、技巧、練習本(#book)、影片、闖關、對戰、比賽(#cmp)、榮譽榜(#honor)＋音樂／音效／全螢幕。
- route 的 tab 值：book* → 'book'；cmp／mycmp／mock／cmprec*／cmp-*／clock → 'cmp'；honor → 'honor'。
- 手機（≤600 寬）選單 6 欄兩排，每格 44px；最矮（高 ≤600）兩排都 38px，總高同舊版。
- 榮譽榜頁標題改「榮譽榜／我的徽章」，不再有「← 紀錄」返回鍵（已是分頁）。
- 模擬比賽規則框 .mkrule 在最矮手機隱藏。
- 待做：全站注音開關（使用者要求，先做樣稿確認再套）。

## v1.42.0 選單兩排＋設定彈出（2026-12-21）
- #tabs：9 個 <a> ＋ <div class="more" id="more">（#moreBtn「設定」＋ #morePop 內放 #bgm #snd #fs，id 不變，原事件照用）。
- 直向一律 5 欄兩排；橫向（≥900 寬、5:4 以上）仍是左側一直排，#morePop 往右跳出。
- 跳出：.more:hover 或 .more.open（moreSet() 切換；點別處、換頁收起）。CSS 在 </style> 前最後一段「v1.42 底部選單」，用 #tabs 提高權重蓋過舊 .tabs 規則。
- 日後新增設定（例如注音開關）放進 #morePop。

## v1.43.1 注音已取消（2026-12-21）
- v1.43.0 曾做全站注音開關，使用者決定整個拿掉；程式已還原到 v1.42.0，tools/build_zhuyin.py 已刪。要再做請先問使用者（開注音時也必須一屏放得下、不能捲）。

## v1.44.0 找比賽一鍵更新（2026-12-21）
- 找比賽頁尾 .cupd：來源文字＋按鈕 data-act="cmp-up" → cmpLoad(1)：competitions.json?t=時間戳＋no-store（sw.js 本來就不快取這個檔）。
- CMP.msg（已更新／已是最新／連不上網路）只顯示一分鐘（CMP.mt）；更新後 CMP.fk='' 讓分頁重新量。
- 按鈕只能重抓網站上的 competitions.json，抓不到主辦單位的新公告；新公告靠 GitHub 排程每天 06:00 整理。
- 手機（≤600 寬）.srcx 來源說明隱藏，只留更新時間。375×560 一頁只放得下 1 場是舊有情形。

## v1.45.0 每月節日安裝圖示（2026-12-21）
- 12 款在 icons/icon-mNN.svg 與 -512／-192／-180.png，由 tools/gen_icons.py 產生（要 Chrome＋sips；改圖改這支再重跑）。樣稿：設計樣稿/安裝圖示_12個月.png。參考巴菲遠每月節日 logo 的配置。
- tools/set_icon.mjs：依台北日期挑月份（春節前後 4 天→2、元宵±3→3、端午前 7 天→6、中秋前 7 天→9；LUNAR 表到 2032，之後要補），複製成 icon-512／192／180.png，並把 sw.js 的 V 改成 'weiqi-v2-mNN'（換圖示才清快取，已安裝的 App 會拿到新圖示）。
- 每次改版的流程要加：node tools/set_icon.mjs（在 npm test 前後皆可），並 git add icon-*.png sw.js。
- GitHub 每日 06:00「更新比賽資料」排程也會跑 set_icon.mjs，有變才提交。
- 限制：安卓 APK 的桌面圖示是打包在 APK 裡的，不會跟著換；iPhone 加到主畫面後圖示不會更新（新加的才是新款）；安卓 Chrome 安裝的網頁 App 會在一兩天內自動換。

## v1.45.1 找比賽補讀 PlayGo 首頁（2026-12-21）
- PlayGo 依發證單位的分類列表（SearchResult?CertfiType=）不會列出全部賽事，中國圍棋會、台灣圍棋協會的比賽常漏；fetch_competitions.mjs 現在也讀 PlayGo 首頁 /TPEGo/ 的 ResultDetail 連結，日期、名稱從詳情頁補。
- 名稱含「班…循環賽」或「校內」的是學校圍棋班內部比賽，不列入。報名截止日先讀「網路報名截止日」，沒有再讀「報名截止日」。
- 評估過但沒加的來源（2026-12-21）：台灣圍棋協會（沒有自己的公告網站，比賽都在 PlayGo）；海峰棋院（業餘賽頁面由網頁程式載入，抓不到；多為長青、大專、職業賽）；臺南市體育局（最近 200 則只有 1 則圍棋，且是中華棋協的比賽）；學校轉貼的教育局公文（分散各校，沒有固定來源）。

## v1.45.2 全站檢查（2026-12-21）
- 四種尺寸（375×560、375×740、936×1248、1280×800）逐頁檢查：沒有錯誤、沒有空白頁、不用捲動。新增檢查項目「區塊裡的內容超出區塊」（scrollHeight > clientHeight），這次抓到兩頁在 375×560 出問題：比賽紀錄表單（存起來按不到）、必殺技（外框壓到標題）。修正在 CSS「v1.45.2 最矮的手機」區塊。
- 心得欄在最矮手機把標題收起來（螢幕報讀仍讀得到），提示字改成「學到什麼？例如：…」。
- 舊的 tools/build_zhuyin.py 刪除這次才一併提交；.wrangler 暫存資料夾加進 .gitignore。

## v1.46.0 開場動畫（2026-12-21）
- splash()（在 route() 啟動後面）：#splash 蓋全畫面 2 秒，data-f=0～6 用 setTimeout 逐格換，CSS 只依 data-f 顯示／隱藏，沒有 transition／animation（全域關閉的規則不受影響，電子紙也清楚）。點一下或按任何鍵跳過。
- 只在 sessionStorage 沒有 weiqi-splash 時播（同一分頁只播一次）；#online-join 邀請連結、jsdom 測試不播。
- 圖層：icons/splash-under.svg（當月底色＋四角裝飾）、splash-over.svg（當月帽子＋道具），由 tools/gen_icons.py 產生 splash-mNN-*、tools/set_icon.mjs 依日期複製；棋盤、棋子（含表情）由網頁 SVG 自己畫。兩個圖層加進 sw.js CORE，V 升成 weiqi-v3-mNN（set_icon.mjs 保留 v 數字、只換月份）。
- 經典用詞：上方 .tw 每一拍換（對弈／黑先／白應／手談），兩側直書 .vw「落子」「無悔」。樣稿：設計樣稿/開場動畫/。

## v1.47.0 Boox 平板一屏＋台灣人聲＋角色自介
- 檢查方法改：`.page` 本身會捲動，要量 `.page.scrollHeight-clientHeight`，不能只看整頁捲動。Boox Go 10.3 約 630×793 CSS px。
- pageFit()：內容超出一點就把 `.page` 設 zoom（最低 0.9）；MutationObserver＋resize＋hashchange 觸發。
- noteFit()：給爸媽的說明打開時 `.noteon` 只留說明，依螢幕自動分頁（上一頁／下一頁）。
- 選單收起：html.navoff，存 localStorage `weiqi-navoff`；#navHide 在設定裡、#navOn 浮在右下。
- 語音一律經 twV(u)：挑 zh-TW／台灣語音（美佳、Google 國語（臺灣）、Microsoft Hsiao*）。
- oppSay(i)：選角色時說「叫聲！我是X，我的必殺技是「Y」！」，OPP_CALL 叫聲、OPP_VOX 語速音高；音效關掉不說。

## v1.48.0 角色聲音（程式合成）
- 使用者原本想下載公有領域錄音，維基共享資源動物音檔幾乎都是 CC BY／BY-SA，後來改定全部程式合成，不放任何外部音檔。
- CHAR_SND[o.a](t) 回傳秒數：積木 vo()（振盪器＋滑音／顫音／AM／濾波）、nz()（噪音＋濾波）、bell()（鐘的非諧泛音）。
- oppSay(i)：先 CHAR_SND，等聲音長度後 speechSynthesis 說「我是X，我的必殺技是「Y」！」；OPP_VOX 調語速音高。
- 驗證法：把 AC 換成 OfflineAudioContext 逐一 render，看峰值 <1、RMS 不要太小。

## v1.49.0 角色聲音多樣化＋開場念字
- OPP_ROLE 角色類型（fc/mc/fa/ma/fo/mo/rb）→ roleVoice() 依 VN 名稱挑台灣語音（Mac 有 美佳/Flo/Sandy/Shelley/Eddy/Reed/Rocko/Grandma/Grandpa；安卓通常一兩種，靠 ROLE_VOX 音高語速區分）。
- SAYS 四句台詞依 OPPN 輪流；SJ 讓 CHAR_SND 每次音高 0.9～1.1 隨機。
- 開場 splash 3 秒，T=[0,500,750,1250,1450,1900,2450]，SAY 對應每格念字；瀏覽器沒點過畫面可能擋聲音（屬正常）。

## v1.50.0 AI 三項
- AI 看盤：store.aiv；aivGame()/aivPL() 用 nnEval 算黑棋勝率＋前三推薦（boardSVG 新選項 sug，數字 1–3）；吃子棋與段位賽不顯示；引擎沒載入時 aivLoad() 載完用 GT 檢查才重畫。按鈕放在分數列（對局）與播放列（講解），不要放進下方按鈕列，否則換行棋盤變小。
- 陪下語音：put() 後呼叫 aiTalk()；store.tk===false 關（設定選單 #tkBtn）；正在說話或必殺技時不說，兩句隔 2.5 秒。
- 學習報告 #report：rpData() 用 POOL tag＋store.P／store.W（鍵 '題號:轉向'）＋store.log；rpAnalyze() 用 srcOfLog 重播最近三盤 13 路以下圍地棋，每手黑棋算勝率掉幅 >0.15 為大失誤，結果存 store.RPA。

## v1.50.1 Boox 檢查
- 側邊選單門檻由 min-width:900px 改為 760px（Boox 橫向 793×630 才會用側邊選單）；760–899 寬另有一段樣式把 #v-home/#v-app zoom 設回 1。
- pageFit() 先估算再每次減 0.02 縮到放得下，下限 0.88。
- 對手名稱四個字時插入 <br class="n4">，只在 Boox 直向顯示。
- 檢查方式：在 630×793、793×630、375×560、375×740、812×375、1024×768、1280×800 掃 43 個頁面的超出、小字、切字；六個模板都掃過。

## v1.50.2
- 比賽紀錄表單 #crNote 的 placeholder 改短（一行放得下）。注意：小螢幕上 label[for=crNote] 是刻意隱藏的（只給讀屏軟體），掃描會誤報成「切字」，不用理它。

## v1.51.0（2026-12-21）AI 死活題／一句話覆盤／逐手讓子
- mistScan 後接 mistDeep（MIST_BUDGET 1500ms，MIST_T0 在 mistOf 設）：kill（兩氣白塊逃掉→征子門吃，d:16）、live（黑塊被殺→做活）、vital（白塊活了→點眼），答案一律 attempt 驗證；測試時要自己設 MIST_T0=performance.now()。
- 覆盤：gOver 後 rcStart()；圍地≤13路且 NN 就緒用 rcNN（逐手勝率差>.12 為失誤），否則 rcRule；rcHTML 放在 .say.rc，rcSpeak 用角色聲音。沒內容時 rcRule 給預設一句。CSS：max-height:700px 只顯示第一句。
- 逐手讓子：aiTurn 的 NN 分支，G.free&&!G.goal&&F.hcAuto 且 ≥10 手，白勝率>.85 七成機率改用高溫取樣、<.25 六成機率選最佳；G.dz 記次數。
- Boox 橫向（760–899）：無 .dots 的棋盤頁右欄 230–260px、標題 18px、.fb 高度自動；有題號頁維持原寬。
- 技巧印章預覽內小字全尺寸隱藏。

## v1.52.0（2026-12-21）練習本第四冊「專項」
- 產生器 tools/gen_special.js（從 index.html 取 CORE 用 vm 執行）→ tools/book_data5.json；眼形題守方一圈＋攻方一圈，solutions 唯一解、無無氣子、點眼題要「白先能活」、做活題要「白先能殺」。棋形題（point）答案由幾何定義。
- WBQ 第 671 題以後是 q[0]=3（第四冊）；WBK 加第 4 本；路由 book-[1-4]。bookUnits：b>=4 依題型分單元（太少的併前一種，每單元最多 12 題）。
- tests/core.test.js：專項冊 point 題允許多解（轉向後解數不變），其餘仍唯一解。書架說明改成「每題都用程式驗證過答案」。
- 吃子棋玩法加 9、15 顆。使用者要求術語用台灣說法（彎三、刀五、花五、花六、跳＝關、立）。

## v1.53.0（2026-12-21）AI 功能提升八項
- 路由：#ai（AI 練功房 renderAIRoom）、#plan（今日推薦 renderDP／dpItems／dpMark，完成狀態存 store.DP={d:日期,v:{}}）、#aipick（找 AI 的一手 openAIP／aipScan，快取 store.APC[對局時間]）、#test（棋力測驗 deck kind 'test'，testSet／testFin，結果 store.TST）、#opening（布局練習 openOP／opTap／opNext，store.OPH）、#yose（官子練習 openYZ／yzMake，store.YZS）。
- 共用 nnPick(s,c,h,i)：和 KataGo 前五名比，用地盤估計（own 加總）算「少幾目」d。不用勝率：9 路無貼目時勝率很快到 0／100%，好壞分不出。找 AI 的一手 d≤1 算對；布局 d≤1 好、≤3 普通。
- 勝率圖：講解畫面「勝率圖」按鈕（store.wcv），wcCalc 分批算每一手黑棋勝率，黑棋一手掉 15% 以上標▼可惜，點圖 data-act=wc 跳手。
- 分段提示：hintDeck 第一次只說區域（hintArea），第二次圈答案＋2 個附近候選，第三次圈答案；多解題（>2 解）直接給。
- 角色棋風：OPP 的 sty（ter／mid／33）→ G.ai.sty → nnStyle 調整前 30% 盤面的選點機率（只用在取樣／T=0 路徑，搜尋型角色不受影響）；角色卡顯示 STY_T。
- 文石橫向看棋畫面（data-view=pl）按鈕縮小，避免加了勝率圖按鈕後超出。

## v1.54.0（2026-12-21）版權及安全宣告
- #about（renderAbout，ABOUT 六分頁、ABK 目前分頁）。入口在首頁「給爸媽的說明」。
- ABOUT_MIT 是 KataGo LICENSE 的版權聲明與授權文字：kata.js 內含 KataGo 權重，MIT 要求散布時附上，**不可刪**。
- 宣告內容要和實際行為一致：新增任何對外連線（fetch、WebSocket、外部字型／腳本）、蒐集新資料或外部連結時，要同步改「隱私」「連網」「安全與免責」分頁，並更新頁尾日期。

## v1.55.0（2026-12-26）只播真人語音
- **使用者要求：不要 AI／合成聲音。全站不得再用 speechSynthesis 或任何 TTS**（tests/voice.test.js 會擋）。沒有錄音的句子一律不出聲，不可拿合成語音代替或冒充真人。
- 播放統一走 hv(句子或陣列,{d:延遲})；hvK 去標點當鍵值；來源＝這台裝置錄的（IndexedDB weiqi-voice）優先，再來是隨網站發布的 voice/*.m4a（index.html 的 VOX_FILES）。hvBuf 會裁空白、拉齊音量。
- 錄音頁 #voice（renderVoice／voAct／vrRec），句子清單在 voxGroups()；程式新增會念的句子時要加進去。有錄音的類別才顯示對應按鈕（朗讀、再聽、喊招式名、陪下語音）。
- 發布給所有人：使用者匯出「圍棋真人語音包.json」→ node tools/build_voice.mjs 檔案 → 產生 voice/ 並改 VOX_FILES → 照平常上線（git add voice）。公開前要確認錄音者（未成年由家長）同意。安裝版 APK 沒有麥克風權限，要用瀏覽器錄。
- 對弈台詞改成固定句（TALK、RCSAY），不含顆數與手數，才錄得完。
- fitCta 多兩級（hero 的 t3、t4）：首頁放不下時收掉印章、縮小棋盤圖，避免按鈕被「給爸媽的說明」蓋住；pageFit 量不到這種重疊，檢查首頁要比對 .cta .btn 底部和 details.note 頂端。
- 測試可分六支同時跑：core、teach、ui、voice、photo、photo_end。

## v1.56.0（2026-12-26）棋盤最大化
- bdSync() 在每次換畫面、改尺寸時判斷：棋盤被選單或題號列擠到時，在 <html> 加 bd（直向 h<w+330；橫向 w≥760 且 w<h+460）。html.bd 會藏 #tabs、#navOn、.dots，說明字縮到 16px，按鈕保持 44px。細長手機和寬螢幕電腦本來就到頂，不加 bd。
- 標題列 .mnu「選單」切換 html.nvs：直向時選單和題號列回到版面、棋盤暫時縮小；橫向時選單浮在左邊。選單開著時點棋盤只關選單，不會下子（捕獲階段攔截）。
- 橫向棋盤欄寬＝min(100dvh-12px, 100vw-226px)，右邊至少留約 200px 給說明和按鈕。
- 新增棋盤畫面要用 bar() 標題列，並讓 .bw 是 #app 的直接子元素，才會自動最大化；數棋照片（.phw）不套用。
- 量法：#app>.bw svg.board 的邊長 ÷ 螢幕短邊。基準：630×793 為 84–97%、793×630 為 90%、375×667 為 95%。打開 AI 看盤、教學、勝率圖、形勢時會多佔高度，棋盤會小一點。

## v1.57.0（2026-12-26）AI 判斷練習與 AI 示範
- #lead 形勢判斷、#life 死活判斷：JD／jdPlay／jdLead／jdLife／jdNew／renderJD，VIEW='jd'，成績 store.JDS。盤面由 KataGo 自己對下（9 路）。只出清楚的題：形勢差 ≥8 目或 ≤2 目；死活要黑先、白先兩種算出來都同一答案，且 estimate 隨機模擬也同意。改門檻後要重做「照 AI 下到底」的驗證（2026-12-26：活 7／7、死 7／7）。
- tryDemo：試下時由 AI 往下示範六手，結果放 T.demo={s,nums}，不動 T.s；點棋盤或「收起示範」就回原盤面。吃子棋不顯示。
- 瀏覽器測試的暫存變數不要用 CK、W、ST 等名字，會和網站的全域變數撞名，用 zz 開頭。

## 真人語音來源調查（2026-12-26）
- 首選：教育部《國語辭典簡編本》聲音檔。主任委員序（dict.concised.moe.edu.tw/page.jsp?ID=4）寫明委請教育廣播電臺播音人員錄製。授權 CC BY-ND 3.0 臺灣，可商用，不可改內容；要標示「中華民國教育部（Ministry of Education, R.O.C.）。《國語辭典簡編本》（版本編號：）網址」並附完整使用說明。單字聲音檔 zip 約 1.5 GB、詞目全文 5 個分割檔（每個約 3.1 GB）。只有單字和詞條，沒有整句；不可剪接成新句子。
- 不可用：OGS 語音包（只有 zh-cn、zh-hk，授權寫明不要在 OGS 以外使用）、政大口語語料（禁止改作與商用）。維基共享沒有找到圍棋用語。Common Voice 臺灣是志工念一般句子，沒有圍棋用語。

### v1.58.0 已上線的教育部錄音
- voice/moe/*.flac（10、5、4、3、2、1、撲）＋README＋使用說明 PDF；index.html 的 VOX_MOE。播放優先順序：本機錄音＞VOX_FILES＞VOX_MOE。
- 授權禁止改作：檔案整段保留，只在播放時取開頭的字（z 秒數）；不可剪接成新句子。「錄音來源」頁、README、PDF 都不可刪。
- 原檔最前面約 1 毫秒有雜訊尖峰，一定要從 0.012 秒起播，否則自動音量會太小聲。
- 要加別的字：來源伺服器支援分段下載，不用抓整包；字詞號查辭典文字檔。棋鐘開始時用 hvPre 先載入。
- 多個頁面共用 VIEW='records'（只為樣式）。非同步或 resize 要重畫紀錄頁時一律用 onRec()，不可只比 VIEW。

## v1.58.1 版面檢查的教訓
- 只看「整頁有沒有捲動」抓不到問題：`overflow:hidden` 會把內容默默切掉。檢查版面要逐個文字節點比對祖先的裁切範圍，並檢查文字互相重疊（793×630、630×793、375×667、375×560、1280×800）。
- 文石橫放（760–899 寬）內容區只有約 641 寬；`#app .sg` 固定兩欄（右 240）、`#app .skg` 用 `minmax(0,…)`，不要再用會被內容撐開的 `1fr`。
- `#cmp` 的檢查會報「被切」，那是分頁裡還沒翻到的場次，正常。

## v1.58.2 分享頁的外框會改寫 data-theme
- Claude 分享頁（Artifact）會在 `<html>` 放 `data-theme="light|dark"`，所以我們的模板一律用 `data-skin`（`dataset.skin`），不要再用 data-theme；tests/voice.test.js 會擋。
- 首頁要測「錯題本有題目」（多一顆按鈕）和寬矮直向視窗（877×760、700×720…），只測文石和手機會漏掉。
- 線上模擬可在同一頁放 iframe 當第二位玩家（房主＋加入）。

## v1.59.0 新版通知
- **每次上線除了 APP_VER／APP_DATE，也要改 `APP_NEW`**（一句話更新內容，不可有單引號、換行，句尾不加句號）。舊版 App 的通知卡會從新首頁讀 `APP_VER='…'`、`APP_NEW='…'`，格式不能改。
- 程式在 index.html「新版通知」段：updCheck（自動）／updAsk（手動）／updTry（每 5 秒看能不能跳）／updBusy（下棋、線上、計時、棋鐘、錄音、拍照、講義時不跳）／updGo（抓新檔→寫進離線快取→帶 ?ver= 開啟）／updDone（localStorage `weiqi-ver`，更新後第一次開顯示完成）。
- `UPD` 用 var：homeInst 在它之前就會執行。Claude 分享頁不查版本（hasClaude），那裡「檢查更新」整行隱藏。
- 內建預覽瀏覽器不能註冊 sw.js；要測離線快取用 Chrome headless＋CDP。
