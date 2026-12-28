// Static QR authoring, in face-local mm; neither a lookup service nor a printer certification.
import {generateGeometry} from './geometry.js';
import {dielineDocumentFromStateV38} from './dielineCadV38.js';
import {generatedCodeLayoutV72} from './codeGeneratorV72.js';
import {assertBoxCodeRouteV106} from './boxGeneratedQrV106.js';
import {printedBoxObstacleV106} from './boxCodeStrokeV106.js';
import {checkPlainFrameV105} from './boxLegacyPrintV105.js';
const fail=m=>{throw Error(m);};
const faces={'straight-tuck-end':['front','back','left','right'],'side-seal-rsc':['front','back','left','right'],'mailer-150010':['base','lid','front','back','left','right']};
const common='id type group panelId x y w h r name label zIndex locked hidden'.split(' ');
const fields=Object.fromEntries(Object.entries({shape:['fill'],line:[],text:['template','fontSize','fontIdV74','fontWeightV79','bold'],'generated-code':['codeType','codeValue','codeShowText']}).map(([k,a])=>[k,new Set([...common,...a])]));
export function cartonQrContext112(s){
 const st=s?.structure,ids=new Set();if(!st||!Object.hasOwn(faces,st.template))fail('目前支持直插盒、侧封 RSC 与 150010 飞机盒的矩形主印刷面。');
 if(st.windowV89!=null||s.topologyV39||s.dielineV38&&JSON.stringify(s.dielineV38)!==JSON.stringify(dielineDocumentFromStateV38(s)))fail('开窗、自定义拓扑或已修改的 CAD 刀版，请先回到核准的无窗主印刷面。');
 if(s.customerProfileId!=='artwork'||s.packagingRuleProfileId!=='artwork'||s.markTemplateId||s.lockedVariables?.length||s.batch?.masterTemplateId||s.batch?.queue||s.activeProductionJobId)fail('仅在独立图文工程中编辑。客户母版、锁定字段及生产作业保持不变。');
 if(s.hiddenGroups?.marks||s.lockedGroups?.marks)fail('请先显示并解锁唛头图层。');
 if(!Array.isArray(s.elements)||s.elements.length>500)fail('当前图文清单不可用或超出 500 个对象。');
 for(const e of s.elements){if(typeof e?.id!=='string'||!e.id||ids.has(e.id))fail('图文编号缺失或重复。');ids.add(e.id);}
 const g=generateGeometry(st),panels=faces[st.template].map(k=>g.panelMap[k]);
 if(panels.some(p=>!p||p.kind!=='panel'||p.points||![p.x,p.y,p.w,p.h].every(Number.isFinite))||!Number.isFinite(st.safe)||st.safe<0)fail('不能核验本面边界或安全距离。');
 return {g,panels,margin:Math.max(4,st.safe)};
}
const cleanQr=e=>e?.type==='generated-code'&&e.codeType==='qrcode'&&['marks','artwork'].includes(e.group)&&typeof e.codeValue==='string'&&!/\{\{|\}\}/.test(e.codeValue)&&e.r===0&&e.w===e.h&&Object.keys(e).every(k=>fields['generated-code'].has(k));
export function cartonQrPlan112(s,{editId=null,id,face,x,y,side,value}){
 const {g,panels,margin}=cartonQrContext112(s),p=panels.find(p=>p.id===face),old=editId===null?null:s.elements.find(e=>e.id===editId);
 if(!p)fail('请选择真实的矩形主印刷面。');
 if(editId!==null&&(!cleanQr(old)||old.locked||old.hidden||s.lockedGroups?.[old.group]||s.hiddenGroups?.[old.group]))fail('此码不存在、已锁定、隐藏或具有未经核验的属性，不会覆盖。');
 if(!old&&(typeof id!=='string'||!id||s.elements.some(e=>e.id===id)||s.elements.length>=500))fail('新对象编号冲突或图层已满。');
 if(typeof value!=='string'||!value.trim()||value.length>512||/\{\{|\}\}|[\u0000-\u001f\u007f]/.test(value))fail('请输入 1–512 字符的固定内容，不支持变量和控制字符。');
 if(![x,y,side].every(Number.isFinite)||side<8||side>1500)fail('请输入有效毫米数；正方形边长须为 8–1500 mm。');
 if(x<margin||y<margin||x+side>p.w-margin+1e-8||y+side>p.h-margin+1e-8)fail('整个二维码（含静区）须在本面的 '+margin+' mm 安全区内。');
 const el={...(old||{id,type:'generated-code',name:'独立二维码',group:'marks',r:0,codeType:'qrcode',codeShowText:false}),panelId:face,x,y,w:side,h:side,codeValue:value};
 const layout=generatedCodeLayoutV72(el,{}),bounds=[];
 // Unidentified or unbounded paints cannot be certified by their nominal frame. All visible paints
 // must stay on their declared faces; no foreign-face spillover can elude the target-face check.
 for(const other of s.elements){if(other===old||other.hidden||s.hiddenGroups?.[other.group])continue;
  const panel=g.panelMap[other.panelId];
  if(!panel||!Object.hasOwn(fields,other.type)||Object.keys(other).some(k=>!fields[other.type].has(k)))fail(other.id+'：复杂或跨面图文的实际边界尚未核验。');
  if(other.type==='text'){if(!other.fontIdV74||!Number.isFinite(other.fontSize)||other.fontSize<=0||/\{\{|\}\}/.test(other.template??''))fail(other.id+'：需要项目字体和固定文字。');checkPlainFrameV105(other,s.variables||{});}
  if(other.type==='generated-code'&&!cleanQr(other))fail(other.id+'：仅核验独立静态方形 QR。');
  const b=printedBoxObstacleV106(other);
  if(b.x<0||b.y<0||b.x+b.w>panel.w+1e-8||b.y+b.h>panel.h+1e-8)fail(other.id+'：存在越过本面边缘的图文。');
  if(other.panelId===face){if(x<b.x+b.w&&x+side>b.x&&y<b.y+b.h&&y+side>b.y)fail('与 '+other.id+' 的图文或描边占位重叠。');bounds.push(b);}
 }
 const next=structuredClone(s);if(old)next.elements[s.elements.indexOf(old)]=el;else next.elements.push(el);next.selectedId=el.id;
 assertBoxCodeRouteV106(next,'directSvg');return {next,el,layout,p,bounds,margin,grid:Math.round(side/layout.module)-8};
}
