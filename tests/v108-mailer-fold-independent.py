import numpy as np,itertools as it,json
def polyclip(subject,clip,eps=1e-9):
    cross=lambda a,b:a[0]*b[1]-a[1]*b[0]; signed=lambda pts:sum(cross(pts[i],pts[(i+1)%len(pts)]) for i in range(len(pts)))*.5
    pts=list(subject);sgn=1 if signed(clip)>0 else -1
    for j,c in enumerate(clip):
        if not pts:break
        d=clip[(j+1)%len(clip)]-c;out=[];p=pts[-1];f=sgn*cross(d,p-c)
        for q in pts:
            g=sgn*cross(d,q-c)
            if (f < -eps)!=(g < -eps):out.append(p+(q-p)*f/(f-g))
            if g>=-eps:out.append(q)
            p=q;f=g
        pts=out
    return abs(signed(pts)) if len(pts)>2 else 0
from collections import Counter
def cross_hit(A,B,eps=1e-7):
    na=np.cross(A[1]-A[0],A[2]-A[0]); nb=np.cross(B[1]-B[0],B[2]-B[0]);na/=np.linalg.norm(na);nb/=np.linalg.norm(nb);d=np.cross(na,nb);dn=np.linalg.norm(d);pa=(A-B[0])@nb;pb=(B-A[0])@na
    if dn<eps:
        if max(abs(pa))<eps:
            large=np.argmax(abs(na));poly=lambda C:np.delete(C,large,axis=1);area=polyclip(poly(A),poly(B))
            return ('lap',area/max(abs(na))) if area>eps else ('no',0)
        return ('no',0)
    if min(pa)>=-eps or max(pa)<=eps or min(pb)>=-eps or max(pb)<=eps:return ('no',0)
    def section(C,res):
        zs=[];N=len(C)
        for i in range(N):
            u,v=C[i],C[(i+1)%N]; x,y=res[i],res[(i+1)%N]
            if abs(x)<eps:zs.append(u@d/dn)
            if x*y<0:zs.append((u+(v-u)*x/(x-y))@d/dn)
        return min(zs),max(zs)
    a,b=section(A,pa);c,e=section(B,pb);span=min(b,e)-max(a,c)
    return ('cross',span) if span>eps else ('no',0)
def run(rows):
    cs={}
    for row in rows:
        p={k:np.array(v,dtype=float) for k,v in row['panel'].items()}; hits=[]
        for u,v in it.combinations(p,2):
            kind,q=cross_hit(p[u],p[v]);
            if kind=='cross' or (kind=='lap' and row['t']==100):hits.append((u,v,kind,round(q,3)))
        if hits:cs[row['t']]=hits
    return cs
from pathlib import Path
import gzip,struct,io,sys,math
from PIL import Image
out=Path('artifacts/v108-mailer-fold')
def check_trajectory():
    expected={tuple(sorted(p)) for p in [('front','lid-tuck'),('left','lid-left'),('right','lid-right'),('lid','left-wing'),('lid','right-wing')]+[(u,v) for a in ['left','right'] for u in [a,'lid-'+a] for v in ['front-'+a+'-tab','back-'+a+'-tab']]}
    total=0;result=[]
    for i in range(3):
        with gzip.open(out/f'trajectory-{i}.json.gz','rt') as fh:rows=json.load(fh)
        got=run(rows);assert set(got)=={100},got
        pairs={tuple(sorted(h[:2])) for h in got[100] if h[2]=='lap'};assert pairs==expected and len(got[100])==13,(pairs^expected,got[100])
        count=len(rows)*105;total+=count;result.append({'frames':len(rows),'pairTests':count,'transverseCrossings':0,'finalPairAreasMm2':got[100]})
    (out/'contact.json').write_text(json.dumps({'pairTests':total,'cases':result},indent=2));print('PASS',total,'independent panel-pair intersections; only 13 intended final laps per size')
def readglb(path):
    b=path.read_bytes();magic,ver,length,n,kind=struct.unpack_from('<5I',b);assert magic==0x46546c67 and ver==2 and length==len(b) and kind==0x4e4f534a
    g=json.loads(b[20:20+n]);bin=b[28+n:];return g,bin
def orientation(im):
    rgb=np.asarray(im.convert('RGB')).astype(float);r,g,b=rgb.transpose(2,0,1);red=(r>1.38*g)&(r>1.26*b)&(r>95);blue=(b>1.4*r)&(b>1.15*g)&(b>85)
    yy,xx=np.where(red);by,bx=np.where(blue);assert len(xx)>20 and len(bx)>6,(len(xx),len(bx))
    # Printed L's bottom fourth contains the foot; upper half contains only stem.
    lo,hi=np.percentile(yy,[2,98]);high=xx[yy<lo+.42*(hi-lo)];low=xx[yy>lo+.88*(hi-lo)];dot=[float(np.median(bx)),float(np.median(by))]
    assert np.median(high)+4<dot[0] and np.percentile(low,90)>np.median(high)+8 and dot[1]<lo+.49*(hi-lo),(im.size,dot,np.median(high),np.percentile(low,90),lo,hi)
    stem=int(np.median(high));testY=np.arange(int(lo+.10*(hi-lo)),int(lo+.72*(hi-lo)));continuity=float(np.mean(red[testY,stem]))
    assert continuity>=.97,('visible stripe / occluded outer lid',im.size,stem,continuity)
    return {'stemInkContinuity':continuity,'imageSize':im.size,'redPixels':len(xx),'bluePixels':len(bx),'dotXY':dot,'stemX':float(np.median(high)),'footRightX':float(np.percentile(low,90)),'stemYBounds':[lo,hi]}
def perspective_samples(path,yaw,pitch):
 im=Image.open(path).convert('RGB');w,h=im.size;fl=h/2/math.tan(math.radians(16));cy,sy=math.cos(yaw),math.sin(yaw);cp,sp=math.cos(pitch),math.sin(pitch);v=np.array(im,dtype=float)
 def rgb(u,t):
  U,Y,V=(u-150)/300,30.75/300,(t-100)/300
  X,Z=cy*U-sy*V,sy*U+cy*V;denom=2.6-sp*Y-cp*Z
  return v[int(round(h/2-(cp*Y-sp*Z)*fl/denom-.5)),int(round(w/2+X*fl/denom-.5))]
 red=lambda r,g,b:r>1.38*g and r>1.26*b and r>95
 blue=lambda r,g,b:b>1.4*r and b>1.15*g and b>85
 groups={'redStem':[(u,t)for u in range(21,26,2)for t in range(36,93,2)],'redFoot':[(u,t)for u in range(33,62,2)for t in range(100,105,2)],'blueDot':[(u,t)for u in range(49,60)for t in range(39,50)if(u-54)**2+(t-44)**2<=25],'paper':[(u,t)for u in range(34,62,2)for t in range(61,90,2)]}
 results={}
 for k,pts in groups.items():
  pred=red if k.startswith('red')else blue if k=='blueDot'else lambda *c:not red(*c)and not blue(*c)
  ok=sum(pred(*rgb(x,y)) for x,y in pts);results[k]={'n':len(pts),'ok':int(ok),'ratio':round(ok/len(pts),4)}
 return results

def downloaded():
    g,b=readglb(out/'boxstudio-box.glb');ms={m['name']:m['primitives'][0] for m in g['meshes']};assert len(ms)==15
    def part(i):
        v=g['bufferViews'][i];return b[v.get('byteOffset',0):][:v['byteLength']]
    def attr(prim,key):
        a=g['accessors'][prim['attributes'][key]];assert a['componentType']==5126;return np.frombuffer(part(a['bufferView']),np.dtype('<f4'),offset=a.get('byteOffset',0)).reshape(a['count'],-1)
    expected={'base':[0,-1,0],'lid':[0,1,0],'left':[-1,0,0],'right':[1,0,0],'front':[0,0,-1],'back':[0,0,1]}
    for name,n in expected.items():assert np.allclose(attr(ms[name],'NORMAL'),n,atol=1e-6)
    for prim in ms.values():
        pos=attr(prim,'POSITION').reshape(-1,3,3);N=attr(prim,'NORMAL')[::3];geom=np.cross(pos[:,1]-pos[:,0],pos[:,2]-pos[:,0]);geom/=np.linalg.norm(geom,axis=1)[:,None];assert np.min((geom*N).sum(1))>.9999
    lid=ms['lid'];uv=attr(lid,'TEXCOORD_0');pos=attr(lid,'POSITION');M,res,rank,_=np.linalg.lstsq(np.column_stack((uv,np.ones(len(uv)))),pos,rcond=None);assert rank==3 and np.max(abs(res))<1e-12 and np.allclose(M[:2],[[.300,0,0],[0,0,.200]],atol=1e-7),M
    gap=[1000*(np.mean(pos[:,1])-np.mean(attr(ms[k],'POSITION')[:,1])) for k in ['left-wing','right-wing']];assert np.allclose(gap,[.01,.01],atol=1e-4),gap
    mat=g['materials'][lid['material']];ix=g['textures'][mat['pbrMetallicRoughness']['baseColorTexture']['index']]['source'];im=Image.open(io.BytesIO(part(g['images'][ix]['bufferView'])));im.save(out/'glb-lid.png');ink=orientation(im)
    gp,gb=readglb(out/'boxstudio-scene.glb');assert gp['images'] and len(gp['meshes'])>=15
    oblique={n:perspective_samples(out/n,.6,.45) for n in ['desktop-closed.png','390-closed.png']};assert all(v['ratio']>=.96 for view in oblique.values() for v in view.values()),oblique
    photos={n:orientation(Image.open(out/n)) for n in ['boxstudio-scene.png','desktop-top.png','390-top.png','software-top.png']};result={'frontNormals':expected,'lightGLBPanelCount':len(ms),'sceneGLBMeshCount':len(gp['meshes']),'lidAffineMetresUV1toWorldXYZ':M.tolist(),'depthBiasMm':gap,'embeddedLidTexture':ink,'actualStudioImages':photos,'independentObliqueMmProjection':oblique};(out/'independent.json').write_text(json.dumps(result,indent=2,default=float));print('PASS actual light GLB normals, winding, positions, independent UV and asymmetric embedded print, 3 actual WebGL photos',result)
if __name__=='__main__':
    if '--photos' not in sys.argv:check_trajectory()
    if '--geometry' not in sys.argv:downloaded()
