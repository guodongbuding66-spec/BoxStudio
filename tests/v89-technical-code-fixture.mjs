import {openNetProject} from '../src/dielineBenchV82.js';
import {generateGeometry} from '../src/geometry.js';
import {barcodeGroupLayoutV70} from '../src/barcodeGroupV70.js';
import {barcodeLayout} from '../src/barcode.js';
import {qrSvgRects} from '../src/qrcode.js';
import {generatedCodeLayoutV72} from '../src/codeGeneratorV72.js';
export const technicalFixtureV89=(start)=>{
 const state=openNetProject(start,{width:240,height:160,faces:[{parent:'base',side:'right',depth:30},{parent:'base',side:'bottom',depth:18}]});
 state.elements=[
  {id:'panel-color',type:'production-polygon',group:'artwork',panelId:'base',x:0,y:0,w:240,h:160,points:[[0,0],[240,0],[240,160],[0,160]],fillColor:'#dd2030',v61PanelFill:true,zIndex:0},
  {id:'legacy-combo',type:'barcode-qr-group',group:'marks',panelId:'base',x:14,y:14,w:200,h:64,r:0,barcodeValue:'ABC123',qrValue:'BOX123',barcodeType:'CODE39',lockAspect:true,zIndex:1},
  {id:'generated-128',type:'generated-code',group:'marks',panelId:'base',x:14,y:90,w:94,h:34,r:0,codeType:'code128',codeValue:'KONLY-128',codeShowText:true,zIndex:2},
  {id:'generated-qr',type:'generated-code',group:'marks',panelId:'base',x:122,y:90,w:40,h:40,r:0,codeType:'qrcode',codeValue:'KONLY-QR',codeShowText:false,zIndex:3},
  {id:'ordinary-black',type:'production-polygon',group:'artwork',panelId:'base',x:183,y:96,w:39,h:20,points:[[183,96],[222,96],[222,116],[183,116]],fillColor:'#000000',zIndex:4},
  {id:'ordinary-blue',type:'production-polygon',group:'artwork',panelId:'base',x:183,y:126,w:39,h:20,points:[[183,126],[222,126],[222,146],[183,146]],fillColor:'#204ddb',zIndex:5}
 ];
 state.hiddenGroups={...state.hiddenGroups,marks:false};const geo=generateGeometry(state.structure),p=geo.panelMap.base,el=state.elements[1],L=barcodeGroupLayoutV70(el),bar=barcodeLayout(el.barcodeType,el.barcodeValue,L.bw,L.bh),qr=qrSvgRects(el.qrValue,L.qrSide,L.qrSide),qrX=el.w-L.pad-L.qrSide,code=state.elements[2],qrEl=state.elements[3],cl=generatedCodeLayoutV72(code),ql=generatedCodeLayoutV72(qrEl),firstBar=bar.bars[0],firstQr=ql.rects[0],firstGen=cl.rects[0],row=qr.rects.match(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/).slice(1).map(Number);
 const point=(id,x,y,kind,rgb)=>({id,x:p.x+x,y:p.y+y,kind,...(rgb?{rgb}:{})});
 const samples=[
   point('legacy mark',el.x+L.pad+firstBar.x+firstBar.w/2,el.y+L.pad+firstBar.h/2,'black'),
   point('legacy quiet',el.x+L.pad+bar.unit*3,el.y+L.pad+L.bh/2,'quiet'),
   point('legacy QR mark',el.x+qrX+row[0]+row[2]/2,el.y+L.pad+row[1]+row[3]/2,'black'),
   point('legacy QR quiet',el.x+qrX+qr.cell*2,el.y+L.pad+qr.cell*2,'quiet'),
   point('legacy divider',el.x+qrX-L.gap/2,el.y+L.pad+L.bh/2,'divider'),
   point('generated code128 mark',code.x+firstGen.x+firstGen.w/2,code.y+firstGen.y+firstGen.h/2,'black'),
   point('generated code128 quiet',code.x+cl.module*3,code.y+firstGen.y+firstGen.h/2,'quiet'),
   point('generated QR mark',qrEl.x+firstQr.x+firstQr.w/2,qrEl.y+firstQr.y+firstQr.h/2,'black'),
   point('generated QR quiet',qrEl.x+ql.module*2,qrEl.y+ql.module*2,'quiet'),
   point('ordinary black',200,105,'ordinary',[0,0,0]),
   point('ordinary blue',200,135,'ordinary',[32,77,219]),
   point('underlay red',8,80,'ordinary',[221,32,48])
 ];
 const regions=[{id:'legacy',x:p.x+el.x,y:p.y+el.y,w:el.w,h:el.h,expected:[['ABC123','Code39'],['BOX123','QRCode']]},{id:'generated-128',x:p.x+code.x,y:p.y+code.y,w:code.w,h:code.h,expected:[['KONLY-128','Code128']]},{id:'generated-qr',x:p.x+qrEl.x,y:p.y+qrEl.y,w:qrEl.w,h:qrEl.h,expected:[['KONLY-QR','QRCode']]}];
 return{state,samples,regions};
};
