import {styleFixture} from './box-ink-style-fixture-v105.mjs';
import {createMarkDocumentV67} from '../src/standaloneMarksV67.js';
import {syncMarkFacesV74} from '../src/markFacesV74.js';
export const A='sw-00000000-0000-4000-8000-000000000106',B=A.slice(0,-1)+'7',C=A.slice(0,-1)+'8';
const names=[{id:A,name:'朱红',color:'#ff0000'},{id:B,name:'群青',color:'#0000ff'},{id:C,name:'中性灰',color:'#888888'}],link=(id,c)=>({id,last:c}),linked=(id,c)=>({color:c,colorLinkV104:link(id,c)}),override={color:'#993344',colorLinkV104:{...link(B,'#0000ff'),override:true}};
export function harmonyFixture(mark=false){
 if(!mark){
  const s=styleFixture();s.projectName='R25 色彩和谐';s.boxSwatchesV105=structuredClone(names);const t=s.elements.find(e=>e.id==='title'),b=s.elements.find(e=>e.id==='block'),p=s.elements.find(e=>e.id==='swoop');
  t.textStyleV76=linked(A,'#ff0000');t.textRunsV77[0]={...t.textRunsV77[0],...linked(B,'#0000ff')};t.textRunsV77[1]={...t.textRunsV77[1],...structuredClone(override)};
  b.fill='#ff0000';b.paintLinksV105={fill:link(A,'#ff0000')};p.pathPaintV86={...p.pathPaintV86,fill:'#0000ff',stroke:'#ff0000'};p.paintLinksV105={fill:link(B,'#0000ff'),stroke:link(A,'#ff0000')};s.elements.find(e=>e.id==='direct').textStyleV76={color:'#ff0000'};return s;
 }
 const s=syncMarkFacesV74(createMarkDocumentV67('blank'));s.projectId='r25-harmony-test';s.projectName='R25 色彩和谐';s.variables.sku='0071';s.markSwatchesV104=structuredClone(names);s.selectedId='text';
 const e=(id,template,y,style={color:'#242a33'})=>({id,type:'text',panelId:'label',group:'marks',x:14,y,w:160,h:24,r:0,template,fontIdV74:'lato',textStyleV76:style,fontSize:6,bold:false});
 const run=(start,end,style)=>({start,end,bold:false,italic:false,underline:false,strike:false,fontSize:6,fontId:'lato',...style});
 const text=e('text','ABCD',14,linked(A,'#ff0000'));text.textRunsV77=[run(1,2,linked(B,'#0000ff')),run(2,3,structuredClone(override))];s.elements=[text,e('same','SAME',52,{color:'#ff0000'}),e('var','{{sku}}',86),{id:'code',type:'generated-code',panelId:'label',group:'marks',x:180,y:85,w:32,h:32,r:0,codeType:'qrcode',codeValue:'R25-{{sku}}',codeShowText:false}];
 s.markFacesV74.side={artboard:{width:205,height:120},elements:[e('text','SIDE',18,linked(B,'#0000ff'))],selectedId:'text'};return syncMarkFacesV74(s);
}
