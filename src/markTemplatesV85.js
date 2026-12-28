import {MASTER_MARK_ID_V100,MASTER_MARK_MARKER_V100,MASTER_MARK_ROLE_TEXT_V100,MASTER_MARK_FIXED_V100} from './masterMarkV100.js';
import {createMarkDocumentV67,setMarkArtboardV67,validateMarkDocumentV67} from './standaloneMarksV67.js';
import {syncMarkFacesV74} from './markFacesV74.js';
import {textStyleV76} from './textLayoutV76.js';
export const MARK_TEMPLATES_V85=Object.freeze([
 {id:MASTER_MARK_ID_V100,name:'美线侧封箱 · 主生产双面模板',description:'规则锁定 China / US · LBS / INCH · 双 CRN · 多箱提示 · 原生条码核验',front:[340,280],side:[250,250],tag:'主生产 · 外贸出口'},

 {id:'v85-us-side-seal',name:'美线侧封箱 · 双面出口校样',description:'贸易信息 / 合同 / CRN / 固定尺寸条码',front:[340,270],side:[220,260],tag:'外贸出口'},
 {id:'v85-compact-distribution',name:'紧凑配送箱 · 双面分拣',description:'订单 / 库位 / 箱号 / 200 mm 条码组合',front:[280,210],side:[200,180],tag:'仓储配送'},
 {id:'v85-multipack',name:'多件套出口 · 箱序识别',description:'突出总件数 / 当前箱 / 重量 / 扫码信息',front:[340,270],side:[240,220],tag:'多件包装'}
]);
const text=(face,id,value,x,y,w,h,fs,bold=false,align='left')=>({id:'v85-'+face+'-'+id,type:'text',group:'marks',panelId:'label',template:value,x,y,w,h,fontSize:fs,bold,r:0,fontIdV74:'noto-sc-full',fontWeightV79:bold?700:400,textStyleV76:textStyleV76({align,verticalAlign:'center',wrap:true,color:'#111111'})});
const icon=(face,id,x,y,w=22)=>({id:'v85-'+face+'-'+id,type:'icon',icon:id,group:'marks',panelId:'label',x,y,w,h:w,r:0});
const code=(x,y,compact=false)=>({id:'v85-front-code',type:'barcode-qr-group',group:'marks',panelId:'label',x,y,w:compact?200:250,h:compact?64:80,r:0,barcodeValue:'{{sku}}',qrValue:'{{qrValue}}',barcodeType:'CODE39',lockAspect:true,preset:compact?'200x64':'250x80'});
const pair=(f,key,value,x,y,w,h,fs=5)=>text(f,key,value,x,y,w,h,fs);
export function createMarkTemplateV85(id){
 const t=MARK_TEMPLATES_V85.find(x=>x.id===id);if(!t)throw Error('原创唛头模板不存在。');
 let s=setMarkArtboardV67(createMarkDocumentV67('blank'),...t.front);
 s.projectName=t.name;
 s.variables={...s.variables,customer:'DEMO CUSTOMER',orderNo:'PO-00001',contractNo:'CT-00001',crn:'CRN-000001',sku:'SKU-001',qrValue:'SKU-001',port:'DESTINATION PORT',warehouse:'A-01',quantity:'24',packageIndex:'1',packageCount:id==='v85-multipack'?'3':'1',originCountry:'China',destinationCountry:'US',nw:'12.5',gw:'14',weightUnit:'KG',length:'34',width:'22',height:'26',dimensionUnit:'CM'};
 const f=(...args)=>text('front',...args),side=(...args)=>text('side',...args);let front,back;
 if(id===MASTER_MARK_ID_V100){
  // Actual user-entered printing fields, not a calculated conversion from
  // label-board dimensions or a supplier-specific claim.
  s.masterMarkV100={...MASTER_MARK_MARKER_V100};s.customerProfileId='us-export-master';s.packagingRuleProfileId='us-side-seal';s.markTemplateId=MASTER_MARK_ID_V100;s.lockedVariables=Object.keys(MASTER_MARK_FIXED_V100);Object.assign(s.variables,MASTER_MARK_FIXED_V100,{length:'13.39',width:'8.66',height:'10.24',nw:'27.56',gw:'30.86'});s.syncDimensions=false;
  const role=(face,key,x,y,w,h,fs,bold=false,align='left')=>({...text(face,key,MASTER_MARK_ROLE_TEXT_V100[key],x,y,w,h,fs,bold,align),id:'v100-'+face+'-'+key,type:key==='notice'?'notice':'text'});
  const ff=(...args)=>role('front',...args),ss=(...args)=>role('side',...args);
  front=[f('master-heading','EXPORT SHIPPING MARK',10,10,320,16,8,true),ff('sku',10,31,190,23,10,true),ff('carton',205,31,125,23,7,true,'right'),ff('references',10,62,155,28,5.5),ff('countries',174,62,156,28,5.5),ff('weight',10,97,320,14,6,true),ff('dimensions',10,115,320,14,5.5),{...code(10,138),id:'v100-front-code'},...['up','fragile','dry'].map((k,i)=>icon('front',k,283,138+i*26,22)),ff('notice',10,227,320,35,7,true)];
  back=[side('master-heading','SIDE SHIPPING MARK',10,10,230,16,7,true),ss('sku',10,31,230,23,10,true),ss('carton',10,60,230,18,7,true),ss('references',10,84,230,26,5.5),ss('countries',10,116,230,26,5.5),ss('weight',10,147,230,14,5.5,true),ss('dimensions',10,165,230,14,5.5),ss('notice',10,185,230,27,5.8,true),...['up','fragile','dry'].map((k,i)=>icon('side',k,15+i*39,218,22))];
 }else if(id==='v85-us-side-seal'){
  front=[f('heading','EXPORT CARTON  /  {{destinationCountry}}',10,10,320,16,8,true),f('customer','{{customer}}',10,31,320,17,8,true),f('sku','SKU: {{sku}}',10,51,180,22,10,true),f('carton','CARTON  {{packageIndex}} / {{packageCount}}',193,51,137,22,7,true,'right'),f('orders','PO: {{orderNo}}\nCONTRACT: {{contractNo}}',10,82,185,25,5.5),f('crn','CRN: {{crn}}\nDEST: {{destinationCountry}}',197,82,133,25,5.5),f('weight','N.W. {{nw}} {{weightUnit}}     G.W. {{gw}} {{weightUnit}}',10,112,320,13,6,true),f('size','MEAS: {{length}} × {{width}} × {{height}} {{dimensionUnit}}',10,129,320,13,5.5),code(10,151),...['up','fragile','dry'].map((k,i)=>icon('front',k,286,151+i*27)),f('origin','MADE IN {{originCountry}}',10,242,320,17,7,true)];
  back=[side('heading','SIDE MARK  /  {{destinationCountry}}',10,10,200,15,7,true),side('sku','{{sku}}',10,31,200,27,12,true),side('carton','CARTON {{packageIndex}} / {{packageCount}}',10,65,200,23,8,true),side('order','PO: {{orderNo}}\nCRN: {{crn}}',10,95,200,27,5.5),side('weight','N.W. {{nw}} {{weightUnit}}\nG.W. {{gw}} {{weightUnit}}',10,128,200,28,6),side('size','MEAS: {{length}} × {{width}} × {{height}} {{dimensionUnit}}',10,165,200,14,4.8),...['up','fragile','dry'].map((k,i)=>icon('side',k,16+i*37,188,23)),side('origin','MADE IN {{originCountry}}',10,229,200,19,6,true)];
 }else if(id==='v85-compact-distribution'){
  front=[f('heading','WAREHOUSE  /  {{warehouse}}',10,10,260,20,8,true),f('sku','{{sku}}',10,35,160,26,12,true),f('carton','{{packageIndex}} / {{packageCount}}',173,35,97,26,10,true,'right'),f('order','PO: {{orderNo}}  ·  QTY: {{quantity}}',10,67,260,15,6),f('weight','N.W. {{nw}} {{weightUnit}}   G.W. {{gw}} {{weightUnit}}',10,86,260,14,5.5),f('size','{{length}} × {{width}} × {{height}} {{dimensionUnit}}',10,103,260,13,5.5),code(10,126,true),...['up','dry'].map((k,i)=>icon('front',k,231,126+i*29,24)),f('origin','MADE IN {{originCountry}}',10,193,260,8,4.2,true)];
  back=[side('warehouse','{{warehouse}}',10,12,180,35,20,true,'center'),side('sku','{{sku}}',10,57,180,21,8,true,'center'),side('carton','CARTON {{packageIndex}} / {{packageCount}}',10,83,180,18,6,true,'center'),side('order','PO: {{orderNo}}\nQTY: {{quantity}}',10,110,180,25,5.5,false,'center'),side('origin','MADE IN {{originCountry}}',10,145,180,15,5.5,true,'center')];
 }else{
  front=[f('heading','MULTI-PACK  /  {{destinationCountry}}',10,10,320,16,8,true),f('sku','{{sku}}',10,31,320,22,10,true),f('serial','{{packageIndex}} / {{packageCount}}',10,60,320,42,22,true,'center'),f('notice','CARTON NUMBER / TOTAL CARTONS',10,105,320,13,6,true,'center'),f('weight','N.W. {{nw}} {{weightUnit}} · G.W. {{gw}} {{weightUnit}}',10,124,320,14,6),f('size','MEAS: {{length}} × {{width}} × {{height}} {{dimensionUnit}}',10,141,320,13,5),code(10,164),...['up','fragile','dry'].map((k,i)=>icon('front',k,287,164+i*26,22)),f('origin','PO {{orderNo}} · MADE IN {{originCountry}}',10,250,320,10,4.8,true)];
  back=[side('heading','CARTON IDENTIFICATION',10,10,220,16,6,true,'center'),side('serial','{{packageIndex}} / {{packageCount}}',10,32,220,46,24,true,'center'),side('sku','SKU: {{sku}}',10,86,220,20,8,true,'center'),side('order','PO: {{orderNo}}\nN.W. {{nw}} {{weightUnit}} / G.W. {{gw}} {{weightUnit}}',10,113,220,26,5.5),side('size','MEAS: {{length}} × {{width}} × {{height}} {{dimensionUnit}}',10,146,220,15,5),...['up','dry'].map((k,i)=>icon('side',k,87+i*37,174,22)),side('origin','MADE IN {{originCountry}}',10,200,220,10,4.8,true,'center')];
 }
 s.elements=front;s.selectedId=front[0].id;s.activeMarkFaceV74='front';
 s.markFacesV74={front:{artboard:s.artboard,elements:front,selectedId:front[0].id},side:{artboard:{width:t.side[0],height:t.side[1]},elements:back,selectedId:back[0].id}};
 s=syncMarkFacesV74(s);validateMarkDocumentV67(s);return s;
}
