// Private, browser-local path-only shipping symbols. No raw SVG markup survives
// import and no network, DOM execution, or external-resource resolution occurs.
import {pathBoundsV87,parseTransformV87,identityV87,mulV87,transformPointV87,numbersV87,numberV87} from './artworkPdfGeometryV87.js';
import {PERSONAL_SVG_GEOMETRY_ATTRS_V97,PERSONAL_SVG_TAGS_V97,PERSONAL_SVG_ARC_ERROR_V97,personalSvgGeometryV97,personalSvgAffineV97} from './personalSvgGeometryV97.js';
export const PERSONAL_HANDLING_KEY_V96='boxstudio-personal-handling-v96';
export const PERSONAL_HANDLING_TYPE_V96='personal-v96';
export const PERSONAL_HANDLING_SCHEMA_V96='boxstudio.personal-handling-icon-v96';
const BACKUP='boxstudio.personal-handling-library-v96',MAX_ROWS=100,MAX_PATHS=256,MAX_OPS=12000,MAX_SVG=1_000_000,MAX_LIBRARY=4_000_000;
const enc=new TextEncoder(),fail=message=>{throw new Error(message);},size=v=>enc.encode(typeof v==='string'?v:JSON.stringify(v)).length;
const own=(o,k)=>Object.hasOwn(o,k),plain=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&[Object.prototype,null].includes(Object.getPrototypeOf(o));
const finite=n=>typeof n==='number'&&Number.isFinite(n),validKeys=(o,allowed)=>plain(o)&&Object.keys(o).every(k=>allowed.includes(k));
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const makeLocalId=f=>'local-v96-'+String(f());const validId=id=>typeof id==='string'&&/^local-v96-[a-zA-Z0-9_-]{1,90}$/.test(id);
const str=(v,max,label,{empty=false}={})=>{if(typeof v!=='string'||v.length>max||/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v)||!empty&&!v.trim())fail(label+'无效。');return v.trim();};
// Explicit, finite, opaque sRGB only. No browser CSS evaluation or URL
// resolution. CSS decimal/percentage channels are rounded to the nearest
// 8-bit channel, exactly matching the stored #rrggbb color contract.
const NAMED_V97=Object.freeze({black:'#000000',silver:'#c0c0c0',gray:'#808080',grey:'#808080',white:'#ffffff',maroon:'#800000',red:'#ff0000',purple:'#800080',fuchsia:'#ff00ff',green:'#008000',lime:'#00ff00',olive:'#808000',yellow:'#ffff00',navy:'#000080',blue:'#0000ff',teal:'#008080',aqua:'#00ffff',orange:'#ffa500'});
const CSS_CHANNEL_V97=/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)%?$/;
export function personalHandlingColorV97(v){
 if(typeof v!=='string')fail('图标颜色必须为明确的实色 RGB 或 none。');
 const c=v.trim().toLowerCase();if(c==='none')return null;if(own(NAMED_V97,c))return NAMED_V97[c];
 if(/^#[0-9a-f]{3}$/.test(c))return'#'+[...c.slice(1)].map(x=>x+x).join('');
 if(/^#[0-9a-f]{6}$/.test(c))return c;
 const rgb=/^rgb\(\s*([^()]*)\s*\)$/.exec(c);
 if(rgb){const body=rgb[1].trim(),parts=body.includes(',')?body.split(',').map(v=>v.trim()):body.split(/\s+/);if(parts.length===3&&parts.every(v=>CSS_CHANNEL_V97.test(v))&&(!body.includes(',')||parts.every(v=>v.endsWith('%'))||parts.every(v=>!v.endsWith('%')))){
  const vals=parts.map(v=>{const pct=v.endsWith('%'),n=Number(pct?v.slice(0,-1):v);if(!Number.isFinite(n)||n<0||n>(pct?100:255))fail('RGB 通道超出 0–255 或 0–100% 范围。');return Math.round(pct?n*255/100:n);});
  return'#'+vals.map(n=>n.toString(16).padStart(2,'0')).join('');
 }}
 fail('只支持不透明实色 #RGB/#RRGGBB、rgb()、常用明确颜色名或 none；不接受透明、渐变、CMYK 名称或外部颜色。');
}
const color=personalHandlingColorV97;
const canonicalColor=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():null;
const cap=v=>{if(!['butt','round','square'].includes(v))fail('笔端样式不支持。');return v;};
const join=v=>{if(!['miter','round','bevel'].includes(v))fail('笔角样式不支持。');return v;};
const rule=v=>{if(!['nonzero','evenodd'].includes(v))fail('复合路径填充规则无效。');return v;};
const round=n=>Object.is(n,-0)?0:+n.toFixed(10);

function primitiveV96(p,budget){
 if(!validKeys(p,['ops','fill','rule','stroke','cap','join','miter','fillColor','strokeColor'])||typeof p.fill!=='boolean'||!finite(p.stroke)||p.stroke<0||p.stroke>1||!finite(p.miter)||p.miter<1||p.miter>20||!Array.isArray(p.ops)||p.ops.length<2||(budget.ops+=p.ops.length)>MAX_OPS)fail('本机图标路径/笔画数据无效或超出容量。');
 const fc=canonicalColor(p.fillColor),sc=canonicalColor(p.strokeColor);
 if(p.fill?!fc:p.fillColor!==null)fail('填充颜色与图元状态不一致。');
 if(p.stroke>0?(!sc||round(p.stroke)===0):p.strokeColor!==null)fail('描边颜色与图元状态不一致。');
 if(!p.fill&&!p.stroke)fail('图标包含无可见图文的空路径。');
 let subpath=false,drawn=false;const ops=p.ops.map(o=>{
  if(!Array.isArray(o)||!['M','L','C','Z'].includes(o[0])||o.length!==({M:3,L:3,C:7,Z:1})[o[0]]||o.slice(1).some(n=>!finite(n)||Math.abs(n)>20))fail('图标包含非原生、无效或超范围控制点。');
  if(o[0]==='M'){subpath=true;}else if(!subpath)fail('图标路径必须由 M 起点开始。');else if(o[0]==='L'||o[0]==='C')drawn=true;
  return o.map((v,i)=>i?round(v):v);
 });
 if(!drawn)fail('图标路径没有实际绘制线段。');
 const b=pathBoundsV87(ops);
 // Use the conservative stroke envelope (including square caps/miter corners)
 // rather than silently clip a path outside its authoring viewBox.
 const margin=p.stroke/2*Math.max(p.cap==='square'?Math.SQRT2:1,p.join==='miter'?p.miter:1);
 if(!b||b.minX-margin<-1e-7||b.minY-margin<-1e-7||b.maxX+margin>1+1e-7||b.maxY+margin>1+1e-7)fail('图标路径或完整描边超出图标画板；请扩大源 SVG viewBox/留白后再导入。');
 return {ops,fill:p.fill,rule:rule(p.rule),stroke:round(p.stroke),cap:cap(p.cap),join:join(p.join),miter:round(p.miter),fillColor:fc,strokeColor:sc};
}
function curveMetadataV97(v){
 if(!validKeys(v,['arcCount','arcSegments','normalizedErrorBound'])||!Number.isInteger(v.arcCount)||v.arcCount<1||v.arcCount>MAX_OPS||!Number.isInteger(v.arcSegments)||v.arcSegments<v.arcCount||v.arcSegments>MAX_OPS||!finite(v.normalizedErrorBound)||v.normalizedErrorBound<=0||v.normalizedErrorBound>PERSONAL_SVG_ARC_ERROR_V97)fail('SVG 圆弧曲线转换说明无效。');
 return {arcCount:v.arcCount,arcSegments:v.arcSegments,normalizedErrorBound:v.normalizedErrorBound};
}
export function validatePersonalHandlingIconV96(raw){
 if(!validKeys(raw,['schema','id','name','category','keywords','sourceFile','sourceNote','primitives','geometryV97'])||raw.schema!==PERSONAL_HANDLING_SCHEMA_V96||!validId(raw.id)||!Array.isArray(raw.primitives)||!raw.primitives.length||raw.primitives.length>MAX_PATHS||!Array.isArray(raw.keywords)||raw.keywords.length>12)fail('不是有效的本机矢量图标记录。');
 const sourceFile=str(raw.sourceFile,160,'源文件名',{empty:true});if(/[\\/]/.test(sourceFile))fail('只保留源文件名，不保留本机目录。');
 const budget={ops:0},out={schema:PERSONAL_HANDLING_SCHEMA_V96,id:raw.id,name:str(raw.name,80,'图标名称'),category:str(raw.category,40,'图标分类'),keywords:[...new Set(raw.keywords.map(k=>str(k,40,'图标关键词')))],sourceFile,sourceNote:str(raw.sourceNote,1024,'来源说明',{empty:true}),primitives:raw.primitives.map(p=>primitiveV96(p,budget))};
 if(own(raw,'geometryV97'))out.geometryV97=curveMetadataV97(raw.geometryV97);
 if(size(out)>MAX_SVG)fail('本机图标规范化数据超过 1 MB。');return out;
}
export function personalHandlingElementV96(record){const r=validatePersonalHandlingIconV96(record);return{type:'icon',icon:PERSONAL_HANDLING_TYPE_V96,name:r.name,personalHandlingV96:r};}
// Editing operates on an explicit validated copy. It never writes a shelf,
// project, or another placed snapshot; UI chooses which record to commit.
const EDIT_KEYS_V97=['fillColor','strokeColor','stroke','rule','cap','join','miter'];
function patchPrimitiveV97(p,patch){
 if(!validKeys(patch,EDIT_KEYS_V97)||Object.keys(patch).length===0)fail('原生路径样式编辑含无效字段。');
 const q={...p,...patch};
 if(own(patch,'fillColor')){q.fillColor=patch.fillColor===null?null:color(patch.fillColor);q.fill=q.fillColor!==null;}
 if(own(patch,'strokeColor')){q.strokeColor=patch.strokeColor===null?null:color(patch.strokeColor);if(q.strokeColor===null){if(own(patch,'stroke')&&Number(patch.stroke)!==0)fail('无描边颜色不能保留正描边宽度。');q.stroke=0;}}
 return q;
}
export function editPersonalHandlingPaintV97(record,patches){
 const r=validatePersonalHandlingIconV96(record);
 if(!Array.isArray(patches)||!patches.length||patches.length>r.primitives.length)fail('请选择至少一条原生路径编辑。');
 const seen=new Set(),primitives=[...r.primitives];
 for(const row of patches){
  if(!plain(row)||!Number.isInteger(row.index)||row.index<0||row.index>=primitives.length||seen.has(row.index))fail('原生路径索引无效或重复。');
  const {index,...rest}=row;let patch=rest;
  if(own(rest,'patch')){if(Object.keys(rest).length!==1)fail('路径样式编辑格式无效。');patch=rest.patch;}
  seen.add(index);primitives[index]=patchPrimitiveV97(primitives[index],patch);
 }
 return validatePersonalHandlingIconV96({...r,primitives});
}
export const editPersonalHandlingPrimitiveV97=(record,index,patch)=>editPersonalHandlingPaintV97(record,[{index,patch}]);
export function coloredPersonalHandlingV97(el){
 if(el?.icon!==PERSONAL_HANDLING_TYPE_V96)return false;
 return validatePersonalHandlingIconV96(el.personalHandlingV96).primitives.some(p=>[p.fillColor,p.strokeColor].some(v=>v!==null&&v!=='#000000'&&v!=='#ffffff'));
}


// Limited XML reader. Unlike a generic DOM import, it never resolves external
// entities, markup, style sheets or namespace prefixes, and permits only text
// metadata in title/desc/metadata. All attributes are validated at import.
function xmlText(s){
 if(/&(?!(?:amp|lt|gt|quot|apos|#\d{1,7}|#x[\da-fA-F]{1,6});)/.test(s))fail('SVG 含不支持的 XML 实体。');
 return s.replace(/&(amp|lt|gt|quot|apos|#\d{1,7}|#x[\da-fA-F]{1,6});/g,(_,k)=>{if(k[0]!=='#')return{amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[k];const n=k[1]==='x'?parseInt(k.slice(2),16):Number(k.slice(1));if(!Number.isInteger(n)||n<32&&!([9,10,13].includes(n))||n>0x10ffff||n>=0xd800&&n<=0xdfff)fail('SVG 文本实体无效。');return String.fromCodePoint(n);});
}
function vectorXmlV96(input){
 if(typeof input!=='string'||size(input)>MAX_SVG)fail('SVG 无效或超过 1 MB。');
 let text=input.replace(/^\uFEFF/,'').trim();text=text.replace(/^<\?xml\s+version=(?:"1\.0"|'1\.0')(?:\s+encoding=(?:"UTF-8"|'UTF-8'))?(?:\s+standalone=(?:"(?:yes|no)"|'(?:yes|no)'))?\s*\?>\s*/i,'');
 if(/<!DOCTYPE|<!ENTITY|<\?|<!\[CDATA\[/i.test(text))fail('SVG 不允许 DTD、实体声明、处理指令或 CDATA。');
 const tags=/<(?:\/([A-Za-z][\w.-]*)\s*|([A-Za-z][\w.-]*)((?:\s+[A-Za-z_][\w:.-]*\s*=\s*(?:"[^"<]*"|'[^'<]*'))*\s*)(\/)?)>|<!--[^]*?-->/g,attrs=/([A-Za-z_][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g,root={tag:'root',children:[],attrs:{},text:''},stack=[root],meta=new Set(['title','desc','metadata']);let at=0,m,count=0;
 const consume=s=>{if(!s)return;const node=stack.at(-1);if(meta.has(node.tag)){node.text+=xmlText(s);if(node.text.length>1024)fail('SVG 来源说明超过 1024 字符。');}else if(!/^\s*$/.test(s))fail('SVG 含未转曲文字或不支持的 XML。');};
 while((m=tags.exec(text))){
  consume(text.slice(at,m.index));at=tags.lastIndex;if(m[0].startsWith('<!--'))continue;
  if(m[1]){if(stack.length<=1||stack.at(-1).tag!==m[1])fail('SVG 标签未正确闭合。');stack.pop();continue;}
  const tag=m[2],parent=stack.at(-1);
  if(!['svg','g',...PERSONAL_SVG_TAGS_V97,'title','desc','metadata'].includes(tag)||PERSONAL_SVG_TAGS_V97.includes(parent.tag)||meta.has(parent.tag)||parent.tag==='root'&&tag!=='svg'||parent.tag!=='root'&&tag==='svg'||meta.has(tag)&&parent.tag!=='svg')fail('SVG 仅接受根画板、分组、受支持原生形状/路径和根级纯文本来源说明；不接受外部资源、文字、图像、遮罩或其他元素。');
  if(++count>1024||stack.length>24)fail('SVG 图元或分组过多。');const a=Object.create(null);attrs.lastIndex=0;let r;while((r=attrs.exec(m[3]||''))){const k=r[1];if(own(a,k)||/^on/i.test(k)||['class','href','xlink:href'].includes(k))fail('不接受 CSS 类、事件、外链或重复属性。');a[k]=xmlText(r[2]??r[3]);}
  const node={tag,attrs:a,children:[],text:''};parent.children.push(node);if(m[4]!=='/')stack.push(node);
 }
 consume(text.slice(at));if(stack.length!==1||root.children.length!==1||root.children[0].tag!=='svg')fail('SVG 根画板无效。');return root.children[0];
}
const styleKeys=['fill','stroke','fill-rule','stroke-width','stroke-linecap','stroke-linejoin','stroke-miterlimit','opacity','fill-opacity','stroke-opacity'];
const styleDefault={fill:'black',stroke:'none','fill-rule':'nonzero','stroke-width':'1','stroke-linecap':'butt','stroke-linejoin':'miter','stroke-miterlimit':'4'};
function strokeWidthV97(v){const x=String(v).trim().toLowerCase();return numberV87(x.endsWith('px')?x.slice(0,-2):x);}
function validateStyleValueV97(k,v){
 const x=v.trim().toLowerCase();if(k==='fill'||k==='stroke')color(x);
 else if(k==='fill-rule')rule(x);
 else if(k==='stroke-linecap')cap(x);
 else if(k==='stroke-linejoin')join(x);
 else if(k==='stroke-width'){if(strokeWidthV97(x)<0)fail('SVG 描边宽度无效。');}
 else if(k==='stroke-miterlimit'){const m=numberV87(x);if(m<1||m>20)fail('SVG miter limit 无效。');}
 else if(k.endsWith('opacity')&&x!=='100%'&&numberV87(x)!==1)fail('不透明度、混合/蒙版不能静默转换为印刷标识。');
 return x;
}
function inlineStyleV97(value){
 if(typeof value!=='string'||value.length>2048||/[{}@!\\]|\/\*|url\s*\(|var\s*\(/i.test(value))fail('只支持明确受限的内联图文样式，不接受选择器、变量、外部资源或复杂 CSS。');
 const out=Object.create(null);for(const raw of value.split(';')){if(!raw.trim())continue;const m=/^\s*([a-z-]+)\s*:\s*([^:]+)\s*$/i.exec(raw),k=m?.[1].toLowerCase();if(!m||!styleKeys.includes(k)||own(out,k))fail('SVG 内联样式含未知/重复属性。');out[k]=validateStyleValueV97(k,m[2]);}return out;
}
function readStyleV96(node,prev){
 const a=node.attrs,style={...prev};
 // Presentation attributes first, then explicit inline style as CSS precedence.
 // Validate supported declarations even if overridden to reject hidden external
 // colors or unsupported partially transparent paint rather than ignore them.
 for(const k of styleKeys)if(own(a,k)){const v=validateStyleValueV97(k,a[k]);if(!k.endsWith('opacity'))style[k]=v;}
 if(own(a,'style'))for(const [k,v] of Object.entries(inlineStyleV97(a.style)))if(!k.endsWith('opacity'))style[k]=v;
 return style;
}
const numericLength=/^([-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?)(px|mm|cm|in|pt|pc)?$/;
function length(v){const m=numericLength.exec(String(v).trim());if(!m)fail('SVG 宽高必须是明确数值长度，不支持百分比或自动布局。');const n=numberV87(m[1])*({px:1,mm:96/25.4,cm:96/2.54,in:96,pt:96/72,pc:16}[m[2]]??1);if(n<=0)fail('SVG 宽高必须为正数。');return n;}
export function importPersonalHandlingSvgV96(svgText,{name,category='我的图标',keywords=[],sourceFile='',sourceNote='',makeId=uid}={}){
 const root=vectorXmlV96(svgText),a=root.attrs;
 if(a.xmlns!==undefined&&a.xmlns!=='http://www.w3.org/2000/svg')fail('SVG 命名空间无效。');
 const allowed=(n,keys)=>{if(Object.keys(n.attrs).some(k=>!keys.includes(k)))fail('SVG 有不支持的属性：'+Object.keys(n.attrs).find(k=>!keys.includes(k)));};
 allowed(root,['xmlns','version','viewBox','width','height','preserveAspectRatio','id','style',...styleKeys]);
 if(a.version!==undefined&&!['1.0','1.1','2.0'].includes(a.version))fail('SVG 版本无效。');
 if(a.preserveAspectRatio!==undefined&&!['xMidYMid','xMidYMid meet'].includes(a.preserveAspectRatio))fail('SVG 画板变形/裁切方式不支持。');
 if(!a.viewBox)fail('SVG 必须包含真实 viewBox 画板。');const vb=numbersV87(a.viewBox);if(vb.length!==4||vb[2]<=0||vb[3]<=0||Math.min(vb[2],vb[3])<1e-6)fail('SVG viewBox 无效。');
 const [x,y,w,h]=vb,s=Math.max(w,h),offsetX=(s-w)/2,offsetY=(s-h)/2;
 if(own(a,'width')!==own(a,'height'))fail('SVG 如声明实物宽高，必须同时声明两项。');
 if(own(a,'width')&&Math.abs(length(a.width)/length(a.height)-w/h)>Math.max(1,w/h)*1e-6)fail('SVG 实物尺寸比例与 viewBox 不一致；不能静默裁切或改变留白。');
 const primitives=[],metadata=[];let chosenTitle='',originalSourceFile,priorGeometry,usedOps=0,arcCount=0,arcSegments=0,normalizedErrorBound=0;
 function walk(node,parentStyle,m){
  if(['title','desc','metadata'].includes(node.tag)){
   allowed(node,[]);const t=node.text.trim();
   if(node.tag==='title'&&!chosenTitle)chosenTitle=t;
   else if(node.tag==='metadata'&&t.startsWith('BoxStudioOriginalSourceFile:')){
    if(originalSourceFile!==undefined)fail('本机 SVG 来源文件说明重复。');originalSourceFile=str(t.slice('BoxStudioOriginalSourceFile:'.length),160,'源文件名',{empty:true});if(/[\\/]/.test(originalSourceFile))fail('只保留源文件名，不保留本机目录。');
   }else if(node.tag==='metadata'&&t.startsWith('BoxStudioCurveGeometryV97:')){
    if(priorGeometry)fail('SVG 圆弧转换说明重复。');let info;try{info=JSON.parse(t.slice('BoxStudioCurveGeometryV97:'.length));}catch{fail('SVG 圆弧转换说明无效。');}priorGeometry=curveMetadataV97(info);
   }else if(t)metadata.push(t);return;
  }
  allowed(node,['id','transform','style',...(PERSONAL_SVG_GEOMETRY_ATTRS_V97[node.tag]||[]),...styleKeys]);
  const style=readStyleV96(node,parentStyle),matrix=node.attrs.transform?mulV87(m,parseTransformV87(node.attrs.transform)):m;
  if(node.tag==='g'){personalSvgAffineV97(matrix,{normalizationScale:s});if(!node.children.length)fail('SVG 包含空分组。');for(const child of node.children)walk(child,style,matrix);return;}
  // A native SVG line has no fill area. Other open subpaths retain the SVG
  // implicit fill closure and the original stroke caps.
  const fc=node.tag==='line'?null:color(style.fill),sc=color(style.stroke),sw=strokeWidthV97(style['stroke-width']);if(sc&&sw<=0)fail('SVG 可见描边宽度必须大于零。');
  const affine=personalSvgAffineV97(matrix,{stroked:Boolean(sc),normalizationScale:s});
  const curve=personalSvgGeometryV97(node.tag,node.attrs,{matrix,normalizationScale:s,maxOps:MAX_OPS-usedOps});
  usedOps+=curve.ops.length;arcCount+=curve.arcCount;arcSegments+=curve.arcSegments;normalizedErrorBound=Math.max(normalizedErrorBound,curve.normalizedErrorBound);
  const actual=curve.ops.map(([op,...v])=>[op,...v.flatMap((n,i)=>i%2?[]:transformPointV87(matrix,n,v[i+1]))]);
  // Verify against original rectangular viewBox first (not only square
  // normalized canvas). Source paths must not require SVG viewport clipping.
  const b=pathBoundsV87(actual),miter=numberV87(style['stroke-miterlimit']),stroke=sc?sw*affine.strokeScale:0,margin=stroke/2*Math.max(style['stroke-linecap']==='square'?Math.SQRT2:1,style['stroke-linejoin']==='miter'?miter:1)+curve.normalizedErrorBound*s,eps=s*1e-7;
  if(!b||b.minX-margin<x-eps||b.minY-margin<y-eps||b.maxX+margin>x+w+eps||b.maxY+margin>y+h+eps)fail('源 SVG 路径或完整描边超出原 viewBox；请扩大源画板。');
  const ops=actual.map(([op,...v])=>[op,...v.map((n,i)=>round((i%2?n-y+offsetY:n-x+offsetX)/s))]);
  primitives.push({ops,fill:Boolean(fc),rule:style['fill-rule'],stroke:round(stroke/s),cap:style['stroke-linecap'],join:style['stroke-linejoin'],miter,fillColor:fc,strokeColor:sc});if(primitives.length>MAX_PATHS)fail('SVG 图元超过 256 个。');
 }
 const rootStyle=readStyleV96(root,styleDefault);for(const child of root.children)walk(child,rootStyle,identityV87);
 const note=[sourceNote,...metadata].filter(v=>String(v??'').trim()).join('\n');
 if(arcCount&&priorGeometry)fail('原圆弧与先前导出曲线说明不能同时出现；请重新导入未转换的原始 SVG。');
 const geometryV97=arcCount?{arcCount,arcSegments,normalizedErrorBound}:priorGeometry;
 return validatePersonalHandlingIconV96({schema:PERSONAL_HANDLING_SCHEMA_V96,id:makeLocalId(makeId),name:name||chosenTitle||String(sourceFile).replace(/\.svg$/i,'')||'本机原生图标',category,keywords,sourceFile:originalSourceFile??sourceFile,sourceNote:note,primitives,...(geometryV97?{geometryV97}:{})});
}

// Independent SVG export is deliberately in the same strict import subset.
// Original source metadata is kept as a local, unverified plain-text note.
const xmlEscV96=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export function buildPersonalHandlingSvgV96(record){
 const r=validatePersonalHandlingIconV96(record);
 return '<svg xmlns="http://www.w3.org/2000/svg" width="40mm" height="40mm" viewBox="0 0 1 1"><title>'+xmlEscV96(r.name)+'</title><desc>'+xmlEscV96(r.sourceNote)+'</desc><metadata>BoxStudioOriginalSourceFile:'+xmlEscV96(r.sourceFile)+'</metadata>'+(r.geometryV97?'<metadata>BoxStudioCurveGeometryV97:'+xmlEscV96(JSON.stringify(r.geometryV97))+'</metadata>':'')+r.primitives.map(p=>'<path d="'+p.ops.map(([o,...v])=>o+v.join(' ')).join(' ')+'" fill="'+(p.fill?p.fillColor:'none')+'" stroke="'+(p.stroke?p.strokeColor:'none')+'" fill-rule="'+p.rule+'" stroke-width="'+p.stroke+'" stroke-linecap="'+p.cap+'" stroke-linejoin="'+p.join+'" stroke-miterlimit="'+p.miter+'"/>').join('')+'</svg>';
}
function validatedRows(records){
 if(!Array.isArray(records)||records.length>MAX_ROWS)fail('本机图标库最多 100 个。');const ids=new Set(),rows=records.map(r=>{const v=validatePersonalHandlingIconV96(r);if(ids.has(v.id))fail('本机图标编号重复。');ids.add(v.id);return v;});if(size(rows)>MAX_LIBRARY)fail('本机图标库超过 4 MB；请备份并精简后再保存。');return rows;
}
export function readPersonalHandlingIconsV96(storage=globalThis.localStorage){const raw=storage?.getItem(PERSONAL_HANDLING_KEY_V96);if(!raw)return[];if(size(raw)>MAX_LIBRARY)fail('本机图标库超过限额，未覆盖原数据。');let rows;try{rows=JSON.parse(raw);}catch{fail('本机图标库数据损坏，未覆盖。');}return validatedRows(rows);}
export function savePersonalHandlingIconsV96(records,storage=globalThis.localStorage){const rows=validatedRows(records);if(!storage?.setItem)fail('本机存储不可用。');storage.setItem(PERSONAL_HANDLING_KEY_V96,JSON.stringify(rows));return rows;}
export function savePersonalHandlingIconV96(storage,record){return savePersonalHandlingIconsV96([...readPersonalHandlingIconsV96(storage),record],storage);}
export function deletePersonalHandlingIconV96(storage,id){return savePersonalHandlingIconsV96(readPersonalHandlingIconsV96(storage).filter(r=>r.id!==id),storage);}
export function buildPersonalHandlingBackupV96(records){return JSON.stringify({schema:BACKUP,version:1,icons:validatedRows(records)},null,2);}
export function exportPersonalHandlingIconsV96(storage=globalThis.localStorage){return buildPersonalHandlingBackupV96(readPersonalHandlingIconsV96(storage));}
function backupRows(text){if(typeof text!=='string'||size(text)>MAX_LIBRARY*3)fail('本机图标备份无效或过大。');let v;try{v=JSON.parse(text);}catch{fail('备份不是有效 JSON。');}if(!validKeys(v,['schema','version','icons'])||v.schema!==BACKUP||v.version!==1)fail('不是可受信验证的本机图标备份。');return validatedRows(v.icons);}
const content=r=>JSON.stringify({...r,id:''});
export function mergePersonalHandlingBackupV96(current,text,{makeId=uid}={}){
 const rows=validatedRows(current),incoming=backupRows(text),ids=new Set(rows.map(r=>r.id)),seen=new Set(rows.map(content));let added=0,duplicates=0,renumbered=0;
 for(const r of incoming){const key=content(r);if(seen.has(key)){duplicates++;continue;}let id=r.id;if(ids.has(id)){for(let n=0;n<10&&ids.has(id);n++)id=makeLocalId(makeId);if(ids.has(id)||!validId(id))fail('无法生成独立本机图标编号。');renumbered++;}rows.push({...r,id});seen.add(key);ids.add(id);added++;}
 return{rows:validatedRows(rows),added,duplicates,renumbered};
}
export function importPersonalHandlingIconsV96(storage,text,options={}){const result=mergePersonalHandlingBackupV96(readPersonalHandlingIconsV96(storage),text,options);return{...result,rows:savePersonalHandlingIconsV96(result.rows,storage)};}
