// Fit is view-only: a physical artboard is never rescaled in the document.
// Read actual client area and computed padding, conservatively floor integer
// zooms instead of rounding a paper rectangle beyond the usable viewport.
export function fitZoomV94({baseWidth,baseHeight,clientWidth,clientHeight,paddingX=0,paddingY=0,min=10,max=800,integer=true}){
 const number=n=>Number(n);
 const w=number(baseWidth),h=number(baseHeight),cw=number(clientWidth),ch=number(clientHeight),px=number(paddingX),py=number(paddingY);
 if(![w,h,cw,ch,px,py,min,max].every(Number.isFinite)||w<=0||h<=0||cw<=0||ch<=0||px<0||py<0||min<=0||max<min)return null;
 const availableW=cw-px-2,availableH=ch-py-2;
 if(availableW<=0||availableH<=0)return null;
 const raw=Math.min(availableW/w,availableH/h)*100;
 const fitted=integer?Math.floor(raw):raw;
 return Math.max(min,Math.min(max,fitted));
}
export function fitBoundsV94(scroller,padded=scroller){
 const s=getComputedStyle(padded),n=k=>parseFloat(s[k])||0;
 return {clientWidth:scroller.clientWidth,clientHeight:scroller.clientHeight,paddingX:n('paddingLeft')+n('paddingRight'),paddingY:n('paddingTop')+n('paddingBottom')};
}
