"""Independent Poppler / Inkscape 254 dpi comparison. Run model/browser tests first."""
import os
import tempfile
import subprocess
import json
from pathlib import Path
from PIL import Image
import numpy as np

root=Path("artifacts/v87-artwork-pdf")
with tempfile.TemporaryDirectory(prefix="boxstudio-v87-render-") as work:
    env={**os.environ,"XDG_CONFIG_HOME":work,"XDG_CACHE_HOME":work}
    report={}
    for stem in [root/"single",root/"rotated",root/"cross-jpeg",root/"browser/ui-sheet"]:
        if not stem.with_suffix(".pdf").exists():
            if stem.name=="ui-sheet":
                continue
            raise FileNotFoundError(stem)
        subprocess.run(["pdftocairo","-png","-transp","-r","254","-singlefile",str(stem)+".pdf",str(stem)+"-pdf"],check=True)
        subprocess.run(["inkscape",str(stem)+".svg","--export-background-opacity=0","--export-dpi=254","--export-filename="+str(stem)+"-svg.png"],env=env,check=True,capture_output=True)
        a=np.array(Image.open(str(stem)+"-pdf.png").convert("RGBA"))
        b=np.array(Image.open(str(stem)+"-svg.png").convert("RGBA"))
        assert abs(a.shape[0]-b.shape[0])<=1 and abs(a.shape[1]-b.shape[1])<=1,(a.shape,b.shape)
        # Poppler ceil-to-pixel may add one final row/column; both use the same
        # physical 10px/mm origin. Compare only the actual common artboard.
        h,w=min(a.shape[0],b.shape[0]),min(a.shape[1],b.shape[1]);a=a[:h,:w];b=b[:h,:w]
        a0=a[:,:,3].astype(np.float32);b0=b[:,:,3].astype(np.float32)
        pa=a[:,:,:3].astype(np.float32)*a0[:,:,None]/255
        pb=b[:,:,:3].astype(np.float32)*b0[:,:,None]/255
        diff=np.abs(pa-pb).mean(axis=2);da=np.abs(a0-b0)
        stats={"width":w,"height":h,"meanPremultipliedRgbDifference":float(diff.mean()),
            "meanAlphaDifference":float(da.mean()),"fractionPixelRgbDifferenceGt6":float((diff>6).mean()),
            "actualTransparentPixelFraction":float((a0==0).mean()),"actualInkPixelFraction":float((a0>0).mean()),
            "svgInkPixelFraction":float((b0>0).mean())}
        assert stats["meanPremultipliedRgbDifference"]<.25 and stats["meanAlphaDifference"]<.25 and stats["fractionPixelRgbDifferenceGt6"]<.01,stats
        assert stats["actualTransparentPixelFraction"]>.3 and stats["actualInkPixelFraction"]>.02,stats
        assert a[0,0,3]==0 and a[-1,-1,3]==0,"unpainted page must stay transparent"
        # Direct evidence, not a threshold-only log.
        Image.fromarray(np.uint8(np.clip(diff*6,0,255))).save(str(stem)+"-difference.png")
        details=subprocess.check_output(["pdfinfo",str(stem)+".pdf"],text=True)
        images=subprocess.check_output(["pdfimages","-list",str(stem)+".pdf"],text=True)
        assert "PDF version:     1.7" in details and ("jpeg" in images if stem.name=="cross-jpeg" else "smask" in images),details+"\n"+images
        rows=[line.split() for line in images.splitlines()[2:] if line.strip()]
        ids={tuple(r[10:12]) for r in rows}
        stats["imageObjectIds"]=sorted([list(x) for x in ids])
        assert len(ids)==1,images # repeated copies / bleed use same underlying image ID
        report[str(stem.relative_to(root))]=stats
    region=json.loads((root/"barcode-region.json").read_text())
    # Render only the actual PDF code at physical 10px/mm, not a recreated code.
    x=max(0,round((region["x"]-5)*10));y=max(0,round((region["y"]-5)*10))
    subprocess.run(["pdftocairo","-png","-r","254","-singlefile","-x",str(x),"-y",str(y),"-W",str(round((region["w"]+10)*10)),"-H",str(round((region["h"]+10)*10)),str(root/"barcode.pdf"),str(root/"barcode-render")],check=True)
    (root/"pixel-results.json").write_text(json.dumps({"status":"PASS","method":"Independent Poppler PDF / Inkscape SVG, both 254 dpi, RGBA premultiplied comparison","samples":report},indent=2))
    print("PASS external PDF/SVG independent raster comparison",json.dumps(report))
