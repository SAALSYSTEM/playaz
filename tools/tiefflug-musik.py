"""IKARUS • original score for TIEFFLUG, 120 BPM. Numpy + Scipy + ffmpeg."""
import numpy as np
from scipy import signal
from scipy.io.wavfile import write
import subprocess as sp,tempfile,os
sr=32000
rng=np.random.default_rng(216)
tau=np.pi*2
s=np.zeros((sr*88,2))
send=s.copy()
def noise(n):return rng.normal(size=n)
def freq(m):return 440*2**((m-69)/12)
def wave(t):return np.sin(t*tau)
def tone(n):return np.arange(int(n*sr))/sr
def filt(y,hz,kind='lowpass',p=2):return signal.sosfilt(signal.butter(p,hz,btype=kind,fs=sr,output='sos'),y)
def put(at,a,v=.2,p=0,wet=.3):
    i=round(at*sr); n=min(len(a),len(s)-i)
    if n<=0:return
    q=a[:n,None]*np.sqrt([1-p,1+p])*v
    s[i:i+n]+=q; send[i:i+n]+=q*wet
def env(t,atk,rel,hold=0):
    return (1-np.exp(-t/atk))*np.exp(-np.maximum(t-hold,0)/rel)*np.clip((t[-1]-t)*55,0,1)
def boom(at,vol=1,fill=False):
    t=tone(1.7)
    a=wave(44*t-1.42*np.exp(-42*t)-2*np.exp(-8*t))
    x=wave(75*t-1.35*np.exp(-32*t))*.45+wave(116*t-1*np.exp(-18*t))*.22
    put(at,(a*env(t,.002,.21)+x*env(t,.001,.12)+filt(noise(len(t)),2600)*env(t,.0009,.025)*.52)*vol,.64,0,.2)
    if not fill:
        put(at+.016,filt(noise(len(t)),[75,190],'bandpass')*env(t,.004,.43),1.25*vol,.1,.7)
def hit(at,v):
    t=tone(.7)
    a=wave(159*t-2*np.exp(-17*t))*.58*env(t,.001,.074)
    a+=filt(noise(len(t)),[510,7400],'bandpass')*env(t,.0004,.099)*.54
    put(at,np.tanh(1.2*a),.38*v,-.05,.47)
def rise(at,d,v):
    t=tone(d+2.7)
    a=np.minimum(t/d,1)**2.4*np.exp(-np.maximum(0,t-d)*2.65)
    for pan in (-.72,.72):
        n=noise(len(t))
        put(at,(filt(n,[260,2500],'bandpass')+.35*filt(n,[4000,7500],'bandpass')*a)*a,v,pan,.9)
    put(at,wave(38*t+75*t*t/d)*a,.14,0,.25)
def tick(at,v,p):
    t=tone(.15); put(at,filt(noise(len(t)),6800,'highpass')*env(t,.0007,.024),v,p,.16)
def bass(at,k,d,v):
    t=tone(d+.13);f=freq(k)
    a=wave(f*t)+.34*wave(f*2*t)+.20*wave(f*3*t)+.105*wave(f*4.005*t)
    put(at,np.tanh(a*1.6)*env(t,.009,.038,d-.05),v,0,.055)
def strings(at,k,d,v,p,short=False):
    t=tone(d+(.3 if short else 1.45));f=freq(k)
    a=np.zeros_like(t)
    for det in [1.003,.998,1.0002]:
        phase=f*t*det+.047*wave(t*rng.uniform(3.9,5.1)+rng.random())+rng.random()
        a+=sum(wave(phase*j)/(j**.82) for j in range(1,11))
    if short:
        a=filt(a,1860)*env(t,.025,.113,d*.3)
    else:
        a=filt(a,1600)*env(t,.29,.45,d-.14)*(.86+.14*wave(1.985*t+.7))
    put(at,a*.315,v,p,.64)
def brass(at,k,d,v):
    t=tone(d+1.5); f=freq(k)
    b=np.zeros_like(t)
    for det in [.995,1.001,1.004]:
        ph=t*f*det+.145*np.exp(-t*9)+.021*wave(t*5)
        b+=sum(wave(ph*h)*np.exp(-(.42+np.exp(-t*8))*h) for h in range(1,10))
    put(at,np.tanh(b*.72)*env(t,.076,.45,d*.8),v,-.16,.65)
def pluck(at,k,v,p=0):
    t=tone(2.4); f=freq(k)
    a=(wave(t*f)+.46*wave(t*2.002*f)*np.exp(-t*5)+.26*wave(t*3.012*f)*np.exp(-t*9)+.17*wave(t*4.12*f)*np.exp(-t*15))*env(t,.006,.42,.045)
    put(at,a,v,p,.78);put(at+.375,a,.36*v,-p+.09,.76);put(at+.75,a,.15*v,p,.76)
# D minor, Bbmaj9, F, C sus, rising strings
chords={0:[26,50,53,57,64],1:[34,46,53,57,60],2:[29,48,53,57,65],3:[36,48,52,55,62],4:[31,46,50,55,62],5:[33,49,52,57,64]}
line=[0,0,0,0,1,1,2,2,3,3,0,0,1,3, 0,1,2,3,0,1,4,5,1,1,3,5, 0,0,1,1,2,2,3,3,4,1,3,5, 0,0,0]
theme=[(0,69,1.5),(1.5,72,.5),(2,74,2),(4,77,1.5),(5.5,76,.5),(6,74,1.7),(8,72,2.4),(10.5,69,.8),(11.5,72,1.2),(13,67,2.4)]
for at in [0,20,48,52,68]:
    for off,key,d in theme:
        if at==48 and off>3:break
        pluck(at+off,key,.12 if at<48 else .165,.28)
        if at>=52 and at+off<76:brass(at+off,key-12,d,.133)
for b,idx in enumerate(line):
    a=2*b; c=chords[idx]; root=c[0]; intensity=0 if b<2 else 1 if b<14 else 2 if b<26 else 3 if b<38 else 0
    if b==24:intensity=1
    if b==25:intensity=0
    for j,k in enumerate(c[1:]):
        strings(a+.015*j,k,2.07,.111+(intensity*.012),[-.6,.5,-.35,.4][j])
    if intensity>=2:
        for j,k in enumerate(c[1:4]):strings(a+.016*j,k+12,1.96,.053,[.68,-.65,.14][j])
    if b==0 or (b%2==0 and b<38) or b in (13,25,37):
        brass(a,root+12,1.37,.19)
    if intensity==0:
        if b in [0,38]:boom(a,1.32)
        bass(a,root,1.85,.21)
        continue
    for j in range(8):
        if b==37 and j>4:break
        if b>=6 or j%2==0:
            bass(a+j*.25,root+([0,12,0,0,0,12,0,12][j] if intensity>=2 else 0),.194 if b>=6 else .38,.238 if j%2==0 else .153)
        if intensity>=2 or b>=8:
            strings(a+j*.25+.007,c[[1,2,1,3,2,1,3,2][j]],.15,.122 if j%2 else .165,(-1)**j*.45,True)
        if intensity==3:
            pluck(a+j*.25,c[[2,4,3,4,3,2,1,3][j]]+12,.054,-.52)
        if intensity>=2:
            tick(a+.25*j,.05 if j%2 else .028,(-1)**j*.4)
            if intensity==3:tick(a+.25*j+.127,.024,.22)
    if b<24 or b>25:
        boom(a,1.02 if b%2==0 else .86)
        if b>4:boom(a+.76,.67,True)
        if b>8:hit(a+1.0,1.03)
        if intensity>=2:boom(a+1.50,.72,True)
        if b in [7,11,13,17,21,23,29,33,35,36]:
            for j in range(4):boom(a+1.49+.125*j,.36+j*.12,True)
        if intensity==3:
            boom(a+.49,.63,True);hit(a+.502,.51);hit(a+1.51,.64)
for at in [3.95,15.95,27.98,39.97,51.98,67.98,75.96]:
    rise(max(0,at-3.85),3.85,.138)
for j in range(8):boom(49+j*.25,.3+j*.09,True)
for at,k in [(76,69),(76.75,72),(77.5,74),(79,81)]:pluck(at,k,.16)
for j in range(2):
    tt=tone(3.8); ir=noise(len(tt))*env(tt,.043,.62)
    ir=filt(ir,[220,4700],'bandpass'); ir[:1000]=0
    ir/=np.linalg.norm(ir)
    s[:,j]+=signal.oaconvolve(send[:,j],ir)[:len(s)]*.75
s=filt(s.T[0],26,'highpass')[:,None]*[1,0]+filt(s.T[1],26,'highpass')[:,None]*[0,1]
s=np.tanh(s*.92)*.87
s[80*sr:]*=np.clip(1-np.arange(8*sr)/sr/3.5,0,1)[:,None]
with tempfile.TemporaryDirectory() as td:
    path=os.path.join(td,'score.wav');write(path,sr,np.asarray(s[:84*sr]*32767,dtype='int16'))
    sp.run(['ffmpeg','-loglevel','error','-y','-i',path,'-ar','44100','-c:a','libmp3lame','-b:a','160k','-metadata','title=Ikarus','-metadata','artist=PlaySaal','public/spiele/tiefflug/ikarus.mp3'],check=True)
