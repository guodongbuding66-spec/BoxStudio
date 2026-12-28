import {technicalFixtureV89} from './v89-technical-code-fixture.mjs';
import {generateGeometry,defaultsForTemplate} from '../src/geometry.js';
import {defaultWindowV89} from '../src/physicalWindowV89.js';
import {generatedCodeLayoutV72} from '../src/codeGeneratorV72.js';
export const orangeV91='Brand Orange',blueV91='Brand Blue';
const altOrange=[0,.62,.95,.05],altBlue=[.95,.65,0,.12];
export const namedSpotV91=(objectId,inkName,tint,overprint)=>({objectId,inkName,tint,alternateCmyk:[...(inkName===orangeV91?altOrange:altBlue)],overprint});
const poly=(id,panelId,x,y,w,h,fill,zIndex,extra={})=>({id,type:'production-polygon',group:'artwork',panelId,x,y,w,h,points:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fillColor:fill,zIndex,...extra});
export function namedSpotFixtureV91(start){
 const {state,samples:codes,regions}=technicalFixtureV89(start),geo=generateGeometry(state.structure),face=geo.panelMap['face-1'],base=geo.panelMap.base;
 state.elements.push(
  poly('spot-under-code','base',0,0,240,160,'#3755bb',.5,{v61PanelFill:true}),
  poly('under-cyan','face-1',0,0,30,100,'#00ffff',6),
  poly('spot-over-cyan','face-1',4,8,22,20,'#e57719',7),
  poly('spot-knockout','face-1',4,35,22,20,'#e57719',8),
  poly('blue-under-spot','face-1',4,60,22,17,'#3755bb',9),
  poly('orange-over-spot','face-1',7,64,16,9,'#e57719',10),
  poly('spot-under-ordinary','face-1',4,81,22,16,'#e57719',11),
  poly('later-ordinary','face-1',10,85,10,8,'#15283d',12),
  poly('spot-only','face-1',4,112,22,20,'#3755bb',13)
 );
 const assignments=[
  namedSpotV91('spot-under-code',blueV91,.3,true),
  namedSpotV91('spot-over-cyan',orangeV91,1,true),
  namedSpotV91('spot-knockout',orangeV91,.65,false),
  namedSpotV91('blue-under-spot',blueV91,.5,false),
  namedSpotV91('orange-over-spot',orangeV91,.3,true),
  namedSpotV91('spot-under-ordinary',orangeV91,.75,true),
  namedSpotV91('spot-only',blueV91,.4,false)
 ];
 const points=[],p=(id,x,y,cmyk,orange=0,blue=0,rgb=null)=>points.push({id,x:face.x+x,y:face.y+y,cmyk,orange,blue,rgb});
 p('cyan-control',15,4,'icc',0,0,[0,255,255]);p('orange-over-cyan',15,18,'icc',1,0,[0,255,255]);p('orange-knockout',15,45,'zero',.65,0);p('blue-knockout',5,62,'zero',0,.5);p('orange-over-blue',15,68,'zero',.3,.5);p('spot-under-later-process',6,88,'icc',.75,0,[0,255,255]);p('ordinary-knocks-out-all-spots',15,89,'icc',0,0,[21,40,61]);p('blue-spot-only',15,122,'zero',0,.4);p('unpainted',15,145,'zero',0,0);
 for(const s of codes){const {id,x,y,kind,rgb}=s;points.push({id,x,y,cmyk:kind==='black'?'k100':kind==='quiet'?'zero':kind==='divider'?'k17':'icc',orange:0,blue:id==='underlay red'?.3:0,rgb});}
 return{state,assignments,points,regions};
}
export function namedSpotWindowFixtureV91(start){
 const state=structuredClone(start);state.structure=defaultsForTemplate('sleeve-carton');state.structure.windowV89=defaultWindowV89(generateGeometry(state.structure));delete state.dielineV38;
 state.hiddenGroups={...state.hiddenGroups,marks:false};const geo=generateGeometry(state.structure),p=geo.panelMap[state.structure.windowV89.panelId],win=geo.physicalWindowV89,b=win.bounds;
 const qr={id:'window-qr',type:'generated-code',group:'marks',panelId:'back',x:20,y:20,w:40,h:40,r:0,codeType:'qrcode',codeValue:'WINDOW-SPOT',codeShowText:false,zIndex:2},back=geo.panelMap.back,layout=generatedCodeLayoutV72(qr),first=layout.rects[0];
 state.elements=[poly('window-cyan',p.id,0,0,p.w,p.h,'#00ffff',0),poly('window-spot',p.id,0,0,p.w,p.h,'#e57719',1),qr];
 return{state,assignments:[namedSpotV91('window-spot',orangeV91,.8,true)],points:[
  {id:'real-window-hole',x:b.x+b.w/2,y:b.y+b.h/2,cmyk:'zero',orange:0,blue:0},
  {id:'real-window-side',x:b.x-4,y:b.y+b.h/2,cmyk:'icc',rgb:[0,255,255],orange:.8,blue:0},
  {id:'window QR K',x:back.x+qr.x+first.x+first.w/2,y:back.y+qr.y+first.y+first.h/2,cmyk:'k100',orange:0,blue:0},
  {id:'window QR quiet',x:back.x+qr.x+layout.module*2,y:back.y+qr.y+layout.module*2,cmyk:'zero',orange:0,blue:0}
 ],regions:[{id:'window-qr',x:back.x+qr.x,y:back.y+qr.y,w:qr.w,h:qr.h,expected:[['WINDOW-SPOT','QRCode']]}]};
}
