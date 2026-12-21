// 換上「今天」的節日安裝圖示：把 icons/icon-mNN-*.png 複製成 icon-512／192／180.png，
// 並把 sw.js 的快取版本 V 改成同一個月份，已安裝的 App 才會拿到新圖示。
// 每次改版跑一次；GitHub 每天 06:00 的排程也會跑（換月、農曆節日自動換）。
// 用法：node tools/set_icon.mjs        （指定月份預覽：node tools/set_icon.mjs 9）
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// 農曆節日期間改用節日那款（和巴菲遠 logo 一樣）：春節→2 月、元宵→3 月、端午→6 月、中秋→9 月
// 日期是國曆；春節＝除夕前 3 天到初五，元宵＝前後 3 天，端午、中秋＝前 7 天到當天。之後年份要補。
const LUNAR = {
  cny: { 2027: '02-06', 2028: '01-26', 2029: '02-13', 2030: '02-03', 2031: '01-23', 2032: '02-11' },
  lantern: { 2027: '02-20', 2028: '02-09', 2029: '02-27', 2030: '02-17', 2031: '02-06', 2032: '02-25' },
  dragon: { 2027: '06-09', 2028: '05-28', 2029: '06-16', 2030: '06-05', 2031: '06-24', 2032: '06-12' },
  moon: { 2027: '09-15', 2028: '10-03', 2029: '09-22', 2030: '09-12', 2031: '10-01', 2032: '09-19' },
};
const day = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5;
function pickMonth(now = new Date()) {
  const t = new Date(now.getTime() + 8 * 36e5); // 台北時間
  const y = t.getUTCFullYear(), today = day(t.toISOString().slice(0, 10));
  const near = (k, a, b) => { const d = LUNAR[k][y]; if (!d) return false; const x = day(`${y}-${d}`); return today >= x + a && today <= x + b; };
  if (near('cny', -4, 4)) return 2;
  if (near('lantern', -3, 3)) return 3;
  if (near('dragon', -7, 0)) return 6;
  if (near('moon', -7, 0)) return 9;
  return t.getUTCMonth() + 1;
}

const m = +process.argv[2] || pickMonth(process.env.ICON_DATE ? new Date(process.env.ICON_DATE + 'T04:00:00Z') : undefined);
const mm = String(m).padStart(2, '0');
for (const sz of [512, 192, 180]) copyFileSync(join(ROOT, 'icons', `icon-m${mm}-${sz}.png`), join(ROOT, `icon-${sz}.png`));
for (const k of ['under', 'over']) copyFileSync(join(ROOT, 'icons', `splash-m${mm}-${k}.svg`), join(ROOT, 'icons', `splash-${k}.svg`)); // 開場動畫用的當月背景、帽子
const swp = join(ROOT, 'sw.js'), sw = readFileSync(swp, 'utf8');
const sw2 = sw.replace(/const V = '(weiqi-v\d+)(?:-m\d\d)?';/, (_, b) => `const V = '${b}-m${mm}';`); // 前面的 v 數字手動改，後面月份自動改
if (!/const V = 'weiqi-v\d+-m\d\d';/.test(sw2)) throw new Error('sw.js 找不到 const V');
writeFileSync(swp, sw2);
console.log(`安裝圖示：${m} 月款`);
