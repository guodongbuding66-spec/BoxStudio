"""Independently read actual /box and /marks UI downloads (no app imports)."""
import io,json,re,sys
from pathlib import Path
import xml.etree.ElementTree as ET
from PIL import Image
import cairosvg,fitz,numpy as np,zxingcpp
ROOT=Path("artifacts/r34-mark-placement")
NS={"s":"http://www.w3.org/2000/svg"}
PT=72/25.4
reports=[]
def close(a,b,t=.002):
    return len(a)==len(b) and max(abs(x-y) for x,y in zip(a,b))<=t
def translate(group):
    m=re.match(r"^translate\(([-.\d]+)[, ]+([-.\d]+)\)",group.attrib["transform"])
    assert m, group.attrib
    return list(map(float,m.groups()))
def page_mm(page):
    return [page.rect.width/PT,page.rect.height/PT]
def decode(image):
    return {(str(r.format),r.text) for r in zxingcpp.read_barcodes(image)}
for view in (sys.argv[1:] or ["desktop","mobile"]):
 for mode in ["box","marks"]:
    p=ROOT/view
    proof=json.loads((p/(mode+"-proof.json")).read_text())
    prefix="boxstudio-production" if mode=="box" else "boxstudio-mark"
    svgfile=p/mode/(prefix+".svg")
    pdffile=p/mode/(prefix+"-1to1.pdf")
    assert svgfile.stat().st_size==proof["svgBytes"] and pdffile.stat().st_size==proof["pdfBytes"]
    svg=ET.parse(svgfile).getroot()
    assert not any("ui-only" in n.attrib.get("class","") or "data-align-guide" in n.attrib for n in svg.iter())
    expected=[[5,141,100,22],[108,141,100,22]] if mode=="box" else [[81,8,100,22],[8,33,100,22]]
    assert [row["rect"] for row in proof["rows"]]==expected,proof
    ox,oy=proof["origin"]["x"],proof["origin"]["y"]
    width,height=proof["origin"]["page"]
    assert close([float(v) for v in svg.attrib["viewBox"].split()],[0,0,width,height])
    attr="data-element-id" if mode=="box" else "data-mark-object"
    svg_positions=[]
    for row,r in zip(proof["rows"],expected):
        group=svg.find(f".//s:g[@{attr}='{row['id']}']",NS)
        assert group is not None,row
        actual=translate(group)
        assert close(actual,[ox+r[0],oy+r[1]],.001),actual
        assert proof["crn"] in "".join(group.itertext()),(row,group.attrib)
        if mode=="box":
            # The exporter contains the complete actual mark envelope.
            rect=group.find("s:rect",NS)
            assert close([float(rect.attrib["width"]),float(rect.attrib["height"])],r[2:],.001)
        svg_positions.append(actual)
    with fitz.open(pdffile) as pdf:
        assert len(pdf)==1 and close(page_mm(pdf[0]),[width,height])
        page=pdf[0]
        spans=[]
        for block in page.get_text("dict")["blocks"]:
            for line in block.get("lines",[]):
                spans.extend(s for s in line["spans"] if s["text"].strip()==proof["crn"])
        pdf_positions=[]
        for r in expected:
            # Existing plain-font native PDF baseline uses x+3, y+6*1.15.
            # No BoxStudio code imported; locate the real extracted PDF glyph origin.
            wanted=[ox+r[0]+3,oy+r[1]+6.9]
            candidates=[s for s in spans if close([v/PT for v in s["origin"]],wanted)]
            assert len(candidates)==1,(wanted,spans)
            x,y=[v/PT for v in candidates[0]["origin"]]
            bbox=[v/PT for v in candidates[0]["bbox"]]
            assert bbox[0]>=ox+r[0]-.01 and bbox[1]>=oy+r[1]-.01 and bbox[2]<=ox+r[0]+r[2]+.01 and bbox[3]<=oy+r[1]+r[3]+.01,bbox
            pdf_positions.append({"originMm":[x,y],"wantedMm":wanted,"maxErrorMm":max(abs(x-wanted[0]),abs(y-wanted[1])),"bboxMm":bbox})
        codes={}
        if mode=="box":
            barcode=proof["barcode"];r=barcode["rect"];assert r==[25,58,250,80]
            group=svg.find(f".//s:g[@data-element-id='{barcode['id']}']",NS)
            assert group is not None
            bx,by=translate(group);assert close([bx,by],[ox+25,oy+58],.001)
            # Native exported CRN groups really clear the code rectangle by 3mm.
            assert abs(svg_positions[0][1]-(by+r[3])-3)<.001
            assert abs(svg_positions[1][0]-(svg_positions[0][0]+100)-3)<.001
            crop=fitz.Rect(bx*PT,by*PT,(bx+r[2])*PT,(by+r[3])*PT)
            pix=page.get_pixmap(matrix=fitz.Matrix(6/PT,6/PT),clip=crop,alpha=False)
            pdf_codes=decode(np.frombuffer(pix.samples,dtype=np.uint8).reshape(pix.height,pix.width,pix.n))
            # Use the actual received SVG, crop via viewBox, independent Cairo renderer.
            svg.set("viewBox",f"{bx} {by} {r[2]} {r[3]}")
            svg.set("width",f"{r[2]}mm");svg.set("height",f"{r[3]}mm")
            png=cairosvg.svg2png(bytestring=ET.tostring(svg),output_width=int(r[2]*6),output_height=int(r[3]*6))
            svg_codes=decode(np.asarray(Image.open(io.BytesIO(png)).convert("RGB")))
            for name,result in [("PDF",pdf_codes),("SVG",svg_codes)]:
                assert {text for _,text in result}>={"R34-ITEM","R34-QR"},(name,result)
                codes[name]=sorted(result)
        else:
            obstacle=svg.find(".//s:g[@data-mark-object='standalone-obstacle']",NS)
            assert obstacle is not None
            ax,ay=translate(obstacle)
            assert close([ax,ay],[8,8],.001)
            r=obstacle.find("s:rect",NS)
            assert close([float(r.attrib["width"]),float(r.attrib["height"])],[70,22],.001)
            assert abs(svg_positions[0][0]-(ax+70)-3)<.001 and abs(svg_positions[1][1]-(ay+22)-3)<.001
        reports.append({"view":view,"entry":mode,"svgPositionsMm":svg_positions,"pdfPositions":pdf_positions,"decodedCodes":codes})
result={"status":"PASS","nativeFiles":2*len(reports),"nativeTextPositions":2*len(reports),"maxPdfErrorMm":max(row["maxErrorMm"] for r in reports for row in r["pdfPositions"]),"reports":reports}
(ROOT/"native-results.json").write_text(json.dumps(result,indent=2)+"\n")
print("PASS R34 independent actual native files:",json.dumps(result))
