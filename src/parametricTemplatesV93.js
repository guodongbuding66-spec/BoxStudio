// Original one-piece tapered glued tray. Ideal, unfolded midsurface engineering geometry.
// No certified caliper/crease allowances, assembled internal volume, strength or substrate claims.
export const TAPERED_TRAY_ID_V93='tapered-glue-tray';
export const V93_TEMPLATE_CATALOG=[{id:TAPERED_TRAY_ID_V93,name:'Tapered glued corner tray',nameZh:'斜壁粘角托盘',standard:'CUSTOM',code:'TAPERED-GLUE-TRAY',category:'tray',engine:TAPERED_TRAY_ID_V93,status:'engineering-core',parameters:['length','width','height','thickness','flareV93','glue'],tags:['斜壁','外扩','锥台','餐盒','展示托盘','glued tray','tapered'] }];
export const V93_TEMPLATE_DEFAULTS={[TAPERED_TRAY_ID_V93]:{template:TAPERED_TRAY_ID_V93,sizeType:'manufacturing',length:160,width:110,height:45,thickness:.5,materialId:'sbs-paperboard',flute:'CUSTOM',layers:1,glue:12,flareV93:16,bleed:3,safe:4,compensation:false,tolerance:1,cornerRadius:0,flapTaper:0,relief:0,notch:0,shoulder:0}};
export const isV93EngineTemplate=id=>id===TAPERED_TRAY_ID_V93;
export const templateCatalogByIdV93=id=>V93_TEMPLATE_CATALOG.find(t=>t.id===id)||null;
export const searchTemplateCatalogV93=(f={})=>V93_TEMPLATE_CATALOG.filter(t=>(!f.category||f.category==='all'||f.category===t.category)&&(!f.standard||f.standard==='all'||f.standard==='CUSTOM')&&(!f.query||[t.id,t.nameZh,...t.tags].join(' ').toLowerCase().includes(f.query.toLowerCase())));
export const taperedRangesV93=s=>({flareMax:Math.floor(Math.min(80,s.height*.6)*1000)/1000,glueMax:Math.floor(Math.min(30,s.width*.35,s.height*.35)*1000)/1000,thicknessMax:Math.floor(Math.min(3,s.height*.08,s.width*.06,s.length*.06)*1000)/1000});
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),unit=a=>mul(a,1/Math.hypot(...a)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],lerp=(a,b,t)=>add(a,mul(sub(b,a),t)),p3=q=>[...q,0];
const turn=(v,axis,a)=>add(add(mul(v,Math.cos(a)),mul(cross(axis,v),Math.sin(a))),mul(axis,dot(axis,v)*(1-Math.cos(a))));
const area=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1]},0)/2;
const ccw=p=>area(p)>0?p:[...p].reverse();
const finite=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
const seg=(a,b,type)=>({x1:a[0],y1:a[1],x2:b[0],y2:b[1],type});
function overlap(a,b){
 // Separating-axis theorem for convex panels; shared hinges/vertices permitted.
 for(const p of [a,b])for(let i=0;i<p.length;i++){const d=unit(sub(p[(i+1)%p.length],p[i])),n=[-d[1],d[0]],x=a.map(v=>dot(v,n)),y=b.map(v=>dot(v,n));if(Math.min(Math.max(...x),Math.max(...y))-Math.max(Math.min(...x),Math.min(...y))<1e-7)return false;}
 return true;
}
function cutClearance(a,b){const p=[a.x1,a.y1],q=[a.x2,a.y2],r=[b.x1,b.y1],s=[b.x2,b.y2];if([p,q].some(x=>[r,s].some(y=>Math.hypot(...sub(x,y))<1e-7)))return Infinity;const orient=(x,y,z)=>{const v=sub(y,x),w=sub(z,x);return v[0]*w[1]-v[1]*w[0];};if(orient(p,q,r)*orient(p,q,s)<0&&orient(r,s,p)*orient(r,s,q)<0)return 0;const dist=(x,y,z)=>{const d=sub(z,y),t=Math.max(0,Math.min(1,dot(sub(x,y),d)/dot(d,d)));return Math.hypot(...sub(x,add(y,mul(d,t))));};return Math.min(dist(p,r,s),dist(q,r,s),dist(r,p,q),dist(s,p,q));}
function panel(id,label,points,parent=null,kind='panel',angle=null,hinge=null){
 const ps=ccw(points),xs=ps.map(p=>p[0]),ys=ps.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys);
 return{id,label,points:ps,x,y,w:Math.max(...xs)-x,h:Math.max(...ys)-y,parent,kind,role:kind==='glue'?'glue':id,...(parent?{foldAngleV78:angle,hingeV93:hinge}:{})};
}
export function generateAdditionalTemplateV93(input={}){
 const s={...V93_TEMPLATE_DEFAULTS[TAPERED_TRAY_ID_V93],...input},L=s.length,W=s.width,H=s.height,T=s.thickness,d=s.flareV93,g=s.glue;
 const limits=taperedRangesV93(s);
 if(s.sizeType!=='manufacturing')throw Error('斜壁粘角托盘仅支持底部折线及垂直高度基准；不可换算内外尺寸。');
 if(!finite(L,25,3000)||!finite(W,20,3000)||!finite(H,15,3000)||!finite(T,.1,limits.thicknessMax)||!finite(d,0,limits.flareMax)||!finite(g,2,limits.glueMax))throw Error('斜壁托盘超出验证范围：L≥25 / W≥20 / H≥15 mm，单边外扩≤'+limits.flareMax+' mm，胶翼 2–'+limits.glueMax+' mm，纸厚 0.1–'+limits.thicknessMax+' mm。请核对尺寸。');
 if(s.compensation!==false)throw Error('斜壁托盘无已验证纸厚补偿；仅允许折线基准。');
 const slant=Math.hypot(H,d),theta=Math.atan2(H,d),corners=[[0,0],[L,0],[L,W],[0,W]],names=['back','right','front','left'],labels=['后斜壁','右斜壁','前斜壁','左斜壁'];
 const panels=[panel('base','底部折线面',corners)],cuts=[],creases=[];
 for(let i=0;i<4;i++){
  const a=corners[i],b=corners[(i+1)%4],u=unit(sub(b,a)),out=[u[1],-u[0]],A=add(add(a,mul(u,-d)),mul(out,slant)),B=add(add(b,mul(u,d)),mul(out,slant)),id=names[i];
  const wall=panel(id,labels[i],[b,a,A,B],'base','panel',theta*180/Math.PI,seg(a,b,'CREASE'));panels.push(wall);creases.push(seg(a,b,'CREASE'));cuts.push(seg(A,B,'CUT'));
  for(const [side,C,D]of [['a',a,A],['b',b,B]]){
   if(i%2){cuts.push(seg(C,D,'CUT'));continue;}
   const P=lerp(C,D,.16),Q=lerp(C,D,.84),axis=unit(sub(D,C)),center=mul(add(add(a,b),add(A,B)),.25);let normal=[-axis[1],axis[0]];if(dot(normal,sub(center,C))>0)normal=mul(normal,-1);
   // Desired glued tab lies in the neighboring erected wall plane, with free edge
   // offset g mm towards that wall's interior. Unfold it isometrically into the
   // empty diagonal gap; compute the actual signed hinge angle, not a 90° guess.
   const seam3=turn(p3(axis),p3(u),-theta),target=p3(mul(out,-g)),parallel=dot(target,seam3),perp=sub(target,mul(seam3,parallel)),depth=Math.hypot(...perp),free=add(mul(axis,parallel),mul(normal,depth));
   const taper=.14*Math.hypot(...sub(D,C)),R=add(add(P,free),mul(axis,taper)),S=add(add(Q,free),mul(axis,-taper)),toward=unit(turn(perp,p3(u),theta)),normal3=p3(normal),tabAngle=-Math.atan2(dot(p3(axis),cross(normal3,toward)),dot(normal3,toward))*180/Math.PI;
   const hinge=seg(P,Q,'CREASE'),tabId=id+'-'+(side==='a'?'a':'b')+'-glue-tab';
   const tab=panel(tabId,'角部粘合翼',[P,Q,S,R],id,'glue',tabAngle,hinge);tab.matesV93=names[(i+(side==='a'?3:1))%4];panels.push(tab);creases.push(hinge);cuts.push(seg(C,P,'CUT'),seg(Q,D,'CUT'),seg(P,R,'CUT'),seg(R,S,'CUT'),seg(S,Q,'CUT'));
  }
 }
 for(let i=0;i<panels.length;i++)for(let j=i+1;j<panels.length;j++)if(overlap(panels[i].points,panels[j].points))throw Error('斜壁托盘平面翼片相交（'+panels[i].label+'/'+panels[j].label+'）；请减小外扩或胶翼宽度。');
 for(let i=0;i<cuts.length;i++)for(let j=i+1;j<cuts.length;j++)if(cutClearance(cuts[i],cuts[j])<.03)throw Error('斜壁托盘非相邻刀线间距不足 0.03 mm；请减小胶翼或外扩。');
 const pad=24,dx=pad-Math.min(...panels.map(p=>p.x)),dy=pad-Math.min(...panels.map(p=>p.y)),shiftLine=l=>({...l,x1:l.x1+dx,x2:l.x2+dx,y1:l.y1+dy,y2:l.y2+dy});
 for(const p of panels){p.x+=dx;p.y+=dy;p.points=p.points.map(q=>[q[0]+dx,q[1]+dy]);if(p.hingeV93)p.hingeV93=shiftLine(p.hingeV93);}
 const report={schema:'boxstudio.tapered-glue-tray-v93',status:'verified-ideal-crease-geometry',basis:'base-crease-length-width-vertical-height',baseMm:{L,W},openingMm:{L:L+2*d,W:W+2*d},verticalHeightMm:H,flareMm:d,wallSlantMm:slant,wallFoldAngleDeg:theta*180/Math.PI,glueTabWidthMm:g,caliperMm:T,cutLoopCount:1,creaseCount:8,idealMidSurface:true,physicalSampleRequired:true};
 return{template:s.template,structure:s,manufacturing:{L,W,H,T,glue:g},dimensionSet:{mode:'manufacturing',manufacturing:{L,W,H},inside:null,external:null,T},width:Math.max(...panels.map(p=>p.x+p.w))+pad,height:Math.max(...panels.map(p=>p.y+p.h))+pad,margin:pad,panels,bodyPanels:panels.filter(p=>p.kind==='panel'),flapPanels:panels.filter(p=>p.kind==='glue'),panelMap:Object.fromEntries(panels.map(p=>[p.id,p])),cutLines:cuts.map(shiftLine),creaseLines:creases.map(shiftLine),perfLines:[],glueLines:[],foldRoot:'base',components:[{root:'base'}],documentTitle:'斜壁粘角托盘',validationState:'engineering-core-pending-real-sample',taperedTrayV93:report,engineeringNotes:['底部折线 L/W、垂直高度 H 与单边外扩量是理想中性面几何基准。非实测内外尺寸，未实施纸厚压痕补偿。','四个斜壁与四个斜角胶翼使用实际铰接线及角度；胶合重叠为理想面。实际纸厚、胶层、压线和公差须打样。']};
}
