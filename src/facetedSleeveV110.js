// Original open sleeve. The section is defined at ideal score planes, not at the inside/outside skins.
const fixed=n=>Math.round(n*1000)/1000;
const inRange=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
export const sleeveActiveV110=s=>s?.template==='four-panel-sleeve'&&s.sleeveCornerV110!=null;
export function cornerLimitsV110({L,H},T){return {min:Math.ceil(Math.max(3,4*T)*1000)/1000,max:Math.floor((Math.min(L,H)-Math.max(6,6*T))*500)/1000};}
export function checkSleeveInputV110(s){
 const {length:L,width:W,height:H,thickness:T,sleeveCornerV110:C,glue:G}=s;
 const {min,max}=cornerLimitsV110({L,H},T);
 if(s.sizeType!=='manufacturing'||s.compensation!==false||!inRange(L,25,1600)||!inRange(W,20,1600)||!inRange(H,15,800)||!inRange(T,.1,2)||!inRange(C,min,max)||!inRange(G,3,Math.min(50,(L-2*C)*.85)))throw Error('倒角封套需理想折线基准：L 25–1600、轴向 W 20–1600、H 15–800、纸厚 0.1–2 mm；角退 C '+min+'–'+max+' mm，胶翼 3–'+fixed(Math.min(50,(L-2*C)*.85))+' mm。请调整参数。');
 if(s.windowV89!=null)throw Error('倒角封套的开窗未核验。请先在原版移除开窗，或另存副本。');
}
export function chooseSleeveV110(original,mode,dimensions){
 if(original.template!=='four-panel-sleeve'||!['legacy','faceted'].includes(mode))throw Error('未知纸套截面。');
 const s=structuredClone(original),active=sleeveActiveV110(s);if(active===(mode==='faceted'))return s;
 if(!active){
  const {L,W,H}=dimensions.manufacturing,T=dimensions.T,r=cornerLimitsV110({L,H},T);
  s.sleevePriorModeV110=s.sizeType;s.sleevePriorCompV110=s.compensation!==false;
  // Only the old, established engine supplies its old reference envelope. No 45° allowance is invented.
  Object.assign(s,{sizeType:'manufacturing',compensation:false,length:fixed(L),width:fixed(W),height:fixed(H),sleeveCornerV110:fixed(Math.max(r.min,Math.min(r.max,Math.min(L,H)*.18)))});
  checkSleeveInputV110(s);return s;
 }
 const oldMode=s.sleevePriorModeV110,oldComp=s.sleevePriorCompV110;
 delete s.sleeveCornerV110;delete s.sleevePriorModeV110;delete s.sleevePriorCompV110;
 // Restore legacy input mode only if the old engine can express these dimensions without clamping.
 if(['manufacturing','internal','external'].includes(oldMode)&&typeof oldComp==='boolean'){
  const t=oldComp?dimensions.T:0,offset=oldMode==='internal'?-t:oldMode==='external'?t:0,raw=[s.length,s.width,s.height].map(n=>fixed(n+offset));
  if([s.length,s.width,s.height].every((n,i)=>n-t>=[25,20,15][i])){
   [s.length,s.width,s.height]=raw;s.sizeType=oldMode;s.compensation=oldComp;
  }
 }return s;
}
export function facetedSleeveV110(s){
 checkSleeveInputV110(s);
 const {length:L,width:W,height:H,thickness:T,sleeveCornerV110:C,glue:G}=s;
 const a=L-2*C,b=H-2*C,d=Math.SQRT2*C,margin=18,y=margin,bottom=y+W;
 const widths=[a,d,b,d,a,d,b,d],ids=['base','bevel-br','right','bevel-tr','top','bevel-tl','left','bevel-bl'],labels=['底面','右下斜面','右侧面','右上斜面','顶面','左上斜面','左侧面','左下斜面'];
 const panels=[],cutLines=[],creaseLines=[];let x=margin;
 const line=(x1,y1,x2,y2,type)=>({x1,y1,x2,y2,type});
 const cut=(...p)=>cutLines.push(line(...p,'CUT')),crease=(X)=>creaseLines.push(line(X,y,X,bottom,'CREASE'));
 cut(x,y,x,bottom);
 widths.forEach((w,i)=>{const id=ids[i],right=x+w;panels.push({id,label:labels[i],x,y,w,h:W,points:[[x,y],[right,y],[right,bottom],[x,bottom]],parent:i?ids[i-1]:null,kind:'panel',role:id,...(i?{foldAngleV78:45}:{})});cut(x,y,right,y);cut(x,bottom,right,bottom);crease(right);x=right;});
 const shoulder=Math.min(G*.45,W*.16);
 const tab=[[x,y],[x+G,y+shoulder],[x+G,bottom-shoulder],[x,bottom]];
 panels.push({id:'glue',label:'斜肩粘口',x,y,w:G,h:W,parent:ids.at(-1),kind:'glue',role:'glue',foldAngleV78:45,points:tab});
 for(let i=1;i<tab.length;i++)cut(...tab[i-1],...tab[i]);
 const measured={schema:'boxstudio.faceted-sleeve-v110',basis:'ideal-score-envelope',L,W,H,C,glueMm:G,shoulderMm:shoulder,diagonalMm:d,perimeterMm:x-margin,openEnds:2,physicalSampleRequired:true};
 return {template:s.template,structure:s,manufacturing:{L,W,H,T,glue:G},dimensionSet:{mode:'manufacturing',manufacturing:{L,W,H},inside:null,external:null,T},width:x+G+margin,height:bottom+margin,margin,flap:0,bodyY:y,bodyBottom:bottom,panels,bodyPanels:panels.slice(0,8),flapPanels:panels.slice(8),panelMap:Object.fromEntries(panels.map(p=>[p.id,p])),cutLines,creaseLines,perfLines:[],glueLines:[],foldRoot:'base',components:[{root:'base'}],documentTitle:'八面倒角开口纸套',validationState:'engineering-core-pending-real-sample',facetedSleeveV110:measured,engineeringNotes:['两端贯通；8 条 45° 压痕与斜肩粘口按理想中性面计算。L/H 为截面，W 为轴向；不估算实物内外尺寸。','中性面粘口与底面理论重叠，不模拟胶层、纸厚压线补偿或装配间隙；适配性必须实际打样。']};
}
