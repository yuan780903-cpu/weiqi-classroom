import numpy as np, base64, json, kgmodel
m=kgmodel.load('b10.txt.gz'); parts=[]
def cw(l): parts.append(l['w'].transpose(2,3,1,0).ravel())   # OIHW -> H,W,I,O
def bn(l): parts.append(l['a']); parts.append(l['b'])
def mm(l): parts.append(l['w'].ravel())
cw(m['conv1']); mm(m['ginput']); kinds=[]
for b in m['blocks']:
    bn(b['bn1'])
    if b['kind']=='ordinary_block': kinds.append(0); cw(b['c1'])
    else: kinds.append(1); cw(b['c1a']); cw(b['c1b']); bn(b['bn1b']); mm(b['c1r'])
    bn(b['bn2']); cw(b['c2'])
bn(m['tbn']); cw(m['p1']); cw(m['g1']); bn(m['g1bn']); mm(m['g2']); bn(m['p1bn']); cw(m['p2']); mm(m['ppass'])
cw(m['v1']); bn(m['v1bn']); mm(m['v2']); parts.append(m['v2b']['b']); mm(m['v3']); parts.append(m['v3b']['b']); mm(m['sv3']); parts.append(m['sv3b']['b']); cw(m['own'])
blob=np.concatenate(parts).astype(np.float32); print('floats',blob.size,'max',np.abs(blob).max())
h=blob.astype(np.float16); print('fp16 err',np.abs(h.astype(np.float32)-blob).max())
arch=dict(C=128,reg=96,gp=32,kinds=kinds,k1=5,n=int(blob.size))
wasm=base64.b64encode(open('conv.wasm','rb').read()).decode()
open('kata.js','w').write('window.KATA='+json.dumps(dict(arch=arch,wasm=wasm,w=base64.b64encode(h.tobytes()).decode()))+';')
import os; print(os.path.getsize('kata.js'))
