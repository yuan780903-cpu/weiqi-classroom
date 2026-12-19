import gzip, numpy as np, re
class R:
    def __init__(s,path):
        s.t=gzip.open(path,'rt').read().split(); s.i=0
    def s_(s): v=s.t[s.i]; s.i+=1; return v
    def n(s): return int(s.s_())
    def f(s,k): a=np.array(s.t[s.i:s.i+k],dtype=np.float32); s.i+=k; return a
def conv(r):
    name=r.s_(); ky,kx,ic,oc,dy,dx=[r.n() for _ in range(6)]
    w=r.f(ky*kx*ic*oc).reshape(ky,kx,ic,oc).transpose(3,2,0,1).copy()  # OIHW
    return dict(name=name,w=w,dil=dy)
def bn(r):
    name=r.s_(); c=r.n(); eps=float(r.s_()); hs=r.n(); hb=r.n()
    mean=r.f(c); var=r.f(c); scale=r.f(c) if hs else np.ones(c,np.float32); bias=r.f(c) if hb else np.zeros(c,np.float32)
    a=scale/np.sqrt(var+eps); b=bias-mean*a
    return dict(name=name,a=a.astype(np.float32),b=b.astype(np.float32))
def act(r): return r.s_()
def matmul(r):
    name=r.s_(); ic,oc=r.n(),r.n(); return dict(name=name,w=r.f(ic*oc).reshape(ic,oc))
def matbias(r):
    name=r.s_(); c=r.n(); return dict(name=name,b=r.f(c))
def load(path):
    r=R(path); m={}
    m['name']=r.s_(); m['version']=r.n(); m['nin']=r.n(); m['nglob']=r.n()
    r.s_(); nb=r.n(); m['C']=r.n(); mid,reg,dil,gp=[r.n() for _ in range(4)]
    m['conv1']=conv(r); m['ginput']=matmul(r); m['blocks']=[]
    for _ in range(nb):
        kind=r.s_(); b={'kind':kind,'name':r.s_()}
        if kind=='ordinary_block':
            b['bn1']=bn(r); act(r); b['c1']=conv(r); b['bn2']=bn(r); act(r); b['c2']=conv(r)
        elif kind=='gpool_block':
            b['bn1']=bn(r); act(r); b['c1a']=conv(r); b['c1b']=conv(r); b['bn1b']=bn(r); act(r); b['c1r']=matmul(r); b['bn2']=bn(r); act(r); b['c2']=conv(r)
        else: raise Exception(kind)
        m['blocks'].append(b)
    m['tbn']=bn(r); act(r)
    r.s_(); m['p1']=conv(r); m['g1']=conv(r); m['g1bn']=bn(r); act(r); m['g2']=matmul(r); m['p1bn']=bn(r); act(r); m['p2']=conv(r); m['ppass']=matmul(r)
    r.s_(); m['v1']=conv(r); m['v1bn']=bn(r); act(r); m['v2']=matmul(r); m['v2b']=matbias(r); act(r); m['v3']=matmul(r); m['v3b']=matbias(r); m['sv3']=matmul(r); m['sv3b']=matbias(r); m['own']=conv(r)
    assert r.i==len(r.t),(r.i,len(r.t))
    return m
def conv2d(x,w):  # x C,H,W ; w O,I,k,k
    O,I,k,_=w.shape; p=k//2; C,H,W=x.shape
    xp=np.zeros((C,H+2*p,W+2*p),np.float32); xp[:,p:p+H,p:p+W]=x
    out=np.zeros((O,H,W),np.float32)
    for dy in range(k):
        for dx in range(k):
            out+=np.einsum('oi,ihw->ohw',w[:,:,dy,dx],xp[:,dy:dy+H,dx:dx+W])
    return out
def affine(x,l): return x*l['a'][:,None,None]+l['b'][:,None,None]
relu=lambda x: np.maximum(x,0)
def gpool(x):
    H,W=x.shape[1:]; s=(np.sqrt(H*W)-14.0)*0.1; mean=x.mean((1,2)); return np.concatenate([mean,mean*s,x.max((1,2))])
def vpool(x):
    H,W=x.shape[1:]; d=np.sqrt(H*W)-14.0; mean=x.mean((1,2)); return np.concatenate([mean,mean*d*0.1,mean*(d*d*0.01-0.1)])
def forward(m,sp,gl):
    x=conv2d(sp,m['conv1']['w'])+(gl@m['ginput']['w'])[:,None,None]
    for b in m['blocks']:
        a=relu(affine(x,b['bn1']))
        if b['kind']=='ordinary_block': r=conv2d(a,b['c1']['w'])
        else:
            r=conv2d(a,b['c1a']['w']); g=relu(affine(conv2d(a,b['c1b']['w']),b['bn1b'])); r=r+(gpool(g)@b['c1r']['w'])[:,None,None]
        x=x+conv2d(relu(affine(r,b['bn2'])),b['c2']['w'])
    t=relu(affine(x,m['tbn']))
    p=conv2d(t,m['p1']['w']); g=relu(affine(conv2d(t,m['g1']['w']),m['g1bn'])); pg=gpool(g)
    p=relu(affine(p+(pg@m['g2']['w'])[:,None,None],m['p1bn'])); pol=conv2d(p,m['p2']['w']); pas=pg@m['ppass']['w']
    v=relu(affine(conv2d(t,m['v1']['w']),m['v1bn'])); vp=vpool(v)
    v2=relu(vp@m['v2']['w']+m['v2b']['b']); val=v2@m['v3']['w']+m['v3b']['b']; sv=v2@m['sv3']['w']+m['sv3b']['b']; own=conv2d(v,m['own']['w'])
    return pol,pas,val,sv,own
if __name__=='__main__':
    m=load('b10.txt.gz'); print(m['name'],m['version'],m['C'],[b['kind'][0] for b in m['blocks']])
    for k in ['conv1','p1','g1','p2','v1','own']: print(k,m[k]['w'].shape)
    for k in ['ginput','g2','ppass','v2','v3','sv3']: print(k,m[k]['w'].shape)
    n=9; sp=np.zeros((22,n,n),np.float32); gl=np.zeros(19,np.float32)
    sp[0]=1; sp[2,4,4]=1; sp[9,4,4]=1; sp[19]=1
    pol,pas,val,sv,own=forward(m,sp,gl)
    lg=np.concatenate([pol[0].ravel(),pas[:1]]); lg[4*9+4]=-1e9; pr=np.exp(lg-lg.max()); pr/=pr.sum()
    np.set_printoptions(precision=6,suppress=True,linewidth=200); print(pr[:81].reshape(9,9)); print('pass',pr[81])
    e=np.exp(val-val.max()); e/=e.sum(); print('win(pla=W)',e, 'sv',sv); print(np.tanh(own[0])[4])
