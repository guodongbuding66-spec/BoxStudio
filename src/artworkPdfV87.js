import {receiverProcessBleedV105} from './receiverProcessBleedV105.js';
import {genuineLocalTransformV103} from './iccCmykV88.js';
import {assertReceiverRecordShapeV102,receiverClearanceV102} from './receiverInkV102.js';
// Registered, ink-only native PDF. Uses precisely the already checked V86 SVG
// geometry and placement matrices, not the composite/dieline PDF serializer.
import {buildSingleArtworkSvgV86,buildImposedArtworkV86,prepareArtworkFontsV86} from './imposedArtworkV86.js';
import {PDF_MM_V87,failPdfV87,numberV87,formatV87 as f,numbersV87,parseInkXmlV87,parseTransformV87,identityV87,mulV87,nodeGeometryV87,pathPdfV87,pathBoundsV87} from './artworkPdfGeometryV87.js';
import {decodePdfImageV87,compressPdfV87} from './artworkPdfImagesV87.js';
import {createCodeAuditV89,clipBoundsV89,transformedBoundsV89} from './technicalCodeInksV89.js';
import {newCmykTransparencyStatsV89,transparencyPolicyV89,isolatedLocalBoundsV89} from './cmykTransparencyV89.js';
import {createNamedSpotAuditV91,pdfSpotNameV91} from './namedSpotInksV91.js';
import {validateWindowBleedV91} from './windowBleedV91.js';

const enc=new TextEncoder(),bytes=x=>typeof x==='string'?enc.encode(x):x;
const concat=parts=>{const total=parts.reduce((n,a)=>n+a.length,0);if(total>96*1024*1024)failPdfV87('印刷图文 PDF 超过 96 MB；请拆分项目。');const out=new Uint8Array(total);let i=0;for(const p of parts){out.set(p,i);i+=p.length;}return out;};
const pt=PDF_MM_V87,eq=(a,b,tol=1e-5)=>Math.abs(a-b)<=tol,ref=n=>n+' 0 R';
const vec=a=>a.map(f).join(' '),matrix=m=>vec(m)+' cm',bbox=b=>'['+vec(b)+']';
const attr=(a,k,d)=>a[k]===undefined?d:a[k],num=(a,k,d=0)=>a[k]===undefined?d:numberV87(a[k]),alpha=(a,k,d=1)=>{const v=a[k]===undefined?d:numberV87(a[k]);if(v<0||v>1)failPdfV87('不支持超出范围的 SVG 透明度。');return v;};
// RGB is an explicit output policy. A future verified ICC conversion must replace
// primitive commands AND shading functions / image samples / transparency blend
// spaces consistently; merely renaming DeviceRGB is never a valid CMYK export.
export const ARTWORK_PDF_COLOR_POLICY_V87=Object.freeze({name:'DeviceRGB',pdfX:false,outputIntent:false,patch:(rgb,stroke=false)=>vec(rgb)+' '+(stroke?'RG':'rg')});
const failCmyk=(message)=>{throw Object.assign(new Error(message),{code:'ARTWORK_CMYK_BLOCKED'});};
const geometry=new Set(['path','rect','polygon','polyline','circle','ellipse','line']);
const allowedTags=new Set(['svg','defs','g','use','metadata','clipPath','mask','linearGradient','radialGradient','stop','image',...geometry]);
const presentation=new Set(['fill','fill-opacity','fill-rule','stroke','stroke-opacity','stroke-width','stroke-linecap','stroke-linejoin','stroke-miterlimit','stroke-dasharray','stroke-dashoffset','color']);
const permittedAttrs=new Set(['xmlns','xmlns:xlink','id','width','height','viewBox','x','y','x1','y1','x2','y2','cx','cy','r','fx','fy','fr','rx','ry','d','points','opacity','transform','href','xlink:href','clip-path','clip-rule','clipPathUnits','mask','maskUnits','maskContentUnits','gradientUnits','gradientTransform','spreadMethod','offset','stop-color','stop-opacity','preserveAspectRatio','display','visibility',...presentation]);
const baseStyle={fill:'#000000','fill-opacity':1,'fill-rule':'nonzero',stroke:'none','stroke-opacity':1,'stroke-width':1,'stroke-linecap':'butt','stroke-linejoin':'miter','stroke-miterlimit':4,'stroke-dasharray':'none','stroke-dashoffset':0,color:'#000000'};
const paintRef=s=>/^url\(#([\w:.-]+)\)$/.exec(String(s))?.[1];
function colorV87(raw,current='#000000'){
 let v=String(raw??'none').trim().toLowerCase();if(v==='currentcolor')v=String(current).toLowerCase();if(v==='none'||v==='transparent')return null;
 if(v==='black')v='#000';if(v==='white')v='#fff';
 if(!/^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/.test(v))failPdfV87('图文颜色不是已支持的 RGB 色值：'+v);
 let h=v.slice(1);if(h.length<=4)h=[...h].map(x=>x+x).join('');return{rgb:[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255),alpha:h.length===8?parseInt(h.slice(6,8),16)/255:1};
}
function mm(value){const m=/^([\d.]+)mm$/.exec(value||'');if(!m)failPdfV87('印刷 PDF 缺少明确毫米画板。');return numberV87(m[1]);}
function requireRoot(result){
 const {svg,report,plan}=result||{};if(!report?.registered||!Array.isArray(report.objects)||!report.objects.length||report.errors?.length)failPdfV87('图文未通过配准检查，不能输出印刷 PDF。');
 const root=parseInkXmlV87(svg),a=root.attrs,w=mm(a.width),h=mm(a.height),view=numbersV87(a.viewBox);
 if(a['data-boxstudio-layer']!=='print-artwork-only'||view.length!==4||view[0]!==0||view[1]!==0||!eq(view[2],w)||!eq(view[3],h)||w<=0||h<=0||w>5080||h>5080)failPdfV87('只接受已验证的独立印刷 SVG（画板必须为明确 1:1 mm，且不超过 5080 mm）。');
 const ids=new Map();let count=0;const inspect=(n)=>{if(!allowedTags.has(n.tag))failPdfV87('印刷 PDF 尚不支持 SVG 元素：'+n.tag);if(++count>350000)failPdfV87('图文对象太多。');for(const k of Object.keys(n.attrs))if(!permittedAttrs.has(k)&&!k.startsWith('data-'))failPdfV87('不支持 SVG 属性：'+k);if(n.attrs.id){if(ids.has(n.attrs.id))failPdfV87('图文引用 ID 重复。');ids.set(n.attrs.id,n);}for(const c of n.children)inspect(c);};inspect(root);
 const source=ids.get('v86-source-artwork');if(!source||source.tag!=='g')failPdfV87('缺少已注册的真实源图文。');
 const objectIds=source.children.map(g=>g.attrs['data-v86-source-id']);if(objectIds.length!==report.objects.length||objectIds.some((id,i)=>id!==report.objects[i]?.id)||new Set(objectIds).size!==objectIds.length)failPdfV87('实际印刷对象与配准报告不一致。');
 const win=report.physicalWindowV90,trim=ids.get('v86-trim'),marked=trim?.children.some(n=>n.attrs['data-v90-window-clip']==='true'),outerMarked=ids.get('v86-bleed')?.children.some(n=>n.attrs['data-v91-window-outer-bleed']==='true')||ids.get('v86-outside-trim')?.children.some(n=>n.attrs['data-v91-window-outer-ring']==='true');
 const rec=report.receiverSlotsV102,recPath=trim?.children[0],recMark=trim?.children.some(e=>e.attrs['data-v102-receiver-clip']==='true');
 const recOuter=ids.get('v86-bleed')?.children.some(n=>n.attrs['data-v104-receiver-outer-bleed']==='true')||ids.get('v86-outside-trim')?.children.some(n=>n.attrs['data-v104-receiver-outer-ring']==='true');
 if(rec||recMark||recOuter||['verified-straight-four-receiver-trim','verified-straight-four-receiver-authored-bleed'].includes(report.clipping)){
  const reject=()=>failPdfV87('四插孔报告、实际同源奇偶裁切与关键对象距离不符。');
  try{assertReceiverRecordShapeV102(rec);}catch(e){failPdfV87(e.message);}
  const b=rec.actualBleedMm,bb=rec.bleedV104;
  const rclip=(id,d,k,even)=>{const n=ids.get(id),p=n?.children[0];return n?.tag==='clipPath'&&Object.keys(n.attrs).length===2&&n.attrs.clipPathUnits==='userSpaceOnUse'&&n.children.length===1&&p.tag==='path'&&!p.children.length&&Object.keys(p.attrs).length===(even?4:2)&&p.attrs.d===d&&p.attrs[k]==='true'&&(!even||p.attrs['clip-rule']==='evenodd'&&p.attrs['fill-rule']==='evenodd');};
  if(b?(!rclip('v86-bleed',bb.outerBleedPathD,'data-v104-receiver-outer-bleed',false)||!rclip('v86-outside-trim',bb.outerRingPathD,'data-v104-receiver-outer-ring',true)):recOuter)reject();
  if(!recMark||win||outerMarked||report.actualBleedMm!==b||report.clipping!==(b?'verified-straight-four-receiver-authored-bleed':'verified-straight-four-receiver-trim')||trim?.tag!=='clipPath'||trim.attrs.clipPathUnits!=='userSpaceOnUse'||Object.keys(trim.attrs).length!==2||trim.children.length!==1||recPath.tag!=='path'||recPath.attrs.d!==rec.clipPathD||recPath.attrs['clip-rule']!=='evenodd'||recPath.attrs['fill-rule']!=='evenodd'||Object.keys(recPath.attrs).length!==4||recPath.children.length)reject();
  for(const [i,g] of source.children.entries()){
   const obj=report.objects[i],outside=b>0&&!obj.critical,interior=g.children.at(-1),face=interior?.children[0],ref=face?.children[0],fid=/^url\(#(v86-face-\d+|v86-all-faces)\)$/.exec(face?.attrs['clip-path']||'')?.[1],name='v86-object-'+(i+1);
   if(outside){const o=g.children[0],r=o?.children[0],f=r?.children[0],u=f?.children[0],clip=(x,id)=>x?.tag==='g'&&x.children.length===1&&Object.keys(x.attrs).length===1&&x.attrs['clip-path']==='url(#'+id+')';if(!clip(o,'v86-bleed')||!clip(r,'v86-outside-trim')||!clip(f,fid+'-expanded')||ids.get(fid+'-expanded')?.tag!=='clipPath'||u?.tag!=='use'||u.children.length||u.attrs.href!=='#'+name||(u.attrs['xlink:href']??u.attrs.href)!=='#'+name||Object.keys(u.attrs).some(k=>!['href','xlink:href'].includes(k)))reject();}
   if(g.tag!=='g'||g.children.length!==(outside?2:1)||Object.keys(g.attrs).some(k=>!['data-v86-source-id','data-v86-panel'].includes(k))||interior?.tag!=='g'||interior.children.length!==1||Object.keys(interior.attrs).length!==1||interior.attrs['clip-path']!=='url(#v86-trim)'||face?.tag!=='g'||face.children.length!==1||Object.keys(face.attrs).length!==1||!fid||ids.get(fid)?.tag!=='clipPath'||ref?.tag!=='use'||ref.children.length||ref.attrs.href!=='#'+name||(ref.attrs['xlink:href']??ref.attrs.href)!=='#'+name||Object.keys(ref.attrs).some(k=>!['href','xlink:href'].includes(k))||ids.get(name)?.tag!=='g')reject();
   if(obj.critical||['text','notice','generated-code','barcode-qr-group','icon'].includes(obj.type)){
    const cc=obj.receiverClearanceV102;if(!obj.critical||cc?.passed!==true||!obj.bounds||!cc.completeBoundsMm||cc.strokeMarginMm<0||(obj.type==='icon'&&cc.strokeMarginMm<2))reject();
    const b=cc.completeBoundsMm;if(b.minX>obj.bounds.minX||b.maxX<obj.bounds.maxX||b.minY>obj.bounds.minY||b.maxY<obj.bounds.maxY)reject();
    const calc=receiverClearanceV102(b,rec,cc.strokeMarginMm);
    if(!calc.passed||cc.outerPhysicalCutClearanceMm!==calc.outerPhysicalCutClearanceMm||cc.requiredMm!==calc.requiredMm||cc.minimumMm!==calc.minimumMm||!Array.isArray(cc.perSlot)||cc.perSlot.length!==4||calc.perSlot.some((x,i)=>x.id!==cc.perSlot[i]?.id||x.distanceMm!==cc.perSlot[i]?.distanceMm))reject();
   }
  }
 }
 if(win||marked||outerMarked){
  const b=Number(report.actualBleedMm),positive=b>0,failWindow=()=>failPdfV87('物理窗口与实际同源奇偶剪裁、正出血分支或原生路径不一致；禁止图文 PDF。');
  const path=trim?.children[0],valid=win?.schema==='boxstudio.physical-window-ink-v90'&&win.status==='verified'&&win.clipRule==='evenodd'&&win.strictClip===true&&win.actualBleedMm===b&&Number.isFinite(b)&&b>=0&&win.clipPathId==='v86-trim'&&typeof win.clipPathD==='string'&&typeof win.holePathD==='string'&&trim?.tag==='clipPath'&&trim.attrs.clipPathUnits==='userSpaceOnUse'&&trim.children.length===1&&path.tag==='path'&&path.attrs['data-v90-window-clip']==='true'&&path.attrs.d===win.clipPathD&&path.attrs['clip-rule']==='evenodd'&&path.attrs['fill-rule']==='evenodd';
  if(!valid)failWindow();
  try{validateWindowBleedV91({status:'valid',bounds:win.boundsMm,radius:win.radiusMm,panelId:win.panelId},win,b);}catch(e){failPdfV87(e.message);}
  const clipNode=(id,d,marker,even)=>{const n=ids.get(id),p=n?.children[0];return n?.tag==='clipPath'&&n.attrs.clipPathUnits==='userSpaceOnUse'&&n.children.length===1&&p?.tag==='path'&&p.attrs.d===d&&p.attrs[marker]==='true'&&(even?p.attrs['clip-rule']==='evenodd'&&p.attrs['fill-rule']==='evenodd':!p.attrs['clip-rule']&&!p.attrs['fill-rule']);};
  if(positive){const r=win.bleedV91;if(!clipNode('v86-bleed',r.outerBleedPathD,'data-v91-window-outer-bleed',false)||!clipNode('v86-outside-trim',r.outerRingPathD,'data-v91-window-outer-ring',true))failWindow();}
  else if(outerMarked||!win.clipPathD.endsWith(win.holePathD))failWindow();
  const clipped=(n,id)=>n?.tag==='g'&&n.children.length===1&&Object.keys(n.attrs).length===1&&n.attrs['clip-path']==='url(#'+id+')';
  const reference=(n,id)=>n?.tag==='use'&&!n.children.length&&Object.keys(n.attrs).every(k=>k==='href'||k==='xlink:href')&&n.attrs.href==='#'+id&&(n.attrs['xlink:href']??n.attrs.href)==='#'+id&&ids.get(id)?.tag==='g';
  // Every actual source item must traverse its verified trim path exactly
  // once. Any authored outer extension must also traverse both true
  // outward offset and non-overlapping outer ring paths, then its face.
  for(const [i,g] of source.children.entries()){
   const obj=report.objects[i],outside=positive&&!obj.critical,ref='v86-object-'+(i+1);
   if(g.tag!=='g'||g.children.length!==(outside?2:1)||Object.keys(g.attrs).some(k=>!['data-v86-source-id','data-v86-panel'].includes(k)))failWindow();
   const interior=g.children.at(-1),face=interior?.children[0],faceId=/^url\(#(v86-face-\d+|v86-all-faces)\)$/.exec(face?.attrs['clip-path']||'')?.[1];
   if(!clipped(interior,'v86-trim')||!faceId||!clipped(face,faceId)||ids.get(faceId)?.tag!=='clipPath'||!reference(face.children[0],ref))failWindow();
   if(outside){const o=g.children[0],ring=o?.children[0],f=ring?.children[0],expanded=faceId+'-expanded';if(!clipped(o,'v86-bleed')||!clipped(ring,'v86-outside-trim')||!clipped(f,expanded)||ids.get(expanded)?.tag!=='clipPath'||!reference(f.children[0],ref))failWindow();}
  }
  if(!Number.isFinite(win.criticalContentClearanceMm)||win.criticalContentClearanceMm<0||!Number.isFinite(win.curveClipToleranceMm)||win.curveClipToleranceMm<0)failPdfV87('物理窗口安全间距报告无效。');
  for(const o of report.objects.filter(o=>o.critical||['text','notice','barcode-qr-group','generated-code','icon'].includes(o.type))){
   const clear=o.windowClearanceV90,required=Number(clear?.requiredMm),distance=Number(clear?.conservativeBoundsDistanceMm);
   if(clear?.passed!==true||!Number.isFinite(required)||required+1e-6<win.criticalContentClearanceMm+win.curveClipToleranceMm||!Number.isFinite(distance)||distance<required-.0021)failPdfV87('关键对象 '+o.id+' 缺少真实开窗安全间距核验。');
  }
 }

 let placements=[],sourceW=Number(report.sourceWidthMm),sourceH=Number(report.sourceHeightMm);if(!Number.isFinite(sourceW)||!Number.isFinite(sourceH)||sourceW<=0||sourceH<=0)failPdfV87('源图文尺寸无效。');
 const drawable=root.children.filter(n=>n.tag!=='defs'&&n.tag!=='metadata');
 if(report.schema==='boxstudio.imposed-artwork-v86'){
  const layer=ids.get('v86-print-layer'),rows=report.placements;if(!plan||!Array.isArray(plan.placements)||!Array.isArray(rows)||!rows.length||rows.length!==plan.placements.length||rows.length!==report.count||!eq(w,report.sheetWidthMm)||!eq(h,report.sheetHeightMm)||!eq(w,plan.settings?.width)||!eq(h,plan.settings?.height)||drawable.length!==1||drawable[0]!==layer||layer?.children.length!==rows.length||plan.overLimit)failPdfV87('拼版实际图文与已核验矩阵不一致。');
  if(report.packingMethod==='contour'&&report.clipping==='mapped-panels-cut-bounds')failPdfV87('异形拼版没有已验证的真实裁切轮廓。');
  placements=rows.map((p,i)=>{
   const q=plan.placements[i],g=layer.children[i],use=g?.children[0],m=p.matrix;
   const valid=Array.isArray(m)&&m.length===6&&m.every(Number.isFinite)&&Array.isArray(q?.matrix)&&m.every((v,k)=>eq(v,q.matrix[k]))&&[0,90].includes(p.rotation)&&p.rotation===q.rotation&&p.number===q.number&&String(p.number)===g?.attrs['data-v86-print-copy']&&String(p.rotation)===g?.attrs['data-rotation']&&g.children.length===1&&use.tag==='use'&&use.attrs.href==='#v86-source-artwork'&&(use.attrs['xlink:href']??use.attrs.href)==='#v86-source-artwork'&&parseTransformV87(g.attrs.transform).every((v,k)=>eq(v,m[k]));
   if(!valid||!eq(m[0]*m[3]-m[1]*m[2],1)||!eq(Math.hypot(m[0],m[1]),1)||!eq(Math.hypot(m[2],m[3]),1))failPdfV87('拼版中有未经验证的非刚性矩阵。');return{number:p.number,rotation:p.rotation,matrix:[...m]};
  });
 }else{
  if(report.schema!=='boxstudio.artwork-registration-v86'||drawable.length!==1||drawable[0]!==source||!eq(sourceW,w)||!eq(sourceH,h)||plan)failPdfV87('单张图文与已注册毫米尺寸不一致。');placements=[{number:1,rotation:0,matrix:[...identityV87]}];
 }
 // Unknown attributes/tags on the root/sources are rejected, and no unregistered
 // drawing sibling can introduce a cover-white rectangle or dieline.
 return{root,source,ids,w,h,sourceW,sourceH,placements,report};
}
class PdfDocument {
 constructor(cmyk=null,nativeTransparency=false,spotAudit=null){this.cmyk=cmyk;this.spotAudit=spotAudit;this.spotResources=new Map();this.nativeTransparency=!!cmyk&&nativeTransparency;this.transparencyStats=newCmykTransparencyStatsV89();this.iccId=null;this.objects=[null];this.resources={XObject:new Map(),ExtGState:new Map(),Shading:new Map()};this.gstates=new Map();this.images=new Map();this.shades=new Map();this.stats={vectors:0,cubicSegments:0,clipOperations:0,gradients:0,imagePlacements:0,uniqueImages:[],isolatedForms:0,formInstances:0,physicalWindowClipOperations:0,physicalWindowOuterBleedOperations:0,physicalWindowOuterRingOperations:0};this.pixels=0;}
 add(body){if(this.objects.length>20000)failPdfV87('PDF 资源对象超限。');this.objects.push(bytes(body));return this.objects.length-1;}
 set(n,body){this.objects[n]=bytes(body);}
 async stream(dict,body,{compress=true}={}){let b=bytes(body),filter='';if(compress){const c=await compressPdfV87(b);if(c&&c.length<b.length){b=c;filter=' /Filter /FlateDecode';}}return this.add(concat([bytes('<< '+dict+filter+' /Length '+b.length+' >>\nstream\n'),b,bytes('\nendstream')]));}
 resource(kind,id){const map=this.resources[kind],name=({XObject:'X',ExtGState:'GS',Shading:'Sh'})[kind]+(map.size+1);map.set(name,id);return name;}
 async initColor(){if(this.cmyk){
  this.iccId=await this.stream('/N 4 /Alternate /DeviceCMYK /Range [0 1 0 1 0 1 0 1]',this.cmyk.profileBytes);
  for(const ink of this.spotAudit?.inks||[]){
   const fn=this.add('<< /FunctionType 2 /Domain [0 1] /Range [0 1 0 1 0 1 0 1] /C0 [0 0 0 0] /C1 ['+vec(ink.alternateCmyk)+'] /N 1 >>'),name='BS91SPOT'+(this.spotResources.size+1);
   this.spotResources.set(ink.inkName,{name,definition:'[/Separation '+pdfSpotNameV91(ink.inkName)+' '+this.colorSpace()+' '+ref(fn)+']'});
  }
 }}
 colorSpace(){return this.cmyk?'[/ICCBased '+ref(this.iccId)+']':'/DeviceRGB';}
 patch(rgb,stroke=false){return this.cmyk?'/BS88CMYK '+(stroke?'CS':'cs')+' '+vec(this.cmyk.color(rgb))+' '+(stroke?'SCN':'scn'):ARTWORK_PDF_COLOR_POLICY_V87.patch(rgb,stroke);}
 colorResources(){return this.cmyk?'/ColorSpace << /BS88CMYK '+this.colorSpace()+(this.nativeTransparency?' /DefaultCMYK '+this.colorSpace():'')+[...this.spotResources.values()].map(v=>' /'+v.name+' '+v.definition).join('')+' >> ':'';}
 spotPatch(row,stroke){const res=this.spotResources.get(row.inkName);if(!res)failCmyk('缺少实际命名专色色空间。');return'/'+res.name+' '+(stroke?'CS':'cs')+' '+f(row.tint)+' '+(stroke?'SCN':'scn');}
 groupDict(gray=false){return' /Group << /S /Transparency /I true /K false /CS '+(gray?'/DeviceGray':this.cmyk?this.colorSpace():'/DeviceRGB')+' >>';}
 resourceDict(){return'<< '+this.colorResources()+Object.entries(this.resources).filter(([,m])=>m.size).map(([k,m])=>'/'+k+' << '+[...m].map(([name,id])=>'/'+name+' '+ref(id)).join(' ')+' >>').join(' ')+' >>';}
 gs(a=1,b=1,mask=null,technical=false,spot=null){if(this.cmyk&&!this.nativeTransparency&&(a!==1||b!==1||mask))failCmyk('CMYK 默认仅不透明；请显式启用原生 CMYK 透明混合，或保留 RGB PDF。');if(technical&&(a!==1||b!==1||mask))failCmyk('技术单黑编码必须保持完全不透明及留白挖空。');if(this.nativeTransparency&&(a!==1||b!==1))this.transparencyStats.constantAlphaPaints++;if(spot&&(a!==1||b!==1||mask||technical))failCmyk('命名专色必须为已验证不透明图元且不得覆盖技术码。');const op=spot?spot.overprint?'true':'false':technical||this.nativeTransparency||this.spotAudit?.enabled?'false':null,key=[f(a),f(b),mask??'',technical?'knockout':'',op??''].join(':');if(this.gstates.has(key))return this.gstates.get(key);const id=this.add('<< /Type /ExtGState /ca '+f(a)+' /CA '+f(b)+' /BM /Normal'+(op!==null?' /OP '+op+' /op '+op+' /OPM 0':'')+(mask?' /SMask << /S /Luminosity /G '+ref(mask)+' >>':'')+' >>'),name=this.resource('ExtGState',id);this.gstates.set(key,name);return name;}
 async form(content,b,{isolate=false,gray=false}={}){if(this.cmyk&&isolate&&!this.nativeTransparency)failCmyk('CMYK 默认未启用原生透明组；禁止展平。');const dict='/Type /XObject /Subtype /Form /FormType 1 /BBox '+bbox(b)+' /Resources '+this.resourceDict()+(isolate?this.groupDict(gray):'');const id=await this.stream(dict,content);if(isolate)this.stats.isolatedForms++;return{id,name:this.resource('XObject',id)};}
 async image(src){
  if(this.images.has(src))return this.images.get(src);const im=await decodePdfImageV87(src,{forceRgb:!!this.cmyk});this.pixels+=im.width*im.height;if(this.pixels>40_000_000)failPdfV87('本次 PDF 的独立图像总计超过 4000 万像素，请分批输出。');
  let soft=null;if(this.cmyk&&im.alpha){
   if(!this.nativeTransparency)failCmyk('图像含透明像素；请显式启用原生 CMYK 透明混合，或保留 RGB PDF。不会用白色自动展平。');
   if(im.mode!=='png-exact-8bit')failCmyk('当前 CMYK 仅核验原始 8 位 PNG 直通 alpha；浏览器解码的透明图片保留 RGB PDF，避免预乘或色值误差。');
   this.transparencyStats.softMaskImages++;
  }
  if(im.alpha)soft=await this.stream('/Type /XObject /Subtype /Image /Width '+im.width+' /Height '+im.height+' /ColorSpace /DeviceGray /BitsPerComponent 8 /Interpolate true',im.alpha);
  const samples=this.cmyk?await this.cmyk.image(im.rgb):im.dct||im.rgb,space=this.cmyk?this.colorSpace():'/Device'+(im.dct&&im.channels===1?'Gray':'RGB'),id=await this.stream('/Type /XObject /Subtype /Image /Width '+im.width+' /Height '+im.height+' /ColorSpace '+space+' /BitsPerComponent 8 /Interpolate true'+(soft?' /SMask '+ref(soft):'')+(im.dct?' /Filter /DCTDecode':''),samples,{compress:!im.dct}),name=this.resource('XObject',id);
  const out={name,width:im.width,height:im.height,softMask:Boolean(soft)};this.images.set(src,out);this.stats.uniqueImages.push({width:im.width,height:im.height,sourceMime:im.sourceMime,mode:this.cmyk?'icc-cmyk-8bit-from-'+im.mode:im.mode,colorSpace:this.cmyk?'ICCBased CMYK':im.dct&&im.channels===1?'DeviceGray':'DeviceRGB',softMask:Boolean(soft),storedBytes:im.storedBytes,...(this.cmyk?{convertedBytes:samples.length,pixelDimensionsPreserved:true}:{})});return out;
 }
 finish(w,h,source,placements){
  // Page is intentionally unpainted. CTM converts the canonical y-down mm
  // source to PDF points, then applies exactly each registered rigid matrix.
  const pageContent=['q',matrix([pt,0,0,-pt,0,h*pt]),...placements.flatMap(p=>['q',matrix(p.matrix),'/'+source.name+' Do','Q']),'Q'].join('\n')+'\n';
  this.stats.formInstances=placements.length;
  const pages=this.add(''),page=this.add(''),catalog=this.add(''),info=this.add(this.cmyk?'<< /Producer (BoxStudio V88 Native ICC Artwork) /Title (Registered ink-only artwork - ICCBased CMYK) /Trapped /False >>':'<< /Producer (BoxStudio V87 Native Artwork) /Title (Registered ink-only artwork - RGB) /Trapped /False >>');
  const content=this.add(concat([bytes('<< /Length '+bytes(pageContent).length+' >>\nstream\n'),bytes(pageContent),bytes('endstream')]));
  this.set(page,'<< /Type /Page /Parent '+ref(pages)+' /MediaBox '+bbox([0,0,w*pt,h*pt])+' /CropBox '+bbox([0,0,w*pt,h*pt])+' /Resources << /XObject << /'+source.name+' '+ref(source.id)+' >> '+(this.nativeTransparency?this.colorResources():'')+'>>'+(this.nativeTransparency?this.groupDict():'')+' /Contents '+ref(content)+' >>');
  this.set(pages,'<< /Type /Pages /Kids ['+ref(page)+'] /Count 1 >>');this.set(catalog,'<< /Type /Catalog /Pages '+ref(pages)+' >>');
  const parts=[new Uint8Array([37,80,68,70,45,49,46,55,10,37,226,227,207,211,10])],offsets=[0];let pos=parts[0].length;
  for(let n=1;n<this.objects.length;n++){const head=bytes(n+' 0 obj\n'),body=this.objects[n],tail=bytes('\nendobj\n');offsets[n]=pos;parts.push(head,body,tail);pos+=head.length+body.length+tail.length;}
  const xref=pos,tail='xref\n0 '+this.objects.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+this.objects.length+' /Root '+ref(catalog)+' /Info '+ref(info)+' >>\nstartxref\n'+xref+'\n%%EOF\n';parts.push(bytes(tail));return concat(parts);
 }
}
function styles(node,parent){const s={...parent};for(const k of presentation)if(node.attrs[k]!==undefined)s[k]=node.attrs[k];if(!['evenodd','nonzero'].includes(s['fill-rule']))failPdfV87('无效的填充规则。');return s;}
function byRef(ids,value,tag){const id=paintRef(value),node=ids.get(id);if(!id||!node||(tag&&node.tag!==tag))failPdfV87('图文局部引用无效：'+value);return node;}
function clipOps(n,ctx,mask=false){
 if(mask){if(n.attrs.maskUnits!=='userSpaceOnUse'||n.attrs.maskContentUnits!=='userSpaceOnUse')failPdfV87('仅支持本地矢量白色遮罩。');}
 else if(n.attrs.clipPathUnits&&n.attrs.clipPathUnits!=='userSpaceOnUse')failPdfV87('不支持非毫米坐标剪裁。');
 if(!n.children.length||n.attrs.transform)failPdfV87('剪裁路径为空或变换不支持。');
 const children=n.children;if(children.length>1&&children.some(c=>c.tag==='path'||c.tag==='polyline'||c.tag==='line'))failPdfV87('复杂多路径剪裁合并尚未支持，禁止不准确输出。');
 let rule='nonzero';const rows=[];let bounds=null;for(const c of children){if(!geometry.has(c.tag)||c.attrs.transform||c.attrs['clip-path']||c.attrs.mask||c.children.length)failPdfV87('剪裁含不支持的嵌套结构。');
  if(mask){const fill=colorV87(c.attrs.fill);if(!fill||fill.alpha!==1||fill.rgb.some(v=>v!==1)||alpha(c.attrs,'opacity')!==1||alpha(c.attrs,'fill-opacity')!==1||c.attrs.stroke&&c.attrs.stroke!=='none')failPdfV87('仅支持纯白原生矢量遮罩，复杂透明遮罩需独立 SVG。');}
  const r=c.attrs['clip-rule']??c.attrs['fill-rule']??n.attrs['clip-rule']??'nonzero';if(!['evenodd','nonzero'].includes(r))failPdfV87('无效剪裁规则。');if(children.length===1)rule=r;else if(r==='evenodd'&&c.tag==='path')failPdfV87('多路径奇偶裁切暂不支持。');
  const ops=nodeGeometryV87(c,{positive:children.length>1});rows.push(pathPdfV87(ops));if(ctx.audit?.enabled){const box=transformedBoundsV89(pathBoundsV87(ops),ctx.ctm);if(box)bounds=bounds?{minX:Math.min(bounds.minX,box.minX),minY:Math.min(bounds.minY,box.minY),maxX:Math.max(bounds.maxX,box.maxX),maxY:Math.max(bounds.maxY,box.maxY)}:box;}
 }
 if(ctx.audit?.enabled)ctx.clipBounds=clipBoundsV89(ctx.clipBounds,bounds);ctx.pdf.stats.clipOperations++;if(n.attrs.id==='v86-trim'&&n.children[0].attrs['data-v90-window-clip']==='true'&&rule!=='evenodd')failPdfV87('物理窗口不是实际奇偶剪裁。');return rows.join('\n')+'\n'+(rule==='evenodd'?'W*':'W')+' n';
}
function coordValue(raw,axis,ctx,bounding){const s=String(raw);if(s.endsWith('%')){const x=numberV87(s.slice(0,-1))/100;return bounding?x:x*(axis==='x'?ctx.sourceW:axis==='y'?ctx.sourceH:Math.hypot(ctx.sourceW,ctx.sourceH)/Math.SQRT2);}return numberV87(s);}
function gradientStops(n){
 if(n.children.some(c=>c.tag!=='stop'||c.children.length)||!n.children.length||n.children.length>256)failPdfV87('图文渐变色标无效。');
 const groups=[];let past=0;for(const c of n.children){const s=String(c.attrs.offset??'0'),off=Math.max(past,Math.max(0,Math.min(1,s.endsWith('%')?numberV87(s.slice(0,-1))/100:numberV87(s))));past=off;const color=colorV87(c.attrs['stop-color']??'#000000');if(!color)failPdfV87('渐变无有效色值。');const stop={offset:off,rgb:color.rgb,a:color.alpha*alpha(c.attrs,'stop-opacity')};let last=groups.at(-1);if(last?.offset===off)last.right=stop;else groups.push({offset:off,left:stop,right:stop});}
 if(groups[0].offset>0)groups.unshift({offset:0,left:groups[0].left,right:groups[0].left});
 if(groups.at(-1).offset<1)groups.push({offset:1,left:groups.at(-1).right,right:groups.at(-1).right});
 return groups;
}
async function gradientFunction(pdf,groups,gray=false){
 const intervals=[];
 for(let i=0;i<groups.length-1;i++){const a=groups[i].right,b=groups[i+1].left;
  if(pdf.cmyk&&!gray){const sample=pdf.cmyk.gradient(a.rgb,b.rgb);intervals.push(await pdf.stream('/FunctionType 0 /Domain [0 1] /Range [0 1 0 1 0 1 0 1] /Size ['+sample.samples+'] /BitsPerSample 16 /Order 1 /Encode [0 '+(sample.samples-1)+'] /Decode [0 1 0 1 0 1 0 1]',sample.bytes));}
  else intervals.push(pdf.add('<< /FunctionType 2 /Domain [0 1] /C0 ['+vec(gray?[a.a]:a.rgb)+'] /C1 ['+vec(gray?[b.a]:b.rgb)+'] /N 1 >>'));
 }
 if(intervals.length===1)return intervals[0];return pdf.add('<< /FunctionType 3 /Domain [0 1] /Functions ['+intervals.map(ref).join(' ')+'] /Bounds ['+vec(groups.slice(1,-1).map(x=>x.offset))+'] /Encode ['+intervals.map(()=> '0 1').join(' ')+'] >>');
}
function gradientGeometry(n,ctx,b){
 const a=n.attrs,bounding=(a.gradientUnits??'objectBoundingBox')==='objectBoundingBox';if(!bounding&&a.gradientUnits!=='userSpaceOnUse'||a.spreadMethod&&a.spreadMethod!=='pad'||a.href||a['xlink:href']||a.gradientTransform)failPdfV87('不支持继承、变换或循环渐变，保留 SVG 并阻止不准确 PDF。');
 if(!b||b.maxX-b.minX<1e-9||b.maxY-b.minY<1e-9)failPdfV87('渐变图元边界无效。');
 const value=(k,d,axis)=>coordValue(a[k]??d,axis,ctx,bounding),m=bounding?[b.maxX-b.minX,0,0,b.maxY-b.minY,b.minX,b.minY]:identityV87;
 if(n.tag==='linearGradient'){const co=[value('x1','0%','x'),value('y1','0%','y'),value('x2','100%','x'),value('y2','0%','y')];if(Math.hypot(co[2]-co[0],co[3]-co[1])<1e-9)failPdfV87('渐变轴长度为 0。');return{type:2,coords:co,m};}
 if(n.tag==='radialGradient'){const cx=value('cx','50%','x'),cy=value('cy','50%','y'),r=value('r','50%','r'),fx=value('fx',a.cx??'50%','x'),fy=value('fy',a.cy??'50%','y'),fr=value('fr','0%','r');if(r<=0||fr<0||fr>=r||Math.hypot(fx-cx,fy-cy)+fr>r+1e-8)failPdfV87('径向渐变的焦点或半径超出可靠输出范围。');return{type:3,coords:[fx,fy,fr,cx,cy,r],m};}failPdfV87('未识别的渐变。');
}
async function gradientPaint(n,ctx,b){
 const {pdf}=ctx,g=gradientGeometry(n,ctx,b),stops=gradientStops(n),a=stops.flatMap(s=>[s.left.a,s.right.a]),constant=a.every(v=>eq(v,a[0],1e-8));const key=JSON.stringify([n.attrs.id,g,stops]);if(pdf.shades.has(key))return pdf.shades.get(key);
 if(pdf.cmyk&&!pdf.nativeTransparency&&a.some(v=>v!==1))failCmyk('渐变含透明色标；请显式启用原生 CMYK 透明混合，或导出 RGB PDF。');
 const shading=async(gray)=>pdf.resource('Shading',pdf.add('<< /ShadingType '+g.type+' /ColorSpace '+(gray?'/DeviceGray':pdf.colorSpace())+' /Coords ['+vec(g.coords)+'] /Function '+ref(await gradientFunction(pdf,stops,gray))+' /Extend [true true] >>'));
 const name=await shading(false);let mask=null;
 if(!constant){const gray=await shading(true),region=[b.minX-1,b.minY-1,b.maxX+1,b.maxY+1],group=await pdf.form(['q',matrix(g.m),'/'+gray+' sh','Q'].join('\n'),region,{isolate:true,gray:true});mask=group.id;if(pdf.nativeTransparency)pdf.transparencyStats.softMaskGradients++;}
 const out={name,m:g.m,alpha:constant?a[0]:1,mask};pdf.shades.set(key,out);pdf.stats.gradients++;return out;
}
function strokeSetup(s){
 const cap={butt:0,round:1,square:2}[s['stroke-linecap']],join={miter:0,round:1,bevel:2}[s['stroke-linejoin']],width=numberV87(s['stroke-width']),limit=numberV87(s['stroke-miterlimit']);if(cap===undefined||join===undefined||width<0||limit<1)failPdfV87('无效的图文描边。');
 const dash=s['stroke-dasharray']==='none'?[]:numbersV87(s['stroke-dasharray']),offset=numberV87(s['stroke-dashoffset']);if(dash.some(x=>x<0)||dash.length&&!dash.some(x=>x>0))failPdfV87('无效的图文虚线。');const d=dash.length%2?[...dash,...dash]:dash,total=d.reduce((a,b)=>a+b,0),phase=total?((offset%total)+total)%total:0;
 return{width,limit,commands:[f(width)+' w',cap+' J',join+' j',f(limit)+' M','['+vec(d)+'] '+f(phase)+' d']};
}
async function drawShape(node,s,ctx,opacity){
 const {pdf}=ctx,ops=nodeGeometryV87(node);if(!ops.length)return'';const p=pathPdfV87(ops),b=pathBoundsV87(ops),gRef=paintRef(s.fill),strokeRef=paintRef(s.stroke);if(ctx.spotRow&&(gRef||strokeRef))failCmyk('命名专色仅支持实色不透明填描，不支持渐变。');const fill=gRef?await gradientPaint(byRef(ctx.ids,s.fill),ctx,b):colorV87(s.fill,s.color),stroke=strokeRef?failPdfV87('图文渐变描边尚不支持独立 PDF。'):colorV87(s.stroke,s.color),ss=stroke?strokeSetup(s):null;
 const hasFill=!!fill,hasStroke=!!stroke&&ss.width>0,fillA=hasFill?fill.alpha*alpha(s,'fill-opacity'):0,strokeA=hasStroke?stroke.alpha*alpha(s,'stroke-opacity'):0;if(!hasFill&&!hasStroke)return'';if(pdf.cmyk&&(opacity!==1||hasFill&&fillA!==1||hasStroke&&strokeA!==1)){if(!pdf.nativeTransparency)failCmyk('图文对象含透明度；请显式启用原生 CMYK 透明混合，禁止自动展平。');if(ctx.auditObject?.technical)failCmyk('技术单黑编码不得有透明度。');}if(opacity===0)return'';
 const rule=s['fill-rule']==='evenodd'?'*':'',draw=[],isolate=opacity<1&&hasFill&&hasStroke,opa=isolate?1:opacity;
 const technical=ctx.audit?.classify(ctx.auditObject,node,ctx.codeRole,b,ctx.ctm,{fill,stroke,hasFill,hasStroke});
 if(ctx.spotRow){if(technical)failCmyk('技术编码禁止被重新分为命名专色。');ctx.spotAudit.track(ctx.spotRow,node,{fill,stroke,hasFill,hasStroke,fillA,strokeA,opacity,gradient:!!gRef});}
 if(ctx.audit?.enabled){const margin=hasStroke?ss.width/2*Math.max(s['stroke-linejoin']==='miter'?ss.limit:1,s['stroke-linecap']==='square'?Math.SQRT2:1):0;ctx.audit.note(ctx.auditObject,b,ctx.ctm,ctx.clipBounds,margin);}
 const patch=(rgb,isStroke)=>ctx.spotRow?pdf.spotPatch(ctx.spotRow,isStroke):technical?'0 0 0 '+f(isStroke?technical.stroke:technical.fill)+' '+(isStroke?'K':'k'):pdf.patch(rgb,isStroke);

 if(gRef){
  if(hasFill&&fillA>0){draw.push('q',p,'W'+rule+' n','/'+pdf.gs(fillA*opa,1,fill.mask)+' gs',matrix(fill.m),'/'+fill.name+' sh','Q');}
  if(hasStroke&&strokeA>0)draw.push('q','/'+pdf.gs(1,strokeA*opa)+' gs',patch(stroke.rgb,true),...ss.commands,p,'S','Q');
 }else if(pdf.nativeTransparency&&!technical&&hasFill&&hasStroke&&(fillA<1||strokeA<1||opacity<1)){
  // SVG paint order: fill, then stroke. Group opacity applies once to their
  // merged result; unequal component alphas must not double-fade or replace.
  if(fillA>0)draw.push('q','/'+pdf.gs(fillA*opa,1)+' gs',patch(fill.rgb,false),p,'f'+rule,'Q');
  if(strokeA>0)draw.push('q','/'+pdf.gs(1,strokeA*opa)+' gs',patch(stroke.rgb,true),...ss.commands,p,'S','Q');
 }else{
  draw.push('q','/'+pdf.gs(pdf.nativeTransparency?(hasFill?fillA*opa:1):pdf.cmyk?1:fillA*opa,pdf.nativeTransparency?(hasStroke?strokeA*opa:1):pdf.cmyk?1:strokeA*opa,null,!!technical,ctx.spotRow)+' gs');
  if(hasFill)draw.push(patch(fill.rgb,false));if(hasStroke)draw.push(patch(stroke.rgb,true),...ss.commands);
  draw.push(p,hasFill&&hasStroke?'B'+rule:hasFill?'f'+rule:'S','Q');
 }
 pdf.stats.vectors++;pdf.stats.cubicSegments+=ops.filter(o=>o[0]==='C').length;
 if(isolate){if(pdf.nativeTransparency)pdf.transparencyStats.isolatedObjectGroups++;const margin=Math.max(1,ss.width*ss.limit),form=await pdf.form(draw.join('\n'),[b.minX-margin,b.minY-margin,b.maxX+margin,b.maxY+margin],{isolate:true});return['q','/'+pdf.gs(opacity,opacity)+' gs','/'+form.name+' Do','Q'].join('\n');}
 return draw.join('\n');
}
async function drawImage(node,ctx,opacity){
 if(ctx.spotRow)failCmyk('命名专色对象含实际位图；只支持原生实色几何。');
 if(ctx.pdf.cmyk&&!ctx.pdf.nativeTransparency&&opacity!==1)failCmyk('图片具有整体透明度；请显式启用原生 CMYK 透明混合，或导出 RGB PDF。');
 const a=node.attrs,src=a.href??a['xlink:href'];if(a.href&&a['xlink:href']&&a.href!==a['xlink:href']||!/^data:image\/(png|jpeg|webp);base64,/i.test(src||''))failPdfV87('图片不是已嵌入的本地图像。');
 const x=num(a,'x'),y=num(a,'y'),w=num(a,'width'),h=num(a,'height');if(w<=0||h<=0)failPdfV87('图片布局尺寸无效。');const im=await ctx.pdf.image(src),fit=a.preserveAspectRatio??'xMidYMid meet';
 let ix=x,iy=y,iw=w,ih=h;if(fit!=='none'){if(!['xMidYMid meet','xMidYMid slice'].includes(fit))failPdfV87('图片位置对齐方式暂不支持。');const scale=fit.endsWith('slice')?Math.max(w/im.width,h/im.height):Math.min(w/im.width,h/im.height);iw=im.width*scale;ih=im.height*scale;ix=x+(w-iw)/2;iy=y+(h-ih)/2;}
 if(ctx.audit?.enabled){if(ctx.auditObject?.technical||ctx.codeRole)failCmyk('技术编码不支持导入位图；仅使用原生生成编码。');ctx.audit.note(ctx.auditObject,{minX:Math.max(x,ix),minY:Math.max(y,iy),maxX:Math.min(x+w,ix+iw),maxY:Math.min(y+h,iy+ih)},ctx.ctm,ctx.clipBounds);}if(ctx.pdf.nativeTransparency&&(im.softMask||opacity<1))ctx.pdf.transparencyStats.transparentImagePlacements++;ctx.pdf.stats.imagePlacements++;return['q',vec([x,y,w,h])+' re W n','/'+ctx.pdf.gs(opacity,opacity)+' gs',matrix([iw,0,0,-ih,ix,iy+ih]),'/'+im.name+' Do','Q'].join('\n');
}
async function draw(node,parent,ctx,trail=[]){
 const {attrs:a,tag}=node;if(['metadata','defs'].includes(tag))return'';if(a.display==='none'||a.visibility==='hidden')return'';
 if(a.display&&a.display!=='inline'||a.visibility&&a.visibility!=='visible')failPdfV87('不支持的图文显示属性。');
 if(trail.length>80||trail.includes(node))failPdfV87('图文引用循环或层级过深。');
 const s=styles(node,parent),m=a.transform?parseTransformV87(a.transform):null,opacity=alpha(a,'opacity'),pre=['q'];if(m)pre.push(matrix(m));
 if(ctx.audit?.enabled||ctx.pdf.nativeTransparency||ctx.spotAudit?.enabled)ctx={...ctx,ctm:m?mulV87(ctx.ctm,m):ctx.ctm};
 if(ctx.spotAudit?.enabled&&trail.length===1&&trail[0]===ctx.source)ctx.spotRow=ctx.spotAudit.byId.get(a['data-v86-source-id']);
 if(ctx.audit?.enabled){
  if(trail.length===1&&trail[0]===ctx.source)ctx.auditObject=ctx.audit.byId.get(a['data-v86-source-id']);
  if(a['data-v89-code-role']){if(!ctx.auditObject?.technical)failCmyk('技术编码源角色与实际注册对象不一致。');ctx.codeRole=a['data-v89-code-role'];}
 }

 if(a['clip-path'])pre.push(clipOps(byRef(ctx.ids,a['clip-path'],'clipPath'),ctx));if(a.mask)pre.push(clipOps(byRef(ctx.ids,a.mask,'mask'),ctx,true));
 let inner='';
 if(tag==='g'){
  if(opacity!==1&&!ctx.pdf.nativeTransparency)failPdfV87('图文分组整体透明度需要原生 CMYK 透明混合；旧独立 PDF 路径仍不支持。');
  if(opacity!==1&&(ctx.auditObject?.technical||ctx.audit?.enabled&&node===ctx.source))failCmyk('技术单黑编码不得有透明组或源版整体透明度。');
  if(opacity===0)return'';
  for(const c of node.children){const x=await draw(c,s,ctx,[...trail,node]);if(x)inner+=x+'\n';}
  if(inner&&opacity!==1){const group=await ctx.pdf.form(inner,isolatedLocalBoundsV89(ctx),{isolate:true});ctx.pdf.transparencyStats.isolatedObjectGroups++;inner=['q','/'+ctx.pdf.gs(opacity,opacity)+' gs','/'+group.name+' Do','Q'].join('\n');}
 }else if(tag==='use'){
  if((opacity!==1&&!ctx.pdf.nativeTransparency)||node.children.length)failPdfV87('不支持此透明引用组。');if(opacity!==1&&ctx.auditObject?.technical)failCmyk('技术单黑编码不得有透明引用。');if(opacity===0)return'';
  const href=a.href??a['xlink:href'];if(a.href&&a['xlink:href']&&a.href!==a['xlink:href']||!/^#[\w:.-]+$/.test(href||''))failPdfV87('图文引用不是本地 ID。');
  const target=ctx.ids.get(href.slice(1));if(!target||target.tag!=='g'&&!geometry.has(target.tag)&&target.tag!=='image')failPdfV87('图文引用目标不支持。');
  if(a.x||a.y){const shift=[1,0,0,1,num(a,'x'),num(a,'y')];pre.push(matrix(shift));if(ctx.audit?.enabled||ctx.pdf.nativeTransparency)ctx.ctm=mulV87(ctx.ctm,shift);}inner=await draw(target,s,ctx,[...trail,node]);if(inner&&opacity!==1){const group=await ctx.pdf.form(inner,isolatedLocalBoundsV89(ctx),{isolate:true});ctx.pdf.transparencyStats.isolatedObjectGroups++;inner=['q','/'+ctx.pdf.gs(opacity,opacity)+' gs','/'+group.name+' Do','Q'].join('\n');}
 }else if(geometry.has(tag)){if(node.children.some(c=>c.tag!=='metadata'))failPdfV87('几何元素包含未知子元素。');inner=await drawShape(node,s,ctx,opacity);}
 else if(tag==='image'){if(node.children.length)failPdfV87('图片包含未知子元素。');inner=await drawImage(node,ctx,opacity);}
 else failPdfV87('图文包含不受支持的可绘制元素：'+tag);
 if(inner&&ctx.report.receiverSlotsV102&&a['clip-path']==='url(#v86-trim)')ctx.pdf.stats.receiverClipOperations=(ctx.pdf.stats.receiverClipOperations||0)+1;
 if(inner&&ctx.report.receiverSlotsV102?.bleedV104){for(const [id,k] of [['v86-bleed','receiverOuterBleedOperations'],['v86-outside-trim','receiverOuterRingOperations']])if(a['clip-path']==='url(#'+id+')')ctx.pdf.stats[k]=(ctx.pdf.stats[k]||0)+1;}
 if(inner&&ctx.report.physicalWindowV90){if(a['clip-path']==='url(#v86-trim)')ctx.pdf.stats.physicalWindowClipOperations++;if(a['clip-path']==='url(#v86-bleed)')ctx.pdf.stats.physicalWindowOuterBleedOperations++;if(a['clip-path']==='url(#v86-outside-trim)')ctx.pdf.stats.physicalWindowOuterRingOperations++;}
 return inner?pre.concat(inner,'Q').join('\n'):'';
}
export async function renderRegisteredArtworkPdfV87(result,cmyk=null,{technicalCodesKOnly=false,nativeCmykTransparency=false,namedSpotAssignments=[]}={}){
 try{
  const c=requireRoot(result),spotAudit=createNamedSpotAuditV91(c,namedSpotAssignments);
  if(spotAudit.enabled&&(!cmyk||nativeCmykTransparency))failCmyk('命名专色与原生透明混合不可同时启用；仅已验证不透明 CMYK+专色分色。');
  if(c.report.receiverSlotsV102){
   if(nativeCmykTransparency||namedSpotAssignments.length)failCmyk('0427 四插孔仅支持已核验的不透明 ICC 四色；暂不支持命名专色、原生 CMYK 透明混合。RGB 可独立核验。');
   if(technicalCodesKOnly&&!cmyk||cmyk&&!(await genuineLocalTransformV103(cmyk)))failCmyk('0427 四插孔须使用已核验的本地 ICC 转换；单 K 不适用于 RGB。');
  }
  const pdf=new PdfDocument(cmyk,nativeCmykTransparency,spotAudit),audit=createCodeAuditV89(c,!!cmyk&&technicalCodesKOnly),ctx={...c,pdf,audit,spotAudit,ctm:identityV87};await pdf.initColor();let content=await draw(c.source,baseStyle,ctx);if(!content||!pdf.stats.vectors&&!pdf.stats.imagePlacements)failPdfV87('没有可序列化的印刷图文。');
  // Matrices in V86 are in original sheet coordinates. Use a once-built Form
  // XObject, bounding authored bleed as well (no generated ink outside trim).
  const bleed=Number(c.report.actualBleedMm||0);if(!Number.isFinite(bleed)||bleed<0||bleed>100)failPdfV87('图文实际出血数据无效。');
  if(c.report.receiverSlotsV102&&pdf.stats.receiverClipOperations!==c.report.objects.length)failPdfV87('四插孔实际 PDF 裁切次数与注册对象数不一致。');
  if(c.report.receiverSlotsV102?.bleedV104){const n=c.report.objects.filter(o=>!o.critical).length;if((pdf.stats.receiverOuterBleedOperations||0)!==n||(pdf.stats.receiverOuterRingOperations||0)!==n)failPdfV87('四插孔实际 PDF 外围出血路径次数不符。');}
  if(c.report.physicalWindowV90){const expectedOutside=bleed>0?c.report.objects.filter(o=>!o.critical).length:0;if(pdf.stats.physicalWindowClipOperations!==c.report.objects.length||pdf.stats.physicalWindowOuterBleedOperations!==expectedOutside||pdf.stats.physicalWindowOuterRingOperations!==expectedOutside)failPdfV87('物理窗口实际 PDF 裁切/正出血覆盖与注册对象数量不一致。');}
  const technicalCodePolicy=cmyk?audit.finish():null,namedSpotPolicy=cmyk?spotAudit.finish():null;
  const source=await pdf.form(content,[-bleed-1,-bleed-1,c.sourceW+bleed+1,c.sourceH+bleed+1],{isolate:pdf.nativeTransparency});const output=pdf.finish(c.w,c.h,source,c.placements);
  const receiverProcessV103=cmyk&&c.report.receiverSlotsV102?{schema:'boxstudio.receiver-process-v103',status:'verified',mode:'opaque-icc-cmyk',profileSha256:cmyk.report.profileSha256,slotCount:c.report.receiverSlotsV102.slots.length,clipRule:'evenodd',sourceClipOperations:pdf.stats.receiverClipOperations,printedClipOperations:pdf.stats.receiverClipOperations*c.placements.length,placementCount:c.placements.length,actualBleedMm:bleed,...(bleed?{authoredBleedV105:receiverProcessBleedV105(c.report.receiverSlotsV102,c.report.objects,pdf.stats,c.placements.length)}:{}),technicalCodeMode:technicalCodePolicy.mode,printedTechnicalObjects:technicalCodePolicy.printedObjectCount,inkFreeHolePolicy:'geometric-clip-no-paint',pdfX:false,physicalPressVerified:false}:null;
  // Never inherit a production attestation from caller-provided JSON.
  const {receiverProcessV103:discardPriorProcess,...sourceReport}=c.report;
  return{bytes:output,report:{...sourceReport,...(receiverProcessV103?{receiverProcessV103}:{}),schema:'boxstudio.native-artwork-pdf-v87',sourceSchema:c.report.schema,pdfArtworkSupported:true,pdfVersion:'1.7',widthMm:c.w,heightMm:c.h,placements:c.placements,sameRigidMatrices:true,inkOnly:true,structuralLines:false,implicitPageBackground:false,backgroundPainted:false,rgb:true,pdfX:false,outputIntent:false,vectorPolicy:'原生 PDF 路径 / 真实二次曲线转三次 Bézier；字形已转曲；矢量不截图；裁切剪裁沿用已验证 SVG',imagePolicy:'PNG 原8位通道或浏览器原像素尺寸解码为 RGB + SoftMask；符合条件的 JPEG 原 DCT；不使用白底 JPEG companion，不重新采样、不输出 CMYK ICC',resources:pdf.stats,bytes:output.length,...(cmyk?{technicalCodesKOnly,technicalCodePolicy,namedSpotPolicy,nativeCmykTransparency,cmykTransparencyPolicy:transparencyPolicyV89(pdf.nativeTransparency,cmyk.report.profileSha256,pdf.transparencyStats)}:{}),limitations:['独立 RGB PDF 1.7；不是 PDF/X，不含 CMYK OutputIntent 或印厂 ICC 色彩认证。','已绘制白色对象与编码白底会保留；纸面空白处没有绘制，不用白色覆盖其它图层。','所有输出位置源自相同已验证毫米 SVG 和刚性拼版矩阵。图文与刀线、专色工艺分开。','未支持的 SVG 分组透明度、复杂 mask/clip、渐变描边或变换、字体或图像错误将明确阻断 PDF；原 SVG 仍按自身条件提供。','出血只保留已设计外延，不自动补色；实际色彩、印刷套准和工艺由印厂核对。']}};
 }catch(e){if(e.code==='ARTWORK_PDF_BLOCKED'||e.code==='ARTWORK_CMYK_BLOCKED')throw e;throw Object.assign(new Error('印刷图文 PDF 已阻止：'+e.message),{code:'ARTWORK_PDF_BLOCKED',cause:e});}
}
export function validateReceiverArtworkSourceV102(svg,report){if(!report?.receiverSlotsV102)failPdfV87('四插孔裁切记录缺失。');requireRoot({svg,report});return true;}
export async function artworkPdfFromSvgV87(result){return renderRegisteredArtworkPdfV87(result);}
export async function buildSingleArtworkPdfV87(state,options={}){await prepareArtworkFontsV86(state);return artworkPdfFromSvgV87(buildSingleArtworkSvgV86(state,options));}
export async function buildImposedArtworkPdfV87(state,doc,settings,options={}){if(options.separateFinishes===true)failPdfV87('当前拼版图文路径未实现专色工艺分离，须先按单盒独立交付工艺或保留已验证无工艺源稿。');await prepareArtworkFontsV86(state);const result=buildImposedArtworkV86(state,doc,settings,options),pdf=await artworkPdfFromSvgV87(result);return{...pdf,plan:result.plan};}
