// Narrow native positive-bleed handoff verifier. Checks actual serialized CUT
// segments against the exact rectangle + original round-rect hole, independent
// of the candidate JSON. No XML execution, network, or source file edits.
import {roundedRectanglePathV91} from './windowBleedV91.js';
const T=.0016,near=(a,b)=>Math.abs(a-b)<=T,same=(a,b)=>near(a[0],b[0])&&near(a[1],b[1]);
const stop=m=>{throw Error('开窗出血实际刀线核验：'+m);};
export function verifyWindowStructuralSvgV91(svg,physical,ink){
 if(!ink?.bleedV91)return true;
 const {x,y,w,h}=ink.bleedV91.outerBoundsMm,{x:hx,y:hy,w:hw,h:hh}=physical.bounds,r=physical.radius;
 if(ink.holePathD!==roundedRectanglePathV91(physical.bounds,r))stop('原孔原生路径不同。');
 const root=String(svg).match(/^\s*<svg\b[^>]*>/)?.[0]||'',width=Number(/\bwidth="([\d.]+)mm"/.exec(root)?.[1]),height=Number(/\bheight="([\d.]+)mm"/.exec(root)?.[1]);
 if(!Number.isFinite(width)||!Number.isFinite(height)||x-ink.actualBleedMm<0||y-ink.actualBleedMm<0||x+w+ink.actualBleedMm>width+T||y+h+ink.actualBleedMm>height+T)stop('实际刀版画板没有预留完整出血。');
 const cut=String(svg).match(/<g\b[^>]*\bid="layer-CUT"[^>]*>([\s\S]*?)<\/g>/)?.[1];if(!cut)stop('缺少独立 CUT 层。');
 const hole=r?[[hx+r,hy],[hx+hw-r,hy],[hx+hw,hy+r],[hx+hw,hy+hh-r],[hx+hw-r,hy+hh],[hx+r,hy+hh],[hx,hy+hh-r],[hx,hy+r]]:[[hx,hy],[hx+hw,hy],[hx+hw,hy+hh],[hx,hy+hh]];
 const expected=hole.map((a,i)=>({a,b:hole[(i+1)%hole.length],arc:r>0&&i%2===1})),used=new Set(),sides=[[],[],[],[]];
 const mark=(a,b,idx)=>{const range=[Math.min(a,b),Math.max(a,b)];if(range[1]-range[0]<=T)stop('零长外缘刀线。');sides[idx].push(range);};
 const number='([-+]?[0-9]+(?:\\.[0-9]+)?)',line=new RegExp('^M '+number+' '+number+' L '+number+' '+number+'$'),arc=new RegExp('^M '+number+' '+number+' A '+number+' '+number+' '+number+' ([01]) ([01]) '+number+' '+number+'$');
 const tags=[...cut.matchAll(/<path\b[^>]*\bd="([^"]+)"[^>]*\/>/g)];if(!tags.length||cut.replace(/<path\b[^>]*\/>/g,'').trim())stop('不支持的刀线路径。');
 for(const [,d] of tags){const lm=line.exec(d),am=arc.exec(d);if(!lm&&!am)stop('出现未核验曲线。');const n=(lm||am).slice(1).map(Number);const a=n.slice(0,2),b=lm?n.slice(2,4):n.slice(7,9);
  const idx=expected.findIndex(e=>e.arc===Boolean(am)&&(same(e.a,a)&&same(e.b,b)||same(e.a,b)&&same(e.b,a)));
  if(idx>=0){if(used.has(idx))stop('重复孔边。');if(am&&(!near(n[2],r)||!near(n[3],r)||!near(n[4],0)||n[5]!==0||n[6]!==Number(same(expected[idx].a,a))))stop('孔圆角半径或弧方向不同。');used.add(idx);continue;}
  if(!lm)stop('外缘不是经过核验的直线矩形。');
  if(near(a[1],y)&&near(b[1],y))mark(a[0],b[0],0);else if(near(a[0],x+w)&&near(b[0],x+w))mark(a[1],b[1],1);else if(near(a[1],y+h)&&near(b[1],y+h))mark(a[0],b[0],2);else if(near(a[0],x)&&near(b[0],x))mark(a[1],b[1],3);else stop('外缘或孔的额外 CUT。');
 }
 if(used.size!==expected.length)stop('孔环未完整。');
 sides.forEach((parts,i)=>{let cursor=i%2?y:x,end=cursor+(i%2?h:w);for(const [a,b]of parts.sort((a,b)=>a[0]-b[0])){if(!near(a,cursor))stop('外缘分段有间断或重叠。');cursor=b;}if(!near(cursor,end))stop('外缘闭合范围有误。');});return true;
}
