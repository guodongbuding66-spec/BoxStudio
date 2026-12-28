// Safe, browser-local geometry compiler. It consumes only already-extracted
// attributes (not XML, CSS, external resources, or a browser DOM). Source-local
// absolute M/L/C/Z are emitted; the importer still owns paint, viewport and
// final matrix/normalization. Circular/elliptical geometry is not exact cubic.
export const PERSONAL_SVG_GEOMETRY_ATTRS_V97=Object.freeze(Object.fromEntries(Object.entries({
 path:['d'],rect:['x','y','width','height','rx','ry'],circle:['cx','cy','r'],ellipse:['cx','cy','rx','ry'],
 line:['x1','y1','x2','y2'],polyline:['points'],polygon:['points']
}).map(([k,v])=>[k,Object.freeze(v)])));
export const PERSONAL_SVG_TAGS_V97=Object.freeze(Object.keys(PERSONAL_SVG_GEOMETRY_ATTRS_V97));
export const PERSONAL_SVG_ARC_ERROR_V97=1e-6; // maximum in the unit-square icon, not source units
export const PERSONAL_SVG_MAX_OPS_V97=12000;
const MAX=1e7,MAX_RADIUS=1e7,MAX_MATRIX=1e6,MAX_STR=1_000_000,EPS=Number.EPSILON,TAU=Math.PI*2;
const own=(o,k)=>Object.hasOwn(o,k),fail=m=>{throw Object.assign(new Error(m),{code:'PERSONAL_SVG_GEOMETRY_BLOCKED_V97'});};
const NUM='[-+]?(?:\\d+\\.?\\d*|\\.\\d+)(?:[eE][-+]?\\d+)?',numberRe=new RegExp('^'+NUM+'$'),lengthRe=new RegExp('^('+NUM+')(?:px)?$');
function number(n,label='数值'){const v=typeof n==='number'?n:typeof n==='string'&&numberRe.test(n.trim())?Number(n):NaN;if(!Number.isFinite(v)||Math.abs(v)>MAX)fail('SVG '+label+'无效或超出安全范围。');return Object.is(v,-0)?0:v;}
const xy=(x,y)=>[number(x,'坐标'),number(y,'坐标')];
const M=(x,y)=>['M',...xy(x,y)],L=(x,y)=>['L',...xy(x,y)],C=(a,b,c,d,e,f)=>['C',...xy(a,b),...xy(c,d),...xy(e,f)],Z=()=>['Z'];
function scaleValue(v){if(!Number.isFinite(v)||v<1e-6||v>MAX)fail('SVG 归一化画板尺寸超出安全范围。');return v;}

// For a uniform stroke transform, reflection is permitted: it preserves
// lengths, joins and caps. A finite, nonsingular fill-only affine can be
// applied directly to every path control point without warping a stroke.
export function personalSvgAffineV97(matrix,{stroked=false,normalizationScale=1}={}){
 scaleValue(normalizationScale);
 if(!Array.isArray(matrix)||matrix.length!==6||!matrix.every(Number.isFinite))fail('SVG 仿射矩阵无效。');
 const [a,b,c,d,e,f]=matrix,normBound=Math.hypot(a,b,c,d),det=a*d-b*c;
 if(!Number.isFinite(det)||!normBound||normBound>MAX_MATRIX||Math.abs(e)>MAX||Math.abs(f)>MAX||Math.abs(det)/(normBound*normBound)<1e-9)fail('SVG 仿射矩阵不可逆、过于病态或超出安全范围。');
 const sx=Math.hypot(a,b),sy=Math.hypot(c,d),dot=a*c+b*d,similarity=sx>1e-8&&sy>1e-8&&Math.abs(sx-sy)<=Math.max(sx,sy)*1e-9&&Math.abs(dot)<=sx*sy*1e-9;
 if(stroked&&!similarity)fail('非等比缩放、斜切或病态变换会改变实际描边，已拒绝；请先将描边转为轮廓。');
 return{normBound,strokeScale:similarity?sx:null,similarity,orientationSign:Math.sign(det)};
}
const trDelta=(m,x,y)=>[m[0]*x+m[2]*y,m[1]*x+m[3]*y];
const arcRadiusCheck=r=>{if(!Number.isFinite(r)||r<=0||r>MAX_RADIUS)fail('SVG 椭圆半径超出安全范围。');return r;};
const limitCount=(v)=>{if(!Number.isInteger(v)||v<1||v>PERSONAL_SVG_MAX_OPS_V97)fail('SVG 路径预算无效或已耗尽。');return v;};

// Cursor parser respects SVG number/sign adjacency, omitted repeated commands,
// and single-character arc flags, e.g. "a10 10 0 0110-4". No partial parse.
function cursor(text){
 if(typeof text!=='string'||!text.trim()||text.length>MAX_STR)fail('SVG 路径/点列无效或超过容量。');
 const re=new RegExp(NUM,'y');let i=0;
 const ws=()=>{while(i<text.length&&/[ \t\r\n]/.test(text[i]))i++;};
 const end=()=>{ws();return i===text.length;};
 const peek=()=>{ws();return text[i];};
 const read=(allowComma=true,flag=false)=>{ws();if(text[i]===','){if(!allowComma)fail('SVG 命令后出现无效分隔符。');i++;ws();}if(flag){const v=text[i];if(v!=='0'&&v!=='1')fail('SVG 圆弧标志必须为单字符 0 或 1。');i++;return Number(v);}re.lastIndex=i;const m=re.exec(text);if(!m)fail('SVG 路径参数缺失或无效分隔符。');i=re.lastIndex;return number(m[0]);};
 const command=()=>{ws();const v=text[i];if(v&&/[A-Za-z]/.test(v)){i++;if(!/[MLHVCSQTAZmlhvcsqtaz]/.test(v))fail('SVG 路径命令不支持：'+v);return v;}return null;};
 return{end,peek,read,command};
}
function attr(a,k,fallback){if(!own(a,k)){if(fallback===undefined)fail('SVG 缺少形状参数 '+k+'。');return fallback;}const v=a[k];if(typeof v==='number')return number(v,k);const m=typeof v==='string'&&lengthRe.exec(v.trim());if(!m)fail('SVG '+k+' 仅接受用户坐标数值或 px，不支持百分比、CSS 和自动尺寸。');return number(m[1],k);}
function positive(v,k){if(v<=0)fail('SVG '+k+' 必须为正；零尺寸图元不产生稳定可见图形。');return v;}

// SVG endpoint parameterization -> ellipse center, radii and signed angles.
// W3C SVG implementation notes: absolute arc radii, uniform radii
// correction if endpoints cannot be reached, and selected large/sweep branch.
export function svgPersonalArcCenterV97(x1,y1,rx,ry,rotation,large,sweep,x2,y2){
 [x1,y1]=xy(x1,y1);[x2,y2]=xy(x2,y2);rx=Math.abs(number(rx,'弧半径'));ry=Math.abs(number(ry,'弧半径'));rotation=number(rotation,'弧角度');
 if(![0,1].includes(large)||![0,1].includes(sweep))fail('SVG 圆弧标志无效。');
 if(x1===x2&&y1===y2)return {kind:'none'};
 if(rx===0||ry===0)return {kind:'line'};
 const phi=(rotation%360)*Math.PI/180,cos=Math.cos(phi),sin=Math.sin(phi),dx=(x1-x2)/2,dy=(y1-y2)/2,xp=cos*dx+sin*dy,yp=-sin*dx+cos*dy;
 const ratio=Math.hypot(xp/rx,yp/ry);if(!Number.isFinite(ratio)||ratio<=0)fail('SVG 椭圆端点/半径比例病态。');
 const adjusted=ratio>1;if(adjusted){rx*=ratio;ry*=ratio;}arcRadiusCheck(rx);arcRadiusCheck(ry);
 const qx=xp/rx,qy=yp/ry,qnorm=Math.hypot(qx,qy),lambda=qnorm*qnorm;
 if(!Number.isFinite(lambda)||qnorm<1e-12||qnorm>1+1e-10)fail('SVG 椭圆中心求解病态。');
 // When uniform radii correction is necessary, exact math requires the
 // midpoint solution; explicitly avoiding spurious sqrt(roundoff) is safer.
 const coef=adjusted?0:(large===sweep?-1:1)*Math.sqrt(Math.max(0,(1-lambda)/lambda));
 const cxp=coef*rx*qy,cyp=-coef*ry*qx,cx=cos*cxp-sin*cyp+(x1+x2)/2,cy=sin*cxp+cos*cyp+(y1+y2)/2;
 if(!Number.isFinite(cx)||!Number.isFinite(cy)||Math.abs(cx)>MAX||Math.abs(cy)>MAX)fail('SVG 椭圆中心超出安全范围。');
 const ux=(xp-cxp)/rx,uy=(yp-cyp)/ry,vx=(-xp-cxp)/rx,vy=(-yp-cyp)/ry;
 const t1=Math.atan2(uy,ux);let delta=Math.atan2(ux*vy-uy*vx,ux*vx+uy*vy);
 if(!sweep&&delta>0)delta-=TAU;if(sweep&&delta<0)delta+=TAU;
 if(adjusted){delta=sweep?Math.PI:-Math.PI;} // exact corrected semicircle
 if(!Number.isFinite(delta)||Math.abs(delta)<1e-12||Math.abs(delta)>TAU+1e-12)fail('SVG 圆弧扫角病态。');
 return{kind:'arc',cx,cy,rx,ry,phi,t1,delta,qnorm,adjusted};
}
function compiler(options={}){
 const matrix=options.matrix??[1,0,0,1,0,0],normalizationScale=scaleValue(options.normalizationScale??1),maxOps=limitCount(options.maxOps??PERSONAL_SVG_MAX_OPS_V97),affine=personalSvgAffineV97(matrix,{normalizationScale});
 const ops=[];let arcCount=0,arcSegments=0,normalizedErrorBound=0;
 const push=(op)=>{if(ops.length>=maxOps)fail('SVG 原生路径超过操作预算；请简化源图。');ops.push(op);};
 const normalizedLength=(x,y)=>Math.hypot(...trDelta(matrix,x,y))/normalizationScale;
 // Cubic Hermite interpolation with exact analytic tangent derivatives.
 // For every unit projection of A*ellipse(t), the 4th derivative is bounded
 // by ||A||*max(rx,ry)*delta^4. Hermite remainder |t²(t-1)²|/4!
 // therefore <= R*|delta|^4/384, a pointwise Euclidean bound (not just sample
 // sagitta). Affine radius, endpoint residual, floating-point guard and the
 // subsequent 10-decimal normalized rounding budget are accounted below.
 function arc(a,from,to){
  if(a.kind==='none')return;if(a.kind==='line'){push(L(...to));return;}
  const {cx,cy,rx,ry,phi,t1,delta}=a,co=Math.cos(phi),si=Math.sin(phi);
  const p=t=>[cx+rx*co*Math.cos(t)-ry*si*Math.sin(t),cy+rx*si*Math.cos(t)+ry*co*Math.sin(t)],
   tangent=t=>[-rx*co*Math.sin(t)-ry*si*Math.cos(t),-rx*si*Math.sin(t)+ry*co*Math.cos(t)];
  const base0=p(t1),base1=p(t1+delta),e0=[from[0]-base0[0],from[1]-base0[1]],e1=[to[0]-base1[0],to[1]-base1[1]],
   residual=Math.max(normalizedLength(...e0),normalizedLength(...e1)),R=affine.normBound*Math.max(rx,ry)/normalizationScale,
   mag=Math.max(1,Math.abs(cx),Math.abs(cy),Math.abs(from[0]),Math.abs(from[1]),Math.abs(to[0]),Math.abs(to[1]),rx,ry),condition=Math.max(rx/ry,ry/rx,1),q=Math.max(a.qnorm??1,1e-12);
  // A deliberately conservative numerical guard, especially near diameter
  // and eccentric center solutions. Extreme cancellation/conditioning is
  // explicitly rejected rather than promising arbitrary precision.
  const numeric=256*EPS*((affine.normBound*mag*condition/q+Math.hypot(matrix[4],matrix[5]))/normalizationScale)
      +(a.qnorm===undefined?0:8*Math.sqrt(EPS)*R)+1.5e-10;
  const room=PERSONAL_SVG_ARC_ERROR_V97-numeric-residual;
  if(!Number.isFinite(R)||!Number.isFinite(room)||room<=0||R<=0)fail('SVG 椭圆精度无法在安全误差内验证；请调整尺寸或先转曲。');
  const maxStep=Math.min(Math.PI/8,Math.pow(384*room*.9/R,.25)),n=Math.max(1,Math.ceil(Math.abs(delta)/maxStep));
  if(!Number.isFinite(n)||n>maxOps-ops.length)fail('SVG 椭圆转曲超出操作预算；请简化源图。');
  const step=delta/n,bound=R*Math.pow(Math.abs(step),4)/384+numeric+residual;
  if(bound>PERSONAL_SVG_ARC_ERROR_V97)fail('SVG 椭圆精度超出误差预算。');
  for(let j=0;j<n;j++){
   const t=t1+j*step,u=t1+(j+1)*step,pa=p(t),pb=p(u),d0=tangent(t),d1=tangent(u),w0=j===0?e0:[0,0],w1=j===n-1?e1:[0,0],end=j===n-1?to:pb;
   // Shift the endpoint-adjacent control by the same measured endpoint
   // residual, preserving tangent direction and exact declared endpoints.
   push(C(pa[0]+step/3*d0[0]+w0[0],pa[1]+step/3*d0[1]+w0[1],pb[0]-step/3*d1[0]+w1[0],pb[1]-step/3*d1[1]+w1[1],...end));
  }
  arcCount++;arcSegments+=n;normalizedErrorBound=Math.max(normalizedErrorBound,bound);
 }
 function endpointArc(from,rx,ry,rot,large,sweep,to){arc(svgPersonalArcCenterV97(...from,rx,ry,rot,large,sweep,...to),from,to);}
 function quarter(cx,cy,rx,ry,t1,from,to){arc({kind:'arc',cx,cy,rx,ry,phi:0,t1,delta:Math.PI/2},from,to);}
 function finish(){
  if(!ops.some(o=>o[0]==='L'||o[0]==='C'))fail('SVG 图元没有实际绘制线段。');
  let magnitude=1;for(const o of ops)for(const n of o.slice(1))magnitude=Math.max(magnitude,Math.abs(n));
  // Source coordinates with excessive cancellation after an affine map and
  // tiny viewport are unsafe even for mathematically exact polynomial
  // geometry. Reserve a separate conservative floating-point guard.
  const normalizedNumericGuard=64*EPS*(affine.normBound*magnitude+Math.hypot(matrix[4],matrix[5]))/normalizationScale+1.5e-10;
  if(!Number.isFinite(normalizedNumericGuard)||normalizedNumericGuard>1e-7)fail('SVG 仿射坐标精度不足；源图的坐标/缩放与画板比例过于悬殊。');
  return{ops,exact:arcCount===0,arcCount,arcSegments,normalizedErrorBound,normalizedNumericGuard};
 }
 return{push,endpointArc,quarter,finish};
}
function parsePath(d,G){
 const r=cursor(d);let op=null,x=0,y=0,sx=0,sy=0,prev='',control=null,started=false;
 while(!r.end()){
  const explicit=r.command();if(explicit)op=explicit;
  if(!op)fail('SVG 路径缺少命令。');const u=op.toUpperCase(),rel=op!==u;
  if(!started&&u!=='M')fail('SVG 路径必须从 M 开始。');
  if(u==='Z'){G.push(Z());x=sx;y=sy;op=null;prev='Z';control=null;continue;}
  const read=(n,flags=[])=>Array.from({length:n},(_,i)=>r.read(i!==0||!explicit,flags.includes(i)));
  const point=(a,b)=>xy(a+(rel?x:0),b+(rel?y:0));let n,end;
  if(u==='M'||u==='L'){n=read(2);end=point(...n);G.push(u==='M'?M(...end):L(...end));if(u==='M'){sx=end[0];sy=end[1];started=true;op=rel?'l':'L';}}
  else if(u==='H'){n=read(1);end=xy(n[0]+(rel?x:0),y);G.push(L(...end));}
  else if(u==='V'){n=read(1);end=xy(x,n[0]+(rel?y:0));G.push(L(...end));}
  else if(u==='C'){n=read(6);const a=point(n[0],n[1]),b=point(n[2],n[3]);end=point(n[4],n[5]);G.push(C(...a,...b,...end));control=b;}
  else if(u==='S'){n=read(4);const a=['C','S'].includes(prev)&&control?xy(2*x-control[0],2*y-control[1]):[x,y],b=point(n[0],n[1]);end=point(n[2],n[3]);G.push(C(...a,...b,...end));control=b;}
  else if(u==='Q'||u==='T'){n=read(u==='Q'?4:2);const a=u==='Q'?point(n[0],n[1]):['Q','T'].includes(prev)&&control?xy(2*x-control[0],2*y-control[1]):[x,y];end=point(...n.slice(-2));G.push(C(x+2/3*(a[0]-x),y+2/3*(a[1]-y),end[0]+2/3*(a[0]-end[0]),end[1]+2/3*(a[1]-end[1]),...end));control=a;}
  else if(u==='A'){n=read(7,[3,4]);end=point(n[5],n[6]);G.endpointArc([x,y],n[0],n[1],n[2],n[3],n[4],end);}
  else fail('SVG 路径命令不支持：'+u);
  if(!['Q','T','C','S'].includes(u))control=null;[x,y]=end;prev=u;
 }
}
function ellipse(cx,cy,rx,ry,G){
 const a=xy(cx+rx,cy),b=xy(cx,cy+ry),c=xy(cx-rx,cy),d=xy(cx,cy-ry);
 G.push(M(...a));G.quarter(cx,cy,rx,ry,0,a,b);G.quarter(cx,cy,rx,ry,Math.PI/2,b,c);G.quarter(cx,cy,rx,ry,Math.PI,c,d);G.quarter(cx,cy,rx,ry,3*Math.PI/2,d,a);G.push(Z());
}
function rectangle(a,G){
 const x=attr(a,'x',0),y=attr(a,'y',0),w=positive(attr(a,'width'),'矩形宽度'),h=positive(attr(a,'height'),'矩形高度');
 let rx=own(a,'rx')?attr(a,'rx'):own(a,'ry')?attr(a,'ry'):0,
     ry=own(a,'ry')?attr(a,'ry'):rx;
 if(rx<0||ry<0)fail('SVG 矩形圆角半径不能为负数。');rx=Math.min(rx,w/2);ry=Math.min(ry,h/2);
 if(!rx||!ry){G.push(M(x,y));G.push(L(x+w,y));G.push(L(x+w,y+h));G.push(L(x,y+h));G.push(Z());return;}
 const p0=xy(x+rx,y),p1=xy(x+w-rx,y),p2=xy(x+w,y+ry),p3=xy(x+w,y+h-ry),p4=xy(x+w-rx,y+h),p5=xy(x+rx,y+h),p6=xy(x,y+h-ry),p7=xy(x,y+ry);
 G.push(M(...p0));G.push(L(...p1));G.quarter(x+w-rx,y+ry,rx,ry,-Math.PI/2,p1,p2);
 G.push(L(...p3));G.quarter(x+w-rx,y+h-ry,rx,ry,0,p3,p4);
 G.push(L(...p5));G.quarter(x+rx,y+h-ry,rx,ry,Math.PI/2,p5,p6);
 G.push(L(...p7));G.quarter(x+rx,y+ry,rx,ry,Math.PI,p7,p0);G.push(Z());
}
function polygon(a,close,G){const r=cursor(a.points);let n=0;while(!r.end()){
 const x=r.read(n!==0),y=r.read(true);G.push(n===0?M(x,y):L(x,y));n++;
 }if(n<(close?3:2))fail('SVG 多边形/折线顶点不足。');if(close)G.push(Z());
}
export function personalSvgGeometryV97(tag,attrs,options={}){
 if(!PERSONAL_SVG_TAGS_V97.includes(tag)||!attrs||typeof attrs!=='object'||Array.isArray(attrs))fail('SVG 形状不在安全子集。');
 const G=compiler(options);
 if(tag==='path')parsePath(attrs.d,G);
 else if(tag==='rect')rectangle(attrs,G);
 else if(tag==='circle'){const radius=positive(attr(attrs,'r'),'圆半径');ellipse(attr(attrs,'cx',0),attr(attrs,'cy',0),radius,radius,G);}
 else if(tag==='ellipse')ellipse(attr(attrs,'cx',0),attr(attrs,'cy',0),positive(attr(attrs,'rx'),'椭圆横半径'),positive(attr(attrs,'ry'),'椭圆纵半径'),G);
 else if(tag==='line'){G.push(M(attr(attrs,'x1',0),attr(attrs,'y1',0)));G.push(L(attr(attrs,'x2',0),attr(attrs,'y2',0)));}
 else if(tag==='polygon'||tag==='polyline')polygon(attrs,tag==='polygon',G);
 return G.finish();
}
