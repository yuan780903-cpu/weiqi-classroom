# 把 tools/book_data.json 排成三本練習本，寫進 index.html 的 CORE（// ===BOOK-START=== 到 // ===BOOK-END===）。
# 題號（WBQ 的位置）就是存檔用的編號：上線後只能在後面加題，不要重排，否則小朋友的做對紀錄會對錯題。
import json,os,re
R=os.path.join(os.path.dirname(__file__),'..')
D=json.load(open(os.path.join(R,'tools','book_data.json'),encoding='utf-8'))
ORDER=[('初階',[('吃子',1),('逃跑',1),('連接',1),('吃子',2),('吃大的',2),('逃跑',2)]),
       ('中階',[('雙叫吃',2),('征子',2),('雙叫吃',3),('征子',3)]),
       ('高階',[('對殺',3),('門吃',3),('撲',3)])]
stones=lambda q:sum(r.count('X')+r.count('O') for r in q['board'])
out=[]
for bi,(bn,secs) in enumerate(ORDER):
  for tag,lv in secs:
    qs=sorted([q for q in D if q['tag']==tag and q['lv']==lv],key=stones)
    for q in qs:out.append([bi,q['tag'],'/'.join(q['board']),q['task'],q['say']])
js='const WBQ='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';'
p=os.path.join(R,'index.html');s=open(p,encoding='utf-8').read()
a,b='// ===BOOK-START===','// ===BOOK-END==='
blk=a+'\n// 練習本題目（tools/gen_book.js 出題、tools/build_book.py 排序寫入）。[本, 技巧, 盤面, 任務, 說明]，每題都驗過唯一解。\n'+js+'\n'+b
if a in s:s=s[:s.index(a)]+blk+s[s.index(b)+len(b):]
else:s=s.replace('// ===CORE-END===',blk+'\n// ===CORE-END===',1)
open(p,'w',encoding='utf-8').write(s)
from collections import Counter
print(len(out),Counter((r[0],r[1]) for r in out))
