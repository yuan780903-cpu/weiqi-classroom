# 把 tools/book_data2.json 的新題「接在 WBQ 最後面」（舊題號＝存檔編號，絕對不能重排）。
# 本：切斷→初階(0)，打劫、枷吃→中階(1)，假眼→高階(2)。同盤面已存在就略過。
import json,os,re
R=os.path.join(os.path.dirname(__file__),'..')
p=os.path.join(R,'index.html');s=open(p,encoding='utf-8').read()
m=re.search(r'const WBQ=(\[.*?\]);\n',s,re.S);old=json.loads(m.group(1))
BOOK={'切斷':0,'打劫':1,'枷吃':1,'假眼':2,'接不歸':2,'點眼':2,'做活':2}
have={(q[2],json.dumps(q[3],sort_keys=True)) for q in old}
import sys
D=json.load(open(os.path.join(R,'tools',sys.argv[1] if len(sys.argv)>1 else 'book_data2.json'),encoding='utf-8'))
stones=lambda q:sum(r.count('X')+r.count('O') for r in q['board'])
add=[]
for tag in ['切斷','打劫','枷吃','假眼','接不歸','點眼','做活']:
  for q in sorted([q for q in D if q['tag']==tag],key=lambda q:(q['lv'],stones(q))):
    k=('/'.join(q['board']),json.dumps(q['task'],sort_keys=True))
    if k in have:continue
    have.add(k);add.append([BOOK[tag],tag,'/'.join(q['board']),q['task'],q['say']])
new=old+add
s=s[:m.start(1)]+json.dumps(new,ensure_ascii=False,separators=(',',':'))+s[m.end(1):]
open(p,'w',encoding='utf-8').write(s)
from collections import Counter
print('old',len(old),'added',len(add),'total',len(new),Counter(r[1] for r in add))
