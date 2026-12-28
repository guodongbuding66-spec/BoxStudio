// Independent, read-only audit of the built-in V32 crash-bottom family. The V32
// panel rectangles/parent links are rendering hints, not knife or glue geometry.
// Never turn named GLUE lines, attractive poses, or a user-set flag into proof
// of a linked automatic mechanism. Imported, unrelated die templates are not
// classified as V32 crash bottoms merely because some of their labels match.
const EPS = 0.00001; // exceeds V38 6-decimal coordinate rounding; mm, not px.
const names = ['left', 'front', 'right', 'back'].map(x => 'bottom-'+x+'-lock');
const finite = Number.isFinite;
const near = (a,b) => Math.abs(a-b)<=EPS;
const within = (x,lo,hi) => x>=lo-EPS && x<=hi+EPS;
const uniq = a => [...new Set(a)];
const r6 = n => Number(n.toFixed(6));
const rectangle = p => p && [p.x,p.y,p.w,p.h].every(finite) && p.w>EPS && p.h>EPS;
const inside = (p,b) => within(p.x,b.x,b.x+b.w) && within(p.y,b.y,b.y+b.h);
const rectOverlap = (a,b) => Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>EPS
  && Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>EPS;

function merged(intervals) {
  const out=[];
  for(const [lo,hi] of intervals.sort((a,b)=>a[0]-b[0])) {
    if(hi-lo<=EPS) continue;
    if(out.length && lo<=out.at(-1)[1]+EPS) out.at(-1)[1]=Math.max(out.at(-1)[1],hi);
    else out.push([lo,hi]);
  }
  return out;
}
function strip(edge,p) {
  if(edge.curve!=='line'||!near(edge.start.y,p.y)||!near(edge.end.y,p.y))return null;
  const lo=Math.max(p.x,Math.min(edge.start.x,edge.end.x)),hi=Math.min(p.x+p.w,Math.max(edge.start.x,edge.end.x));
  return hi-lo>EPS?[lo,hi]:null;
}
// Verify one non-self-intersecting positive-area trapezoid (including harmless
// collinear splits) made entirely of actual CUT. No rectangle area surrogate.
// Each of its two horizontal sides and two outward tapering sides has positive
// coverage, so the root spans a closed detachable piece at the body boundary.
function cutIsland(sides,p,root) {
  if(root.length!==1) return null;
  const [a,b]=root[0],x=p.x,y=p.y,X=x+p.w,Y=y+p.h;
  if(a<=x+EPS||b>=X-EPS||b-a<EPS)return null;
  const pts=[[a,y],[b,y],[X,Y],[x,Y]],edgeGroups=[[],[],[],[]];
  for(const s of sides) {
    let found=false;
    for(let i=0;i<4;i++){
      const [x1,y1]=pts[i],[x2,y2]=pts[(i+1)%4],dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy);
      const proj=q=>((q.x-x1)*dx+(q.y-y1)*dy)/len,off=q=>Math.abs((q.x-x1)*dy-(q.y-y1)*dx)/len;
      const u=proj(s.start),v=proj(s.end);
      if(off(s.start)>EPS||off(s.end)>EPS||!within(u,0,len)||!within(v,0,len)||Math.abs(u-v)<=EPS)continue;
      edgeGroups[i].push([Math.min(u,v),Math.max(u,v)]); found=true; break;
    }
    if(!found)return null; // unknown cut inside this flap: no shape claim
  }
  for(let i=0;i<4;i++){
    const end=pts[(i+1)%4],len=Math.hypot(end[0]-pts[i][0],end[1]-pts[i][1]),runs=merged(edgeGroups[i]);
    if(runs.length!==1||!near(runs[0][0],0)||!near(runs[0][1],len))return null;
  }
  return r6(p.h*(p.w+b-a)/2);
}

function issue(code,title,detail,edges=[],panels=[]) {
  return {severity:'error',code,title,detail,entityId:edges[0]||panels[0]||null,edgeIds:uniq(edges),panelIds:uniq(panels)};
}
export function auditAutoLockBottomV101(doc) {
  if(doc?.template!=='auto-lock-bottom')return null;
  const byId=new Map((doc.panels||[]).map(p=>[p.id,p])),node=new Map((doc.nodes||[]).map(n=>[n.id,n]));
  const records=(doc.edges||[]).map(e=>({...e,curve:e.curve||'line',start:node.get(e.a),end:node.get(e.b)}))
    .filter(e=>e.start&&e.end&&[e.start.x,e.start.y,e.end.x,e.end.y].every(finite));
  const all=names.map(n=>byId.get(n)).filter(rectangle),flaps=[],issues=[];
  for(const p of all) {
    // Only infer a root where the *actual declared parent* shares this edge.
    const parent=byId.get(p.parent);
    if(!rectangle(parent)||!near(parent.y+parent.h,p.y)||!near(parent.x,p.x)||!near(parent.w,p.w))continue;
    const cuts=records.filter(e=>e.lineType==='CUT'&&inside(e.start,p)&&inside(e.end,p));
    const rootLines=type=>records.filter(e=>e.lineType===type).map(e=>[e,strip(e,p)]).filter(([,r])=>r);
    const cutRoot=rootLines('CUT'),foldRoot=rootLines('CREASE');
    const overlap=[],cutEdgeIds=[],creaseEdgeIds=[];
    for(const [c,[cl,ch]] of cutRoot)for(const [f,[fl,fh]] of foldRoot) {
      const lo=Math.max(cl,fl),hi=Math.min(ch,fh);
      if(hi-lo<=EPS)continue;
      overlap.push([lo,hi]);cutEdgeIds.push(c.id);creaseEdgeIds.push(f.id);
    }
    const root=merged(cutRoot.map(([,r])=>r)),island=cuts.every(e=>e.curve==='line')?cutIsland(cuts,p,root):null;
    flaps.push({panelId:p.id,closedCutIsland:island!==null,areaMm2:island,outlineEdgeIds:cuts.map(e=>e.id),cutHingeMm:r6(merged(overlap).reduce((n,[l,h])=>n+h-l,0)),cutEdgeIds:uniq(cutEdgeIds),creaseEdgeIds:uniq(creaseEdgeIds)});
  }
  const detached=flaps.filter(f=>f.closedCutIsland),conflicts=flaps.filter(f=>f.cutHingeMm>EPS);
  if(detached.length)issues.push(issue('AUTOLOCK_DETACHED_FLAPS','底片被刀线完整切离',detached.length+' 片底部梯形各自被 CUT 闭合包围，不能沿盒身折起。应重画连接折边和自由刀边，而不是删除报错标记。',detached.flatMap(f=>f.outlineEdgeIds),detached.map(f=>f.panelId)));
  if(conflicts.length)issues.push(issue('AUTOLOCK_CUT_ON_CREASE','底部折线上有实切线',conflicts.length+' 片底片根部的 CUT 与 CREASE 有正长度重合，共 '+Number(conflicts.reduce((s,f)=>s+f.cutHingeMm,0).toFixed(3))+' mm。这里下刀会切断连接，不能把两种线合并成普通压痕。',conflicts.flatMap(f=>[...f.cutEdgeIds,...f.creaseEdgeIds]),conflicts.map(f=>f.panelId)));
  // A bbox crossing is *possible* glue evidence, not sufficient bond evidence.
  // Include native curve control hulls conservatively; arcs may bow beyond
  // both endpoints, so their presence suppresses the "no mark" assertion.
  const possibleGlue=e=> {
    if(e.curve==='arc')return true;
    const pts=e.curve==='cubic'?[e.start,e.c1,e.c2,e.end]:[e.start,e.end];
    if(!pts.every(q=>q&&finite(q.x)&&finite(q.y)))return true;
    const xs=pts.map(q=>q.x),ys=pts.map(q=>q.y);
    return all.some(p=>Math.max(...ys)>p.y+EPS&&Math.min(...ys)<p.y+p.h+EPS&&Math.max(...xs)>=p.x-EPS&&Math.min(...xs)<=p.x+p.w+EPS);
  };
  const lowerGlueEdgeIds=records.filter(e=>e.lineType==='GLUE'&&possibleGlue(e)).map(e=>e.id);
  const lowerGlueZoneIds=(doc.zones?.glue||[]).filter(z=>names.includes(z.panelId)||!rectangle(z)||all.some(p=>rectOverlap(z,p))).map(z=>String(z.id||z.panelId||'未命名胶区'));
  if(flaps.length===4&&!lowerGlueEdgeIds.length&&!lowerGlueZoneIds.length)issues.push(issue('AUTOLOCK_NO_BOTTOM_GLUE','底部没有预糊标记','四片底片范围内没有 GLUE 线或胶区；盒身侧糊口不等于底部胶搭接。需要指定成对粘接的面、位置及开盒运动。',[],flaps.map(f=>f.panelId)));
  issues.push(issue('AUTOLOCK_MECHANISM_UNVERIFIED','自动锁底机构未验证','当前模板的 3D 是面板折叠示意，不会验证预糊底片是否随开盒联动或承重。保留原稿并可编辑；生产结构包不放行。请用经打样的独立刀版核对。'));
  return {schema:'boxstudio.auto-lock-bottom-audit-v101',blocked:true,flaps,lowerGlueEdgeIds,lowerGlueZoneIds,issues};
}
