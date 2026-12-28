"""Independent actual SVG/PDF raster comparison of the synthetic R18 proof.
Requires Inkscape, Poppler pdftocairo, Pillow and numpy. Uses no private artwork.
"""
import json, math, subprocess
from pathlib import Path
from PIL import Image, ImageChops
import numpy as np
a = Path("artifacts/v99-mark-transform")
dpi = 254  # independent 10 samples per physical millimetre
subprocess.run(["inkscape", str(a/"native.svg"), "--export-filename="+str(a/"native-svg.png"), "--export-dpi="+str(dpi)],check=True,stdout=subprocess.DEVNULL)
subprocess.run(["pdftocairo","-png","-r",str(dpi),"-singlefile",str(a/"native.pdf"),str(a/"native-pdf")],check=True)
p=json.loads((a/"synthetic-project.json").read_text())
w,h=round(p["artboard"]["width"]*10),round(p["artboard"]["height"]*10)
def rgb(file):
    im=Image.open(file).convert("RGB")
    assert abs(im.width-w)<=1 and abs(im.height-h)<=1, im.size
    return np.array(im.crop((0,0,w,h)))
sv,pd=rgb(a/"native-svg.png"),rgb(a/"native-pdf.png")
mask=lambda rgb: np.min(rgb,axis=2)<190
sm,pm=mask(sv),mask(pd)
def measure(s,p):
    return {"svgInkPixels":int(s.sum()),"pdfInkPixels":int(p.sum()),"inkIoU":float(np.logical_and(s,p).sum()/np.logical_or(s,p).sum())}
whole=measure(sm,pm)
assert whole["inkIoU"] > .95,whole
results=[]
for e in p["elements"]:
    cs=math.cos(e["r"]*math.pi/180); sn=math.sin(e["r"]*math.pi/180)
    cx,cy=e["x"]+e["w"]/2,e["y"]+e["h"]/2
    points=[(cx+cs*x-sn*y,cy+sn*x+cs*y) for x in [-e["w"]/2,e["w"]/2] for y in [-e["h"]/2,e["h"]/2]]
    x,y=max(0,math.floor((min(q[0] for q in points)-3)*10)),max(0,math.floor((min(q[1] for q in points)-3)*10))
    x1,y1=min(w,math.ceil((max(q[0] for q in points)+3)*10)),min(h,math.ceil((max(q[1] for q in points)+3)*10))
    result={"id":e["id"],"degrees":e["r"],"cropPixels":[x,y,x1,y1],**measure(sm[y:y1,x:x1],pm[y:y1,x:x1])}
    assert result["svgInkPixels"]>200 and result["pdfInkPixels"]>200 and result["inkIoU"]>.90,result
    results.append(result)
report={"dpi":dpi,"physicalMm":[w/10,h/10],"whole":whole,"objects":results,"minimumObjectInkIoU":min(q["inkIoU"] for q in results),"syntheticOnly":True,"note":"Shape/location mask agreement, not a color-management or physical-print certification."}
(a/"raster-report.json").write_text(json.dumps(report,indent=2))
# Compact side-by-side actual native output proof, not a mocked screenshot.
im=Image.new("RGB",(1600,650),"white")
for i,n in enumerate(["native-svg.png","native-pdf.png"]):
    src=Image.open(a/n).convert("RGB");src.thumbnail((800,650));im.paste(src,(i*800,0))
im.save(a/"native-side-by-side.png")
print("PASS independent native SVG/PDF rotation raster",whole,"minimum object IoU",report["minimumObjectInkIoU"])
