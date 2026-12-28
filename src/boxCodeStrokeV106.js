// Conservative bounds in face-local mm. Ordinary carton outlines and lines are
// 2 mm on the editor/registered SVG. Never substitute the thinner combined-PDF
// fallback. Path objects already include their stroke in their stored frame.
export function printedBoxObstacleV106(o){
 let {x,y,w,h}=o;const deg=o.r??0;if(![x,y,w,h,deg].every(Number.isFinite)||w<0||h<0)throw Error('非有限图文边界，不能验证二维码静区。');
 const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a),cx=x+w/2,cy=y+h/2;
 if(o.type==='line'&&!o.svgSourceId&&!o.crossPanelSourceId&&!o.assetIdV74&&!o.patternIdV76){
  const dx=c*w-s*h,dy=s*w+c*h,L=Math.hypot(dx,dy);if(L>0){const ex=Math.abs(dx)/2+Math.abs(dy)/L,ey=Math.abs(dy)/2+Math.abs(dx)/L;return{x:cx-ex,y:cy-ey,w:2*ex,h:2*ey};}
 }
 const pad=o.type==='shape'&&!o.assetIdV74&&!o.patternIdV76?1:0,W=Math.abs(c)*(w+2*pad)+Math.abs(s)*(h+2*pad),H=Math.abs(s)*(w+2*pad)+Math.abs(c)*(h+2*pad);
 return{x:cx-W/2,y:cy-H/2,w:W,h:H};
}
