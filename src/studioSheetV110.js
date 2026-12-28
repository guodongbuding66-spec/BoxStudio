import {outputDimensionsV75} from './studioConfigV75.js';

const halves=Math.PI*2;
const turns=[0,90,180,-90];
const ratioSet=new Set(['1:1','4:3','3:4','16:9','9:16']);

// Caller supplies a frozen-in-time canonical studio snapshot. Do not round the
// first camera: its PNG must match a normal 1K export, including antialiasing.
export function sheetPlanV110(settings) {
 if(!settings||!Number.isFinite(settings.yaw)||Math.abs(settings.yaw)>halves||
    !Number.isFinite(settings.pitch)||Math.abs(settings.pitch)>1.5||!ratioSet.has(settings.outputRatio))
   throw Error('无法确认当前机位或画幅。请重新打开摄影棚。');
 const [w,h]=outputDimensionsV75(1024,settings.outputRatio),margin=28,gap=20,top=112,cap=44;
 const frames=turns.map((degrees,i)=>{
    let yaw=settings.yaw+degrees*Math.PI/180;
    if(yaw>halves)yaw-=halves;if(yaw< -halves)yaw+=halves;
    return {number:String(i+1).padStart(2,'0'),degrees,label:i===0?'当前机位':(degrees>0?'+':'−')+Math.abs(degrees)+'°',yaw,
      x:margin+i%2*(w+gap),y:top+Math.floor(i/2)*(h+cap+gap)};
 });
 return {w,h,width:w*2+2*margin+gap,height:top+2*(h+cap)+gap+margin,frames};
}
