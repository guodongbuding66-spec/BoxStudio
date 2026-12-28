import {assertReceiverRecordShapeV102} from './receiverInkV102.js';
// Independent consumer of the native structural SVG and the actual artwork SVG.
// All coordinates refer to the same 1:1 millimetre board; no masks or raster proofs.
const stop=m=>{throw Error('0427 四插孔生产交接核验：'+m);};
const finite=n=>typeof n==='number'&&Number.isFinite(n);
const q=n=>Math.round(n*1000);
const pts=p=>{if(!p||!finite(p.x)||!finite(p.y))stop('原生顶点无效。');return [q(p.x),q(p.y)];};
const key=p=>p.join(',');
const same=(a,b)=>key(a)===key(b);
const segment=(a,b)=>{if(same(a,b))stop('零长 CUT。');return [key(a),key(b)].sort().join('|');};
const number='([-+]?[0-9]+(?:\\.[0-9]+)?)';
const line=new RegExp('^M '+number+' '+number+' L '+number+' '+number+'$');
function pointsOfPath(d){
 if(typeof d!=='string'||d.length>30000)stop('孔裁切路径缺失。');
 const tokens=d.trim().split(/\s+/),p=[];
 if(tokens.length<10||tokens.pop()!=='Z')stop('孔路径不是原生闭环。');
 while(tokens.length){const c=tokens.shift(),x=tokens.shift(),y=tokens.shift();if(c!==(p.length?'L':'M')||!/^[-+]?\d+(?:\.\d+)?$/.test(x||'')||!/^[-+]?\d+(?:\.\d+)?$/.test(y||''))stop('孔路径不是原生直线。');p.push(pts({x:Number(x),y:Number(y)}));}
 if(new Set(p.map(key)).size!==p.length||p.length<3)stop('闭环顶点重复或不足。');return p;
}
const segs=p=>p.map((a,i)=>segment(a,p[(i+1)%p.length]));
function mmRoot(svg){const r=String(svg).match(/^\s*<svg\b[^>]*>/)?.[0]||'',w=Number(/\bwidth="([\d.]+)mm"/.exec(r)?.[1]),h=Number(/\bheight="([\d.]+)mm"/.exec(r)?.[1]),vb=/\bviewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(r);if(!finite(w)||!finite(h)||w<=0||h<=0||!vb||q(w)!==q(+vb[1])||q(h)!==q(+vb[2]))stop('毫米画板或 viewBox 不一致。');return [q(w),q(h)];}
const eqSet=(a,b)=>a.length===b.length&&new Set(a).size===a.length&&new Set(b).size===b.length&&a.every(x=>b.includes(x));
// Math.round and the native SVG serializer's toFixed(3) may differ by one
// micrometre exactly at half-unit ties. Still require a unique one-to-one match.
function matchNative(a,b){
 if(a.length!==b.length||new Set(a).size!==a.length||new Set(b).size!==b.length)return false;
 const ends=k=>k?.split('|').map(p=>p.split(',').map(Number));
 const near=(p,q)=>p&&q&&Math.abs(p[0]-q[0])<=1&&Math.abs(p[1]-q[1])<=1;
 const used=new Set();
 for(const key of a){const p=ends(key);if(!p)return false;const hits=b.map((v,i)=>({q:ends(v),i})).filter(({q,i})=>!used.has(i)&&q&&(near(p[0],q[0])&&near(p[1],q[1])||near(p[0],q[1])&&near(p[1],q[0])));if(hits.length!==1)return false;used.add(hits[0].i);}
 return true;
}
function inside(point,poly){let yes=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [x,y]=poly[i],[u,v]=poly[j], [px,py]=point;if((y>py)!==(v>py)&&px<(u-x)*(py-y)/(v-y)+x)yes=!yes;}return yes;}
function orient(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);}
function between(a,b,c){return c[0]>=Math.min(a[0],b[0])&&c[0]<=Math.max(a[0],b[0])&&c[1]>=Math.min(a[1],b[1])&&c[1]<=Math.max(a[1],b[1]);}
function hit(a,b,c,d){const u=orient(a,b,c),v=orient(a,b,d),w=orient(c,d,a),z=orient(c,d,b);return u===0&&between(a,b,c)||v===0&&between(a,b,d)||w===0&&between(c,d,a)||z===0&&between(c,d,b)||Math.sign(u)!==Math.sign(v)&&Math.sign(w)!==Math.sign(z);}
function noCross(a,b){for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++)if(hit(a[i],a[(i+1)%a.length],b[j],b[(j+1)%b.length]))stop('闭环相交或接触。');}
function simple(p){for(let i=0;i<p.length;i++)for(let j=i+2;j<p.length;j++){if(i===0&&j===p.length-1)continue;if(hit(p[i],p[(i+1)%p.length],p[j],p[(j+1)%p.length]))stop('外轮廓不是简单闭环。');}}
function expectedRecord(record,bleed=0){
 if(!record||record.schema!=='boxstudio.receiver-ink-v102'||record.status!=='verified'||record.clipRule!=='evenodd'||record.strictClip!==true||record.clipPathId!=='v86-trim'||record.panelId!=='base'||record.actualBleedMm!==bleed||!finite(bleed)||bleed<0||!finite(record.criticalContentClearanceMm)||record.criticalContentClearanceMm<0||!Array.isArray(record.slots)||record.slots.length!==4||!Array.isArray(record.outerPointsMm)||record.outerPointsMm.length>500)stop('未通过四插孔实际出血记录。');
 assertReceiverRecordShapeV102(record);
 const outer=pointsOfPath(record.outerPathD),nativeOuter=record.outerPointsMm.map(pts);
 if(!eqSet(segs(outer),segs(nativeOuter)))stop('外轮廓声明坐标和原生路径不一致。');
 simple(outer);
 const rings=[],ids=[],slotIds=[];for(const slot of record.slots){
  const b=slot.boundsMm;if(!b||!['x','y','w','h'].every(k=>finite(b[k]))||b.w<=0||b.h<=0||!Array.isArray(slot.edgeIds)||slot.edgeIds.length!==4||slot.edgeIds.some(x=>typeof x!=='string'||!/^[\w.-]+$/.test(x))||!['left-1','left-2','right-1','right-2'].includes(slot.id))stop('孔坐标或刀线编号无效。');
  slotIds.push(slot.id);ids.push(...slot.edgeIds);
  const rect=[pts({x:b.x,y:b.y}),pts({x:b.x+b.w,y:b.y}),pts({x:b.x+b.w,y:b.y+b.h}),pts({x:b.x,y:b.y+b.h})],ring=pointsOfPath(slot.pathD);
  if(!eqSet(segs(rect),segs(ring)))stop('孔矩形声明和路径不同。');
  if(!ring.every(p=>inside(p,outer)))stop('孔超出原生外轮廓。');noCross(outer,ring);
  for(const other of rings){noCross(other,ring);if(inside(ring[0],other)||inside(other[0],ring))stop('孔重叠。');}
  rings.push(ring);
 }
 if(new Set(ids).size!==16||new Set(slotIds).size!==4||record.clipPathD!==[record.outerPathD,...(record.bleedV104?record.bleedV104.cores:record.slots).map(s=>s.pathD)].join(' '))stop('四孔或原生总裁切路径不一致。');
 return {outer,rings};
}
export function verifyReceiverArtworkFilesV102(record,structuralSvg,artworkSvg,bleed=0){
 const {outer,rings}=expectedRecord(record,bleed),board=mmRoot(structuralSvg);
 const extended=record.bleedV104?pointsOfPath(record.bleedV104.outerBleedPathD):[];
 if(!same(board,mmRoot(artworkSvg))||[...outer,...rings.flat(),...extended].some(p=>p[0]<0||p[1]<0||p[0]>board[0]||p[1]>board[1]))stop('孔裁切和结构画板不一致。');
 const cut=String(structuralSvg).match(/<g\b[^>]*\bid="layer-CUT"[^>]*>([\s\S]*?)<\/g>/)?.[1]||'',tags=[...cut.matchAll(/<path\b[^>]*\/>/g)];
 if(!cut||!tags.length||cut.replace(/<path\b[^>]*\/>/g,'').trim())stop('实际独立 CUT 层无效。');
 const native=new Map();
 for(const [tag] of tags){const id=/\bdata-edge-id="([^"]+)"/.exec(tag)?.[1],d=/\bd="([^"]+)"/.exec(tag)?.[1],m=line.exec(d||'');if(!id||native.has(id)||!m||!/\bdata-curve="line"/.test(tag))stop('CUT 包含额外、重复或非直线。');const n=m.slice(1).map(Number);native.set(id,segment(pts({x:n[0],y:n[1]}),pts({x:n[2],y:n[3]})));}
 for(let i=0;i<record.slots.length;i++)if(!matchNative(record.slots[i].edgeIds.map(id=>native.get(id)),segs(rings[i])))stop('原生孔刀线编号或坐标不匹配。');
 if(!matchNative([...native.values()],[...segs(outer),...rings.flatMap(segs)]))stop('实际 CUT 与四孔及外轮廓不同。');
 const clips=[...String(artworkSvg).matchAll(/<clipPath\b([^>]*)>([\s\S]*?)<\/clipPath>/g)];
 const match=(id,d,parity,marker)=>{
  const items=clips.filter(c=>c[1].includes('id="'+id+'"'));
  if(items.length!==1||!items[0][1].includes('clipPathUnits="userSpaceOnUse"')||!/^<path\b[^>]*\/>$/.test(items[0][2])||!items[0][2].includes('d="'+d+'"')||!items[0][2].includes(marker+'="true"')||parity&&(!items[0][2].includes('clip-rule="evenodd"')||!items[0][2].includes('fill-rule="evenodd"')))stop('印刷文件缺少同源原生裁切：'+id);
 };
 match('v86-trim',record.clipPathD,true,'data-v102-receiver-clip');
 if(!String(artworkSvg).includes('clip-path="url(#v86-trim)"'))stop('印刷文件没有实际四插孔裁切引用。');
 if(record.bleedV104){match('v86-bleed',record.bleedV104.outerBleedPathD,false,'data-v104-receiver-outer-bleed');match('v86-outside-trim',record.bleedV104.outerRingPathD,true,'data-v104-receiver-outer-ring');}
 else if(clips.some(c=>/data-v104-receiver-(?:outer-bleed|outer-ring)/.test(c[2])))stop('零出血不得出现外围出血裁切。');
 return true;
}
