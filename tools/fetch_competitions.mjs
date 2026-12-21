// 找比賽：每天整理一次全台公開的圍棋比賽公告 → competitions.json
// 來源：中華民國圍棋協會「比賽活動」列表、PlayGo 圍棋賽務雲端平台公開賽事頁。
// 只讀公開頁面、一次一頁、每頁間隔 0.6 秒；不抄任何第三方 App 整理過的資料。
// 用法：node tools/fetch_competitions.mjs [輸出檔，預設 competitions.json]
import { writeFileSync, readFileSync, existsSync } from 'node:fs';

const OUT = process.argv[2] || 'competitions.json';
const UA = 'Mozilla/5.0 (compatible; weiqi-classroom-competitions/1.0; daily public listing)';
const WQ = 'https://www.weiqi.org.tw';
const PG = 'https://tpego.hyplaygo.com';
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function get(url) {
  for (let k = 0; k < 3; k++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'zh-TW' }, signal: AbortSignal.timeout(20000) });
      if (r.ok) { await sleep(600); return await r.text(); }
      if (r.status === 404) return '';
    } catch (e) { /* 重試 */ }
    await sleep(2000 * (k + 1));
  }
  throw new Error('讀不到 ' + url);
}
const ent = s => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ')
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)));
const txt = h => ent(h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '\n'))
  .split('\n').map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
const iso = s => { const m = /(\d{4})\/(\d{1,2})\/(\d{1,2})/.exec(s || ''); return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : ''; };
const today = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);

// ── PlayGo：依發證單位分類列出，再讀每場的詳情頁 ──
const CERT = { 1: '中華棋協', 2: '臺北市體總圍棋協會', 3: '中國圍棋會', 4: '台灣圍棋協會', 5: '中華棋協', 99: '' };
async function playgo() {
  const seen = new Map();
  for (const c of Object.keys(CERT)) {
    const h = await get(`${PG}/TPEGo/Active/SearchResult?ItemType=6&IsHighLight=N&CertfiType=${c}`);
    for (const blk of h.split('portfolio-item').slice(1)) {
      const id = (/pmACMID=([0-9a-f-]{36})/i.exec(blk) || [])[1];
      if (!id || seen.has(id.toLowerCase())) continue;
      const name = ent(((/<h4>[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/.exec(blk) || [])[1] || '').trim());
      const ds = ((/日期\s*:\s*<span>([^<]*)<\/span>/.exec(blk) || [])[1] || '').split('~').map(iso);
      const org = ent(((/主辦單位\s*:\s*([^<]*)</.exec(blk) || [])[1] || '').trim());
      seen.set(id.toLowerCase(), { pg: id.toLowerCase(), name, d1: ds[0], d2: ds[1] || ds[0], org, cert: CERT[c] });
    }
  }
  // 分類列表不一定列出全部（例：東鋼盃、大森盃、黑嘉嘉棋道養成盃只在首頁），首頁的賽事也一起讀
  const home = await get(`${PG}/TPEGo/`);
  for (const [, id, nm] of home.matchAll(/ResultDetail\?pmACMID=([0-9a-f-]{36})"[^>]*>([^<]*)</gi)) {
    const k = id.toLowerCase(), n = ent(nm.trim());
    if (!seen.has(k)) seen.set(k, { pg: k, name: n, d1: '', d2: '', org: '', cert: '' });
    else if (n && !seen.get(k).name) seen.get(k).name = n;
  }
  const out = [];
  for (const e of seen.values()) {
    if (e.d1 && e.d2 < today) continue;
    const url = `${PG}/TPEGo/Active/ResultDetail?pmACMID=${e.pg}`;
    const L = txt(await get(url));
    const val = k => { const i = L.findIndex(l => l === k || new RegExp('^' + k + '\\s*[:：]').test(l)); if (i < 0) return ''; const v = L[i].slice(k.length).replace(/^\s*[:：]\s*/, ''); return v || (/^[:：]$/.test(L[i + 1]) ? L[i + 2] : L[i + 1]) || ''; };
    if (!e.d1) { // 只在首頁出現的：日期、名稱從詳情頁補
      const ds = val('日期').split('~').map(iso);
      e.d1 = ds[0]; e.d2 = ds[1] || ds[0];
      if (!e.name) e.name = L[L.findIndex(l => /^主辦單位\s*[:：]/.test(l)) - 1] || '';
      if (!e.d1 || e.d2 < today) continue;
    }
    if (/班.*循環賽|校內/.test(e.name)) continue; // 學校圍棋班內部循環賽，不是公開比賽
    const place = val('比賽地點');
    const m = /^(.*?)[(（〈](.*)[)）〉]\s*$/.exec(place);
    out.push({ ...e, place: m ? m[1].trim() : place, addr: m ? m[2].replace(/^地址[:：]\s*/, '').trim() : '', dl: iso(val('網路報名截止日') || val('報名截止日')), fee: val('報名費'), cap: val('人數限制'),
      cert: val('發行證書指導單位') || e.cert, org: val('主辦單位') || e.org, full: /額滿|截止報名/.test(L.join(' ')) && !/即將額滿/.test(L.join(' ')) ? 1 : 0, apply: url });
  }
  return out;
}

// ── 中華民國圍棋協會：比賽活動列表 + 詳情頁的簡章連結 ──
async function weiqi() {
  const h = await get(`${WQ}/Weiqi/Race/RaceList?BeginDate=${today.replace(/-/g, '/')}&pageSize=100`);
  const out = [];
  const re = /<td class="date">([^<]*)<\/td>\s*<td>\s*<a href="(\/Weiqi\/Race\/RaceDetail\?pmSeq=(\d+))">([^<]*)<\/a>/g;
  let m;
  while ((m = re.exec(h))) {
    const ds = m[1].split('~').map(iso);
    if (!ds[0] || (ds[1] || ds[0]) < today) continue;
    const url = WQ + ent(m[2]);
    const d = await get(url);
    const doc = (/href="(https:\/\/(?:drive|docs)\.google\.com\/[^"]+)"/.exec(d) || /href="([^"]+\.pdf)"/i.exec(d) || [])[1] || '';
    out.push({ wq: m[3], name: ent(m[4].trim()), d1: ds[0], d2: ds[1] || ds[0], doc: doc ? ent(doc.startsWith('/') ? WQ + doc : doc) : '', wqUrl: url, org: '', cert: '中華棋協' });
  }
  return out;
}

// ── 合併：同一天、名稱相近就當同一場 ──
const norm = s => s.replace(/[(（][^)）]*暫定[^)）]*[)）]/g, '').replace(/\d{2,4}\s*(年|學年度)?/g, '').replace(/第[一二三四五六七八九十百\d]+屆/g, '')
  .replace(/全國|圍棋|公開賽|錦標賽|比賽|競賽規程|選拔辦法|辦法|規程|財團法人|[「」【】『』()（）\s|｜·・,，]/g, '');
const big = s => { const a = new Set(); for (let i = 0; i < s.length - 1; i++) a.add(s.slice(i, i + 2)); return a; };
function same(a, b) {
  if (a.d1 !== b.d1) return false;
  const x = big(norm(a.name)), y = big(norm(b.name));
  if (!x.size || !y.size) return false;
  let n = 0; for (const t of x) if (y.has(t)) n++;
  return n / Math.min(x.size, y.size) >= 0.4;
}
const CITY = ['臺北市', '新北市', '基隆市', '桃園市', '新竹市', '新竹縣', '苗栗縣', '臺中市', '彰化縣', '南投縣', '雲林縣', '嘉義市', '嘉義縣', '臺南市', '高雄市', '屏東縣', '宜蘭縣', '花蓮縣', '臺東縣', '澎湖縣', '金門縣', '連江縣'];
const AREA = { 北: '臺北市新北市基隆市桃園市新竹市新竹縣宜蘭縣', 中: '苗栗縣臺中市彰化縣南投縣雲林縣', 南: '嘉義市嘉義縣臺南市高雄市屏東縣', 東: '花蓮縣臺東縣', 離島: '澎湖縣金門縣連江縣' };
function cityOf(...ss) {
  const s = ss.join(' ').replace(/台/g, '臺');
  for (const c of CITY) if (s.includes(c)) return c;
  for (const c of CITY) if (s.includes(c.slice(0, 2)) && !/新竹/.test(c)) return c;
  if (/樹林|林口|板橋|三重|中和|永和|新莊|土城|蘆洲|汐止|淡水|三峽|鶯歌/.test(s)) return '新北市';
  if (/新竹/.test(s)) return /竹北|竹東|湖口|新豐|關西|芎林|寶山|橫山|北埔|峨眉|尖石|五峰/.test(s) ? '新竹縣' : '新竹市';
  return '';
}
const areaOf = c => Object.keys(AREA).find(k => c && AREA[k].includes(c)) || '';

const [P, W] = await Promise.all([playgo().catch(e => (console.error('PlayGo', e.message), null)), weiqi().catch(e => (console.error('棋協', e.message), null))]);
if (!P && !W) { console.error('兩個來源都讀不到，保留舊資料'); process.exit(1); }
const items = (P || []).map(p => ({ ...p, src: ['PlayGo'] }));
for (const w of W || []) {
  const hit = items.find(p => same(p, w));
  if (hit) { hit.doc = w.doc; hit.wqUrl = w.wqUrl; hit.wq = w.wq; hit.src.push('中華棋協'); if (hit.name.length > w.name.length + 8) hit.name = w.name; }
  else items.push({ ...w, src: ['中華棋協'] });
}
for (const it of items) {
  for (const k of ['place', 'addr', 'dl', 'fee', 'cap', 'org', 'doc', 'apply', 'wqUrl']) it[k] = it[k] || '';
  it.tbd = /暫定/.test(it.name) ? 1 : 0;
  it.name = it.name.replace(/[(（]暫定日期[)）]/g, '').replace(/\s*(競賽規程|選拔辦法)$/, '').trim();
  it.city = cityOf(it.addr || '', it.place || '', it.name, it.org || '');
  it.area = areaOf(it.city);
  it.id = it.pg ? 'p' + it.pg.slice(0, 8) : 'w' + it.wq;
  for (const k of ['pg', 'wq']) delete it[k];
}
items.sort((a, b) => a.d1.localeCompare(b.d1) || a.name.localeCompare(b.name));
const old = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : null;
const data = { updated: new Date().toISOString(), sources: ['中華民國圍棋協會 比賽活動', 'PlayGo 圍棋賽務雲端平台'], partial: !P || !W ? 1 : 0, items };
writeFileSync(OUT, JSON.stringify(data, null, 1));
console.log(`共 ${items.length} 場（PlayGo ${P ? P.length : '失敗'}、棋協 ${W ? W.length : '失敗'}）→ ${OUT}`);
