"""Independent 508dpi SVG/PDF mask/physical stroke measurements; synthetic only."""
from pathlib import Path
import json, math, subprocess, tempfile
import numpy as np
from PIL import Image, ImageDraw
A=Path("artifacts/v100-outline-stroke")
data=json.loads((A/"report.json").read_text())
dpi=508; pxmm=20; W,H=120*pxmm,100*pxmm
records=[]; thumbs=[]
def load(p):
    i=Image.open(p).convert("RGB")
    assert abs(i.width-W)<=1 and abs(i.height-H)<=1,i.size
    return i.crop((0,0,W,H))
def render(key,d):
    s=d/(key+"-svg.png");p=d/(key+"-pdf.png")
    subprocess.run(["inkscape",str(A/(key+".svg")),"--export-dpi="+str(dpi),"--export-filename="+str(s)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    subprocess.run(["pdftocairo","-r",str(dpi),"-png","-singlefile",str(A/(key+".pdf")),str(p.with_suffix(""))],check=True,stdout=subprocess.DEVNULL)
    return load(s),load(p)
def measure(img,el):
    # On local top edge midpoint: independent mathematical normal; sample
    # raster luminance in 0.005mm increments, bilinear interpolation.
    arr=np.asarray(img,dtype=float).mean(axis=2)
    a=el["r"]*math.pi/180; cx=el["x"]+el["w"]/2;cy=el["y"]+el["h"]/2
    ss=np.arange(-4,4.00001,.005)
    X=(cx-math.sin(a)*(-el["h"]/2+ss))*pxmm-.5
    Y=(cy+math.cos(a)*(-el["h"]/2+ss))*pxmm-.5
    ix,iy=np.floor(X).astype(int),np.floor(Y).astype(int);ux,uy=X-ix,Y-iy
    ink=((1-ux)*(1-uy)*arr[iy,ix]+ux*(1-uy)*arr[iy,ix+1]+(1-ux)*uy*arr[iy+1,ix]+ux*uy*arr[iy+1,ix+1])<128
    assert ink.any()
    return float(np.sum(ink)*.005)
def iou(s,p):
    a=np.asarray(s).min(axis=2)<128;b=np.asarray(p).min(axis=2)<128
    return float(np.logical_and(a,b).sum()/np.logical_or(a,b).sum())
def thumb(i):
    # Actual same physical page; no image cropping based on inferred object.
    i.thumbnail((300,250));return i.copy()
with tempfile.TemporaryDirectory(prefix="r19-physical-outline-") as td:
    d=Path(td)
    for m in data["metrics"]:
        k=m["key"]; s,p=render(k,d)
        sw,pw=measure(s,m["element"]),measure(p,m["element"])
        score=iou(s,p)
        assert abs(sw-m["widthMm"])<.08 and abs(pw-m["widthMm"])<.08,(k,sw,pw)
        assert abs(sw-pw)<.06 and score>.95,(k,sw,pw,score)
        records.append({"key":k,"angleDeg":m["angle"],"requestedMm":m["widthMm"],"svgMeasuredMm":sw,"pdfMeasuredMm":pw,"inkIoU":score})
        if m["widthMm"]==1.23:thumbs.append((k,thumb(s),thumb(p)))
    legacy={}
    for angle in [0,.1]:
        s,p=render("legacy-"+str(angle),d);el={"x":40,"y":42,"w":40,"h":16,"r":angle}
        sw,pw=measure(s,el),measure(p,el)
        expected=.6*25.4/72 if angle==0 else .6
        assert abs(sw-.6)<.08 and abs(pw-expected)<.08,(angle,sw,pw)
        legacy[str(angle)]={"svgMeasuredMm":sw,"pdfMeasuredMm":pw,"expectedPdfMm":expected,"inkIoU":iou(s,p)}
        if angle==0:thumbs.insert(0,("Legacy 0 deg (unchanged .6pt PDF)",thumb(s),thumb(p)))
    # Native-rendered contact sheet, not composited fake art.
    sheet=Image.new("RGB",(640,36+len(thumbs)*290),"#eaecf0")
    dr=ImageDraw.Draw(sheet);dr.text((22,10),"Real SVG @508 dpi",fill="#18212f");dr.text((342,10),"Real PDF @508 dpi",fill="#18212f")
    for idx,(k,s,p) in enumerate(thumbs):
        y=36+idx*290;dr.text((22,y),k,fill="#18212f");sheet.paste(s,(15,y+23));sheet.paste(p,(325,y+23))
    sheet.save(A/"native-stroke-comparison.png")
report={"dpi":dpi,"physicalMm":[120,100],"testCount":len(records),"normalized":records,"legacyIntentional":legacy,"minNormalizedInkIoU":min(r["inkIoU"] for r in records),"maxCrossFormatWidthDifferenceMm":max(abs(r["svgMeasuredMm"]-r["pdfMeasuredMm"]) for r in records),"syntheticOnly":True,"note":"Continuous 0.005 mm centerline-normal measurement, 0.05 mm raster pitch, intended geometry/physical-width comparison only; no printing-device or CMYK color certification."}
(A/"raster-report.json").write_text(json.dumps(report,indent=2))
print("PASS R19 real independent SVG/PDF physical stroke",len(records),"normalized fixtures",report["minNormalizedInkIoU"],"min IoU",report["maxCrossFormatWidthDifferenceMm"],"max physical delta; legacy",legacy)
