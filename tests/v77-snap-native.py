"""Read real V77 UI downloads independently; no BoxStudio renderer imports."""
from pathlib import Path
import json, re
import xml.etree.ElementTree as ET
import fitz
root = Path("artifacts/v77")
proof = json.loads((root / "snap-proof.json").read_text())
mm = proof["expected"]
rect_mm = [mm["x"], mm["y"], mm["x"]+mm["w"], mm["y"]+mm["h"]]
ns = {"s": "http://www.w3.org/2000/svg"}
svg = ET.parse(root / "downloads/boxstudio-mark.svg").getroot()
assert not any("ui-only" in n.attrib.get("class", "") or "data-align-guide" in n.attrib for n in svg.iter())
g = svg.find(".//s:g[@data-mark-object='snap-target']", ns)
transform = re.fullmatch(r"translate\(([-.\d]+) ([-.\d]+)\)", g.attrib["transform"])
r = g.find("s:rect", ns)
x, y = map(float, transform.groups())
svg_coords = [x, y, x+float(r.attrib["width"]), y+float(r.attrib["height"])]
assert max(abs(a-b) for a,b in zip(svg_coords,rect_mm)) < .001
a = proof["expected"]["artboard"]
assert [float(v) for v in svg.attrib["viewBox"].split()] == [0.,0.,float(a["width"]),float(a["height"])]
assert svg.attrib["width"].endswith("mm") and svg.attrib["height"].endswith("mm")
assert float(svg.attrib["width"][:-2])==a["width"] and float(svg.attrib["height"][:-2])==a["height"]
assert svg.find(".//s:g[@data-mark-object='rich']",ns) is not None
assert any(n.attrib.get("data-font-v74")=="playfair" and n.attrib.get("fill")=="#933266" for n in svg.iter())
pt_per_mm = 72/25.4
with fitz.open(root/"downloads/boxstudio-mark-1to1.pdf") as pdf:
    assert len(pdf)==1
    page=pdf[0]
    assert abs(page.rect.width/pt_per_mm-a["width"])<.001
    assert abs(page.rect.height/pt_per_mm-a["height"])<.001
    # Find actual stroked vector rectangle by geometry and type, not a guessed
    # content string or raster bounding box. No emitted guide or overlay.
    candidates=[]
    drawings=page.get_drawings()
    # The original actual mixed rich text is "BOX PREMIUM": no whitespace
    # glyph paint, exactly three black Lato and seven purple Playfair fills.
    # Confirm PDF has actual native glyph vector fills, not just a header.
    def same_color(d, rgb):
        return d.get("fill") is not None and max(abs(a-b/255) for a,b in zip(d["fill"],rgb))<.002
    purple=sum(same_color(d,(147,50,102)) for d in drawings)
    black=sum(same_color(d,(17,17,17)) for d in drawings)
    assert (purple,black)==(7,3),(purple,black)
    for d in drawings:
        if d["type"] not in ("s","fs") or len(d["items"])!=1 or d["items"][0][0]!="re":
            continue
        coords=[float(v)/pt_per_mm for v in d["items"][0][1]]
        if abs(coords[2]-coords[0]-mm["w"])<.002 and abs(coords[3]-coords[1]-mm["h"])<.002:
            candidates.append(coords)
    assert len(candidates)==1, candidates
    pdf_coords=candidates[0]
    max_error=max(abs(a-b) for a,b in zip(pdf_coords,rect_mm))
    assert max_error<.002,(pdf_coords,rect_mm,max_error)
result={"status":"PASS","expectedRectMm":rect_mm,"svgRectMm":svg_coords,"pdfRectMm":pdf_coords,"maxPdfCoordinateErrorMm":max_error,"observedGestures":len(proof["observations"]),"nativeGlyphFills":{"purple":purple,"black":black}}
(root/"snap-native-results.json").write_text(json.dumps(result,indent=2)+"\n")
print("PASS V77 independent native SVG/PDF rectangle:",json.dumps(result))
