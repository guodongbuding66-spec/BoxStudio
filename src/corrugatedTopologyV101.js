// Original crease-centre engineering specimens, mm. The FEFCO code identifies a
// family, not a supplier die, press allowance, lock rating, or finished dimension.
const mm=n=>Math.round(n*1e6)/1e6;
const xy=(x,y)=>[mm(x),mm(y)];
const ring=(x,y,w,h)=>[xy(x,y),xy(x+w,y),xy(x+w,y+h),xy(x,y+h)];
const line=(a,b,type)=>({x1:a[0],y1:a[1],x2:b[0],y2:b[1],type});
const poly=p=>p.points||ring(p.x,p.y,p.w,p.h);
const key=p=>p.join(',');
const make=(id,role,parent,kind,pts,isRect=false)=>{
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys);
  return {id,label:id.toUpperCase().replaceAll('-',' '),role,kind,...(parent?{parent}:{}),x,y,w:mm(Math.max(...xs)-x),h:mm(Math.max(...ys)-y),...(!isRect?{points:pts}:{})};
};
const rect=(id,role,parent,kind,x,y,w,h)=>make(id,role,parent,kind,ring(x,y,w,h),true);

// Split each physical panel boundary at *all* existing boundary vertices. A
// segment shared by a parent and its child is a score; exposed material is cut.
// No deduplication of already-broken legacy lines or suppression of CAD errors.
function panelBoundaries(panels){
  const rings=panels.map(poly),vertices=rings.flat(),segments=new Map(),eps=3e-6;
  rings.forEach((r,idx)=>r.forEach((a,i)=>{
    const b=r[(i+1)%r.length],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);
    const ends=new Map([[key(a),[0,a]],[key(b),[1,b]]]);
    for(const p of vertices){const u=((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(l*l);
      if(u>eps/l&&u<1-eps/l&&Math.abs((p[0]-a[0])*dy-(p[1]-a[1])*dx)<eps*l)ends.set(key(p),[u,p]);}
    const points=[...ends.values()].sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
    for(let k=0;k<points.length-1;k++){const start=points[k],end=points[k+1],id=[key(start),key(end)].sort().join('|');
      const seg=segments.get(id)||{start,end,owners:[]};seg.owners.push(panels[idx]);segments.set(id,seg);}
  }));
  const cutLines=[],creaseLines=[];
  for(const {start,end,owners} of segments.values()){
    if(owners.length===1)cutLines.push(line(start,end,'CUT'));
    else if(owners.length===2&&(owners[0].parent===owners[1].id||owners[1].parent===owners[0].id))creaseLines.push(line(start,end,'CREASE'));
    else throw Error('瓦楞结构面边界重复：'+owners.map(p=>p.id).join('/'));
  }
  return {cutLines,creaseLines};
}

function finish(s,dims,bodyPanels,flapPanels,width,height,margin,root,extra={}){
  const panels=[...bodyPanels,...flapPanels],lines=panelBoundaries(panels);
  const notes=extra.notes||[]; delete extra.notes;
  return {template:s.template,structure:{...s,topologyRevisionV101:1},manufacturing:{...dims.manufacturing,T:dims.T,glue:s.glue},dimensionSet:dims,width:mm(width),height:mm(height),margin,bodyPanels,flapPanels,panels,panelMap:Object.fromEntries(panels.map(p=>[p.id,p])),...lines,perfLines:[],glueLines:[],foldRoot:root,flap:0,bodyY:0,bodyBottom:mm(height),
    documentTitle:'BoxStudio R20 · '+s.template+' · 原创参数刀版 / crease-centre model',validationState:'engineering-core-pending-real-sample',engineeringNotes:['R20 原创折线中心模型；尺寸补偿为工程估算。纸板压缩、模切间隙、叠层、装配和运输强度需按实际工厂材料打样。',...notes],corrugatedV101:{revision:1,...extra}};
}

export function fullOverlapV101(s,dims){
  const {L,W,H}=dims.manufacturing,m=18,glue=Math.max(24,s.glue),y=m+W;
  // Real removed channels (both sides of the centre line), including clearance
  // across the manufacturer joint. UI dimensions refer to panel score spacing.
  const slot=mm(Math.min(Math.max(1,dims.T+.6),Math.min(L,W)*.12));
  const gaps=slot/2,b=[],flaps=[];let x=m;
  const gluePanel=rect('glue','glue','left','glue',x,y,glue,H);b.push(gluePanel);x+=glue;
  for(const [id,w,parent] of [['left',W,'front'],['front',L,null],['right',W,'front'],['back',L,'right']]){
    b.push(rect(id,id==='left'||id==='right'?'side':id,parent,'panel',x,y,w,H));
    for(const end of ['top','bottom'])flaps.push(rect(end+'-'+id,id==='front'||id==='back'?'major-full-overlap':'minor-flap',id,'flap',x+gaps,end==='top'?y-W:y+H,w-slot,W));
    x+=w;
  }
  const g=finish(s,dims,b,flaps,x+m,y+H+W+m,m,'front',{slotMm:slot,flapDepthMm:mm(W),invalidReason:W>L+.0001?'0203 的制造宽 W 大于长 L，全宽端盖会伸出对面箱壁。请将长度设为长边或换用其他结构。':'',notes:['0203：上下八片均按制造宽 W 做深度，两个长面大盖完整重叠。每个折角及搭接缝两侧给真实刀槽，不再叠放零宽线。叠盖厚度与装订方式需实样。']});
  // Glue indicator is an interior process mark, not a second knife or score.
  g.glueLines=[line(xy(m+glue*.45,y+H*.15),xy(m+glue*.45,y+H*.85),'GLUE')];
  return g;
}

export function rollEndV101(s,dims,input={}){
  const {L,W,H}=dims.manufacturing,t=dims.T,m=12;
  const needed=t+.2, pitch=mm(Math.min(Math.max(.7,needed),L*.04,W*.06,H*.12)), bridge=mm(4*pitch), tongue=mm(Math.min(Math.max(2,1.5*t),H*.18));
  const slotWidth=mm(Math.min(Math.max(1.2,t+.5),bridge*.8)), tongueSpan=mm(Math.min(W*.19,32)), slotSpan=mm(tongueSpan+Math.min(.8,W*.02));
  const x=m+2*H+bridge+tongue,yt=m,yl=yt+H,yb=yl+W+pitch,baseY=yb+H,yf=baseY+W;
  const lidInset=2*pitch, lx=x+lidInset,lw=L-2*lidInset, flapX=x+3*pitch,flapW=L-6*pitch, wallX=x+pitch,wallW=L-2*pitch;
  const body=[rect('base','base',null,'panel',x,baseY,L,W),rect('back','back-wall','base','panel',wallX,yb,wallW,H),rect('lid','lid','back','panel',lx,yl,lw,W+pitch),rect('front','front-wall','base','panel',wallX,yf,wallW,H)];
  const flaps=[rect('lid-tuck','lid-tuck','lid','flap',flapX,yt,flapW,H)],sockets=[];
  const reliefMm=mm(Math.min(Math.max(0,Math.min(20,Number(input.relief)||0)),H*.10,W*.08));
  const advancedApron=['flapTaper','notch','shoulder','cornerRadius'].some(k=>Number(input[k])>0);
  // A shaped leading edge never removes the two editable apron ears. Their
  // hinge stays on the straight, lower part of the side; only the free outline
  // is tapered/notched. Keep the exact outline for the preview and die.
  const mid=mm(yt+H*.48);
  const taper=mm(Math.min(Math.max(0,Number(input.flapTaper)||0),flapW*.2,H*.44,30)),
    notch=mm(Math.min(Math.max(0,Number(input.notch)||0),H*.40,25)),shoulder=mm(Math.min(Math.max(0,Number(input.shoulder)||0),flapW*.16,30));
  if(advancedApron){
    const left=flapX+taper,right=flapX+flapW-taper,pts=[xy(flapX,yl),...(taper?[xy(flapX,mid)]:[]),xy(left,yt)];
    if(notch){const half=Math.min(Math.max(4,notch*1.5),(right-left)*.24),c=(left+right)/2;pts.push(xy(c-half,yt),xy(c-half,yt+notch),xy(c+half,yt+notch),xy(c+half,yt));}
    pts.push(xy(right,yt),...(taper?[xy(flapX+flapW,mid)]:[]),xy(flapX+flapW,yl));
    flaps[0]=make('lid-tuck','lid-tuck','lid','flap',pts);
  }
  const sideWing=(id,role,parent,rx,y,span,reach,dir,trim)=>{
    // Root is continuous; free tip is shorter so neighboring flaps physically separate.
    return make(id,role,parent,'flap',[xy(rx,y),xy(rx+dir*reach,y+trim),xy(rx+dir*reach,y+span-trim),xy(rx,y+span)]);
  };
  for(const [side,dir] of [['left',-1],['right',1]]){
    const rx=dir===-1?x:x+L,lr=dir===-1?lx:lx+lw, tr=dir===-1?flapX:flapX+flapW, wr=dir===-1?wallX:wallX+wallW, ret=rx+dir*(H+bridge);
    const strip=(id,role,parent,kind,start,width)=>rect(id,role,parent,kind,dir===-1?start-width:start,baseY,width,W);
    body.push(strip(side,'side-wall','base','panel',rx,H));
    flaps.push(strip(side+'-bridge','roll-bridge',side,'flap',rx+dir*H,bridge));
    const free=ret+dir*H,pts=[xy(ret,baseY),xy(free,baseY)];
    for(const f of [.27,.73]){const cy=baseY+W*f,lo=cy-tongueSpan/2,hi=cy+tongueSpan/2,bevel=Math.min(tongue*.45,tongueSpan*.12);
      pts.push(xy(free,lo),xy(free+dir*tongue,lo+bevel),xy(free+dir*tongue,hi-bevel),xy(free,hi));
      const cx=rx-dir*bridge;
      sockets.push({side,centerY:mm(cy),x:mm(cx-slotWidth/2),y:mm(cy-slotSpan/2),w:slotWidth,h:slotSpan});
    }
    pts.push(xy(free,baseY+W),xy(ret,baseY+W));flaps.push(make(side+'-inner','inner-wall',side+'-bridge','flap',pts));
    for(const [at,depth] of [['back',yb],['front',yf]]){
      const p=sideWing(at+'-'+side+'-tab','dust-tab',at,wr,depth,H,Math.min(H*.86,W*.36),dir,Math.min(H*.14,7));
      if(reliefMm>0){
        // Trim *material* from the root of the base-facing corner instead of
        // adding a loose diagonal knife through a neighbouring corner tab.
        const q=p.points,d=reliefMm;
        p.points=at==='back'?[q[0],q[1],q[2],xy(wr+2*dir*d,depth+H-d),xy(wr+dir*d,depth+H-d),q[3]]
                             :[q[0],xy(wr+dir*d,depth+d),xy(wr+2*dir*d,depth+d),q[1],q[2],q[3]];
      }
      flaps.push(p);
    }
    flaps.push(sideWing('lid-ear-'+side,'lid-ear','lid',lr,yl,W+pitch,Math.min(H*.78,W*.36),dir,Math.min(W*.12,H*.18)));
    const ey=advancedApron?mid:yt,eh=yl-ey;flaps.push(sideWing('tuck-ear-'+side,'tuck-ear','lid-tuck',tr,ey,eh,Math.min(H*.39,W*.19),dir,Math.min(eh*.22,12)));
  }
  body[0].rollSlotsV101=sockets;
  const g=finish(s,dims,body,flaps,x+L+2*H+bridge+tongue+m,yf+H+m,m,'base',{bridgeMm:bridge,layerPitchMm:pitch,reliefMm,invalidReason:pitch+.00001<needed?'0427 的长、宽或高相对纸厚过小，厚度安全间隙放不下卷边扣合。请减小纸厚或放大盒体。':'',tongueDepthMm:tongue,tongueSpanMm:tongueSpan,slotWidthMm:slotWidth,slotSpanMm:slotSpan,sockets,apronControls:{panelId:'lid-tuck',taper,notch,shoulder},apronStyle:advancedApron?'shaped-side-eared-tuck':'side-eared-tuck',notes:['0427：两侧外壁、双折线桥与内回折壁依次连接。四个内壁舌片与底板的真实穿孔一一配合；须实物验证锁紧和耐撕裂。盖侧翼在卷边通道中线折入。',...(advancedApron?['自定义盖前插舌可收边、开缺口或圆角。两侧小耳保留原面板 ID，并连接在下段直线压痕上。']:[])]});
  if(shoulder){const depth=Math.min(H*.18,Math.max(2,shoulder*.35));for(const xx of [flapX+shoulder,flapX+flapW-shoulder])g.cutLines.push(line(xy(xx,yl),xy(xx,yl-depth),'CUT'));}
  for(const r of sockets){const p=ring(r.x,r.y,r.w,r.h);for(let i=0;i<4;i++)g.cutLines.push(line(p[i],p[(i+1)%4],'CUT'));}
  return g;
}

// Tessellate a rectangular base minus four disjoint rectangular receiver slots.
// All preview/export surfaces share this mesh, including the bore edge in GLB.
// Intended only for our generated geometry; this is not a general hole boolean.
export function rollSlotMeshV101(p){
  const slots=p?.rollSlotsV101;if(!slots)return null;
  if(slots.length!==4||slots.some(r=>r.w<=0||r.h<=0||r.x<=p.x||r.y<=p.y||r.x+r.w>=p.x+p.w||r.y+r.h>=p.y+p.h))throw Error('卷边插孔超出底板。');
  const breaks=(k,l)=>[...new Set([mm(p[k]),mm(p[k]+p[l]),...slots.flatMap(r=>[mm(r[k]),mm(r[k]+r[l])])])].sort((x,y)=>x-y);
  const xs=breaks('x','w'),ys=breaks('y','h'),points=[],triangles=[],ids=new Map();let area=0;
  const id=(x,y)=>{const q=xy(x,y),k=key(q);if(!ids.has(k)){ids.set(k,points.length);points.push(q);}return ids.get(k);};
  for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){const x=xs[i-1],y=ys[j-1],w=xs[i]-x,h=ys[j]-y;
    if(slots.some(r=>x+w/2>r.x&&x+w/2<r.x+r.w&&y+h/2>r.y&&y+h/2<r.y+r.h))continue;
    const a=id(x,y),b=id(x+w,y),c=id(x+w,y+h),d=id(x,y+h);triangles.push([a,b,c],[a,c,d]);area+=w*h;
  }
  const holeArea=slots.reduce((n,r)=>n+r.w*r.h,0);
  if(Math.abs(area+holeArea-p.w*p.h)>Math.max(1e-5,p.w*p.h*1e-7))throw Error('卷边插孔网格面积不一致。');
  return {points,triangles,boundaries:[ring(p.x,p.y,p.w,p.h).map(q=>id(...q)),...slots.map(r=>ring(r.x,r.y,r.w,r.h).reverse().map(q=>id(...q)))],area,holeArea,chordToleranceMm:0};
}
