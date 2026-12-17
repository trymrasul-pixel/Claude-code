import json, re, sys
sys.path.insert(0,'scripts')
from script_kk import PARAGRAPHS, syl
words=[]
for pi,p in enumerate(PARAGRAPHS):
    for w in p.split():
        if w in ('—',): 
            words[-1]['punct']=True; continue
        words.append(dict(w=w,p=pi,s=syl(w),punct=bool(re.search(r'[.,!—:]$',w))))
print('total script syllables', sum(w['s'] for w in words), 'words', len(words))
for pi,p in enumerate(PARAGRAPHS): print(pi, syl(p), p[:50])

seg=json.load(open('assets/work/segments.json'))
S=seg['segments']; K=len(S); W=len(words)
ratio=sum(s['nuclei'] for s in S)/sum(w['s'] for w in words)
import math
INF=1e18
pre=[0]
for w in words: pre.append(pre[-1]+w['s'])
dp=[[INF]*(W+1) for _ in range(K+1)]; bk=[[0]*(W+1) for _ in range(K+1)]
dp[0][0]=0
for k in range(1,K+1):
    nk=S[k-1]['nuclei']
    for b in range(1,W+1):
        pen_b = 0 if (b==W or words[b-1]['punct']) else 3.0
        for a in range(max(0,b-30),b):
            if dp[k-1][a]>=INF: continue
            c=(ratio*(pre[b]-pre[a])-nk)**2/(nk+3)+pen_b
            if dp[k-1][a]+c<dp[k][b]: dp[k][b]=dp[k-1][a]+c; bk[k][b]=a
b=W; spans=[]
for k in range(K,0,-1):
    a=bk[k][b]; spans.append((a,b)); b=a
spans.reverse()
out=[]
for k,(a,b) in enumerate(spans):
    txt=' '.join(w['w'] for w in words[a:b])
    s=S[k]; out.append(dict(start=s['start'],end=s['end'],text=txt,paragraph=words[a]['p'],script_syl=pre[b]-pre[a],nuclei=s['nuclei'],w0=a,w1=b))
    print(f"{s['start']:6.2f}-{s['end']:6.2f} [{s['nuclei']:2d}/{pre[b]-pre[a]:2d}] P{words[a]['p']} {txt}")
print('cost',dp[K][W])
json.dump(dict(words=words,phrases=out),open('assets/work/alignment.json','w'),ensure_ascii=False,indent=1)
