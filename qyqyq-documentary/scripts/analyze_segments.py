"""Detect speech segments + syllable nuclei in the narration (for forced alignment)."""
import subprocess, sys, json, re
import numpy as np, soundfile as sf
from scipy.signal import find_peaks, butter, sosfiltfilt
src = sys.argv[1]
subprocess.run(['ffmpeg','-y','-v','error','-i',src,'-ar','16000','-ac','1','/tmp/claude-0/s/972578026763/scratchpad/narr16.wav'],check=True)
x, sr = sf.read('/tmp/claude-0/s/972578026763/scratchpad/narr16.wav')
sos = butter(4,[300,3000],btype='band',fs=sr,output='sos')
xb = sosfiltfilt(sos,x)
hop = int(0.01*sr)
e = np.array([np.sqrt(np.mean(xb[i:i+2*hop]**2)+1e-12) for i in range(0,len(xb)-2*hop,hop)])
db = 20*np.log10(e)
dbs = np.convolve(db,np.ones(5)/5,mode='same')
thr = np.percentile(dbs,95)-25
pk,_ = find_peaks(dbs,height=thr,prominence=2.0,distance=9)
out = subprocess.run(['ffmpeg','-hide_banner','-i',src,'-af','silencedetect=noise=-38dB:d=0.18','-f','null','-'],capture_output=True,text=True).stderr
ss=[float(v) for v in re.findall(r'silence_start: ([\d.]+)',out)]; se=[float(v) for v in re.findall(r'silence_end: ([\d.]+)',out)]
segs=[]; cur=0.0
for a,b in zip(ss,se):
    if a-cur>0.05: segs.append([cur,a])
    cur=b
tot=len(x)/sr
if tot-cur>0.1: segs.append([cur,tot])
res=[]
for a,b in segs:
    n=int(np.sum((pk*0.01>=a)&(pk*0.01<=b)))
    res.append(dict(start=round(a,3),end=round(b,3),nuclei=n))
    print(f'{a:7.2f}-{b:7.2f} dur {b-a:5.2f} nuclei {n:3d}  rate {n/(b-a):4.1f}')
json.dump(dict(duration=tot,segments=res,peaks=(pk*0.01).round(3).tolist()),open(sys.argv[2],'w'),indent=1)
