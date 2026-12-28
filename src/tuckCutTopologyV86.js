// Generated straight/reverse tuck flaps share portions of the same cutting
// edge. Keep the geometric union, not repeated passes of the same knife.
// Split collinear coverage only at existing endpoint locations (including
// endpoints of incident non-collinear segments). A true crossing of two
// interiors is deliberately NOT converted into a node and will still fail
// the normal CAD intersection check.
const EPS=1e-7;
const eq=(a,b)=>Math.abs(a-b)<=EPS;
const finite=(...a)=>a.every(Number.isFinite);
function uniqueSorted(a){const out=[];for(const v of a.sort((x,y)=>x-y))if(!out.length||!eq(out.at(-1),v))out.push(v);return out;}
export function normalizeTuckCutLinesV86(lines){
 const groups=[],other=[],endpoints=[];
 for(const l of lines||[]){
  if(!l||!finite(l.x1,l.y1,l.x2,l.y2)||l.type&&l.type!=='CUT'){other.push(l);continue;}
  endpoints.push([l.x1,l.y1],[l.x2,l.y2]);
  const vertical=eq(l.x1,l.x2),horizontal=eq(l.y1,l.y2);
  if(vertical===horizontal){other.push(l);continue;} // preserve non-axis geometry and invalid zero edges
  const key=vertical?l.x1:l.y1,lo=vertical?Math.min(l.y1,l.y2):Math.min(l.x1,l.x2),hi=vertical?Math.max(l.y1,l.y2):Math.max(l.x1,l.x2);
  let g=groups.find(x=>x.vertical===vertical&&eq(x.key,key));
  if(!g){g={vertical,key,ranges:[],source:l};groups.push(g);}
  g.ranges.push([lo,hi]);
 }
 const out=[];
 for(const g of groups){
  const {vertical,key,ranges,source}=g,coords=[];
  for(const r of ranges)coords.push(...r);
  for(const p of endpoints){if(!eq(vertical?p[0]:p[1],key))continue;const pos=vertical?p[1]:p[0];if(ranges.some(([a,b])=>pos>=a-EPS&&pos<=b+EPS))coords.push(pos);}
  const breaks=uniqueSorted(coords);
  for(let i=1;i<breaks.length;i++){
   const a=breaks[i-1],b=breaks[i];if(b-a<=EPS)continue;
   const mid=(a+b)*.5;if(!ranges.some(r=>mid>=r[0]&&mid<=r[1]))continue;
   out.push({...source,x1:vertical?key:a,y1:vertical?a:key,x2:vertical?key:b,y2:vertical?b:key});
  }
 }
 return [...out,...other];
}
export function normalizeTuckGeometryV86(geo){
 if(!['straight-tuck-end','reverse-tuck-end'].includes(geo?.template||geo?.structure?.template))return geo;
 const old=geo.cutLines||[],cutLines=normalizeTuckCutLinesV86(old),length=ls=>ls.reduce((sum,l)=>sum+Math.hypot(l.x2-l.x1,l.y2-l.y1),0);
 return{...geo,cutLines,tuckCutTopologyV86:{type:'same-geometric-union',inputSegments:old.length,outputSegments:cutLines.length,rawInputLengthMm:length(old),uniqueCutLengthMm:length(cutLines)},engineeringNotes:[...(geo.engineeringNotes||[]),'Adjacent tuck/dust cutting edges use their exact geometric union; existing T junctions are split, overlapping passes removed, true crossings remain subject to CAD validation.']};
}
