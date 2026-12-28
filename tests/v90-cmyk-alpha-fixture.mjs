import {technicalFixtureV89} from './v89-technical-code-fixture.mjs';
import {generateGeometry} from '../src/geometry.js';
import {zipCrcV74} from '../src/zipStoredV74.js';
const bytes=s=>new TextEncoder().encode(s);
const join=parts=>{const out=new Uint8Array(parts.reduce((n,a)=>n+a.length,0));let p=0;for(const a of parts){out.set(a,p);p+=a.length;}return out;};
const chunk=(type,data)=>{let head=new Uint8Array(8),tail=new Uint8Array(4);new DataView(head.buffer).setUint32(0,data.length);head.set(bytes(type),4);new DataView(tail.buffer).setUint32(0,zipCrcV74(join([bytes(type),data])));return join([head,data,tail]);};
export const colorsV90={back:[221,32,48],blue:[32,77,219],green:[35,158,85],orange:[235,165,30],ink:[17,34,51]};
export async function alphaPngV90(){
 const w=240,h=240,head=new Uint8Array(13),v=new DataView(head.buffer);v.setUint32(0,w);v.setUint32(4,h);head[8]=8;head[9]=6;const raw=new Uint8Array((w*4+1)*h),alpha=[0,128,255,64];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)raw.set([...colorsV90.orange,alpha[(y>=h/2?2:0)+(x>=w/2?1:0)]],y*(w*4+1)+1+x*4);
 const payload=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()),png=join([new Uint8Array([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',payload),chunk('IEND',new Uint8Array(0))]);
 return 'data:image/png;base64,'+btoa(String.fromCharCode(...png));
}
export async function transparencyFixtureV90(start){
 const {state,samples:codeSamples,regions}=technicalFixtureV89(start),geo=generateGeometry(state.structure),p=geo.panelMap['face-1'],src=await alphaPngV90(),color=([r,g,b])=>'#'+[r,g,b].map(n=>n.toString(16).padStart(2,'0')).join('');
 const polygon=(id,points,fill,zIndex)=>({id,type:'production-polygon',group:'artwork',panelId:'face-1',points,fillColor:color(fill),zIndex,x:0,y:0,w:30,h:135});
 const primitive=(id,x,y,w,h,fill,opacity,gradients={})=>({id,type:'svg-symbol',group:'artwork',panelId:'face-1',x,y,w,h,r:0,svgMark:{width:10,height:10,lines:[],appearance:{primitives:[{kind:'polygon',points:[[0,0],[10,0],[10,10],[0,10]],fill,opacity}],gradients,clips:{},masks:{}}}});
 const image=(id,x,y,w,h,opacity)=>({id,type:'image',group:'artwork',panelId:'face-1',x,y,w,h,r:0,src,mime:'image/png',pixelWidth:240,pixelHeight:240,fit:'contain',opacity});
 const grad=(id,y,stops)=>primitive(id,3,y,24,19,{type:'gradient',id:'g'},1,{g:{type:'linear',units:'objectBoundingBox',x1:'0%',y1:'0%',x2:'100%',y2:'0%',stops}});
 state.elements.push(
  polygon('alpha-bg',[[0,0],[30,0],[30,135],[0,135]],colorsV90.back,6),
  {...primitive('alpha-vector',4,5,22,20,{type:'solid',color:color(colorsV90.blue)},.5),zIndex:7},
  {...image('alpha-image',3,35,24,24,.75),zIndex:8},
  {...grad('alpha-grad',70,[{offset:0,color:color(colorsV90.green),opacity:.2},{offset:1,color:color(colorsV90.green),opacity:.8}]),zIndex:9},
  {...grad('alpha-color-grad',95,[{offset:0,color:color(colorsV90.blue),opacity:.2},{offset:1,color:color(colorsV90.green),opacity:.8}]),zIndex:10},
  {id:'alpha-shape',type:'shape',group:'artwork',panelId:'face-1',x:5,y:118,w:20,h:12,r:0,fill:color(colorsV90.ink)+'80',zIndex:11},
  {...image('alpha-to-empty',6,138,18,18,1),zIndex:12}
 );
 const points=[];
 const pt=(id,x,y,kind,props={})=>points.push({id,x:p.x+x,y:p.y+y,kind,...props});
 pt('opaque-underlay',15,28,'opaque',{rgb:colorsV90.back});pt('vector-half',15,15,'blend',{rgb:colorsV90.blue,back:colorsV90.back,alpha:.5});pt('image-zero',9,41,'blend',{rgb:colorsV90.orange,back:colorsV90.back,alpha:0});pt('image-half*75%',21,41,'blend',{rgb:colorsV90.orange,back:colorsV90.back,alpha:128/255*.75});pt('image-full*75%',9,53,'blend',{rgb:colorsV90.orange,back:colorsV90.back,alpha:.75});pt('image-quarter*75%',21,53,'blend',{rgb:colorsV90.orange,back:colorsV90.back,alpha:64/255*.75});
 for(const t of [.25,.5,.75]){pt('alpha-grad '+t,3+t*24,79,'blend',{rgb:colorsV90.green,back:colorsV90.back,alpha:.2+.6*t});pt('color-grad '+t,3+t*24,104,'blend',{rgb:colorsV90.blue.map((x,i)=>x+(colorsV90.green[i]-x)*t),back:colorsV90.back,alpha:.2+.6*t});}
 pt('shape-fill',15,124,'blend',{rgb:colorsV90.ink,back:colorsV90.back,alpha:128/255});pt('shape-stroke',5,124,'opaque',{rgb:[17,17,17]});
 pt('image-zero-over-air',10.5,142.5,'blend',{rgb:colorsV90.orange,back:null,alpha:0});pt('image-half-over-air',19.5,142.5,'blend',{rgb:colorsV90.orange,back:null,alpha:128/255});pt('image-opaque-over-air',10.5,151.5,'opaque',{rgb:colorsV90.orange});
 return{state,points,codeSamples,regions};
}
