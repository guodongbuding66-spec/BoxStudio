import {defaultState,cloneState} from '../src/model.js';
import {defaultsForTemplate,generateGeometry} from '../src/geometry.js';
export function qrFixture(){
 const s=cloneState(defaultState);Object.assign(s,{structure:defaultsForTemplate('straight-tuck-end'),hiddenGroups:{},lockedGroups:{},projectId:'synthetic-qr-v106',projectName:'R25 两面编码核样',dielineV38:null,packagingRuleProfileId:'artwork',customerProfileId:'artwork',lockedVariables:[],markTemplateId:null,selectedId:null});
 s.exportOptions={...s.exportOptions,pdfxMode:'off',outlineText:false};s.elements=[['front','A',24,24,'000123'],['back','B',38,32,'000124']].map(([panelId,l,x,y,n])=>({id:'qr-'+l,group:'marks',type:'generated-code',codeType:'qrcode',codeValue:'R25-'+l+'-'+n,codeShowText:false,panelId,x,y,w:29,h:29,r:0}));return s;
}
export const intruder={id:'stroke-near-A',type:'line',panelId:'front',group:'artwork',x:22.9,y:26,w:.65,h:22,r:0};
export const expectedPhysical=()=>{const s=qrFixture(),g=generateGeometry(s.structure);return {page:[g.width,g.height],objects:s.elements.map(e=>({id:e.id,value:e.codeValue,panel:e.panelId,rect:[g.panelMap[e.panelId].x+e.x,g.panelMap[e.panelId].y+e.y,e.w,e.h]}))};};
