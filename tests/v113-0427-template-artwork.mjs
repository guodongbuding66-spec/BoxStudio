import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import{createArtworkProjectV71,DESIGN_PRESETS_V71,DESIGN_PRESETS_ALL_V86}from'../src/designTemplatesV71.js';
import{defaultState}from'../src/model.js';
import{generateGeometry,defaultsForTemplate}from'../src/geometry.js';
import{runPreflight}from'../src/preflight.js';
import{clipNew0427AccentV113,fitNew0427TemplateV113}from'../src/templateClip0427V113.js';
import{buildArtworkSourceV86,buildSingleArtworkSvgV86}from'../src/imposedArtworkV86.js';
import{artworkPdfFromSvgV87}from'../src/artworkPdfV87.js';
import{registerFontV74}from'../src/fontSystemV74.js';
import{dielineDocumentFromStateV38}from'../src/dielineCadV38.js';
import{buildDxfV38,buildDielineSvgV38,buildDielinePdfV38}from'../src/productionExportV38.js';
let checks=0,largestAreaError=0,fragments=0;const ok=(v,m)=>{assert.ok(v,m);checks++;};const near=(a,b,m,tol=2e-6)=>{largestAreaError=Math.max(largestAreaError,Math.abs(a-b));ok(Math.abs(a-b)<=tol,m+': '+a+' vs '+b);};
const rows=p=>p.map((a,i)=>[a,p[(i+1)%p.length]]),cross=(a,b)=>a[0]*b[1]-a[1]*b[0],sub=(a,b)=>a.map((x,i)=>x-b[i]),at=(a,b,t)=>a.map((x,i)=>x+t*(b[i]-x)),area=p=>Math.abs(rows(p).reduce((s,[a,b])=>s+cross(a,b),0))/2;
const dedup=a=>a.sort((a,b)=>a-b).filter((a,i,r)=>!i||a-r[i-1]>1e-9);
// Independent area oracle: partition x-axis at all polygon vertices and
// edge crossing abscissas. Vertical slice intervals vary linearly between
// events, so midpoint integration is exact for these straight-line polygons.
// No use of renderer/production triangulation or clipping in the oracle.
function slice(poly,x){const ys=[];for(const[a,b]of rows(poly))if((a[0]<x&&b[0]>x)||(a[0]>x&&b[0]<x))ys.push(a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]));ys.sort((a,b)=>a-b);assert.equal(ys.length%2,0);return ys.filter((_,i)=>!(i%2)).map((y,i)=>[y,ys[2*i+1]]);}
function crossings(a,b,c,d){const u=sub(b,a),v=sub(d,c),q=sub(c,a),den=cross(u,v);if(Math.abs(den)<1e-12)return[];const t=cross(q,v)/den,s=cross(q,u)/den;return t>0&&t<1&&s>0&&s<1?[at(a,b,t)[0]]:[];}
function intersection(a,b){const events=dedup([...a,...b].map(p=>p[0]).concat(rows(a).flatMap(([p,q])=>rows(b).flatMap(([r,s])=>crossings(p,q,r,s)))));let total=0;for(let i=1;i<events.length;i++){const w=events[i]-events[i-1];if(w<=1e-9)continue;const x=(events[i]+events[i-1])/2;
 for(const [a,b]of slice(arguments[0],x))for(const [c,d]of slice(arguments[1],x))total+=w*Math.max(0,Math.min(b,d)-Math.max(a,c));}return total;}
// Independent edge proof: exact ray parity plus distance-to-each-segment
// tolerance; split each candidate line by the containing boundary events.
function inside(p,poly){let odd=false;for(const[a,b]of rows(poly)){const v=sub(b,a),q=sub(p,a),len=v[0]**2+v[1]**2,t=Math.max(0,Math.min(1,(q[0]*v[0]+q[1]*v[1])/len));if(Math.hypot(...sub(p,at(a,b,t)))<1e-6)return true;if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])odd=!odd;}return odd;}
function edgeProof(p,container){const [a,b]=p,r=sub(b,a),events=[0,1];for(const[c,d]of rows(container)){const v=sub(d,c),q=sub(c,a),den=cross(r,v);if(Math.abs(den)>1e-12){let t=cross(q,v)/den,u=cross(q,r)/den;if(t>0&&t<1&&u>=0&&u<=1)events.push(t);}else if(Math.abs(cross(q,r))<1e-7){for(const e of [c,d]){const t=(sub(e,a)[0]*r[0]+sub(e,a)[1]*r[1])/(r[0]**2+r[1]**2);if(t>0&&t<1)events.push(t);}}}const sorted=dedup(events);return inside(a,container)&&inside(b,container)&&sorted.slice(1).every((t,i)=>inside(at(a,b,(t+sorted[i])/2),container));}
const before=JSON.stringify(defaultState),geom=generateGeometry(defaultsForTemplate('fefco-0427')),poly=p=>p.points.map(([x,y])=>[x-p.x,y-p.y]),testPieces=(pieces,source,boundary,m)=>{near(pieces.reduce((s,p)=>s+area(p),0),intersection(source,boundary),m+' exact intersection area');for(const p of pieces){
 ok(area(p)>0,m+' positive piece');ok(rows(p).every(e=>edgeProof(e,source)&&edgeProof(e,boundary)),m+' complete segment containment');
 near(intersection(p,source),area(p),m+' source intersection');near(intersection(p,boundary),area(p),m+' panel intersection');
 }for(let i=0;i<pieces.length;i++)for(let j=0;j<i;j++)near(intersection(pieces[i],pieces[j]),0,m+' no positive overlap');fragments+=pieces.length;};
const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
for(const p of geom.panels.filter(p=>p.points)){const b=poly(p);for(const s of [rect(-1,-1,p.w+.5,p.h+2),rect(-1,p.h*.2,p.w*.4,p.h*.8),rect(p.w*.97,0,p.w*.1,p.h),[[0,0],[p.w,0],[p.w,p.h*.2],[p.w*.25,p.h*.2],[p.w*.25,p.h*.9],[0,p.h*.9]],rect(p.w+2,p.h+2,5,5)]){
 testPieces(clipNew0427AccentV113(s,b),s,b,p.id+' synthetic');}}
const left=geom.panelMap['left-inner'],b=poly(left),bridge=rect(.1,0,.6,left.h),clip=clipNew0427AccentV113(bridge,b);ok(clip.length>=2,'two separated real tongues');testPieces(clip,bridge,b,'gap between disconnected tongues');ok(!clip.some(p=>inside([.3,left.h/2],p)),'notch between tongues never bridged');
assert.throws(()=>clipNew0427AccentV113([[0,0],[10,10],[0,10],[10,0]],b));assert.throws(()=>clipNew0427AccentV113([[0,0],[10,10],[NaN,0]],b));checks+=2;
const legacy=structuredClone(defaultState);legacy.structure={...defaultsForTemplate('fefco-0427')};delete legacy.structure.topologyRevisionV101;const l=JSON.stringify(legacy);ok(fitNew0427TemplateV113(legacy,generateGeometry(legacy.structure))===legacy&&JSON.stringify(legacy)===l,'legacy state not changed');
for(const preset of DESIGN_PRESETS_ALL_V86){const art=createArtworkProjectV71(defaultState,preset.id,{templateId:'fefco-0427'}),g=generateGeometry(art.structure),r=runPreflight(art);ok(r.every(c=>c.severity!=='error')&&r.find(c=>c.title==='对象边界检查').severity==='pass'&&r.find(c=>c.title==='Safe Area 检查').severity==='pass',preset.id+' 0427 preflight');
 for(const p of g.panels.filter(q=>q.points)){const boundary=poly(p),els=art.elements.filter(e=>e.panelId===p.id),fill=els.filter(e=>e.v61PanelFill);ok(fill.length===1,preset.id+' exact single panel fill');near(area(fill[0].points),area(boundary),'fill actual area');for(const e of els){const ink=e.type==='production-polygon'?e.points:rect(e.x,e.y,e.w,e.h);if(e.type!=='production-polygon')ok(!e.r&&ink.flat().every(Number.isFinite),'existing unrotated branded flap artwork');ok(rows(ink).every(q=>edgeProof(q,boundary)),preset.id+'/'+e.id+' actual full boundary');near(intersection(ink,boundary),area(ink),'no ink beyond real flap');}}
}
let oldPresetsCompared=0;if(process.argv[2]){
 const old=await import(pathToFileURL(resolve(process.argv[2],'src/designTemplatesV71.js'))),oldGeo=await import(pathToFileURL(resolve(process.argv[2],'src/geometry.js'))),oldModel=await import(pathToFileURL(resolve(process.argv[2],'src/model.js'))),oldDxf=await import(pathToFileURL(resolve(process.argv[2],'src/productionExportV38.js'))),oldCad=await import(pathToFileURL(resolve(process.argv[2],'src/dielineCadV38.js')));
 const sha=x=>createHash('sha256').update(x).digest('hex');
 for(const preset of DESIGN_PRESETS_V71){const original=old.createArtworkProjectV71(oldModel.defaultState,preset.id,{templateId:'fefco-0427'}),now=createArtworkProjectV71(defaultState,preset.id,{templateId:'fefco-0427'}),g=generateGeometry(now.structure);assert.deepEqual(oldGeo.generateGeometry(original.structure).panels,g.panels);checks++;
  for(const e of original.elements){const p=g.panelMap[e.panelId],out=now.elements.filter(n=>n.id===e.id||n.id.startsWith(e.id+'-clip0427-'));
    if(!p.points){if(e.assetIdV74){const newAsset=now.elements.filter(n=>n.assetIdV74===e.assetIdV74&&n.panelId===e.panelId);assert.equal(newAsset.length,1);assert.deepEqual({...newAsset[0],id:e.id},e);}else assert.deepEqual(out,[e]);checks++;continue;}
    if(e.v61PanelFill){near(area(out[0].points),area(poly(p)),preset.id+' fill');continue;}
    ok(out.every(n=>n.fillColor===e.fillColor&&n.zIndex===e.zIndex&&n.type===e.type),preset.id+' authored color and order');testPieces(out.map(n=>n.points),e.points,poly(p),preset.id+'/'+e.id+' R31 original');
  }
  for(const k of ['buildDxfV38','buildDielineSvgV38','buildDielinePdfV38']){const current={buildDxfV38,buildDielineSvgV38,buildDielinePdfV38}[k];ok(sha(oldDxf[k](oldCad.dielineDocumentFromStateV38(original)))===sha(current(dielineDocumentFromStateV38(now))),preset.id+' same '+k);}
  oldPresetsCompared++;
 }
}
const out='artifacts/v113-0427-template-artwork';await mkdir(out,{recursive:true});
for(const weight of [400,700]){const a=await readFile('assets/fonts-v74/lato-'+weight+'.ttf');registerFontV74('lato',weight,a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength));}
for(const presetId of ['honey','forest']){
 const full=createArtworkProjectV71(defaultState,presetId,{templateId:'fefco-0427'});const all=structuredClone(full);for(const e of all.elements.filter(e=>e.type==='text')){e.fontIdV74='lato';e.fontWeightV79=e.bold?700:400;}
 if(presetId==='honey'){const r=buildArtworkSourceV86(all);ok(!r.ok&&r.errors.some(e=>e.elementId==='v71-title-base'&&e.message.includes('插孔')),'existing receiver safety still blocks unsafe full template text');}
 // Synthetic eligible subset retains all original generated polygon layers plus
 // an explicit known local outline-font title on the lid; no unsafe base text
 // or unrelated system font is silently approximated.
 all.elements=all.elements.filter(e=>e.type==='production-polygon'||e.id==='v71-title-lid');const g=generateGeometry(all.structure),a=buildSingleArtworkSvgV86(all),pdf=await artworkPdfFromSvgV87(a);ok(a.report.receiverSlotsV102.slots.length===4&&a.report.objects.length===all.elements.length,'real registered source all polygon layers and explicit title');ok(pdf.report.resources.receiverClipOperations===all.elements.length&&pdf.report.receiverSlotsV102.status==='verified','real native RGB PDF retains receiver clips');
 await writeFile(out+'/'+presetId+'.svg',a.svg);await writeFile(out+'/'+presetId+'.pdf',pdf.bytes);await writeFile(out+'/'+presetId+'.json',JSON.stringify({panels:g.panels,elements:all.elements,geometry:{width:g.width,height:g.height},record:a.report.receiverSlotsV102,report:a.report},null,2));
}
ok(JSON.stringify(defaultState)===before,'default original state unchanged');await writeFile(out+'/checks.json',JSON.stringify({checks,fragments,largestAreaError,oldPresetsCompared,presets:DESIGN_PRESETS_ALL_V86.length},null,2));console.log('PASS',checks,'template geometry/intersection/registered native checks;',fragments,'proof pieces; max area error',largestAreaError,'mm²; previous exact V71 presets',oldPresetsCompared);
