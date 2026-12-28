import {cloneState,defaultState} from '../src/model.js';
import {defaultsForTemplate} from '../src/geometry.js';
import {artworkProfileV71} from '../src/productExperienceV47.js';
export function fixture111(template='mailer-150010'){
 const state=cloneState(defaultState),structure=defaultsForTemplate(template),face=template==='mailer-150010'?'lid':'front';
 Object.assign(state,artworkProfileV71(structure),{structure,projectName:'FIELD NOTES · 飞机盒图文改尺练习',projectId:'field-notes-r30-original',hiddenGroups:{},lockedGroups:{dieline:true},markEditorPanelId:face,selectedId:'title',page:'editor',editorTab:'Structure',syncDimensions:false});
 const el=(id,type,name,x,y,w,h,more={})=>({id,type,name,panelId:face,group:'artwork',x,y,w,h,r:0,...more});
 state.elements=[el('title','text','FIELD NOTES · 标题',15,22,112,21,{fontIdV74:'lato',fontSize:12,template:'FIELD NOTES'}),el('stripe','shape','苔绿色块',15,60,102,16,{fill:'#30795d'}),el('rule','line','中轴分隔线',150,99,65,0),el('batch-qr','generated-code','右下追溯码',250,152,29,29,{codeType:'qrcode',codeValue:'FN-0030',codeShowText:false}),{...el('facebar','shape','前壁橘色带',16,12,190,8,{fill:'#b85d2c'}),panelId:template==='mailer-150010'?'front':'back'}];
 return state;
}
export const demoSizes111=[336,218,68],demoPolicies111=()=>new Map([['title',{anchor:0,size:'fixed'}],['stripe',{anchor:2,size:'fixed'}],['rule',{anchor:4,size:'fixed'}],['batch-qr',{anchor:8,size:'fixed'}],['facebar',{anchor:0,size:'insets'}]]);
