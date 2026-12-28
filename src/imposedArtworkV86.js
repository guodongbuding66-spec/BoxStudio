import {receiver0427V102,verifiedReceiverInkV102,receiverClearanceV102} from './receiverInkV102.js';
import {exactFillOnlyV91} from './exactArtboardSvgV91.js';
import {buildWindowInkClipV90,windowBoundsDistanceV90} from './windowInkV90.js';
import {isCompoundPathV87,compoundPathSvgV87} from './compoundPathV87.js';
// Actual print artwork in millimetres; never rasterize a vector or read the editor DOM.
// Structure, print, and proof share the exact selected plan matrices and source coordinate system.
import {generateGeometry} from './geometry.js';
import {dielineDocumentFromStateV38} from './dielineCadV38.js';
import {measureDielineV84,imposedDocumentV84,planImpositionV84,sourceDielineV84} from './impositionV84.js';
import {buildDielineSvgV38} from './productionExportV38.js';
import {pointInPolygonV85,segmentInsidePolygonV85,polygonBoundsV85,polygonAreaV85} from './contourNestingV85.js';
import {orderedElements} from './objectOrder.js';
import {renderTemplate,isPackageNoticeVisible} from './variables.js';
import {resolveTextElementV79} from './textResolveV79.js';
import {fontGlyphIssuesV74,prepareFontsV74,getFontV74,loadFontV74} from './fontSystemV74.js';
import {fontWeightV79} from './fontCatalogV79.js';
import {getUserTtf} from './fontRegistry.js';
import {layoutTextV76} from './textLayoutV76.js';
import {textOutlineCommands,commandsToSvgPath} from './ttfOutline.js';
import {artworkSvgV74,artworkPrimitivesV74} from './artworkLibraryV74.js';
import {patternSvgV76} from './patternLibraryV76.js';
import {handlingSvgV72} from './handlingSymbolsV72.js';
import {buildNativeSvgV20Layer} from './nativeSvgV20.js';
import {crossClipNodes,clipGeometryV25} from './clipPathV25.js';
import {barcodeGroupLayoutV70,barcodeChecksV70} from './barcodeGroupV70.js';
import {barcodeSvg} from './barcode.js';
import {qrSvgRects} from './qrcode.js';
import {generatedCodeLayoutV72,generatedCodeChecksV72} from './codeGeneratorV72.js';
import {normalizeImageElementV60,imageSvgFrameV106,V60_IMAGE_LIMITS} from './artworkImageV60.js';
import {artworkPathSvgV86} from './artworkPathV86.js';
import {printFinishV79} from './printFinishesV79.js';

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const n=v=>{if(!Number.isFinite(Number(v)))throw Error('无效的毫米坐标。');return Number(v);};
const f=v=>String(Math.round(n(v)*1000)/1000),q=v=>Math.round(n(v)*1000);
const TYPES=new Set(['CUT','CREASE','PERF','GLUE']),EPS=.002;
const visible=state=>state.hiddenGroups?.marks?[]:orderedElements(state.elements||[]).filter(e=>!e.hidden&&!state.hiddenGroups?.[e.group]&&!(e.type==='notice'&&!isPackageNoticeVisible(state.variables||{})));
const pstr=pts=>pts.map(p=>f(p.x)+','+f(p.y)).join(' ');
const poly=pts=>'<polygon points="'+pstr(pts)+'"/>';
const rect=(x,y,w,h,extra='')=>'<rect x="'+f(x)+'" y="'+f(y)+'" width="'+f(w)+'" height="'+f(h)+'" '+extra+'/>';
const clip=(id,body)=>'<clipPath id="'+id+'" clipPathUnits="userSpaceOnUse">'+body+'</clipPath>';
const clipGroup=(id,body)=>'<g clip-path="url(#'+id+')">'+body+'</g>';
const use=id=>'<use href="#'+id+'" xlink:href="#'+id+'"/>';
function polygon(p){if(Array.isArray(p.points)&&p.points.length>=3)return p.points.map(a=>({x:n(a[0]),y:n(a[1])}));const x=n(p.x),y=n(p.y),w=n(p.w),h=n(p.h);return[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];}
function canonicalPolygon(points){const a=points.map(p=>q(p.x)+','+q(p.y));let best=null;for(const list of [a,[...a].reverse()])for(let i=0;i<list.length;i++){const v=list.slice(i).concat(list.slice(0,i)).join(';');if(best===null||v<best)best=v;}return best;}
function edgeSignatures(doc){const byId=new Map(doc.nodes.map(p=>[p.id,p])),p=pt=>[q(pt.x),q(pt.y)];return doc.edges.filter(e=>TYPES.has(e.lineType)).map(e=>{const a=p(byId.get(e.a)),b=p(byId.get(e.b)),kind=e.curve||'line';let forward=[a,b],reverse=[b,a];if(kind==='cubic'){forward=[a,p(e.c1),p(e.c2),b];reverse=[b,p(e.c2),p(e.c1),a];}if(kind==='arc'){const ar=e.arc,r=[q(ar.rx),q(ar.ry),q(((ar.rotation%360)+360)%360),Boolean(ar.largeArc)];forward=[a,r,Boolean(ar.sweep),b];reverse=[b,r,!Boolean(ar.sweep),a];}return e.lineType+':'+kind+':'+[JSON.stringify(forward),JSON.stringify(reverse)].sort()[0];}).sort();}
export function artworkRegistrationV86(state,doc){
 const geo=generateGeometry(state.structure),expected=dielineDocumentFromStateV38(state);
 if(q(expected.width)!==q(doc.width)||q(expected.height)!==q(doc.height)||JSON.stringify(edgeSignatures(expected))!==JSON.stringify(edgeSignatures(doc)))throw Error('CAD 草稿与当前设计的实际刀线不一致；先应用刀版到 2D / 3D 并核对面映射。');
 const actual=new Map((doc.panels||[]).map(p=>[p.id,canonicalPolygon(polygon(p))])),canonical=new Map((expected.panels||[]).map(p=>[p.id,canonicalPolygon(polygon(p))]));
 if((geo.physicalWindowV89||receiver0427V102(geo))&&state.dielineV38){const draft=state.dielineV38,draftPanels=new Map((draft.panels||[]).map(p=>[p.id,canonicalPolygon(polygon(p))]));if(q(draft.width)!==q(expected.width)||q(draft.height)!==q(expected.height)||JSON.stringify(edgeSignatures(draft))!==JSON.stringify(edgeSignatures(expected))||draftPanels.size!==canonical.size||[...canonical].some(([k,v])=>draftPanels.get(k)!==v))throw Error('CAD 草稿与当前实际开窗结构不一致；请先明确确认替换/移除草稿。');}
 if(actual.size!==canonical.size||[...canonical].some(([id,v])=>actual.get(id)!==v))throw Error('CAD 面板坐标与当前设计不一致；请先重新应用刀版并检查图文所属面。');
 return{geo,verified:true,panelCount:canonical.size,width:doc.width,height:doc.height};
}
// Dilation is the exact union of the polygon, each edge capsule's straight sides, and round vertex ends.
// The SVG remains vector clip geometry; no filters, bitmap masks, or invented ink are used.
function expandedPolygon(pts,r){let out=poly(pts);if(r<=0)return out;for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);if(L<EPS)throw Error('面板边过短，无法验证出血。');const x=-dy*r/L,y=dx*r/L;out+=poly([{x:a.x+x,y:a.y+y},{x:b.x+x,y:b.y+y},{x:b.x-x,y:b.y-y},{x:a.x-x,y:a.y-y}])+'<circle cx="'+f(a.x)+'" cy="'+f(a.y)+'" r="'+f(r)+'"/>';}return out;}
function boxPoly(b){return[{x:b.minX,y:b.minY},{x:b.maxX,y:b.minY},{x:b.maxX,y:b.maxY},{x:b.minX,y:b.maxY}];}
function pathFor(pts){return 'M '+pts.map(p=>f(p.x)+' '+f(p.y)).join(' L ')+' Z';}
function outsideTrim(pts,bleed){const b=polygonBoundsV85(pts),outer=boxPoly({minX:b.minX-bleed-1,minY:b.minY-bleed-1,maxX:b.maxX+bleed+1,maxY:b.maxY+bleed+1});return'<path d="'+pathFor(outer)+' '+pathFor(pts)+'" clip-rule="evenodd" fill-rule="evenodd"/>';}
function inside(poly,pts){return pts.length>0&&pts.every(p=>pointInPolygonV85(p,poly))&&pts.every((p,i)=>Math.hypot(p.x-pts[(i+1)%pts.length].x,p.y-pts[(i+1)%pts.length].y)<EPS||segmentInsidePolygonV85(p,pts[(i+1)%pts.length],poly));}
function localMatrix(e,p){const x=n(p.x)+n(e.x),y=n(p.y)+n(e.y),w=n(e.w),h=n(e.h),r=n(e.r||0),a=r*Math.PI/180,c=Math.cos(a),s=Math.sin(a);if(w<=0||h<0||h===0&&e.type!=='line')throw Error('对象宽高必须大于零（图文水平线可为零高）。');return{str:'translate('+f(x)+' '+f(y)+') rotate('+f(r)+' '+f(w/2)+' '+f(h/2)+')',point:z=>({x:x+w/2+c*(z.x-w/2)-s*(z.y-h/2),y:y+h/2+s*(z.x-w/2)+c*(z.y-h/2)})};}
function boundsCommands(cmds){const pts=[];for(const c of cmds)for(const [x,y] of [['x','y'],['cx','cy'],['c1x','c1y'],['c2x','c2y']])if(Number.isFinite(c[x])&&Number.isFinite(c[y]))pts.push({x:c[x],y:c[y]});return pts.length?boxPoly(polygonBoundsV85(pts)):[];}
function color(c){const v=String(c||'none');if(!/^(none|#[0-9a-f]{3,8})$/i.test(v))throw Error('颜色不是受支持的本地 SVG 色值。');return v;}
function textPaths(e,state){const el=resolveTextElementV79(e,state.variables),text=renderTemplate(el.template,state.variables||{});if(!text.trim())throw Error('文字为空。');
 const font=el.fontIdV74?getFontV74(el.fontIdV74,fontWeightV79(el),el.textStyleV76):state.exportOptions?.fontMode==='ttf'?getUserTtf():null;
 if(!font)throw Error('系统字体或未加载字体不能可靠转曲；请选择可转曲的本地字体，或加载已选 TTF。');
 if(el.fontIdV74){const issues=fontGlyphIssuesV74(el,text,state.variables);if(issues.length)throw Error(issues[0]);}
 else if([...text].some(c=>c.codePointAt(0)>32&&!font.cmap(c.codePointAt(0))))throw Error('用户 TTF 缺少文字字形。');
 if(el.textStyleV76&&!el.fontIdV74)throw Error('混合富文本须选择并加载项目内字体。');
 const layout=el.textStyleV76?layoutTextV76(font,text,el):{commands:textOutlineCommands(font,text,4,1,el.fontSize||5),color:'#111'};
 if(layout.overflow)throw Error('文字超出排版框。');const runs=layout.paintRuns||[{commands:layout.commands,color:layout.color}];
 const points=runs.flatMap(r=>boundsCommands(r.commands));if(!points.length)throw Error('文字未生成字形轮廓。');
 return{markup:runs.map(run=>'<path data-v86-outlined="true" d="'+esc(commandsToSvgPath(run.commands))+'" fill="'+color(run.color||'#111')+'"/>').join(''),bounds:boxPoly(polygonBoundsV85(points))};
}
function labelPath(text,cx,baseline,size,boxW,boxH){const font=getFontV74('lato',400);if(!font)throw Error('编码可读标签的 Lato 字体未加载。');const cmds=textOutlineCommands(font,String(text),0,baseline-size,size),pts=boundsCommands(cmds);if(!pts.length)throw Error('编码标签无字形。');if([...String(text)].some(c=>c.codePointAt(0)>32&&!font.cmap(c.codePointAt(0))))throw Error('编码标签缺少字形。');const b=polygonBoundsV85(pts),tx=cx-(b.minX+b.maxX)/2;if(b.minX+tx<-.001||b.maxX+tx>boxW+.001||b.minY<-.001||b.maxY>boxH+.001)throw Error('编码可读标签超出物理文字区域。');return'<path data-v89-code-role="label" data-v86-code-label="lato-outlined" d="'+esc(commandsToSvgPath(cmds))+'" transform="translate('+f(tx)+' 0)" fill="#111"/>';}
function barcodeMarkup(e,s){const g=barcodeGroupLayoutV70(e),b=barcodeSvg(e.barcodeType||'CODE39',renderTemplate(e.barcodeValue,s.variables),g.bw,g.bh),qr=qrSvgRects(renderTemplate(e.qrValue,s.variables),g.qrSide,g.qrSide),qx=e.w-g.pad-g.qrSide;return rect(0,0,e.w,e.h,'data-v89-code-role="background" fill="#fff" stroke="#111" stroke-width="'+f(g.stroke)+'"')+(b.bearer?rect(g.pad,g.pad,g.bw,g.bh,'data-v89-code-role="frame" fill="none" stroke="#111" stroke-width="'+f(2*e.w/250)+'"'):'')+'<g transform="translate('+f(g.pad)+' '+f(g.pad)+')" data-v89-code-role="module" fill="#111">'+b.rects+'</g>'+labelPath(b.label,g.pad+g.bw/2,g.labelBaseline,g.fontSize,e.w,e.h)+'<g transform="translate('+f(qx)+' '+f(g.pad)+')">'+rect(0,0,g.qrSide,g.qrSide,'data-v89-code-role="qr-background" fill="#fff"')+'<g data-v89-code-role="module" fill="#111">'+qr.rects+'</g></g><line x1="'+f(qx-g.gap/2)+'" y1="'+f(g.pad)+'" x2="'+f(qx-g.gap/2)+'" y2="'+f(e.h-g.pad)+'" data-v89-code-role="divider" fill="none" stroke="#d1d5db" stroke-width="'+f(e.w/250)+'"/>';}
function generatedMarkup(e,s){const l=generatedCodeLayoutV72(e,s.variables||{});return rect(0,0,l.w,l.h,'data-v89-code-role="background" fill="#fff"')+'<g data-v89-code-role="module" fill="#000">'+l.rects.map(r=>rect(r.x,r.y,r.w,r.h)).join('')+'</g>'+(l.label?labelPath(l.label,l.w/2,l.labelY,l.fontSize,l.w,l.h):'');}
export function rasterHeaderV86(src){const m=String(src||'').match(/^data:image\/(png|jpeg|webp);base64,([a-zA-Z0-9+/]+={0,2})$/i);if(!m||m[2].length>12*1024*1024)throw Error('图片缺少有效内嵌 PNG / JPEG / WebP，或数据超出本次拼版上限。');let data;try{data=Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0));}catch{throw Error('图片 Base64 损坏。');}
 const mime=m[1].toLowerCase(),v=new DataView(data.buffer),str=(o,l)=>String.fromCharCode(...data.slice(o,o+l));let width=0,height=0;
 if(mime==='png'&&data.length>=33&&str(0,8)==='\x89PNG\r\n\x1a\n'&&str(12,4)==='IHDR'){width=v.getUint32(16);height=v.getUint32(20);}
 if(mime==='jpeg'&&data[0]===255&&data[1]===216){for(let i=2;i+8<data.length;){if(data[i++]!==255)break;while(data[i]===255)i++;const marker=data[i++];if(marker===217||marker===218)break;if(i+2>data.length)break;const len=v.getUint16(i);if(len<2||i+len>data.length)break;if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)&&len>=8){height=v.getUint16(i+3);width=v.getUint16(i+5);break;}i+=len;}}
 if(mime==='webp'&&data.length>=30&&str(0,4)==='RIFF'&&str(8,4)==='WEBP'){const type=str(12,4);if(type==='VP8X'){width=1+data[24]+256*data[25]+65536*data[26];height=1+data[27]+256*data[28]+65536*data[29];}else if(type==='VP8 '&&data[23]===157&&data[24]===1&&data[25]===42){width=v.getUint16(26,true)&16383;height=v.getUint16(28,true)&16383;}else if(type==='VP8L'&&data[20]===47){const bits=v.getUint32(21,true);width=(bits&16383)+1;height=((bits>>>14)&16383)+1;}}
 if(!width||!height||width>20000||height>20000)throw Error('图片头部像素尺寸无法验证。');return{mime:'image/'+mime,width,height,bytes:data.length};}
function imageMarkup(raw){const e=normalizeImageElementV60(raw),info=rasterHeaderV86(e.src);if(info.width!==e.pixelWidth||info.height!==e.pixelHeight)throw Error('图片实际像素尺寸与项目元数据不一致，请重新导入。');const scale=e.fit==='contain'?Math.min(e.w/info.width,e.h/info.height):e.fit==='cover'?Math.max(e.w/info.width,e.h/info.height):Math.max(e.w/info.width,e.h/info.height),dpi=25.4/scale;if(dpi<V60_IMAGE_LIMITS.minDpi)throw Error('图片有效分辨率 '+Math.round(dpi)+' DPI 低于 '+V60_IMAGE_LIMITS.minDpi+'，请更换高分辨率文件或缩小。');
 const src=esc(e.src),frame=imageSvgFrameV106(e);return{markup:'<image x="'+f(frame.x)+'" y="'+f(frame.y)+'" width="'+f(frame.w)+'" height="'+f(frame.h)+'" xlink:href="'+src+'" preserveAspectRatio="'+frame.ratio+'" opacity="'+f(e.opacity)+'" data-v86-pixels="'+info.width+'x'+info.height+'"/>',image:{width:info.width,height:info.height,dpi:Math.round(dpi),bytes:info.bytes,fit:e.fit,originalUploadDifferent:Boolean((raw.originalPixelWidth&&raw.originalPixelWidth!==info.width)||(raw.originalPixelHeight&&raw.originalPixelHeight!==info.height))}};}
export async function prepareArtworkFontsV86(state){const els=visible(state);await prepareFontsV74({...state,elements:els});if(els.some(e=>e.type==='barcode-qr-group'||e.type==='generated-code'&&generatedCodeLayoutV72(e,state.variables||{}).label))await loadFontV74('lato',400);
 if(typeof Image!=='undefined')await Promise.all(els.filter(e=>e.type==='image').map(async e=>{const info=rasterHeaderV86(e.src),img=new Image();img.src=e.src;await img.decode();if(img.naturalWidth!==info.width||img.naturalHeight!==info.height)throw Error('图片无法按其真实像素尺寸解码，请重新导入。');}));}
function nativeVectorMarkup(e,geo,unique,cross){
 const marker={...e,id:unique},layer=buildNativeSvgV20Layer({elements:[marker]},geo);
 let defs=layer.defs,body=layer.body.replace('id="boxstudio-v20-native-appearance"','id="'+unique+'-native"');
 if(layer.stats.objects){body=body.replace(' clip-path="url(#v20-'+unique+'-panel-clip)"','');
  if(cross&&crossClipNodes(e).length>=3){const nodes=clipGeometryV25(e).nodes;let d='M '+f(nodes[0].anchor[0])+' '+f(nodes[0].anchor[1]);for(let i=0;i<nodes.length;i++){const a=nodes[i],b=nodes[(i+1)%nodes.length];d+=a.outActive||b.inActive?' C '+[...a.outPoint,...b.inPoint,...b.anchor].map(f).join(' '):' L '+b.anchor.map(f).join(' ');}d+=' Z';const re=new RegExp('(<clipPath id="v20-'+unique+'-editable-clip"[^>]*>)[\\s\\S]*?(</clipPath>)');defs=defs.replace(re,'$1<path d="'+d+'"/>$2');}
 }
 const mark=e.svgMark,lines=mark?.lines||[];if(!layer.stats.objects&&!lines.length)throw Error('SVG 对象没有可验证的原生路径。');
 if(lines.length&&(!cross||!layer.stats.objects)){if(!mark.width||!mark.height)throw Error('SVG 对象原始画板无效。');const p=cross?{x:0,y:0}:geo.panelMap[e.panelId],t=localMatrix(e,p),sx=e.w/mark.width,sy=e.h/mark.height;body+='<g transform="'+t.str+'"><g transform="scale('+f(sx)+' '+f(sy)+')">'+lines.map(l=>'<line x1="'+f(l.x1)+'" y1="'+f(l.y1)+'" x2="'+f(l.x2)+'" y2="'+f(l.y2)+'" stroke="#111" stroke-width="'+f(Math.max(mark.width,mark.height)/220)+'" fill="none"/>').join('')+'</g></g>';}
 if(cross&&!layer.stats.objects&&crossClipNodes(e).length>=3){const nodes=clipGeometryV25(e).nodes;let d='M '+nodes[0].anchor.map(f).join(' ');for(let i=0;i<nodes.length;i++){const a=nodes[i],b=nodes[(i+1)%nodes.length];d+=a.outActive||b.inActive?' C '+[...a.outPoint,...b.inPoint,...b.anchor].map(f).join(' '):' L '+b.anchor.map(f).join(' ');}defs+=clip(unique+'-line-cross-clip','<path d="'+d+' Z"/>');body=clipGroup(unique+'-line-cross-clip',body);}
 return{defs,body};
}
function checkMarkup(svg){if(/<\s*(script|foreignObject|iframe|text|style|filter)\b/i.test(svg)||/\son[a-z]+\s*=/i.test(svg)||/url\(\s*['"]?(?!#)[^)]/i.test(svg)||/(?:href|xlink:href)\s*=\s*["'](?!#|data:image\/(?:png|jpeg|webp);base64,)/i.test(svg))throw Error('图文含未转曲文本、外部资源或不支持的 SVG 特性。');}
function issue(code,message,elementId=null){return{code,message,elementId};}
function requireSource(result){if(result.ok)return result;throw Object.assign(new Error(result.errors.map(e=>e.message).join('；')),{code:'ARTWORK_IMPOSITION_BLOCKED',issues:result.errors});}
export function buildArtworkSourceV86(state,{doc=sourceDielineV84(state).doc,bleed=0,separateFinishes=false}={}){
 const errors=[],warnings=[],objects=[],defs=[],groups=[],result={ok:false,errors,warnings,defs:'',body:'',report:null};let geo,m,panels,outline,windowInk=null,receiver=null,trimId='v86-trim',bleedId='v86-bleed',outsideId='v86-outside-trim';
 try{bleed=n(bleed);if(bleed<0||bleed>100)throw Error('实际印刷出血须在 0–100 mm。');({geo}=artworkRegistrationV86(state,doc));if(geo.facetedSleeveV110&&bleed>0)throw Error('八面倒角封套尚未核验正出血，请选择 0 mm 实际裁切。');if(geo.physicalWindowV89?.status==='invalid')throw Error(geo.physicalWindowV89.reason);m=measureDielineV84(doc);if(m.validation.errors.length)throw Error('源刀版存在结构错误，不能生成配准印刷文件。');panels=Object.values(geo.panelMap||{}).filter(p=>p&&p.kind!=='glue').map(p=>({...p,poly:polygon(p)}));if(!panels.length)throw Error('缺少可映射印刷面。');if(panels.some(p=>polygonAreaV85(p.poly)<EPS))throw Error('印刷面多边形无效。');if(receiver0427V102(geo)&&visible(state).length===0)throw Error('当前没有可见印刷图文。');receiver=verifiedReceiverInkV102(geo,doc,{bleed});windowInk=buildWindowInkClipV90(geo,doc,m,{bleed});outline=receiver?receiver.outline:windowInk?windowInk.outline:m.contour.eligible?m.contour.rawPoints:null;
  if(!outline&&bleed>0)throw Error('当前曲线/多环刀版无已验证闭合直线轮廓，不能可靠生成真实外扩出血；选择实际裁切/面内剪裁 0 mm。');
  if(!outline)warnings.push(issue('PANEL_CLIP_ONLY','复杂刀版使用已映射面板与实际刀线外接范围交集剪裁；未验证真实净裁切轮廓，不提供外扩出血。'));
  if(windowInk)warnings.push(issue('WINDOW_NATIVE_CLIP',windowInk.report.bleedV91?'真实 CUT 不变：已绘制墨水可进入内窗裁切废边和外轮廓 '+f(bleed)+' mm 出血带；内窗无墨核心保留，未自动扩展颜色/图像。核验实际墨水覆盖、裁切容差和印厂样品。':'真实开窗从同一结构 CUT 闭合环减去；0 mm 实际裁切，不自动生成内窗/外轮廓出血；裁切后重要文案、编码及安全留边仍需印厂打样核验。'));
  if(receiver)warnings.push(issue('RECEIVER_NATIVE_CLIP',receiver.report.bleedV104?'真实外刀线和四孔位置保持不变。仅已绘墨水可进入安全范围，四孔分别保留至少 1 mm 无墨核心；可另用本地 ICC 转换不透明图文；实际覆盖和印厂色样须核对。':'四个插孔均按实际刀线奇偶扣除，实际出血 0 mm；图像或转曲素材中的文字/编码须人工复核。'));
  const bound=outline||boxPoly(m.cut);defs.push(clip(trimId,receiver?receiver.pathMarkup:windowInk?windowInk.pathMarkup:poly(bound)));if(bleed>0){defs.push(clip(bleedId,receiver?.outerBleedMarkup||windowInk?.outerBleedMarkup||expandedPolygon(outline,bleed)),clip(outsideId,receiver?.outerRingMarkup||windowInk?.outerRingMarkup||outsideTrim(outline,bleed)));warnings.push(issue('BLEED_AUTHORED_ONLY','出血仅保留已绘制延伸的图文，不自动扩展背景/图片或补色；请核对满版覆盖。'));}
  const visibleEls=visible(state);if(!visibleEls.length)throw Error('当前没有可见印刷图文。');
  const visibleState={...state,elements:visibleEls,hiddenGroups:{marks:false}};
  for(const e of [...barcodeChecksV70(visibleState).filter(c=>c.severity==='error'),...generatedCodeChecksV72(visibleState)])errors.push(issue(e.code,e.message||e.detail,e.elementId));
  const panelDefs=new Map();for(const [i,p] of panels.entries()){const id='v86-face-'+(i+1);panelDefs.set(p.id,{id,expanded:id+'-expanded',p});defs.push(clip(id,poly(p.poly)));if(bleed>0)defs.push(clip(id+'-expanded',expandedPolygon(p.poly,bleed)));}
  defs.push(clip('v86-all-faces',panels.map(p=>poly(p.poly)).join('')));if(bleed>0)defs.push(clip('v86-all-faces-expanded',panels.map(p=>expandedPolygon(p.poly,bleed)).join('')));
  for(const [i,raw] of visibleEls.entries()){
   const id='v86-object-'+(i+1),e={...raw,id},cross=raw.type==='cross-panel-artwork';let source='',extra='',panel=null,critical=false,actualBounds=null,image=null,extent=null;
   try{
    const finish=raw.printFinishV79?printFinishV79(raw.printFinishV79):{type:'none'};if(finish.type!=='none'){if(receiver)throw Error('四个真实插孔尚未验证局部印刷工艺版。');if(windowInk)throw Error('真实结构开窗暂未验证局部工艺版剪裁；请移除工艺或仅输出结构刀线。');if(!separateFinishes)throw Error('包含局部印刷工艺；须另行交付专色工艺版，当前普通印刷层不自动合并。');warnings.push(issue('SEPARATE_FINISH_REQUIRED',raw.id+'：保留原有普通印刷颜色；'+finish.type+' 不模拟为普通颜料，必须单独交付实际工艺版。',raw.id));}
    const face=cross?null:panelDefs.get(raw.panelId);if(!cross&&!face)throw Error('找不到已确认印刷面（或对象位于胶舌）。');panel=face?.p;
    if(raw.svgMark?.exactArtboardV91&&!exactFillOnlyV91(raw.svgMark))throw Error('毫米原版 1:1 SVG 记录或图元不一致，请重新导入原文件。');
    if(cross||raw.type==='svg-symbol'){const v=nativeVectorMarkup(e,geo,id,cross);extra=v.defs;source=v.body;}
    else if(raw.type==='artwork-path-v86'){source=artworkPathSvgV86(e,geo,{interactive:false}).replace(/\bdata-v86-ink(?=\s+d=)/g,'data-v86-ink="true"');const t=localMatrix(e,panel);extent=boxPoly({minX:0,minY:0,maxX:e.w,maxY:e.h}).map(t.point);}
    else if(isCompoundPathV87(raw)){source=compoundPathSvgV87(e,geo,{interactive:false});const t=localMatrix(e,panel);extent=boxPoly({minX:0,minY:0,maxX:e.w,maxY:e.h}).map(t.point);}
    else if(raw.type==='production-polygon'){if(!Array.isArray(raw.points)||raw.points.length<3)throw Error('填色多边形无效。');const pts=raw.points.map(p=>({x:n(panel.x)+n(p[0]),y:n(panel.y)+n(p[1])}));source='<polygon points="'+pstr(pts)+'" fill="'+color(raw.fillColor||'#000')+'"/>';extent=pts;}
    else{
     const t=localMatrix(e,panel);let markup='',r=boxPoly({minX:0,minY:0,maxX:n(raw.w),maxY:n(raw.h)});extent=r.map(t.point);
     if(['text','notice'].includes(raw.type)){const text=textPaths(raw,state);markup=text.markup;r=text.bounds;critical=true;}
     else if(raw.type==='image'){const im=imageMarkup(raw);markup=im.markup;image=im.image;if(image.dpi<V60_IMAGE_LIMITS.warnDpi)warnings.push(issue('IMAGE_DPI',raw.id+'：'+image.dpi+' DPI，建议 ≥ '+V60_IMAGE_LIMITS.warnDpi,raw.id));if(image.originalUploadDifferent)warnings.push(issue('IMAGE_STORED_RESOLUTION',raw.id+'：已保留项目中原有图像字节，项目导入时曾缩放原上传。',raw.id));}
     else if(raw.type==='barcode-qr-group'){markup=barcodeMarkup(raw,state);critical=true;}
     else if(raw.type==='generated-code'){markup=generatedMarkup(raw,state);critical=true;}
     else if(raw.type==='icon'){markup=handlingSvgV72(e);if(windowInk||receiver)critical=true;if(!markup)throw Error('运输标识没有原生轮廓。');}
     else if(raw.patternIdV76){markup=patternSvgV76(e);if(!markup)throw Error('图案没有原生轮廓。');}
     else if(raw.assetIdV74){if(!artworkPrimitivesV74(e).length)throw Error('素材找不到原生图元。');markup=artworkSvgV74(e);}
     else if(raw.type==='shape')markup=rect(0,0,e.w,e.h,'fill="'+color(e.fill||'none')+'" stroke="#111" stroke-width="2"');
     else if(raw.type==='line')markup='<line fill="none" x1="0" y1="0" x2="'+f(e.w)+'" y2="'+f(e.h)+'" stroke="#111" stroke-width="2"/>';
     else throw Error('尚无精确印刷序列化器：'+raw.type);
     actualBounds=r.map(t.point);source='<g transform="'+t.str+'">'+markup+'</g>';
    }
    if(critical&&(!inside(panel.poly,actualBounds)||outline&&!inside(outline,actualBounds)))throw Error('关键文字/编码超出真实印刷面或裁切边界，不能静默剪裁。');
    let windowClearance=null,slotClearance=null;
    if(receiver&&critical){
     const bb=polygonBoundsV85([...(actualBounds||[]),...(extent||[])]),stroke=raw.type==='barcode-qr-group'?Math.max(barcodeGroupLayoutV70(raw).stroke/2,n(raw.w)/250):raw.type==='icon'?2:0;
     slotClearance=receiverClearanceV102(bb,receiver.report,stroke);
     if(!slotClearance.passed)throw Error('关键文字/条码/二维码/运输标识距插孔或实际裁切外边 '+f(slotClearance.minimumMm)+' mm，小于含完整对象边框、留白和笔画的安全留边 '+f(slotClearance.requiredMm)+' mm。');
    }
    if(windowInk){
     const report=windowInk.report,b=report.boundsMm;
     if(critical){
      // Use the full authoring box as well as true glyph/control bounds. Codes
      // include their complete quiet-zone box and any painted border stroke.
      const all=[...(actualBounds||[]),...(extent||[])],bb=polygonBoundsV85(all),distance=windowBoundsDistanceV90(bb,b),
       strokeMargin=raw.type==='barcode-qr-group'?Math.max(barcodeGroupLayoutV70(raw).stroke/2,n(raw.w)/250):raw.type==='icon'?2:0,
       required=report.criticalContentClearanceMm+report.curveClipToleranceMm+strokeMargin+.005;
      if(distance===null||distance<required-EPS)throw Error('关键文字/编码/运输标识的完整对象（含留白/笔画）与真实开窗安全范围相交；要求距保守窗口外接框 ≥ '+f(required)+' mm。');
      windowClearance={conservativeBoundsDistanceMm:f(distance),requiredMm:f(required),passed:true};
     }else{
      // Decoration may be cut intentionally. Unclassified image/SVG/paths could
      // contain user-baked text or codes; reviewer must check their semantics.
      const known=extent||actualBounds,distance=known?.length?windowBoundsDistanceV90(polygonBoundsV85(known),b):null;
      if(distance==null||distance<report.curveClipToleranceMm+1)warnings.push(issue('WINDOW_ARTWORK_CLIPPED',raw.id+'：非关键图元可能被真实窗孔'+(windowInk.report.bleedV91?'无墨废料核心':'')+'裁切（透明而非白色覆盖）。若内含文字、编码或重要标识，请在原稿中复核。',raw.id));
     }
    }
    if(!critical&&extent&&(!inside(panel.poly,extent)||outline&&!inside(outline,extent)))warnings.push(issue('ARTWORK_CLIPPED',raw.id+'：对象超出绑定面；按面板与实际裁切区域剪裁。已绘制外沿在出血模式下仅保留于裁切外侧。',raw.id));
    if(!source||!source.trim())throw Error('未生成可印刷矢量/图片。');checkMarkup(extra+source);
    defs.push(extra,'<g id="'+id+'">'+source+'</g>');const faceId=cross?'v86-all-faces':face.id,expanded=cross?'v86-all-faces-expanded':face.expanded;
    const interior=clipGroup(trimId,clipGroup(faceId,use(id))),outside=bleed>0&&!critical?clipGroup(bleedId,clipGroup(outsideId,clipGroup(expanded,use(id)))):'';
    groups.push('<g data-v86-source-id="'+esc(raw.id)+'" data-v86-panel="'+esc(cross?'cross-panel':raw.panelId)+'">'+outside+interior+'</g>');
    objects.push({id:raw.id,type:raw.type,panelId:cross?'cross-panel':raw.panelId,outlinedText:['text','notice'].includes(raw.type),separateFinish:finish.type==='none'?null:finish.type,image,critical,bounds:actualBounds?polygonBoundsV85(actualBounds):extent?polygonBoundsV85(extent):null,...(windowClearance?{windowClearanceV90:windowClearance}:{}),...(slotClearance?{receiverClearanceV102:slotClearance}:{})});
   }catch(error){errors.push(issue('ARTWORK_OBJECT',raw.id+'：'+error.message,raw.id));}
  }
  if(objects.some(e=>['generated-code','barcode-qr-group'].includes(e.type)))warnings.push(issue('CODE_LABEL_FONT','编码条模块为原生几何；可读标签使用固定 Lato 字形轮廓，而非系统字体。'));
  if(!groups.length&&!errors.length)errors.push(issue('EMPTY_ARTWORK','无可交付印刷图文。'));
  const sourceDefs='<defs>'+defs.join('')+'</defs>',body='<g id="v86-source-artwork">'+groups.join('')+'</g>';
  result.ok=errors.length===0;result.defs=result.ok?sourceDefs:'';result.body=result.ok?body:'';
  result.report={schema:'boxstudio.artwork-registration-v86',registered:true,sourceWidthMm:doc.width,sourceHeightMm:doc.height,availablePanelCount:panels.length,clipping:receiver?(bleed?'verified-straight-four-receiver-authored-bleed':'verified-straight-four-receiver-trim'):windowInk?(windowInk.report.bleedV91?'verified-cut-window-authored-bleed':outline?'verified-cut-window-trim':'mapped-panels-cut-bounds-window'):outline?(bleed?'verified-cut-with-authored-bleed':'verified-cut-trim'):'mapped-panels-cut-bounds',actualBleedMm:bleed,...(receiver?{receiverSlotsV102:receiver.report}:{}),...(windowInk?{physicalWindowV90:windowInk.report}:{}),printSide:'2D 外侧图文 / 同一设计原点',fontPolicy:'已选字形转曲，不悄悄替换系统字体',imagePolicy:'保持项目中嵌入的原像素数据；不截图、不二次重采样',separateFinishes:Boolean(separateFinishes),objects,errors,warnings,pdfArtworkSupported:false};
  if(result.ok)checkMarkup(sourceDefs+body);
 }catch(e){errors.push(issue('ARTWORK_REGISTRATION',e.message));result.ok=false;result.defs='';result.body='';if(!result.report)result.report={schema:'boxstudio.artwork-registration-v86',registered:false,errors,warnings};}
 return result;
}
function svgRoot(width,height,body,extra=''){const svg='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="'+f(width)+'mm" height="'+f(height)+'mm" viewBox="0 0 '+f(width)+' '+f(height)+'" '+extra+'>'+body+'</svg>';if(typeof DOMParser!=='undefined'&&new DOMParser().parseFromString(svg,'image/svg+xml').querySelector('parsererror'))throw Error('SVG 文件 XML 校验未通过，已阻止下载。');return svg;}
export function buildSingleArtworkSvgV86(state,options={}){const doc=options.doc||sourceDielineV84(state).doc,source=requireSource(buildArtworkSourceV86(state,{...options,doc})),m=measureDielineV84(doc),bleed=source.report.actualBleedMm;
 if(m.cut.minX-bleed<0||m.cut.minY-bleed<0||m.cut.maxX+bleed>doc.width||m.cut.maxY+bleed>doc.height)throw Error('当前单张刀版画板未留足完整出血；请保留原点并扩大画板后导出。');
 return{svg:svgRoot(doc.width,doc.height,source.defs+source.body,'data-boxstudio-layer="print-artwork-only"'),report:source.report};
}
export function buildImposedArtworkV86(state,doc,settings,{actualBleed=0,acceptWarnings=false}={}){
 const checked=requireSource(buildArtworkSourceV86(state,{doc,bleed:actualBleed})),{plan,doc:sheet}=imposedDocumentV84(doc,settings,{acceptWarnings});
 if(checked.report.actualBleedMm>plan.settings.bleed+EPS)throw Error('真实印刷出血大于拼版预留，不能保证相邻副本净距。');
 if(plan.packingMethod==='contour'&&checked.report.clipping.startsWith('mapped-panels-cut-bounds'))throw Error('异形互锁要求可验证真实裁切剪裁。');
 const inner=checked.body,defs=checked.defs.replace('</defs>',inner+'</defs>');
 const placements=plan.placements.map(p=>'<g data-v86-print-copy="'+p.number+'" data-rotation="'+p.rotation+'" transform="matrix('+p.matrix.join(' ')+')">'+use('v86-source-artwork')+'</g>').join('');
 const structural=buildDielineSvgV38(sheet,{includeZones:false}),structureBody=structural.replace(/^.*?<svg[^>]*>/s,'').replace(/<\/svg>$/,'').replaceAll('id="layer-','id="v86-proof-layer-');
 const svg=svgRoot(plan.settings.width,plan.settings.height,defs+'<g id="v86-print-layer">'+placements+'</g>','data-boxstudio-layer="print-artwork-only"');
 const proofStyle='<style>#v86-registration-proof-lines #v86-proof-layer-CUT path{stroke:#c0253b;stroke-width:.35}#v86-registration-proof-lines #v86-proof-layer-CREASE path{stroke:#ad5b1b;stroke-dasharray:2 1}#v86-registration-proof-lines #v86-proof-layer-PERF path{stroke:#6a46ae}#v86-registration-proof-lines #v86-proof-layer-GLUE path{stroke:#038078}</style>';
 const proof=svgRoot(plan.settings.width,plan.settings.height,defs+proofStyle+'<rect width="100%" height="100%" fill="#fff"/><g id="v86-print-layer">'+placements+'</g><g id="v86-registration-proof-lines">'+structureBody+'</g>','data-boxstudio-layer="registration-proof-not-print"');
 const report={...checked.report,schema:'boxstudio.imposed-artwork-v86',sheetWidthMm:plan.settings.width,sheetHeightMm:plan.settings.height,packingMethod:plan.packingMethod,count:plan.count,placements:plan.placements.map(p=>({number:p.number,rotation:p.rotation,matrix:p.matrix,x:p.x,y:p.y,width:p.w,height:p.h})),sameRigidMatrices:true,registrationProofNotPrint:true,limitations:['SVG 为实际 RGB 图文/原生向量与项目原有像素文件，非 PDF/X 或 CMYK 认证。','结构 PDF/DXF/SVG 独立输出；独立印刷 PDF 由原生渲染器在验证支持的图文、裁切与色彩条件后生成。','叠合 SVG 仅供核对，不得作为生产图文印版。','出血仅保留已设计延伸的图文，不自动补色；印厂须核对。']};
 return{svg,proof,report,plan};
}
