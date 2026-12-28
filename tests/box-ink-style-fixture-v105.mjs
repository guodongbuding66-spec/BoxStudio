import {defaultState,cloneState} from '../src/model.js';
import {defaultsForTemplate,generateGeometry} from '../src/geometry.js';
import {createArtworkPathV86} from '../src/artworkPathV86.js';
export const ink='#2864cc',green='#129966',red='#993344',sid='sw-00000000-0000-4000-8000-000000000105';
export function styleFixture(){
 const s=cloneState(defaultState);s.structure=defaultsForTemplate('straight-tuck-end');s.projectId='synthetic-carton-styles-v105';s.projectName='R24 色样测试';s.elements=[];s.hiddenGroups={};s.lockedGroups={};s.packagingRuleProfileId='artwork';s.customerProfileId='artwork';s.markTemplateId=null;s.lockedVariables=[];s.exportOptions.pdfxMode='off';s.variables.sku='0071';
 const g=generateGeometry(s.structure),qr={id:'qr',type:'generated-code',panelId:'back',group:'artwork',x:60,y:36,w:30,h:30,r:0,codeType:'qrcode',codeValue:'R24-{{sku}}',codeShowText:false},base={type:'text',group:'artwork',panelId:'front',x:12,y:12,w:44,h:12,r:0,fontIdV74:'lato',fontSize:5,bold:false,textStyleV76:{color:'#384052'}},run=(start,end)=>({start,end,color:ink,fontSize:5,fontId:'lato',bold:false,italic:false,underline:false,strike:false});
 s.elements=[{...base,id:'title',template:'ABCD',textRunsV77:[run(1,2),run(2,3)]},{...base,id:'variable',template:'{{sku}}',y:30},{...base,id:'locked',template:'HOLD',panelId:'back',y:20,locked:true},{...base,id:'direct',template:'SAME',panelId:'back',textStyleV76:{color:ink}},{id:'block',type:'shape',group:'artwork',panelId:'back',x:10,y:65,w:12,h:8,r:0,fill:ink},qr];s.selectedId='title';
 const ns=[[15,48],[30,55],[19,62]].map(p=>({kind:'corner',p,in:p,out:p})),next=createArtworkPathV86(s,g,'front',ns,{id:'swoop',closed:true,style:{fill:ink,stroke:'#634a8c',strokeWidth:1.1}});next.selectedId='title';return next;
}
