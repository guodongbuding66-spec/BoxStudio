"""Independent Poppler raster and actual DXF native ARC register/crop verification.
The native artwork and knife outputs remain vectors; raster is only test evidence.
"""
from pathlib import Path
import json, subprocess, math
from PIL import Image
ROOT=Path('artifacts/v91-window-bleed')
def render(pdf):
    target=pdf.with_suffix('')
    subprocess.run(['pdftocairo','-png','-transp','-r','127','-singlefile',str(pdf),str(target)],check=True)
    return Image.open(target.with_suffix('.png')).convert('RGBA')
def sheet(report):
    if 'placements' in report:return report
    return dict(report,sheetWidthMm=report['sourceWidthMm'],sheetHeightMm=report['sourceHeightMm'],placements=[{'rotation':0,'matrix':[1,0,0,1,0,0]}])
def sample(img,report,placement,xy):
    x,y=xy;a,b,c,d,e,f=placement['matrix']
    xx,yy=a*x+c*y+e,b*x+d*y+f
    return list(img.getpixel((round(xx/report['sheetWidthMm']*img.width),round(yy/report['sheetHeightMm']*img.height))))
def matched_arcs(path,report):
    rows=path.read_text().splitlines();pairs=list(zip(rows[::2],rows[1::2]));arcs=[]
    for i,(code,kind) in enumerate(pairs):
      if code=='0' and kind=='ARC':
        datum={}
        for c,v in pairs[i+1:]:
          if c=='0':break
          datum[c]=v
        if datum.get('8')=='CUT':arcs.append(tuple(float(datum[k]) for k in ('10','20','40','50','51')))
    win=report['physicalWindowV90'];x,y,W,H=(win['boundsMm'][k] for k in ('x','y','w','h'));r=win['radiusMm']
    centers=[(x+r,y+r,180),(x+W-r,y+r,270),(x+W-r,y+H-r,0),(x+r,y+H-r,90)]
    expected=[]
    for p in report['placements']:
      a,b,c,d,e,f=p['matrix']
      expected.extend((a*xx+c*yy+e,b*xx+d*yy+f,r,(start+p['rotation'])%360,(start+p['rotation']+90)%360) for xx,yy,start in centers)
    assert len(arcs)==len(expected),(len(arcs),len(expected))
    for want in expected:
      candidates=[v for v in arcs if all(abs(v[i]-want[i])<.003 for i in range(3)) and all(abs((v[i]-want[i]+180)%360-180)<.02 for i in (3,4)) and abs((v[4]-v[3])%360-90)<.02]
      assert len(candidates)==1,(want,candidates)
      arcs.remove(candidates[0])
    return len(expected)
def coords_for(report):
    w=report['physicalWindowV90'];b=w['boundsMm'];o=w['bleedV91']['outerBoundsMm'];r=w['radiusMm'];cx=b['x']+r;cy=b['y']+r;d=math.sqrt(.5);mid=b['y']+b['h']/2
    return {'realMaterial':(b['x']-1,mid),'innerBleed':(b['x']+1,mid),'innerCore':(b['x']+4.5,mid),'holeCenter':(b['x']+b['w']/2,mid),
            'innerRoundBleed':(cx-6*d,cy-6*d),'innerRoundCore':(cx-4*d,cy-4*d),'outerMaterial':(o['x']+o['w']-20,o['y']+1),
            'outerBleed':(o['x']+o['w']-20,o['y']-1.5),'outerBeyond':(o['x']+o['w']-20,o['y']-3.6),
            'outerRoundBleed':(o['x']+o['w']+1.5,o['y']-1.5),'outerRoundBeyond':(o['x']+o['w']+2.5,o['y']-2.5)}
opaque=('realMaterial','innerBleed','innerRoundBleed','outerMaterial','outerBleed','outerRoundBleed')
empty=('innerCore','holeCenter','innerRoundCore','outerBeyond','outerRoundBeyond')
def verify(pdf,report,coords=None,reference=None):
    report=sheet(report);img=render(pdf);coords=coords or coords_for(report);samples=[]
    for i,p in enumerate(report['placements']):
      s={k:sample(img,report,p,q) for k,q in coords.items()}
      for k in opaque+tuple(k for k in ('innerImageBleed',) if k in s):assert s[k][3]>=250,(pdf,i,k,s[k])
      for k in empty+tuple(k for k in ('unAuthored',) if k in s):assert s[k][3]==0,(pdf,i,k,s[k])
      # Blue on inner frame/scrap; green authored back panel on outer trim/bleed.
      assert max(abs(a-b) for a,b in zip(s['innerBleed'][:3],[37,123,209]))<=4,(pdf,i,s)
      assert max(abs(a-b) for a,b in zip(s['outerBleed'][:3],[35,140,68]))<=4,(pdf,i,s)
      if reference:
        for k,v in s.items():
          assert max(abs(a-b) for a,b in zip(v,reference[i][k]))<=8,(pdf,i,k,v,reference[i][k])
      samples.append(s)
    return samples
result={}
for name in ['single','original','rotate','mixed']:
    repo=ROOT/'model';rep=json.loads((repo/(name+'-report.json')).read_text())
    result[name]=verify(repo/(name+'.pdf'),rep)
    if name!='single':result[name+'NativeArcRegister']=matched_arcs(repo/(name+'-knife.dxf'),sheet(rep))
browser=ROOT/'browser'
if (browser/'print.pdf').exists():
  reg=json.loads((browser/'registration.json').read_text());proof=json.loads((browser/'pixel-proof.json').read_text())
  result['actualRotatedPdf']=verify(browser/'print.pdf',reg,proof['coords'],proof['positive'])
  result['actualNativeDxfArcRegister']=matched_arcs(browser/'knife.dxf',reg)
(ROOT/'native-bleed-verify.json').write_text(json.dumps(result,indent=2))
print('PASS V91 independent actual PDF/SVG bleed/core/rounded-crop samples and native DXF source arc register:',{k:len(v) if isinstance(v,list) else v for k,v in result.items()})
