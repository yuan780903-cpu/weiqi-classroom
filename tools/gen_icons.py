# 產生 12 款每月節日安裝圖示（icons/icon-m01.svg～m12.svg ＋ 512／192／180 PNG ＋ 樣稿圖）。
# 底：棋盤＋黑白兩顆子（和原本圖示一樣，認得出來）；每月換背景色、白子戴的帽子、四角裝飾。
# 用法：python3 tools/gen_icons.py   （需要 Google Chrome 與 macOS 的 sips）
import os, subprocess, math
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'icons'); os.makedirs(OUT, exist_ok=True)
INK = '#1E2A24'; BOARD = '#F2CB80'; CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
WX, WY, BX, BY = 297, 215, 215, 297  # 白子、黑子中心

def burst(cx, cy, r, col, n=12, w=4):
    s = ''
    for i in range(n):
        a = 2 * math.pi * i / n
        x1, y1 = cx + r * .35 * math.cos(a), cy + r * .35 * math.sin(a)
        x2, y2 = cx + r * math.cos(a), cy + r * math.sin(a)
        s += f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-width="{w}" stroke-linecap="round"/>'
        s += f'<circle cx="{x2:.1f}" cy="{y2:.1f}" r="{w*.8:.1f}" fill="{col}"/>'
    return s

def flower(cx, cy, r, petal, core='#F6D36B', n=5):
    s = ''
    for i in range(n):
        a = 2 * math.pi * i / n - math.pi / 2
        s += f'<circle cx="{cx + r*.55*math.cos(a):.1f}" cy="{cy + r*.55*math.sin(a):.1f}" r="{r*.5:.1f}" fill="{petal}"/>'
    return s + f'<circle cx="{cx}" cy="{cy}" r="{r*.28:.1f}" fill="{core}"/>'

def star(cx, cy, r, col):
    p = []
    for i in range(10):
        a = math.pi * i / 5 - math.pi / 2; rr = r if i % 2 == 0 else r * .45
        p.append(f'{cx + rr*math.cos(a):.1f},{cy + rr*math.sin(a):.1f}')
    return f'<polygon points="{" ".join(p)}" fill="{col}"/>'

def lantern(cx, cy, s, body='#D83A2E'):
    return (f'<line x1="{cx}" y1="{cy-s*1.3}" x2="{cx}" y2="{cy-s*.75}" stroke="{INK}" stroke-width="3"/>'
            f'<rect x="{cx-s*.35}" y="{cy-s*.85}" width="{s*.7}" height="{s*.18}" rx="2" fill="#E9B949"/>'
            f'<ellipse cx="{cx}" cy="{cy}" rx="{s*.7}" ry="{s*.7}" fill="{body}" stroke="{INK}" stroke-width="3"/>'
            f'<path d="M{cx} {cy-s*.7} Q{cx-s*.45} {cy} {cx} {cy+s*.7} M{cx} {cy-s*.7} Q{cx+s*.45} {cy} {cx} {cy+s*.7}" fill="none" stroke="#9E2219" stroke-width="2.5"/>'
            f'<rect x="{cx-s*.35}" y="{cy+s*.67}" width="{s*.7}" height="{s*.18}" rx="2" fill="#E9B949"/>'
            f'<line x1="{cx}" y1="{cy+s*.85}" x2="{cx}" y2="{cy+s*1.3}" stroke="#E9B949" stroke-width="4"/>')

def leaf(cx, cy, s, col, rot=0):
    pts = [(0,-1),(.22,-.45),(.62,-.62),(.45,-.15),(.9,.05),(.4,.22),(.48,.62),(0,.42),(-.48,.62),(-.4,.22),(-.9,.05),(-.45,-.15),(-.62,-.62),(-.22,-.45)]
    p = ' '.join(f'{cx + s*x:.1f},{cy + s*y:.1f}' for x, y in pts)
    return f'<g transform="rotate({rot} {cx} {cy})"><polygon points="{p}" fill="{col}" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/><line x1="{cx}" y1="{cy+s*.42}" x2="{cx}" y2="{cy+s*.95}" stroke="{INK}" stroke-width="3"/></g>'

def snow(cx, cy, r, col='#FFFFFF'):
    s = ''
    for i in range(6):
        a = math.pi * i / 3
        s += f'<line x1="{cx}" y1="{cy}" x2="{cx + r*math.cos(a):.1f}" y2="{cy + r*math.sin(a):.1f}" stroke="{col}" stroke-width="3.5" stroke-linecap="round"/>'
    return s

# ── 帽子（戴在白子上：白子頂端 y≈173） ──
HATS = {
 'party': f'<polygon points="{WX-30},{WY-34} {WX+30},{WY-34} {WX+6},{WY-108}" fill="#F2B632" stroke="{INK}" stroke-width="7" stroke-linejoin="round"/>'
          f'<path d="M{WX-20} {WY-58} L{WX+21} {WY-58} M{WX-11} {WY-82} L{WX+14} {WY-82}" stroke="#D2452F" stroke-width="7"/>'
          f'<circle cx="{WX+6}" cy="{WY-112}" r="11" fill="#D2452F" stroke="{INK}" stroke-width="5"/>',
 'melon': f'<path d="M{WX-40} {WY-26} Q{WX-40} {WY-86} {WX} {WY-86} Q{WX+40} {WY-86} {WX+40} {WY-26} Z" fill="#A3161F" stroke="{INK}" stroke-width="7" stroke-linejoin="round"/>'
          f'<rect x="{WX-44}" y="{WY-34}" width="88" height="14" rx="5" fill="#E9B949" stroke="{INK}" stroke-width="5"/>'
          f'<circle cx="{WX}" cy="{WY-92}" r="11" fill="#D83A2E" stroke="{INK}" stroke-width="5"/>',
 'straw': f'<ellipse cx="{WX}" cy="{WY-32}" rx="72" ry="16" fill="#EDCB7A" stroke="{INK}" stroke-width="7"/>'
          f'<path d="M{WX-34} {WY-36} Q{WX-32} {WY-86} {WX} {WY-86} Q{WX+32} {WY-86} {WX+34} {WY-36} Z" fill="#EDCB7A" stroke="{INK}" stroke-width="7" stroke-linejoin="round"/>'
          f'<path d="M{WX-34} {WY-48} L{WX+34} {WY-48}" stroke="#D2452F" stroke-width="11"/>',
 'witch': f'<ellipse cx="{WX}" cy="{WY-32}" rx="70" ry="15" fill="#3B2457" stroke="{INK}" stroke-width="7"/>'
          f'<path d="M{WX-34} {WY-38} L{WX+30} {WY-38} L{WX+12} {WY-104} Q{WX+20} {WY-128} {WX+46} {WY-122} Q{WX+8} {WY-126} {WX-4} {WY-100} Z" fill="#3B2457" stroke="{INK}" stroke-width="7" stroke-linejoin="round"/>'
          f'<rect x="{WX-30}" y="{WY-56}" width="58" height="13" fill="#F28B2E"/>',
 'santa': f'<path d="M{WX-38} {WY-34} Q{WX-30} {WY-104} {WX+20} {WY-100} Q{WX+56} {WY-96} {WX+60} {WY-58} L{WX+40} {WY-34} Z" fill="#D2322F" stroke="{INK}" stroke-width="7" stroke-linejoin="round"/>'
          f'<rect x="{WX-46}" y="{WY-42}" width="94" height="22" rx="11" fill="#FFFFFF" stroke="{INK}" stroke-width="6"/>'
          f'<circle cx="{WX+62}" cy="{WY-54}" r="14" fill="#FFFFFF" stroke="{INK}" stroke-width="6"/>',
 'crown': f'<polygon points="{WX-36},{WY-30} {WX-40},{WY-86} {WX-18},{WY-60} {WX},{WY-94} {WX+18},{WY-60} {WX+40},{WY-86} {WX+36},{WY-30}" fill="#F2B632" stroke="{INK}" stroke-width="7" stroke-linejoin="round"/>'
          f'<circle cx="{WX}" cy="{WY-48}" r="7" fill="#D2452F"/>',
 'bunny': f'<g transform="rotate(-12 {WX-18} {WY-40})"><ellipse cx="{WX-18}" cy="{WY-78}" rx="15" ry="44" fill="#FFFFFF" stroke="{INK}" stroke-width="7"/><ellipse cx="{WX-18}" cy="{WY-78}" rx="6" ry="30" fill="#F4A9B8"/></g>'
          f'<g transform="rotate(14 {WX+18} {WY-40})"><ellipse cx="{WX+18}" cy="{WY-78}" rx="15" ry="44" fill="#FFFFFF" stroke="{INK}" stroke-width="7"/><ellipse cx="{WX+18}" cy="{WY-78}" rx="6" ry="30" fill="#F4A9B8"/></g>',
 'bowler': f'<ellipse cx="{WX}" cy="{WY-32}" rx="58" ry="12" fill="#2A2F3A" stroke="{INK}" stroke-width="7"/>'
          f'<path d="M{WX-34} {WY-36} Q{WX-34} {WY-92} {WX} {WY-92} Q{WX+34} {WY-92} {WX+34} {WY-36} Z" fill="#2A2F3A" stroke="{INK}" stroke-width="7"/>'
          f'<rect x="{WX-34}" y="{WY-52}" width="68" height="11" fill="#D2452F"/>',
 'carn': f'<path d="M{WX} {WY-40} L{WX} {WY-62}" stroke="#2F7A4A" stroke-width="7"/>' + flower(WX, WY-80, 34, '#E53F62', '#B8203F', 7) + flower(WX, WY-80, 18, '#F2667F', '#B8203F', 6),
 'band': f'<path d="M{WX-41} {WY-8} Q{WX} {WY-30} {WX+41} {WY-8}" fill="none" stroke="#D2452F" stroke-width="13"/>'
          f'<path d="M{WX+36} {WY-14} L{WX+70} {WY-34} M{WX+36} {WY-10} L{WX+72} {WY-4}" stroke="#D2452F" stroke-width="9" stroke-linecap="round"/>',
 'lant': f'<path d="M{WX-12} {WY-38} Q{WX} {WY-48} {WX+12} {WY-38}" fill="none" stroke="{INK}" stroke-width="5"/>' + lantern(WX, WY-78, 30),
 'beret': f'<ellipse cx="{WX}" cy="{WY-42}" rx="50" ry="22" fill="#2F6B4F" stroke="{INK}" stroke-width="7"/>'
          f'<circle cx="{WX+6}" cy="{WY-66}" r="7" fill="{INK}"/>',
}

def bowtie(col):  # 黑子下方的領結
    y = BY + 50
    return (f'<path d="M{BX} {y} L{BX-34} {y-18} L{BX-34} {y+18} Z M{BX} {y} L{BX+34} {y-18} L{BX+34} {y+18} Z" fill="{col}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
            f'<circle cx="{BX}" cy="{y}" r="9" fill="{col}" stroke="{INK}" stroke-width="5"/>')

def scarf(col):
    y = BY + 46
    return (f'<path d="M{BX-46} {y-10} Q{BX} {y+14} {BX+46} {y-10} L{BX+46} {y+8} Q{BX} {y+32} {BX-46} {y+8} Z" fill="{col}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
            f'<path d="M{BX+18} {y+16} L{BX+30} {y+62} L{BX+48} {y+56} L{BX+36} {y+12} Z" fill="{col}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>')

M = {
 1: dict(name='元旦', bg='#1F2F5C', bg2='#2B3F78', hat='party',
         back=burst(60, 62, 46, '#F6D36B') + burst(452, 70, 36, '#F08AA8') + burst(456, 452, 40, '#7FD3E8'),
         front=''),
 2: dict(name='春節', bg='#B3202A', bg2='#C93A34', hat='melon',
         back=lantern(52, 70, 34) + lantern(460, 70, 34),
         front=f'<g transform="rotate(45 446 446)"><rect x="410" y="410" width="72" height="72" fill="#D83A2E" stroke="#E9B949" stroke-width="6"/></g>'
               f'<text x="446" y="466" text-anchor="middle" font-size="52" font-weight="900" fill="#F6D36B" font-family="PingFang TC,Noto Sans TC,serif">福</text>'),
 3: dict(name='元宵', bg='#2E2560', bg2='#3C3279', hat='lant',
         back=f'<circle cx="448" cy="62" r="46" fill="#F6E7B0"/>' + lantern(52, 72, 30) + lantern(470, 458, 32, '#E8582F'),
         front=star(70, 446, 12, '#F6E7B0') + star(110, 476, 7, '#F6E7B0')),
 4: dict(name='兒童節', bg='#3E9B74', bg2='#4FAE85', hat='crown',
         back=flower(58, 60, 34, '#F6B6C8') + flower(452, 452, 34, '#F6B6C8') + flower(60, 452, 24, '#FFFFFF'),
         front=f'<path d="M440 120 Q446 150 432 178" fill="none" stroke="{INK}" stroke-width="3"/><path d="M470 110 Q462 150 440 180" fill="none" stroke="{INK}" stroke-width="3"/>'
               f'<ellipse cx="438" cy="78" rx="30" ry="36" fill="#E8463B" stroke="{INK}" stroke-width="5"/><ellipse cx="474" cy="70" rx="26" ry="32" fill="#F6C23A" stroke="{INK}" stroke-width="5"/>'),
 5: dict(name='母親節', bg='#D9668E', bg2='#E27BA0', hat='carn',
         back=''.join(f'<path d="M{x} {y+8} C{x-24} {y-8} {x-10} {y-28} {x} {y-14} C{x+10} {y-28} {x+24} {y-8} {x} {y+8} Z" fill="#FFE3EC"/>' for x, y in [(60, 66), (452, 60), (60, 452)]),
         front=f'<path d="M448 486 C400 456 404 410 432 412 C442 412 448 422 448 430 C448 422 454 412 464 412 C492 410 496 456 448 486 Z" fill="#E53F62" stroke="{INK}" stroke-width="6"/>'),
 6: dict(name='端午', bg='#23807A', bg2='#2E968F', hat='band',
         back=f'<path d="M0 470 Q64 446 128 470 T256 470 T384 470 T512 470 L512 512 L0 512 Z" fill="#1A6863"/>'
              f'<path d="M24 76 L120 76 L104 96 L40 96 Z" fill="#E8582F" stroke="{INK}" stroke-width="4"/><path d="M118 74 q14 -10 18 -24" fill="none" stroke="{INK}" stroke-width="5"/>',
         front=f'<polygon points="446,392 498,482 394,482" fill="#4E9A4C" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
               f'<path d="M420 438 L472 438 M410 456 L482 456" stroke="#E9D9A6" stroke-width="5"/>'),
 7: dict(name='夏日', bg='#3AA0DA', bg2='#55B3E6', hat='straw',
         back=f'<circle cx="62" cy="62" r="34" fill="#F6D36B"/>' + ''.join(f'<line x1="{62+44*math.cos(a):.1f}" y1="{62+44*math.sin(a):.1f}" x2="{62+60*math.cos(a):.1f}" y2="{62+60*math.sin(a):.1f}" stroke="#F6D36B" stroke-width="6" stroke-linecap="round"/>' for a in [i*math.pi/4 for i in range(8)]),
         front=f'<path d="M392 424 A56 56 0 0 0 504 424 Z" fill="#E8463B" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/><path d="M397 432 A52 52 0 0 0 499 432" fill="none" stroke="#4E9A4C" stroke-width="10"/>'
               + ''.join(f'<ellipse cx="{x}" cy="{y}" rx="3.5" ry="6" fill="{INK}"/>' for x, y in [(430, 440), (448, 450), (466, 440)])),
 8: dict(name='父親節', bg='#263F7A', bg2='#324E8F', hat='bowler',
         back=star(60, 62, 20, '#F6D36B') + star(452, 58, 14, '#F6D36B') + star(458, 456, 18, '#F6D36B') + star(56, 456, 12, '#F6D36B'),
         front=bowtie('#D2452F')),
 9: dict(name='中秋', bg='#1D2450', bg2='#283270', hat='bunny',
         back=f'<circle cx="446" cy="66" r="50" fill="#F6E3A1"/><circle cx="430" cy="54" r="8" fill="#E9CF83"/><circle cx="458" cy="84" r="6" fill="#E9CF83"/>'
              f'<rect x="20" y="70" width="80" height="14" rx="7" fill="#3A4486"/><rect x="40" y="96" width="60" height="12" rx="6" fill="#3A4486"/>',
         front=f'<circle cx="446" cy="446" r="46" fill="#D9963F" stroke="{INK}" stroke-width="6"/><circle cx="446" cy="446" r="30" fill="none" stroke="#B8752A" stroke-width="5"/>'
               + flower(446, 446, 22, '#C8812F', '#B8752A', 6)),
 10: dict(name='萬聖節', bg='#4A2A6E', bg2='#5B3784', hat='witch',
          back=f'<circle cx="452" cy="60" r="38" fill="#F6E3A1"/>' + ''.join(f'<path d="M{x-24} {y} Q{x-12} {y-14} {x} {y-2} Q{x+12} {y-14} {x+24} {y} Q{x+12} {y-4} {x} {y+8} Q{x-12} {y-4} {x-24} {y} Z" fill="{INK}"/>' for x, y in [(62, 58), (98, 92)]),
          front=f'<ellipse cx="446" cy="452" rx="52" ry="42" fill="#F28B2E" stroke="{INK}" stroke-width="6"/><path d="M426 414 Q420 452 426 490 M466 414 Q472 452 466 490" fill="none" stroke="#C9661B" stroke-width="5"/>'
                f'<rect x="440" y="398" width="12" height="18" rx="4" fill="#4E7A3A" stroke="{INK}" stroke-width="4"/>'
                f'<polygon points="424,440 436,440 430,428" fill="{INK}"/><polygon points="456,440 468,440 462,428" fill="{INK}"/><path d="M424 462 Q446 476 468 462" fill="none" stroke="{INK}" stroke-width="5"/>'),
 11: dict(name='秋楓', bg='#B5541F', bg2='#C76628', hat='beret',
          back=leaf(62, 62, 40, '#E8452F', -20) + leaf(452, 66, 32, '#F2A03A', 25) + leaf(60, 452, 30, '#F2A03A', 160),
          front=scarf('#D2322F') + leaf(450, 450, 40, '#E8452F', 15)),
 12: dict(name='聖誕', bg='#1E6B45', bg2='#27805A', hat='santa',
          back=snow(62, 62, 26) + snow(456, 56, 18) + snow(58, 454, 18) + ''.join(f'<circle cx="{x}" cy="{y}" r="5" fill="#FFFFFF"/>' for x, y in [(110, 36), (36, 120), (480, 120), (130, 480)]),
          front=f'<rect x="400" y="410" width="88" height="76" rx="6" fill="#D2322F" stroke="{INK}" stroke-width="6"/><rect x="436" y="410" width="16" height="76" fill="#F6D36B"/>'
                f'<rect x="396" y="402" width="96" height="22" rx="5" fill="#D2322F" stroke="{INK}" stroke-width="6"/><path d="M444 402 Q420 376 426 396 Q434 404 444 402 Q468 376 462 396 Q454 404 444 402" fill="#F6D36B" stroke="{INK}" stroke-width="4"/>'),
}

def svg(m):
    d = M[m]; g = [132, 215, 297, 380]
    grid = ''.join(f'<line x1="{x}" y1="132" x2="{x}" y2="380" stroke="{INK}" stroke-width="11"/><line x1="132" y1="{x}" x2="380" y2="{x}" stroke="{INK}" stroke-width="11"/>' for x in g)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">'
            f'<rect width="512" height="512" fill="{d["bg"]}"/><circle cx="256" cy="256" r="236" fill="{d["bg2"]}"/>'
            + d['back'] +
            f'<rect x="88" y="88" width="336" height="336" rx="30" fill="{BOARD}" stroke="{INK}" stroke-width="10"/>' + grid +
            f'<circle cx="{BX}" cy="{BY}" r="44" fill="#1B1E22" stroke="{INK}" stroke-width="10"/>'
            f'<circle cx="{WX}" cy="{WY}" r="42" fill="#FFFFFF" stroke="{INK}" stroke-width="11"/>'
            + (HATS[d['hat']] if d['hat'] else '') + d['front'] + '</svg>')

def layers(m):  # 開場動畫用：背景層（底色＋四角裝飾）、上層（帽子＋右下道具），棋盤和棋子由網頁自己畫
    d = M[m]; head = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">'
    under = head + f'<rect width="512" height="512" fill="{d["bg"]}"/><circle cx="256" cy="256" r="236" fill="{d["bg2"]}"/>' + d['back'] + '</svg>'
    over = head + (HATS[d['hat']] if d['hat'] else '') + d['front'] + '</svg>'
    return under, over

def shot(html_path, png, w, h):
    subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
                    f'--window-size={w},{h}', f'--screenshot={png}', 'file://' + html_path], check=True, capture_output=True)

for m in M:
    s = svg(m); n = f'icon-m{m:02d}'
    u, o = layers(m)
    open(os.path.join(OUT, f'splash-m{m:02d}-under.svg'), 'w').write(u)
    open(os.path.join(OUT, f'splash-m{m:02d}-over.svg'), 'w').write(o)
    open(os.path.join(OUT, n + '.svg'), 'w').write(s)
    h = os.path.join(OUT, n + '.html')
    open(h, 'w').write(f'<html><body style="margin:0">{s}</body></html>')
    p512 = os.path.join(OUT, n + '-512.png'); shot(h, p512, 512, 512); os.remove(h)
    for sz in (192, 180):
        subprocess.run(['sips', '-z', str(sz), str(sz), p512, '--out', os.path.join(OUT, f'{n}-{sz}.png')], check=True, capture_output=True)

# 樣稿：12 款排兩列，下面寫月份與節日
cells = ''.join(f'<figure style="margin:0;text-align:center"><img src="icon-m{m:02d}.svg" width="200" height="200" style="border-radius:44px;display:block"><figcaption style="font:600 20px PingFang TC,sans-serif;margin-top:8px">{m} 月・{M[m]["name"]}</figcaption></figure>' for m in M)
pv = os.path.join(OUT, 'preview.html')
open(pv, 'w').write(f'<html><body style="margin:0;background:#EFECE4;padding:24px"><div style="display:grid;grid-template-columns:repeat(6,200px);gap:24px 28px">{cells}</div></body></html>')
shot(pv, os.path.join(ROOT, '設計樣稿', '安裝圖示_12個月.png'), 1400, 560); os.remove(pv)
print('ok')
