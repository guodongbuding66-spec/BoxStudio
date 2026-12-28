// Physical through-cut, distinct from ink artwork and clipping paths.  All dimensions are mm.
// One interior window on an exposed rectangular body/lid panel. No strength certification.
const TARGETS=Object.freeze({'side-seal-rsc':['front','back'],'mailer-150010':['lid'],'fefco-0427':['lid'],'straight-tuck-end':['front','back'],'reverse-tuck-end':['front','back'],'sleeve-carton':['front','back'],'four-panel-sleeve':['top','base']});
const LABELS={front:'前面',back:'后面',lid:'盖板',top:'顶面',base:'底面'};
const EPS=1e-6,round=n=>Math.round(n*1000)/1000;
export const WINDOW_SCHEMA_V89='boxstudio.physical-window-v89';
export const WINDOW_INK_BLOCK_V89='结构开窗项目的旧合并印刷与局部工艺版暂未验证。请使用生产交接/图文配准拼版的独立真实图文裁切，已核验矩形外闭环可保留正出血，其他仅 0 mm；亦可单独下载原尺寸刀版。';
export function windowTargetsV89(g){if(g?.facetedSleeveV110)return [];return(TARGETS[g?.template]||[]).map(id=>g.panelMap?.[id]).filter(p=>p?.kind==='panel'&&!p.points?.length&&p.w>=20&&p.h>=20).map(p=>({id:p.id,label:LABELS[p.id]||p.label,w:p.w,h:p.h}));}
const rect=(x,y,w,h)=>({x,y,w,h});
const intersects=(a,b)=>a.x<b.x+b.w-EPS&&b.x<a.x+a.w-EPS&&a.y<b.y+b.h-EPS&&b.y<a.y+a.h-EPS;
function processBox(e){if(e.type==='A'){// Entire ellipse lies within the conservative rectangle around its endpoints.
 const d=2*Math.max(Number(e.rx)||0,Number(e.ry)||0);return rect(Math.min(e.x1,e.x2)-d,Math.min(e.y1,e.y2)-d,Math.abs(e.x2-e.x1)+2*d,Math.abs(e.y2-e.y1)+2*d);}
 const xs=[e.x1,e.x2,e.c1x,e.c2x,e.cx].filter(Number.isFinite),ys=[e.y1,e.y2,e.c1y,e.c2y,e.cy].filter(Number.isFinite);return rect(Math.min(...xs)-.001,Math.min(...ys)-.001,Math.max(...xs)-Math.min(...xs)+.002,Math.max(...ys)-Math.min(...ys)+.002);
}
function number(v,name,min,max){if(v===''||v==null||!['number','string'].includes(typeof v)||!String(v).trim()||!Number.isFinite(Number(v))||Number(v)<min-EPS||Number(v)>max+EPS)throw Error(name+'必须为 '+min+'–'+round(max)+' mm。');return round(Number(v));}
const line=(a,b)=>({x1:a[0],y1:a[1],x2:b[0],y2:b[1],type:'CUT'});
const arc=(a,b,r)=>({type:'A',kind:'CUT',x1:a[0],y1:a[1],x2:b[0],y2:b[1],rx:r,ry:r,rotation:0,largeArc:0,sweep:1});
// Four corner sequences clockwise in SVG coordinates, from incoming to outgoing tangent.
// Native curves are exact circles, only the mesh polygon is chord-sampled.
function cornerGroups(b,r){
 const{x,y,w,h}=b;if(!r)return [[[x,y]],[[x+w,y]],[[x+w,y+h]],[[x,y+h]]];
 const centers=[[x+r,y+r],[x+w-r,y+r],[x+w-r,y+h-r],[x+r,y+h-r]],step=Math.max(4,Math.ceil((Math.PI/2)/Math.max(.005,2*Math.acos(Math.max(-1,1-.025/r))))); // sagitta <= .025
 return centers.map(([cx,cy],i)=>Array.from({length:step+1},(_,j)=>{const a=Math.PI+i*Math.PI/2+j*Math.PI/2/step;return[cx+r*Math.cos(a),cy+r*Math.sin(a)];}));
}
const polyArea=(p)=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0];},0)/2;
const triArea=(p,a,b,c)=>((p[b][0]-p[a][0])*(p[c][1]-p[a][1])-(p[b][1]-p[a][1])*(p[c][0]-p[a][0]))/2;
// Deterministic annular mesh: outer four corners, true hole outline sampled at <=0.025 mm,
// four side quads and four corner fans. No bridges or diagonals form false board edges.
export function windowMeshV89(p){
 const win=p?.physicalWindowV89;if(!win||win.status!=='valid')return null;
 const b=win.bounds,groups=cornerGroups(b,win.radius),points=[[p.x,p.y],[p.x+p.w,p.y],[p.x+p.w,p.y+p.h],[p.x,p.y+p.h]],indices=groups.map(group=>group.map(q=>points.push(q)-1)),triangles=[];
 const add=(a,b,c)=>{const area=triArea(points,a,b,c);if(Math.abs(area)<1e-10)throw Error('开窗网格出现退化三角形。');triangles.push(area>0?[a,b,c]:[a,c,b]);};
 for(let i=0;i<4;i++){const j=(i+1)%4,g=indices[i];for(let k=1;k<g.length;k++)add(i,g[k],g[k-1]);add(i,j,indices[j][0]);add(i,indices[j][0],g.at(-1));}
 const hole=indices.flat(),holeArea=polyArea(hole.map(i=>points[i])),expected=p.w*p.h-holeArea,actual=triangles.reduce((n,t)=>n+triArea(points,...t),0);
 if(holeArea<=0||Math.abs(actual-expected)>Math.max(1e-6,expected*1e-9))throw Error('开窗网格面积复核失败。');
 return{points,triangles,boundaries:[[0,1,2,3],[...hole].reverse()],holeArea,area:actual,chordToleranceMm:.025};
}
export function evaluateWindowV89(g,raw=g?.structure?.windowV89){
 if(raw==null)return null;
 try{
  if(raw.schema!==WINDOW_SCHEMA_V89||raw.template!==g.template)throw Error('开窗记录与当前盒型不匹配，请移除后重建。');
  const p=g.panelMap?.[raw.panelId];if(!windowTargetsV89(g).some(x=>x.id===raw.panelId))throw Error('当前面板不是此功能支持的矩形外露主面。');
  const margin=number(raw.margin,'最小留边',5,1000),minimum=Math.max(margin,5,2*Number(g.structure?.thickness||g.manufacturing?.T||0));
  const width=number(raw.width,'窗口宽',6,Math.max(0,Math.min(2000,p.w-2*minimum))),height=number(raw.height,'窗口高',6,Math.max(0,Math.min(2000,p.h-2*minimum))),
    x=number(raw.x,'距面板左边',minimum,p.w-width-minimum),y=number(raw.y,'距面板上边',minimum,p.h-height-minimum),
    radius=number(raw.radius,'窗口圆角',0,Math.max(0,Math.min(100,(Math.min(width,height)-1)/2)));
  if(radius>0&&radius<.5)throw Error('圆角为 0（直角）或至少 0.5 mm。');
  const bounds=rect(p.x+x,p.y+y,width,height),clearance=Math.min(x,y,p.w-x-width,p.h-y-height);
  const guard=rect(bounds.x-minimum+.002,bounds.y-minimum+.002,bounds.w+2*minimum-.004,bounds.h+2*minimum-.004);
  for(const q of g.panels||[])if(q.id!==p.id&&intersects(bounds,q))throw Error('开窗与另一面板的展开区域重叠。');
  for(const key of ['cutLines','creaseLines','perfLines','glueLines','cutCurves','creaseCurves','perfCurves','glueCurves'])for(const e of g[key]||[])if(intersects(guard,processBox(e)))throw Error('开窗及留边与既有刀线/折线/工艺线冲突。');
  const groups=cornerGroups(bounds,radius),cuts=[],curves=[];
  for(let i=0;i<4;i++){const a=groups[i],b=groups[(i+1)%4];if(radius)curves.push(arc(a[0],a.at(-1),radius));cuts.push(line(a.at(-1),b[0]));}
  const report={schema:WINDOW_SCHEMA_V89,status:'valid',template:g.template,panelId:p.id,x,y,width,height,radius,margin,minimumClearanceMm:round(minimum),actualClearanceMm:round(clearance),bounds,removedAreaMm2:round(width*height-(4-Math.PI)*radius**2),outlineLengthMm:round(2*(width+height)-8*radius+2*Math.PI*radius),nativeLineCount:cuts.length,nativeArcCount:curves.length,meshToleranceMm:.025,limitations:'物理通孔（不带透明膜）；留边仅几何限制，承重、纤维方向、模切和样品需工厂确认。独立图文裁切须预检；已核验矩形外闭环可保留已绘内窗废边及外周出血，其他仅 0 mm。旧合并印刷及局部工艺暂不支持。'};
  windowMeshV89({...p,physicalWindowV89:report});
  return{...report,cuts,curves};
 }catch(e){return{schema:WINDOW_SCHEMA_V89,status:'invalid',template:g.template,panelId:raw?.panelId??null,reason:'开窗未生成：'+e.message};}
}
export function applyPhysicalWindowV89(g){
 if(g.structure?.windowV89==null)return g;
 const result=evaluateWindowV89(g);if(result.status!=='valid')return{...g,physicalWindowV89:result,engineeringNotes:[...(g.engineeringNotes||[]),result.reason+'；禁用生产结构输出。']};
 const{cuts,curves,...report}=result,decorate=p=>p.id===report.panelId?{...p,physicalWindowV89:report}:p;
 const panels=g.panels.map(decorate),panelMap=Object.fromEntries(panels.map(p=>[p.id,p]));
 return{...g,physicalWindowV89:report,panels,panelMap,bodyPanels:g.bodyPanels.map(p=>panelMap[p.id]||p),flapPanels:g.flapPanels.map(p=>panelMap[p.id]||p),cutLines:[...(g.cutLines||[]),...cuts],cutCurves:[...(g.cutCurves||[]),...curves],engineeringNotes:[...(g.engineeringNotes||[]),'真实结构开窗：'+report.panelId+' '+report.width+'×'+report.height+' mm，R '+report.radius+' mm。'+report.limitations]};
}
export function defaultWindowV89(g,panelId=windowTargetsV89(g)[0]?.id){
 const p=windowTargetsV89(g).find(p=>p.id===panelId);if(!p)throw Error('此盒型暂无支持的开窗主面。');
 const margin=Math.max(5,2*Number(g.structure?.thickness||0)),width=round(Math.min(p.w*.45,p.w-2*margin-2,2000)),height=round(Math.min(p.h*.45,p.h-2*margin-2,2000));
 return{schema:WINDOW_SCHEMA_V89,template:g.template,panelId,x:round((p.w-width)/2),y:round((p.h-height)/2),width,height,radius:round(Math.min(5,(Math.min(width,height)-1)/3)),margin:round(margin)};
}
export function assertWindowStructuralV89(doc){const r=doc?.metadata?.physicalWindowV89;if(r?.status==='invalid')throw Error(r.reason+'；请先修正或移除开窗。');}
export function assertWindowInkV89(state){if(state?.structure?.windowV89!=null)throw Error(WINDOW_INK_BLOCK_V89);}
