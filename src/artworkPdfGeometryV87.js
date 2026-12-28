// Strict internal SVG geometry subset used by the ink-only PDF renderer.
// This is not a general SVG importer. Unsupported XML, paths or transforms fail closed.
import {svgArcCenterV43} from './curvedGeometryV43.js';
export const PDF_MM_V87=72/25.4;
export const failPdfV87=(message)=>{throw Object.assign(new Error(message),{code:'ARTWORK_PDF_BLOCKED'});};
const NUM='[-+]?(?:\\d+\\.?\\d*|\\.\\d+)(?:[eE][-+]?\\d+)?';
export const numberV87=(value)=>{if(value===null||value===undefined||String(value).trim()===''||!new RegExp('^'+NUM+'$').test(String(value).trim()))failPdfV87('无效的 PDF 数值。');const x=Number(value);if(!Number.isFinite(x)||Math.abs(x)>10000000)failPdfV87('PDF 数值超出安全范围。');return x;};
export const formatV87=(n)=>{if(!Number.isFinite(n)||Math.abs(n)>1e10)failPdfV87('PDF 坐标无效。');return String(Math.round(n*1e6)/1e6);};
export function numbersV87(value){const s=String(value??''),re=new RegExp(NUM,'g'),out=[];let last=0,m;while((m=re.exec(s))){if(!/^[\s,]*$/.test(s.slice(last,m.index)))failPdfV87('无法解析 PDF 几何参数。');out.push(numberV87(m[0]));last=re.lastIndex;}if(!/^[\s,]*$/.test(s.slice(last)))failPdfV87('无法解析 PDF 几何参数。');return out;}
const entity=/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g;
function xmlValue(s){if(/&(?!(?:#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);)/.test(s))failPdfV87('XML 包含不支持的实体。');return s.replace(entity,(_,v)=>{if(v[0]==='#'){const n=v[1]==='x'?parseInt(v.slice(2),16):Number(v.slice(1));if(!Number.isInteger(n)||n<32||n>0x10ffff||(n>=0xd800&&n<=0xdfff))failPdfV87('XML 实体不合法。');return String.fromCodePoint(n);}return{amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[v];});}
export function parseInkXmlV87(svg){
 if(typeof svg!=='string'||svg.length>48*1024*1024||/<!(?:DOCTYPE|ENTITY)|<\?/i.test(svg))failPdfV87('不支持的图文 XML 或文件过大。');
 // Exact attribute/tag grammar; no arbitrary HTML, scripts, DTD or entity expansion.
 const lex=/<(?:\/([A-Za-z][\w:-]*)\s*|([A-Za-z][\w:-]*)((?:\s+[A-Za-z_][\w:.-]*\s*=\s*(?:"[^"<]*"|'[^'<]*'))*\s*)(\/?)?)>|<!--[^]*?-->/g,ar=/([A-Za-z_][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g,root={tag:'#root',attrs:Object.create(null),children:[],text:''},stack=[root];let token,last=0,count=0;
 const appendText=(t)=>{if(!t)return;const p=stack.at(-1);if(p.tag==='metadata'){p.text+=xmlValue(t);return;}if(!/^\s*$/.test(t))failPdfV87('图文 XML 含有未转曲文字或无效标签。');};
 while((token=lex.exec(svg))){
  appendText(svg.slice(last,token.index));last=lex.lastIndex;if(token[0].startsWith('<!--'))continue;
  if(token[1]){if(stack.length===1||stack.at(-1).tag!==token[1])failPdfV87('图文 XML 标签不匹配。');stack.pop();continue;}
  if(++count>350000||stack.length>80)failPdfV87('图文对象层级或几何数量过多。');
  const tag=token[2],attrs=Object.create(null),node={tag,attrs,children:[],text:''};ar.lastIndex=0;let a;while((a=ar.exec(token[3]||''))){if(Object.hasOwn(attrs,a[1])||/^on/i.test(a[1])||a[1]==='style')failPdfV87('图文包含重复或不支持的属性。');attrs[a[1]]=xmlValue(a[2]??a[3]);}
  stack.at(-1).children.push(node);if(token[4]!=='/')stack.push(node);
 }
 appendText(svg.slice(last));if(stack.length!==1||root.children.length!==1||root.children[0].tag!=='svg')failPdfV87('图文 SVG 根元素无效。');return root.children[0];
}
export const identityV87=[1,0,0,1,0,0];
export function mulV87(a,b){return[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];}
export const transformPointV87=(m,x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
export function parseTransformV87(value=''){
 let m=[...identityV87],last=0,t;const re=/([A-Za-z]+)\s*\(([^()]*)\)/g;while((t=re.exec(value))){if(!/^[\s,]*$/.test(value.slice(last,t.index)))failPdfV87('无效的图文变换。');last=re.lastIndex;const n=numbersV87(t[2]),[x,y,z]=n,r=x*Math.PI/180,c=Math.cos(r),s=Math.sin(r);let next;
  if(t[1]==='matrix'&&n.length===6)next=n;
  else if(t[1]==='translate'&&[1,2].includes(n.length))next=[1,0,0,1,x,y??0];
  else if(t[1]==='scale'&&[1,2].includes(n.length))next=[x,0,0,y??x,0,0];
  else if(t[1]==='rotate'&&[1,3].includes(n.length)){next=[c,s,-s,c,0,0];if(n.length===3)next=mulV87(mulV87([1,0,0,1,y,z],next),[1,0,0,1,-y,-z]);}
  else if(t[1]==='skewX'&&n.length===1)next=[1,0,Math.tan(r),1,0,0];
  else if(t[1]==='skewY'&&n.length===1)next=[1,Math.tan(r),0,1,0,0];
  else failPdfV87('不支持的图文变换：'+t[1]);m=mulV87(m,next);
 }if(!/^[\s,]*$/.test(value.slice(last))||!m.every(Number.isFinite)||Math.abs(m[0]*m[3]-m[1]*m[2])<1e-12)failPdfV87('图文变换无效或不可逆。');return m;
}
const M=(x,y)=>['M',x,y],L=(x,y)=>['L',x,y],C=(x1,y1,x2,y2,x,y)=>['C',x1,y1,x2,y2,x,y],Z=()=>['Z'];
// Elliptic arcs are native PDF cubic curves, subdivided at <=22.5 degrees
// (tight radial error; unlike flattening to line segments).
function arcCubics(x,y,rx,ry,rotation,largeArc,sweep,nx,ny){
 if(x===nx&&y===ny)return[];if(!rx||!ry)return[L(nx,ny)];
 const a=svgArcCenterV43({x1:x,y1:y,x2:nx,y2:ny,rx,ry,rotation,largeArc,sweep});if(!a)failPdfV87('无法转换图文圆弧。');
 const p=t=>[a.cx+a.rx*Math.cos(t)*Math.cos(a.phi)-a.ry*Math.sin(t)*Math.sin(a.phi),a.cy+a.rx*Math.cos(t)*Math.sin(a.phi)+a.ry*Math.sin(t)*Math.cos(a.phi)],d=t=>[-a.rx*Math.sin(t)*Math.cos(a.phi)-a.ry*Math.cos(t)*Math.sin(a.phi),-a.rx*Math.sin(t)*Math.sin(a.phi)+a.ry*Math.cos(t)*Math.cos(a.phi)],n=Math.max(1,Math.ceil(Math.abs(a.delta)/(Math.PI/8))),step=a.delta/n,out=[];
 for(let i=0;i<n;i++){const t=a.theta1+i*step,u=t+step,[px,py]=p(t),[qx,qy]=p(u),[dx,dy]=d(t),[ex,ey]=d(u),k=4/3*Math.tan(step/4);out.push(C(px+k*dx,py+k*dy,qx-k*ex,qy-k*ey,i===n-1?nx:qx,i===n-1?ny:qy));}return out;
}
export function parsePathV87(d){
 const re=new RegExp('[AaCcHhLlMmQqSsTtVvZz]|'+NUM,'g'),tokens=[];let last=0,t;while((t=re.exec(String(d??'')))){if(!/^[\s,]*$/.test(String(d).slice(last,t.index)))failPdfV87('图文路径含有不支持的命令。');last=re.lastIndex;tokens.push(t[0]);if(tokens.length>2500000)failPdfV87('图文路径过于复杂。');}
 if(!/^[\s,]*$/.test(String(d??'').slice(last))||!tokens.length)failPdfV87('无效或空图文路径。');
 const cmd=t=>/^[A-Za-z]$/.test(t||''),out=[];let i=0,op=null,x=0,y=0,sx=0,sy=0,prev='',control=null,started=false;
 const take=k=>{if(i+k>tokens.length||tokens.slice(i,i+k).some(cmd))failPdfV87('图文路径参数不足。');const n=tokens.slice(i,i+k).map(numberV87);i+=k;return n;};
 while(i<tokens.length){
  if(cmd(tokens[i]))op=tokens[i++];if(!op)failPdfV87('图文路径缺少命令。');const u=op.toUpperCase(),rel=op!==u;
  if(!started&&u!=='M')failPdfV87('图文路径必须从 M 开始。');
  if(u==='Z'){out.push(Z());x=sx;y=sy;op=null;prev='Z';control=null;continue;}
  const point=(a,b)=>[a+(rel?x:0),b+(rel?y:0)];
  let n,end;
  if(u==='M'||u==='L'){n=take(2);end=point(...n);out.push(u==='M'?M(...end):L(...end));if(u==='M'){sx=end[0];sy=end[1];started=true;op=rel?'l':'L';}}
  else if(u==='H'){n=take(1);end=[n[0]+(rel?x:0),y];out.push(L(...end));}
  else if(u==='V'){n=take(1);end=[x,n[0]+(rel?y:0)];out.push(L(...end));}
  else if(u==='C'){n=take(6);const a=point(n[0],n[1]),b=point(n[2],n[3]);end=point(n[4],n[5]);out.push(C(...a,...b,...end));control=b;}
  else if(u==='S'){n=take(4);const a=['C','S'].includes(prev)&&control?[2*x-control[0],2*y-control[1]]:[x,y],b=point(n[0],n[1]);end=point(n[2],n[3]);out.push(C(...a,...b,...end));control=b;}
  else if(u==='Q'||u==='T'){n=take(u==='Q'?4:2);const a=u==='Q'?point(n[0],n[1]):['Q','T'].includes(prev)&&control?[2*x-control[0],2*y-control[1]]:[x,y];end=point(...n.slice(-2));out.push(C(x+2/3*(a[0]-x),y+2/3*(a[1]-y),end[0]+2/3*(a[0]-end[0]),end[1]+2/3*(a[1]-end[1]),...end));control=a;}
  else if(u==='A'){n=take(7);if(![0,1].includes(n[3])||![0,1].includes(n[4]))failPdfV87('无效的图文圆弧标志。');end=point(n[5],n[6]);out.push(...arcCubics(x,y,n[0],n[1],n[2],n[3],n[4],...end));}
  else failPdfV87('不支持的 SVG 路径：'+u);
  if(!['Q','T','C','S'].includes(u))control=null;[x,y]=end;prev=u;
 }return out;
}
const num=(a,k,d=0)=>a[k]===undefined?d:numberV87(a[k]);
function polygonPath(points,close=true,positive=false){if(points.length<2||(close&&points.length<3))failPdfV87('无效的图文多边形。');let p=points;if(positive&&p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0];},0)<0)p=[...p].reverse();return[M(...p[0]),...p.slice(1).map(a=>L(...a)),...(close?[Z()]:[])];}
function ellipsePath(cx,cy,rx,ry){if(rx<0||ry<0)failPdfV87('无效的图文椭圆。');if(!rx||!ry)return[];const out=[M(cx+rx,cy)],N=16,step=Math.PI*2/N,k=4/3*Math.tan(step/4);for(let i=0;i<N;i++){const a=i*step,b=a+step,px=cx+rx*Math.cos(a),py=cy+ry*Math.sin(a),qx=cx+rx*Math.cos(b),qy=cy+ry*Math.sin(b);out.push(C(px-k*rx*Math.sin(a),py+k*ry*Math.cos(a),qx+k*rx*Math.sin(b),qy-k*ry*Math.cos(b),qx,qy));}out.push(Z());return out;}
export function nodeGeometryV87(node,{positive=false}={}){
 const a=node.attrs;
 if(node.tag==='path')return parsePathV87(a.d);
 if(node.tag==='polygon'||node.tag==='polyline'){const n=numbersV87(a.points);if(n.length%2!==0)failPdfV87('图文顶点数无效。');return polygonPath(Array.from({length:n.length/2},(_,i)=>n.slice(2*i,2*i+2)),node.tag==='polygon',positive);}
 if(node.tag==='line')return[M(num(a,'x1'),num(a,'y1')),L(num(a,'x2'),num(a,'y2'))];
 if(node.tag==='circle'||node.tag==='ellipse'){const rx=num(a,node.tag==='circle'?'r':'rx'),ry=node.tag==='circle'?rx:num(a,'ry');return ellipsePath(num(a,'cx'),num(a,'cy'),rx,ry);}
 if(node.tag==='rect'){const x=num(a,'x'),y=num(a,'y'),w=num(a,'width'),h=num(a,'height');if(w<0||h<0)failPdfV87('图文矩形尺寸无效。');if(!w||!h)return[];let rx=Math.min(w/2,num(a,'rx',num(a,'ry',0))),ry=Math.min(h/2,num(a,'ry',rx));if(rx<0||ry<0)failPdfV87('图文圆角无效。');if(!rx||!ry)return polygonPath([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],true,positive);
  return[M(x+rx,y),L(x+w-rx,y),...arcCubics(x+w-rx,y,rx,ry,0,0,1,x+w,y+ry),L(x+w,y+h-ry),...arcCubics(x+w,y+h-ry,rx,ry,0,0,1,x+w-rx,y+h),L(x+rx,y+h),...arcCubics(x+rx,y+h,rx,ry,0,0,1,x,y+h-ry),L(x,y+ry),...arcCubics(x,y+ry,rx,ry,0,0,1,x+rx,y),Z()];
 }
 failPdfV87('不支持的图文几何：'+node.tag);
}
export const pathPdfV87=(ops,m=identityV87)=>ops.map(([op,...a])=>op==='Z'?'h':a.flatMap((n,i)=>i%2===0?transformPointV87(m,n,a[i+1]):[]).map(formatV87).join(' ')+' '+({M:'m',L:'l',C:'c'})[op]).join('\n');
export function pathBoundsV87(ops){
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity,x=0,y=0,sx=0,sy=0;
 const add=(a,b)=>{minX=Math.min(minX,a);maxX=Math.max(maxX,a);minY=Math.min(minY,b);maxY=Math.max(maxY,b);};
 const roots=(p,q,r,s)=>{const A=-p+3*q-3*r+s,B=2*(p-2*q+r),C=q-p;if(Math.abs(A)<1e-12)return Math.abs(B)<1e-12?[]:[-C/B];const d=B*B-4*A*C;if(d<0)return[];return[(-B+Math.sqrt(d))/(2*A),(-B-Math.sqrt(d))/(2*A)];},bezier=(p,q,r,s,t)=>{const u=1-t;return u*u*u*p+3*u*u*t*q+3*u*t*t*r+t*t*t*s;};
 for(const [op,...a] of ops){if(op==='M'||op==='L'){[x,y]=a;add(x,y);if(op==='M'){sx=x;sy=y;}}else if(op==='Z'){x=sx;y=sy;add(x,y);}else{const [cx,cy,dx,dy,nx,ny]=a;add(nx,ny);for(const t of [...roots(x,cx,dx,nx),...roots(y,cy,dy,ny)].filter(t=>t>0&&t<1))add(bezier(x,cx,dx,nx,t),bezier(y,cy,dy,ny,t));x=nx;y=ny;}}
 return Number.isFinite(minX)?{minX,minY,maxX,maxY}:null;
}
