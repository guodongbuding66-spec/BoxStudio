"""Independent native PDF raster / actual DXF arc checks, no screenshot used as output."""
from pathlib import Path
import json, subprocess, math
from PIL import Image
ROOT=Path('artifacts/v90-window-artwork')
def render(pdf):
    target=pdf.with_suffix('')
    subprocess.run(['pdftocairo','-png','-transp','-r','127','-singlefile',str(pdf),str(target)],check=True)
    return Image.open(target.with_suffix('.png')).convert('RGBA')
def at(img,report,placement,x,y):
    a,b,c,d,e,f=placement['matrix']
    xx,yy=a*x+c*y+e,b*x+d*y+f
    return img.getpixel((round(xx/report['sheetWidthMm']*img.width),round(yy/report['sheetHeightMm']*img.height)))
def matched_arcs(path,report):
    rows=path.read_text().splitlines();pairs=list(zip(rows[::2],rows[1::2]));arcs=[]
    for i,(code,kind) in enumerate(pairs):
      if code=='0' and kind=='ARC':
        datum={}
        for c,v in pairs[i+1:]:
          if c=='0':break
          datum[c]=v
        if datum.get('8')=='CUT':arcs.append(tuple(float(datum[k]) for k in ('10','20','40','50','51')))
    w=report['physicalWindowV90'];x,y,W,H=(w['boundsMm'][k] for k in ('x','y','w','h'));r=w['radiusMm']
    # V38 native DXF stores the exact SVG/production document numeric XY
    # origin (unflipped Y). CAD viewers may present a different Y-axis orientation.
    centers=[(x+r,y+r,180),(x+W-r,y+r,270),(x+W-r,y+H-r,0),(x+r,y+H-r,90)]
    expected=[]
    for p in report['placements']:
      a,b,c,d,e,f=p['matrix']
      expected.extend((a*xx+c*yy+e,b*xx+d*yy+f,r,(start+p['rotation'])%360,(start+p['rotation']+90)%360) for xx,yy,start in centers)
    assert len(arcs)==len(expected), (len(arcs),len(expected))
    for expected_arc in expected:
      candidates=[v for v in arcs if all(abs(v[i]-expected_arc[i])<.003 for i in range(3)) and all(abs((v[i]-expected_arc[i]+180)%360-180)<.02 for i in (3,4)) and abs((v[4]-v[3])%360-90)<.02]
      assert len(candidates)==1,(expected_arc,candidates)
      arcs.remove(candidates[0])
    return len(expected)
def verify(path,name,report,p=None,reference=None):
    img=render(path)
    w=report['physicalWindowV90'];x,y,W,H=(w['boundsMm'][k] for k in ('x','y','w','h'));r=w['radiusMm']
    samples=[]
    for i,placement in enumerate(report['placements']):
      points={'hole':(x+W/2,y+H/2),'roundedVoid':(x+r,y+r),'roundedCornerInk':(x+.5,y+.5),'blue':((p['x']+8,p['y']+65) if p else (x-5,y+H/2))}
      if p:points['image']=(p['x']+130,p['y']+65)
      s={k:at(img,report,placement,*q) for k,q in points.items()}
      assert s['hole'][3]==0 and s['roundedVoid'][3]==0,(name,i,s)
      assert s['roundedCornerInk'][3]>=250 and s['blue'][3]>=250,(name,i,s)
      assert all(abs(s['blue'][k]-v)<=4 for k,v in enumerate((37,123,209))),s
      if reference:
        for key,rgba in s.items():
          if rgba[3]:
            assert max(abs(a-b) for a,b in zip(rgba,reference[i][key]))<=7,(name,i,key,rgba,reference[i][key])
      samples.append(s)
    return samples
mixed=json.loads((ROOT/'model/mixed-report.json').read_text())
result={'mixedModelPdf':verify(ROOT/'model/mixed.pdf','mixed',mixed)}
browser=ROOT/'browser'
if (browser/'print.pdf').exists():
  reg=json.loads((browser/'registration.json').read_text());proof=json.loads((browser/'pixel-proof.json').read_text())
  result['rotatedBrowserPdf']=verify(browser/'print.pdf','rotated',reg,proof['fixture']['p'],proof['pixel'])
  result['actualDxfArcCenters']=matched_arcs(browser/'knife.dxf',reg)
(ROOT/'native-pixel-verify.json').write_text(json.dumps(result,indent=2))
print('PASS V90 independent PDF transparent hole / rounded corner / colored ink on',len(result['mixedModelPdf']),'mixed model copies; actual rotated UI samples',len(result.get('rotatedBrowserPdf',[])),'DXF true arc centers',result.get('actualDxfArcCenters',0))
