import {curveDimensionDiagnosticsV45} from './curveConstraintsV45.js';
import {nodeByIdV38,edgeByIdV38} from './dielineCadV38.js';
const round3=n=>Math.round(n*1000)/1000;
export function edgeMeasurementV83(doc,id){
 const e=edgeByIdV38(doc,id);if(!e)throw Error('未选择刀线。');const a=nodeByIdV38(doc,e.a),b=nodeByIdV38(doc,e.b);if(!a||!b)throw Error('刀线端点缺失。');
 const d=curveDimensionDiagnosticsV45(doc,id),dx=b.x-a.x,dy=b.y-a.y;
 return{curve:e.curve||'line',kind:e.lineType,dx:round3(dx),dy:round3(dy),chord:round3(d.chordLength),length:round3(d.pathLength),angle:round3(Math.atan2(-dy,dx)*180/Math.PI),approx:(e.curve||'line')!=='line'};
}
export function cadPositionV83(doc,point,{step=0,skip=false,handle=false}={}){
 const x=Number(point?.x),y=Number(point?.y);if(!Number.isFinite(x)||!Number.isFinite(y))throw Error('节点坐标无效。');
 const f=v=>!skip&&step>0?Math.round(v/step)*step:v;
 const maxX=Number(doc.width),maxY=Number(doc.height);
 return{x:round3(handle?f(x):Math.min(maxX,Math.max(0,f(x)))),y:round3(handle?f(y):Math.min(maxY,Math.max(0,f(y))))};
}
export function exactCadCoordinateV83(raw,{axis,doc,handle=false}={}){
 const n=raw===''?NaN:Number(raw),bound=axis==='x'?doc.width:doc.height;
 const max=handle?Math.max(20000,bound*4):bound,min=handle?-max:0;
 if(!Number.isFinite(n)||n<min||n>max)throw Error('请输入有效的毫米坐标（'+min+'–'+max+' mm）。');return n;
}
