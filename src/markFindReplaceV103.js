// Source ranges are UTF-16 because BoxStudio rich runs use UTF-16. Match only
// whole graphemes inside a single editable style and outside variable tokens.
import {validateRichRunsV77} from './richTextLayoutV77.js';
import {masterMarkActiveV100} from './masterMarkV100.js';
import {isPackageNoticeVisible} from './variables.js';
import {syncMarkFacesV74} from './markFacesV74.js';
const fail=m=>{throw Error(m);},faceName={front:'正唛',side:'侧唛'};
const braces=/[{}]/,tokens=s=>Array.from(s.matchAll(/{{[^{}]*}}/g));
const seg=typeof Intl.Segmenter==='function'?new Intl.Segmenter('und',{granularity:'grapheme'}):null;
export function markQueryV103(q){
 const {scope,mode}=q,findOnly=q.findOnly===true&&q.replace==='';
 if(!['current','both','selection'].includes(scope)||!['literal','size'].includes(mode))fail('请选择有效的查找范围与属性。');
 if(mode==='size'){
  const number=v=>(typeof v==='number'||(typeof v==='string'&&/^\d+(?:\.\d+)?$/.test(v)))&&Number.isFinite(+v)&&+v>=1&&+v<=80?+v:fail('查找及替换字号须为 1–80 mm。');
  const find=number(q.find);if(findOnly)return {scope,mode,find,replace:'',findOnly:true};const replace=number(q.replace);if(find===replace)fail('新旧字号相同。');return{scope,mode,find,replace};
 }
 const {find,replace}=q;
 if(typeof find!=='string'||typeof replace!=='string'||!find.length||find.length>256||(!replace.length&&!findOnly)||replace.length>256||[find,replace].some(s=>braces.test(s)||/[\u0000-\u0008\u000b-\u001f]/u.test(s)||Array.from(s).some(c=>c.length===1&&/[\ud800-\udfff]/.test(c))))fail('请输入 1–256 个字符的查找和替换文字；不能含花括号或控制符。');
 if(find===replace)fail('新旧文字相同。');return {scope,mode,find,replace,...(findOnly?{findOnly:true}:{})};
}
function literal(e,q){
 const src=e.template,runs=e.textRunsV77||[],ranges=tokens(src),edits=[];let at=0,skipped=0,total=0,delta=0,t=0;let boundaries=null;
 if(!src.includes(q.find))return null;
 if(/[^\x20-\x7e\n]/u.test(src)){if(!seg)return {count:0,reason:'浏览器不支持字符边界校验'};boundaries=new Set([src.length,...Array.from(seg.segment(src),x=>x.index)]);}
 const borders=new Set(runs.flatMap(r=>[r.start,r.end]));const ordered=[...borders].sort((a,b)=>a-b);let bi=0;
 while((at=src.indexOf(q.find,at))>=0){
  const end=at+q.find.length;while(t<ranges.length&&ranges[t].index+ranges[t][0].length<=at)t++;
  while(bi<ordered.length&&ordered[bi]<=at)bi++;
  if(ranges[t]&&ranges[t].index<end||boundaries&&(!boundaries.has(at)||!boundaries.has(end))||bi<ordered.length&&ordered[bi]<end){skipped++;at+=Array.from(src.slice(at,at+2))[0].length;continue;}
  edits.push([at,end]);total++;delta+=q.replace.length-q.find.length;at=end;
 }
 if(!total)return skipped?{count:0,reason:'位于变量、跨样式或非完整字符',skipped}:null;
 if(q.findOnly){const i=edits[0][0];return {count:total,skipped,before:src.slice(Math.max(0,i-15),i+q.find.length+16)};}
 if(src.length+delta>10000)return{count:0,reason:'替换后超过文字长度上限'};
 let cursor=0;const parts=[];for(const [a,b] of edits){parts.push(src.slice(cursor,a),q.replace);cursor=b;}parts.push(src.slice(cursor));const template=parts.join('');
 if(JSON.stringify(tokens(template).map(x=>x[0]))!==JSON.stringify(ranges.map(x=>x[0])))return {count:0,reason:'可能改变变量表达式'};
 const patch={template};
 if(runs.length){
  const shift=n=>{let lo=0,hi=edits.length;while(lo<hi){const mid=(lo+hi)>>1;if(edits[mid][1]<=n)lo=mid+1;else hi=mid;}return n+lo*(q.replace.length-q.find.length);};
  patch.textRunsV77=runs.map(r=>({...r,start:shift(r.start),end:shift(r.end)}));validateRichRunsV77(patch.textRunsV77,template);
 }
 const i=edits[0][0],a=Math.max(0,i-15),window=(value,end)=>(a?'…':'')+value.slice(a,end)+(end<value.length?'…':'');return {patch,count:total,skipped,before:window(src,i+q.find.length+32),after:window(template,i+q.replace.length+32)};
}
function sizes(e,q){
 const runs=e.textRunsV77||[];let count=0;const patch={};
 if(q.findOnly){count=Number(e.fontSize===q.find)+runs.filter(r=>r.fontSize===q.find).length;return count?{count,before:q.find+' mm · '+e.template.slice(0,64)}:null;}
 if(e.fontSize===q.find){patch.fontSize=q.replace;count++;}
 if(runs.some(r=>r.fontSize===q.find)){patch.textRunsV77=runs.map(r=>r.fontSize===q.find?(count++,{...r,fontSize:q.replace}):{...r});}
 return count?{count,patch,before:q.find+' mm · '+e.template.slice(0,64),after:q.replace+' mm · '+e.template.slice(0,64)}:null;
}
export function markReplacePlanV103(s,query,selection=[]){
 const q=markQueryV103(query),active=s.activeMarkFaceV74||'front',ids=new Set(selection),rows=[];
 if(s.schema!=='boxstudio-standalone-mark'||!faceName[active])fail('请在独立唛头工作台操作。');
 for(const face of q.scope==='both'?['front','side']:[active]){
  const elements=face===active?s.elements:s.markFacesV74?.[face]?.elements;if(!Array.isArray(elements))fail('唛头面数据不完整。');
  for(const e of elements){
   if(!['text','notice'].includes(e.type)||typeof e.template!=='string'||q.scope==='selection'&&!ids.has(e.id))continue;
   const result=q.mode==='literal'?literal(e,q):sizes(e,q);if(!result)continue;
   const reason=masterMarkActiveV100(s)?'受保护的客户主模板':e.locked||s.lockedGroups?.[e.group]?'已锁定':e.hidden||s.hiddenGroups?.[e.group]||e.type==='notice'&&!isPackageNoticeVisible(s.variables)?'不可见':e.boxGroupV85?'受组保护':result.reason;
   const key=JSON.stringify([face,e.id]);rows.push({...result,key,id:e.id,face,faceName:faceName[face],reason,before:result.before||e.template.slice(0,64),after:reason?'':result.after,patch:reason?null:result.patch});
  }
 }
 return {query:q,projectId:s.projectId,active,rows};
}
export function applyMarkReplaceV103(s,preview,keys,selection=[]){
 const fresh=markReplacePlanV103(s,preview.query,selection);
 if(JSON.stringify(fresh)!==JSON.stringify(preview))fail('文档或范围已变化，请刷新预览后重新确认。');
 if(fresh.query.findOnly)fail('仅查找模式不会写入文档。');
 if(!Array.isArray(keys)||!keys.length||new Set(keys).size!==keys.length)fail('请勾选要替换的对象。');
 const byKey=new Map(fresh.rows.map(r=>[r.key,r])),out=syncMarkFacesV74(s);
 for(const key of keys){const r=byKey.get(key);if(!r?.patch||r.reason)fail('所选结果不可替换。');
  const board=out.markFacesV74[r.face],target=board.elements.find(e=>e.id===r.id);Object.assign(target,structuredClone(r.patch));
 }
 out.elements=structuredClone(out.markFacesV74[fresh.active].elements);return out;
}
