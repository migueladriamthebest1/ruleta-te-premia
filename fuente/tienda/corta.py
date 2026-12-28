import glob,cv2,numpy as np
D=glob.glob('/tmp/claude-tool-results/*/')[0]
R=[('sdhztn',253,679),('fbb6u2',252,678),('x8uu2h',235,678),('9wr8fo',268,695),('4ogdu4',237),('zeqgov',270,713),('67zwc1',287,745),('1sxyym',336,796),('fd6nbz',388,813),('h43j83',237,662),('emwinv',219,661),('pwrx52',235,696),('gbf12g',286,712),('llx9bj',268,711),('e2m9rp',237,680),('d3rti0',236,679),('4818mw',253,696),('a5bzb4',269,729),('lau6yq',320,780),('loi4he',237,680),('zdt4gt',253)]
n=0;C=[]
im=cv2.imread(glob.glob(D+'*xc0jpy*')[0])
for y in(27,703):
    for x in(27,288,549,810):C.append(cv2.resize(im[y:y+194,x:x+196],(256,256),interpolation=cv2.INTER_CUBIC))
for r in R:
    im=cv2.imread(glob.glob(D+f'*{r[0]}*')[0])
    for y in r[1:]:
        for x in(393,563,734,905):C.append(cv2.resize(im[y+12:y+138,x+1:x+127],(256,256),interpolation=cv2.INTER_LANCZOS4))
for i,c in enumerate(C):cv2.imwrite(f'p/{i:03d}.png',c)
S=[]
for i,c in enumerate(C):
    c=cv2.resize(c,(118,118),interpolation=cv2.INTER_AREA);cv2.putText(c,str(i),(2,14),0,.5,(0,0,255),1);S.append(c)
while len(S)%17:S.append(np.full((118,118,3),200,np.uint8))
cv2.imwrite('hoja.png',np.vstack([np.hstack(S[i:i+17]) for i in range(0,len(S),17)]));print(len(C))
