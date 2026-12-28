"""Offline independent consumer, reads delivered native ZIP/GLB, not BoxStudio JS."""
from pathlib import Path
from zipfile import ZipFile
from io import BytesIO
from collections import Counter, defaultdict
import json, math, struct
import fitz
from PIL import Image

out=Path('artifacts/v101-corrugated')
entries=[]
def loops(edges):
    adj=defaultdict(set)
    for a,b in edges: adj[a].add(b);adj[b].add(a)
    assert all(len(v)==2 for v in adj.values())
    seen=set();result=[]
    for origin in adj:
        if origin in seen: continue
        pts=[];p=origin;prev=None
        while p not in seen:
            seen.add(p);pts.append(p);n=next(k for k in adj[p] if k!=prev);prev,p=p,n
        assert p==origin
        result.append(pts)
    return result
def area(pts):return abs(sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(pts,pts[1:]+pts[:1]))/2)
def canonical(a,b):return tuple(sorted((tuple(a),tuple(b))))
for id,expectedL,expectedW,nCuts,nHinges in [('fefco-0427',302.1,203.6,80,18),('fefco-0203',404.5,304.5,44,12)]:
    with ZipFile(out/(id+'-four-formats.zip')) as archive:
        pdf=archive.read('dieline.pdf');dxf=archive.read('dieline.dxf');jpg=archive.read('dimension-proof.jpg')
        assert pdf==archive.read('dieline.ai')
        with Image.open(BytesIO(jpg)) as picture:
            assert picture.format=='JPEG' and max(picture.size)==2800
            pixels=picture.size
        strings=dxf.decode().splitlines();pairs=list(zip(strings[::2],strings[1::2]));assert ('9','$INSUNITS') in pairs and pairs[pairs.index(('9','$INSUNITS'))+1]==('70','4')
        lines=[]
        for i,t in enumerate(pairs):
            if t!=('0','LINE'):continue
            entity={}
            for k,v in pairs[i+1:]:
                if k=='0':break
                entity[k]=v
            lines.append((entity['8'],(float(entity['10']),float(entity['20'])),(float(entity['11']),float(entity['21']))))
        counts=Counter(x[0] for x in lines);assert counts['CUT']==nCuts and counts['CREASE']==nHinges
        cuts=sorted(loops([(a,b) for layer,a,b in lines if layer=='CUT']),key=area,reverse=True)
        assert len(cuts)==(5 if id.endswith('0427') else 1)
        doc=fitz.open(stream=pdf,filetype='pdf');page=doc[0]
        assert not page.get_images() and len(doc)==1
        paths=page.get_drawings();assert len(paths)==len(lines)
        pathsMm=[]
        for path in paths:
            [item]=path['items'];assert item[0]=='l' and path['type']=='s'
            vals=[[v*25.4/72 for v in p] for p in item[1:]];pathsMm.append(canonical(*vals))
        # Match to nearest undirected, unordered production segment; removing
        # matches ensures no duplicated stroke silently replaces another one.
        targets=[canonical(a,b) for k,a,b in lines];maxErr=0
        for a,b in pathsMm:
            def error(pair):
                return min(max(math.dist(a,pa),math.dist(b,pb)) for pa,pb in [pair,pair[::-1]])
            j=min(range(len(targets)),key=lambda i:error(targets[i]));e=error(targets.pop(j));assert e<.001,(id,e);maxErr=max(maxErr,e)
        assert not targets
        glb=(out/(id+'-folded.glb')).read_bytes(); magic,version,total,jsLength,kind=struct.unpack_from('<5I',glb)
        assert magic==0x46546c67 and version==2 and total==len(glb) and kind==0x4e4f534a
        gl=json.loads(glb[20:20+jsLength]);start=28+jsLength
        meshNote={}
        if id.endswith('0427'):
            base=next(m for m in gl['meshes'] if m['name']=='base')
            assert len(base['primitives'])==3
            acc=gl['accessors'][base['primitives'][0]['attributes']['TEXCOORD_0']]
            view=gl['bufferViews'][acc['bufferView']];fmt='<'+str(acc['count']*2)+'f'
            vals=struct.unpack_from(fmt,glb,start+view.get('byteOffset',0)+acc.get('byteOffset',0));uv=[(a,b) for a,b in zip(vals[::2],vals[1::2])]
            actual=sum(area(uv[i:i+3])*expectedW*expectedL for i in range(0,len(uv),3));removed=expectedW*expectedL-actual
            independent=sum(area(r) for r in cuts[1:])
            assert abs(removed-independent)<.004,(removed,independent)
            meshNote={'receiverAreaFromActualDxfMm2':independent,'omittedAreaFromActualGlbFrontUvMm2':removed}
        entry={'template':id,'muPdfPathCount':len(paths),'dxfLayerCounts':dict(counts),'matchedActualPdfDxfMaxEndpointErrorMm':maxErr,'actualClosedCutLoops':len(cuts),'jpgPixels':pixels,'glbMeshCount':len(gl['meshes']),**meshNote}
        entries.append(entry);print(json.dumps(entry,ensure_ascii=False))
(out/'independent.json').write_text(json.dumps(entries,ensure_ascii=False,indent=2))
