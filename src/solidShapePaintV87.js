// Ordinary rectangle fill: keep the historical outline, but do not silently
// omit an opaque solid paint in the Canvas or the native production PDF.
const names={black:'#000000',white:'#ffffff',red:'#ff0000',green:'#008000',blue:'#0000ff',yellow:'#ffff00',orange:'#ffa500',purple:'#800080',gray:'#808080',grey:'#808080',cyan:'#00ffff',aqua:'#00ffff',magenta:'#ff00ff',fuchsia:'#ff00ff',navy:'#000080',teal:'#008080',lime:'#00ff00',silver:'#c0c0c0',maroon:'#800000',olive:'#808000'};
export function solidShapePaintV87(value){
 let text=String(value||'none').trim().toLowerCase();if(text==='none'||text==='transparent')return null;text=names[text]||text;
 let m=text.match(/^#([0-9a-f]{3})(f)?$/);if(m)text='#'+[...m[1]].map(c=>c+c).join('');
 m=text.match(/^#([0-9a-f]{6})(?:ff)?$/);if(m){const hex='#'+m[1];return{hex,rgb:m[1].match(/../g).map(c=>parseInt(c,16)/255)};}
 return null; // alpha/complex paints are not promoted to an opaque fill.
}
export function solidShapeCornersV87(e,x,y){const a=(Number(e.r)||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),cx=x+e.w/2,cy=y+e.h/2;return[[0,0],[e.w,0],[e.w,e.h],[0,e.h]].map(([qx,qy])=>[cx+c*(qx-e.w/2)-s*(qy-e.h/2),cy+s*(qx-e.w/2)+c*(qy-e.h/2)]);}
