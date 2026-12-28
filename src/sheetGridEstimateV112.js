// R32, conservative same-orientation *rectangular page* estimate. No project or CAD change.
const number=(x,min,max,label,int=false)=>{
 if(!['string','number'].includes(typeof x)||String(x).trim()===''||!Number.isFinite(Number(x))||Number(x)<min||Number(x)>max||(int&&!Number.isSafeInteger(Number(x))))throw Error(label+'须为 '+min+'–'+max+(int?' 的整数。':'。'));
 return Number(x);
};
export function gridEstimateInputsV112(v){
 return {gap:number(v.gap,0,100,'同件间距'),quantity:number(v.quantity,1,1000000,'计划数量',true)};
}
const EPS=1e-8;
const used=(count,extent,gap)=>count?count*extent+(count-1)*gap:0;
function axis(available,extent,gap){
 // Check the exact full occupied span, with only the existing R30 numeric tolerance.
 let n=Math.max(0,Math.floor((available+gap+EPS)/(extent+gap)));
 while(n&&used(n,extent,gap)>available+EPS)n--;
 return n;
}
export function sheetGridV112(w,h,stock,raw){
 const {gap,quantity}=gridEstimateInputsV112(raw);
 const {sheetW,sheetH,margin,rotate}=stock;
 if(![w,h,sheetW,sheetH,margin].every(Number.isFinite)||Math.min(w,h,sheetW,sheetH)<=0||margin<0||2*margin>=Math.min(sheetW,sheetH)||typeof rotate!=='boolean'||w<1||h<1||sheetW>5000||sheetH>5000)throw Error('无效整幅页面或纸张。');
 const usableW=sheetW-2*margin,usableH=sheetH-2*margin;
 const plan=angle=>{const pageW=angle?h:w,pageH=angle?w:h,cols=axis(usableW,pageW,gap),rows=axis(usableH,pageH,gap);return{angle,pageW,pageH,cols,rows,count:cols*rows,occupiedW:used(cols,pageW,gap),occupiedH:used(rows,pageH,gap)}};
 const direct=plan(0),turned=rotate?plan(90):null;
 const chosen=turned&&turned.count>direct.count?turned:direct;
 const count=chosen.count,sheets=count?Math.ceil(quantity/count):null;
 return {...chosen,usableW,usableH,sheetW,sheetH,margin,gap,quantity,sheets,extra:sheets===null?null:sheets*count-quantity,occupancy:count*w*h/(sheetW*sheetH),alternatives:{direct:direct.count,turned:turned?.count??null}};
}
export function sheetGridRectanglesV112(p){
 if(!p.count||p.count>400)return [];
 const x0=-p.sheetW/2+p.margin+(p.usableW-p.occupiedW)/2,y0=-p.sheetH/2+p.margin+(p.usableH-p.occupiedH)/2;
 return Array.from({length:p.count},(_,i)=>({x:x0+(i%p.cols)*(p.pageW+p.gap),y:y0+Math.floor(i/p.cols)*(p.pageH+p.gap),w:p.pageW,h:p.pageH}));
}
export function sheetGridDiagramV112(p){
 const pad=Math.max(p.sheetW,p.sheetH)*.035,view=[-p.sheetW/2-pad,-p.sheetH/2-pad,p.sheetW+2*pad,p.sheetH+2*pad].join(' ');
 const rect=(x,y,w,h,cls)=>'<rect class="'+cls+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/>';
 const x0=-p.sheetW/2+p.margin+(p.usableW-p.occupiedW)/2,y0=-p.sheetH/2+p.margin+(p.usableH-p.occupiedH)/2;
 const cells=sheetGridRectanglesV112(p),detail=p.count>400?'（格数较多，仅示占幅）':'';
 const placed=cells.length?cells.map(q=>rect(q.x,q.y,q.w,q.h,'v112-grid-cell')).join(''):p.count?rect(x0,y0,p.occupiedW,p.occupiedH,'v112-grid-cell v112-grid-many'):'';
 return '<svg class="v112-grid-preview" role="img" aria-label="整幅页面矩形网格估算 '+p.count+' 页'+detail+'" viewBox="'+view+'">'+rect(-p.sheetW/2,-p.sheetH/2,p.sheetW,p.sheetH,'v111-stock')+rect(-p.sheetW/2+p.margin,-p.sheetH/2+p.margin,p.usableW,p.usableH,'v111-live')+placed+'</svg>';
}
