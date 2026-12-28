// Explicit full-artboard millimetre registration for supported, flat solid-fill
// vector artwork. No inferred artwork scaling or implicit outline strokes.
export const EXACT_ARTBOARD_SCHEMA_V91='boxstudio.svg-full-artboard-mm-v91';
const ERR='毫米原版 1:1 SVG：';
const fail=s=>{throw Error(ERR+s);};
const numberPattern='[-+]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][-+]?\\d+)?';
const numberRE=new RegExp('^'+numberPattern+'$'),listRE=new RegExp('^'+numberPattern+'(?:[\\s,]+'+numberPattern+')*$');
const exactNumber=(s,label)=>{const t=String(s??'').trim();if(!numberRE.test(t)||!Number.isFinite(Number(t)))fail(label+'必须是确定的数值。');return Number(t);};
function dimensions(s,label){const m=String(s??'').trim().match(new RegExp('^('+numberPattern+')\\s*mm$','i'));if(!m)fail(label+'必须明确以 mm 声明。');const n=Number(m[1]);if(!Number.isFinite(n)||n<=0)fail(label+'无效。');return n;}
function list(s,label){const t=String(s??'').trim();if(!listRE.test(t))fail(label+'坐标列表无效。');return t.split(/[\s,]+/).map(Number);}
const match=(a,b)=>Math.abs(a-b)<=.001,validColor=s=>/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(String(s||''));
function attributes(raw,allow){
 const re=/([:\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g,out={};let m,index=0;
 while((m=re.exec(raw))){if(raw.slice(index,m.index).trim())fail('属性格式不支持。');index=re.lastIndex;const k=m[1].toLowerCase();if(!allow.includes(k)||Object.hasOwn(out,k))fail('不支持或重复的属性 '+k+'。');out[k]=m[2]??m[3];}
 if(raw.slice(index).trim())fail('属性格式不支持。');return out;
}
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const area=pts=>pts.reduce((s,p,i)=>{const q=pts[(i+1)%pts.length];return s+p[0]*q[1]-q[0]*p[1];},0)/2;
function on(a,b,p){return Math.abs(cross(a,b,p))<1e-8&&p[0]>=Math.min(a[0],b[0])-1e-8&&p[0]<=Math.max(a[0],b[0])+1e-8&&p[1]>=Math.min(a[1],b[1])-1e-8&&p[1]<=Math.max(a[1],b[1])+1e-8;}
function hit(a,b,c,d){const u=cross(a,b,c),v=cross(a,b,d),w=cross(c,d,a),z=cross(c,d,b);return u*v<0&&w*z<0||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b);}
function simple(pts){if(pts.length<3||pts.length>256||Math.abs(area(pts))<=1e-8||new Set(pts.map(p=>p.join(','))).size!==pts.length)return false;for(let i=0;i<pts.length;i++)for(let j=i+2;j<pts.length;j++){if(i===0&&j===pts.length-1)continue;if(hit(pts[i],pts[(i+1)%pts.length],pts[j],pts[(j+1)%pts.length]))return false;}return true;}
export function exactArtboardSvgV91(text,target){
 if(!target||![target.width,target.height].every(x=>typeof x==='number'&&Number.isFinite(x)&&x>0))fail('当前画板毫米尺寸无法核验。');
 if(/<!doctype|<!entity|<\s*script\b|\bon\w+\s*=|\b(?:href|xlink:href)\s*=|url\s*\(/i.test(text))fail('不允许外部资源、脚本、复杂样式或实体。');
 const src=String(text).replace(/<!--[\s\S]*?-->/g,'').trim(),root=src.match(/^<svg\b([^>]*?)>([\s\S]*)<\/svg\s*>$/i);if(!root)fail('须是完整的单一 SVG 源文件。');
 if(typeof DOMParser!=='undefined'&&new DOMParser().parseFromString(src,'image/svg+xml').querySelector('parsererror'))fail('XML 文件无效。');
 const a=attributes(root[1],['xmlns','width','height','viewbox','version','preserveaspectratio']);
 if(a.xmlns&&a.xmlns!=='http://www.w3.org/2000/svg')fail('SVG 命名空间无效。');
 if(a.preserveaspectratio&&a.preserveaspectratio!=='xMidYMid meet'&&a.preserveaspectratio!=='none')fail('不支持额外的画板对齐变换。');
 const W=dimensions(a.width,'宽度'),H=dimensions(a.height,'高度'),vb=list(a.viewbox,'viewBox');
 if(vb.length!==4||vb[0]!==0||vb[1]!==0||!match(vb[2],W)||!match(vb[3],H)||!match(W,target.width)||!match(H,target.height))fail('width/height 毫米值和 viewBox 0 0 W H 必须匹配当前完整刀版（±0.001 mm），不自动缩放。');
 const tokens=root[2].match(/<[^>]*>/g)||[],shapes=[];let remain=root[2],index=0;
 for(let i=0;i<tokens.length;i++){
  const raw=tokens[i],at=remain.indexOf(raw,index);if(at<0||remain.slice(index,at).trim())fail('仅支持平面纯色矩形和简单多边形；不忽略其他内容。');index=at+raw.length;
  const m=raw.match(/^<(rect|polygon)\b([^>]*?)(\/?)>$/i);if(!m)fail('仅支持未变换、无描边的纯色矩形/简单多边形；请先将复杂 SVG 展开为受支持的图元。');
  if(!m[3]){const end=tokens[++i];if(!end||!new RegExp('^</'+m[1]+'\\s*>$','i').test(end))fail('纯色图元不可包含子内容。');const e=remain.indexOf(end,index);if(e<0||remain.slice(index,e).trim())fail('纯色图元不可包含文字或子内容。');index=e+end.length;}
  const type=m[1].toLowerCase(),allow=['fill','opacity','fill-opacity','stroke','id',...(type==='rect'?['x','y','width','height']:['points'])],v=attributes(m[2],allow);
  if(!validColor(v.fill)||v.stroke&&v.stroke.toLowerCase()!=='none')fail('每个图元必须声明十六进制纯色 fill，且无实际描边。');
  for(const key of ['opacity','fill-opacity'])if(v[key]!=null){const f=exactNumber(v[key],key);if(f<0||f>1)fail('透明度超出 0–1。');}
  let p;if(type==='rect'){const x=exactNumber(v.x??'0','矩形 X'),y=exactNumber(v.y??'0','矩形 Y'),w=exactNumber(v.width,'矩形宽'),h=exactNumber(v.height,'矩形高');if(w<=0||h<=0)fail('矩形尺寸无效。');p=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];}else{const ns=list(v.points,'多边形');if(ns.length%2)fail('多边形点坐标数量无效。');p=Array.from({length:ns.length/2},(_,i)=>ns.slice(i*2,i*2+2));if(!simple(p))fail('只支持不自交、不重复顶点的简单多边形。');}
  if(p.some(([x,y])=>!Number.isFinite(x)||!Number.isFinite(y)||x<-.001||y<-.001||x>target.width+.001||y>target.height+.001))fail('实际图形越出刀版画板；不要在该 1:1 模式自动裁切/移动原稿。');
  shapes.push(p);if(shapes.length>1000)fail('纯色图元数量超出本机验证范围。');
 }
 if(remain.slice(index).trim()||!shapes.length)fail('没有受支持的纯色矢量图元。');
 return{bounds:{minX:0,minY:0,maxX:target.width,maxY:target.height,width:target.width,height:target.height},record:{schema:EXACT_ARTBOARD_SCHEMA_V91,widthMm:target.width,heightMm:target.height,viewBox:[0,0,target.width,target.height],fillOnly:true,primitiveCount:shapes.length}};
}
// Imported marks may later arrive through a portable project. Revalidate the
// persisted geometry/appearance contract before omitting any legacy line paint.
export function exactFillOnlyV91(mark){
 const r=mark?.exactArtboardV91,a=mark?.appearance,primitives=a?.primitives;
 if(r?.schema!==EXACT_ARTBOARD_SCHEMA_V91||r.fillOnly!==true||![r.widthMm,r.heightMm,mark.width,mark.height].every(x=>typeof x==='number'&&Number.isFinite(x)&&x>0)||r.widthMm!==mark.width||r.heightMm!==mark.height||
  !Array.isArray(r.viewBox)||r.viewBox.length!==4||r.viewBox[0]!==0||r.viewBox[1]!==0||r.viewBox[2]!==r.widthMm||r.viewBox[3]!==r.heightMm||
  !Array.isArray(mark.sourceViewBox)||mark.sourceViewBox.length!==4||mark.sourceViewBox[0]!==0||mark.sourceViewBox[1]!==0||!match(mark.sourceViewBox[2],mark.width)||!match(mark.sourceViewBox[3],mark.height)||
  a?.schema!=='boxstudio-svg-appearance'||a.schemaVersion!==1||a.hasPaintedFill!==true||!Array.isArray(a.warnings)||a.warnings.length||Object.keys(a.gradients||{}).length||Object.keys(a.clips||{}).length||Object.keys(a.masks||{}).length||
  !Array.isArray(primitives)||!Number.isInteger(r.primitiveCount)||r.primitiveCount!==primitives.length||primitives.length<1||primitives.length>1000||!Array.isArray(mark.lines)||mark.lines.length>6000||mark.segmentCount!==mark.lines.length)return false;
 const expected=[];
 for(const p of primitives){
  const points=p?.points;if(p?.kind!=='polygon'||p.fill?.type!=='solid'||!validColor(p.fill.color)||p.stroke!=null&&p.stroke!=='none'||p.clipId!=null||p.maskId!=null||typeof p.opacity!=='number'||!Number.isFinite(p.opacity)||p.opacity<0||p.opacity>1||!Array.isArray(points)||points.length<3||points.length>256||
   points.some(q=>!Array.isArray(q)||q.length!==2||!q.every(v=>typeof v==='number'&&Number.isFinite(v))||q[0]<-.001||q[1]<-.001||q[0]>mark.width+.001||q[1]>mark.height+.001)||!simple(points))return false;
  for(let i=0;i<points.length;i++)expected.push([points[i],points[(i+1)%points.length]]);
  if(expected.length>6000)return false;
 }
 if(mark.lines.length!==expected.length||mark.lines.some(l=>!l||![l.x1,l.y1,l.x2,l.y2].every(v=>typeof v==='number'&&Number.isFinite(v))))return false;
 const key=(p,q)=>[p,q].map(pt=>pt.map(v=>(Math.round(v*1e6)/1e6).toFixed(6)).join(',')).sort().join('|');
 const wanted=expected.map(([p,q])=>key(p,q)).sort(),got=mark.lines.map(l=>key([l.x1,l.y1],[l.x2,l.y2])).sort();
 return wanted.every((v,i)=>v===got[i]);
}
