// An original, open display tray variant. All distances below are ideal score-plane mm.
// Does not change an existing display-tray unless a front height is explicitly supplied.
const finite=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
const roundDown=n=>Math.floor(n*1000+1e-8)/1000,roundUp=n=>Math.ceil(n*1000-1e-8)/1000;
export function displayFrontRangeV108(dim){return {min:roundUp(Math.max(5,dim.T*6)),max:roundDown(dim.manufacturing.H*.85)}}
export function slopedDisplayV108(s,dims){
 const {L,W,H}=dims.manufacturing,{T}=dims,F=s.displayFrontV108,limits=displayFrontRangeV108(dims);
 if(!finite(L,30,3000)||!finite(W,25,3000)||!finite(H,15,1200)||!finite(T,.1,3)||!finite(F,limits.min,limits.max)||!finite(s.glue,3,3000))throw Error('斜边陈列托超出验证范围：底折线 L 30–3000 / W 25–3000 / 后高 15–1200 mm，前沿 '+limits.min+'–'+limits.max+' mm，纸厚 0.1–3 mm，胶翼输入至少 3 mm。');
 const pad=18,depth=Math.min(s.glue,W*.15,L*.2,36),x=pad+Math.max(H,depth),y=pad+H,panels=[],cutLines=[],creaseLines=[];
 const p=(x,y)=>[x,y],seg=(a,b,type)=>({x1:a[0],y1:a[1],x2:b[0],y2:b[1],type});
 const cut=(a,b)=>cutLines.push(seg(a,b,'CUT')),fold=(a,b)=>creaseLines.push(seg(a,b,'CREASE'));
 const face=(id,label,points,parent=null,kind='panel')=>{
  const xx=points.map(q=>q[0]),yy=points.map(q=>q[1]),x=Math.min(...xx),y=Math.min(...yy);
  panels.push({id,label,points,x,y,w:Math.max(...xx)-x,h:Math.max(...yy)-y,parent,kind,role:kind==='glue'?'glue':id});
 };
 const tl=p(x,y),tr=p(x+L,y),br=p(x+L,y+W),bl=p(x,y+W);
 face('base','底板',[tl,tr,br,bl]);
 // Explicit ideal bend edges. No coincident knife strokes through them.
 fold(tl,tr);fold(bl,br);fold(tl,bl);fold(tr,br);
 for(const [id,u,sign,height] of [['back',y,-1,H],['front',y+W,1,F]]){
  const Y=d=>u+sign*d,P=p(x,u),Q=p(x+L,u),R=p(x+L,Y(height)),S=p(x,Y(height));
  face(id,id==='back'?'高背板':'低前沿',[P,Q,R,S],'base');cut(R,S);
  for(const side of ['left','right']){
   const dir=side==='left'?-1:1,v=side==='left'?x:x+L;
   const a=p(v,u),b=p(v,Y(height*.16)),c=p(v,Y(height*.82)),d=p(v,Y(height));
   const e=p(v+dir*depth,Y(height*.70)),f=p(v+dir*depth,Y(height*.28));
   // Short, tapered glue lugs fit *inside* the mated side silhouette, including at the rear.
   const tab=id+'-'+side+'-tab';face(tab,'粘角翼 · '+(id==='back'?'后':'前')+(side==='left'?'左':'右'),[b,c,e,f],id,'glue');
   cut(a,b);fold(b,c);cut(c,d);cut(c,e);cut(e,f);cut(f,b);
  }
 }
 for(const [id,v,sign] of [['left',x,-1],['right',x+L,1]]){
  const a=p(v,y),b=p(v,y+W),c=p(v+sign*F,y+W),d=p(v+sign*H,y);
  face(id,id==='left'?'左斜边板':'右斜边板',[a,b,c,d],'base');cut(b,c);cut(c,d);cut(d,a);
 }
 const width=Math.max(...panels.map(v=>v.x+v.w))+pad,height=Math.max(...panels.map(v=>v.y+v.h))+pad;
 return {template:s.template,structure:s,manufacturing:{L,W,H,T,glue:s.glue},dimensionSet:dims,width,height,margin:pad,flap:0,bodyY:y,bodyBottom:y+W,panels,bodyPanels:panels.filter(v=>v.kind==='panel'),flapPanels:panels.filter(v=>v.kind==='glue'),panelMap:Object.fromEntries(panels.map(v=>[v.id,v])),cutLines,creaseLines,perfLines:[],glueLines:[],foldRoot:'base',components:[{root:'base'}],documentTitle:'低前沿斜边陈列托（高背展示托盘变体）',validationState:'engineering-core-pending-real-sample',slopedDisplayV108:{schema:'boxstudio.sloped-display-v108',baseLength:L,baseWidth:W,front:F,back:H,rise:H-F,sideEdge:Math.hypot(W,H-F),slopeDeg:Math.atan2(H-F,W)*180/Math.PI,glueDepth:depth},engineeringNotes:['连续斜边、高背与低前沿使用真实独立刀线/压痕。前后高度从底折线量度。','四个内折粘角翼按理想中性面相贴；胶水、纸厚、实际接缝、展开后承力仍需工厂打样。']};
}
