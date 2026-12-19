import numpy as np
def dilate(m,it=1):
    for _ in range(it):
        p=np.pad(m,1); o=np.zeros_like(m)
        for dy in (0,1,2):
            for dx in (0,1,2): o|=p[dy:dy+m.shape[0],dx:dx+m.shape[1]]
        m=o
    return m
def biggest(m):
    h,w=m.shape; lab=np.zeros((h,w),int); n=0; sizes={}
    for y in range(h):
        for x in range(w):
            if m[y,x] and not lab[y,x]:
                n+=1; st=[(y,x)]; lab[y,x]=n; c=0
                while st:
                    cy,cx=st.pop(); c+=1
                    for dy in (-1,0,1):
                        for dx in (-1,0,1):
                            yy,xx=cy+dy,cx+dx
                            if 0<=yy<h and 0<=xx<w and m[yy,xx] and not lab[yy,xx]:
                                lab[yy,xx]=n; st.append((yy,xx))
                sizes[n]=c
    if not sizes: return m
    b=max(sizes,key=sizes.get); return lab==b
