// This is a zero-thickness fold proof of an existing rectangular net, not a
// new cutting die. Several leaves meet over a non-zero area at 100%. Give
// coincident display skins a bounded depth tie-break, keeping neutral crease
// coordinates fixed: visible outer wall/lid, backing leaf, then corner ear.
const ranks=Object.freeze({'lid-left':1,'lid-right':1,'lid-tuck':1,'left-wing':1,'right-wing':1,'back-left-tab':2,'back-right-tab':2,'front-left-tab':2,'front-right-tab':2});
export function mailerLapRankV108(geo,id){return geo.template==='mailer-150010'?(ranks[id]||0):0;}
export function contactDisplayThicknessV108(thickness,rank=0){
 if(!rank)return thickness;
 const t=Math.max(0,Number(thickness)||0);return t-2*Math.min(.01,t*.02)*Math.min(2,rank);
}
export function mailerIdealClosureV108(geo){
 if(geo.template!=='mailer-150010')return null;
 const p=geo.panelMap,L=p.base.w,W=p.base.h,H=p.front.h,wing=p['left-wing'].w;
 const reasons=[];if(2*wing>L+1e-7)reasons.push('左右盖下翼超出无重叠宽度');if(2*H>W+1e-7)reasons.push('前后角耳超出无重叠深度');
 return {kind:'ideal-crease',verifiedRange:!reasons.length,nominalMm:[L,W,H],reasons,notice:reasons.length?reasons.join('；')+'。折叠仅作示意。':'理想折面闭合；搭接、纸厚和装配须实物打样。'};
}
// On a shut, zero-thickness mailer the centroids of two coincident leaves
// differ whenever the camera is oblique. Resolve the actual shared plane as
// one painter group instead of offsetting artwork or replacing face IDs.
export function orderMailerDisplayV108(rows,progress){
 const byDepth=(a,b)=>a.depth-b.depth;
 if(progress!==100||!rows.some(r=>Number.isInteger(r.p.mailerLapRankV108)))return rows.sort(byDepth);
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),groups=[];
 for(const r of rows){
  const a=r.p;let g=groups.find(g=>{const b=g[0].p;return dot(a.normal,b.normal)>1-1e-7&&Math.abs(dot(b.normal,a.points[0].map((v,i)=>v-b.points[0][i])))<1e-6});
  if(!g)groups.push(g=[]);g.push(r);
 }
 const groupDepth=g=>{const shell=g.find(r=>r.p.mailerLapRankV108===0);return shell?shell.depth:g.reduce((s,r)=>s+r.depth,0)/g.length;};
 return groups.sort((a,b)=>groupDepth(a)-groupDepth(b)).flatMap(g=>g.sort((a,b)=>b.p.mailerLapRankV108-a.p.mailerLapRankV108||byDepth(a,b)));
}

// Fully coincident underlying leaves cannot show through a solid outside
// face on a closed neutral-crease model. Restrict the GPU draw optimization
// to an actual same-plane rectangle containment proof, not a panel-name list.
export function hiddenOuterLeavesV108(meshes){
 if(meshes.progress!==100||!meshes.panels.some(p=>p.mailerLapRankV108>0))return [];
 const sub=(a,b)=>a.map((n,i)=>n-b[i]),dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0);
 const shell=meshes.panels.filter(p=>p.mailerLapRankV108===0&&p.points.length===4&&!p.uvMap.boundaries?.length);
 const hidden=[];for(const [index,p]of meshes.panels.entries()){
  if(!(p.mailerLapRankV108>0))continue;
  const covered=shell.some(s=>{if(dot(p.normal,s.normal)<1-1e-7)return false;
   const origin=s.points[0],u=sub(s.points[1],origin),v=sub(s.points[3],origin),du=dot(u,u),dv=dot(v,v);
   if(du<1e-8||dv<1e-8||Math.abs(dot(u,v))>1e-5||Math.hypot(...sub(sub(s.points[2],s.points[1]),v))>1e-6)return false;
   return p.points.every(q=>{const d=sub(q,origin),x=dot(d,u)/du,y=dot(d,v)/dv;return Math.abs(dot(d,s.normal))<1e-6&&x>=-1e-8&&x<=1+1e-8&&y>=-1e-8&&y<=1+1e-8;});
  });if(covered)hidden.push(index);
 }return hidden;
}
