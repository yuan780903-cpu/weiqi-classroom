#!/bin/zsh
# 圍棋小教室 — 雲端交接包產生器（放在 tools/，打包整個專案資料夾）
# 每次更新完（改了版本號與版本紀錄.md 之後）執行：打包→自動去除金鑰→上 Google 雲端
# 雲端位置：claude重要檔案/圍棋小教室備份/（最新版覆蓋＋歷史版本留 10 版）
# 可雙擊執行，或在終端機：bash 更新雲端交接包.command
cd "$(dirname "$0")/.."
/usr/bin/python3 - <<'PYEOF'
# -*- coding: utf-8 -*-
import zipfile, os, re, shutil, datetime, sys

SRC = os.getcwd()
NAME = "圍棋小教室"
DRV = os.path.expanduser("~/Library/CloudStorage/GoogleDrive-dayuanc535@gmail.com/我的雲端硬碟/claude重要檔案")
DDIR = os.path.join(DRV, NAME + "備份")
HIST = os.path.join(DDIR, "歷史版本")
MEM = os.path.expanduser("~/.claude/projects/-Users-yuanchuang-Desktop/memory/project_weiqi_classroom.md")
KEEP = 10

html = open(os.path.join(SRC, "index.html"), encoding="utf-8").read()
m = re.search(r"APP_VER\s*=\s*'([^']+)'", html)
d = re.search(r"APP_DATE\s*=\s*'([^']+)'", html)
if not m:
    sys.exit("❌ index.html 找不到 APP_VER，請先設定版本號")
VER, VDATE = m.group(1), (d.group(1) if d else "")
STAMP = datetime.datetime.now().strftime("%Y%m%d-%H%M")

if not os.path.isdir(DRV):
    sys.exit("❌ 找不到 Google 雲端硬碟資料夾，請確認 Google Drive 桌面版已登入並同步")
os.makedirs(HIST, exist_ok=True)

SKIP_DIRS = {".git", "node_modules", "設計樣稿", "__pycache__", ".wrangler", "venv", ".venv"}
SECRET_NAME = re.compile(r"token|client_secret|credential|service.?account|\.pem$|\.p12$|\.key$|\.env", re.I)
SECRET_CONTENT = re.compile(r'"private_key"')
REDACT = re.compile(r"((?:ACCESS_TOKEN|CHANNEL_SECRET|API_KEY|APIKEY|APP_SECRET|AUTH_TOKEN|HASH_KEY|HASH_IV|MERCHANT_ID)\s*[:=]\s*['\"])[A-Za-z0-9+/=_\-]{8,}(['\"])")
TEXT_RE = re.compile(r"\.(js|gs|py|html|txt|json|md|sh|command|toml)(\.|$)")

guide = f"""# {NAME} 交接包 — 從零銜接說明

> 版本：**{VER}**（{VDATE}）｜打包時間 {STAMP}｜由「更新雲端交接包.command」自動產生

## 新環境銜接三步
1. 解壓「{NAME}_交接包_最新版.zip」到：`~/Downloads/weiqi-classroom/`（GitHub：yuan780903-cpu/weiqi-classroom，也可以直接 git clone）
2. 開新 Claude 對話，請它先讀 **CLAUDE.md**（交接總檔），再看 **版本紀錄.md**
3. 壓縮檔裡的 `claude記憶備份/` 是 Claude 的專案記憶，新電腦可以放回
   `~/.claude/projects/-Users-yuanchuang-Desktop/memory/`

## 安全說明
雲端包不含金鑰檔（這個專案本來就沒有金鑰）。測試要先在 tests/ 執行 `npm install` 再 `npm test`。
網站：https://yuan780903-cpu.github.io/weiqi-classroom/ ；部署＝git push 到 main。
"""
gpath = os.path.join(SRC, "從零銜接說明.md")
open(gpath, "w", encoding="utf-8").write(guide)

zname = os.path.join(HIST, f"{NAME}_交接包_{VER}_{STAMP}.zip")
n = skip = red = 0
with zipfile.ZipFile(zname, "w", zipfile.ZIP_DEFLATED) as z:
    for dp, dns, fns in os.walk(SRC):
        dns[:] = [x for x in dns if x not in SKIP_DIRS]
        for f in fns:
            if f == ".DS_Store": continue
            fp = os.path.join(dp, f); rel = os.path.relpath(fp, SRC)
            if SECRET_NAME.search(f): skip += 1; continue
            if TEXT_RE.search(f) and os.path.getsize(fp) < 2_000_000:
                t = open(fp, encoding="utf-8", errors="ignore").read()
                if f.endswith(".json") and SECRET_CONTENT.search(t): skip += 1; continue
                t2 = REDACT.sub(r"\1【金鑰已去除·請於原後台取得】\2", t)
                if t2 != t: red += 1
                z.writestr(rel, t2); n += 1; continue
            z.write(fp, rel); n += 1
    if os.path.isfile(MEM):
        z.write(MEM, "claude記憶備份/" + os.path.basename(MEM)); n += 1

# 雲端舊檔可能只在線上（dataless），直接覆寫會卡住：先寫暫存檔，再整個替換
def put(src, dst):
    tmp = dst + ".tmp"
    shutil.copyfile(src, tmp); os.replace(tmp, dst)
put(zname, os.path.join(DDIR, f"{NAME}_交接包_最新版.zip"))
for doc in ("從零銜接說明.md", "CLAUDE.md", "版本紀錄.md"):
    p = os.path.join(SRC, doc)
    if os.path.isfile(p): put(p, os.path.join(DDIR, doc))

# 歷史版本只留最近 KEEP 份（依檔案修改時間排序，不用字母排序）
olds = sorted((os.path.join(HIST, f) for f in os.listdir(HIST) if f.endswith(".zip")), key=os.path.getmtime)
for o in olds[:-KEEP]: os.remove(o)

mb = os.path.getsize(zname) / 1048576
print(f"✅ {NAME} {VER}：{n} 個檔案 {mb:.2f}MB（排除 {skip} 個金鑰檔，去金鑰 {red} 處）")
print(f"   → 雲端：claude重要檔案/{NAME}備份/（歷史保留最近 {KEEP} 版）")
PYEOF
