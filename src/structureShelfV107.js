// Local, editable *net recipes*, never project snapshots. Unit: canonical millimetres.
import {netDocument} from './dielineBenchV82.js';
export const SHELF_KEY='boxstudio-native-net-shelf-v107', MAX_ENTRIES=60, MAX_BYTES=1_300_000;
const SCHEMA='boxstudio.native-net-recipes', KEYS=['id','name','folder','recipe'];
const valid=(ok,msg)=>{if(!ok)throw Error(msg);};
function only(o,keys){valid(o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>keys.includes(k)),'配方字段无效；本库不接收图文、脚本、材质文件或整个工程。');}
function label(s,max,allowEmpty=false){valid(typeof s==='string'&&!/[\u0000-\u001f\u007f]/.test(s)&&s.trim().length<=max&&(allowEmpty||s.trim()),'名称为空、过长或含控制字符。');return s.trim();}
function mm(n){valid(typeof n==='number'&&Number.isFinite(n)&&n>=2&&n<=1500&&Math.abs(Math.round(n*1000)/1000-n)<1e-9,'尺寸应为 2–1500 mm，最多三位小数。');return Math.round(n*1000)/1000;}
export function cleanRecipe(raw){
 only(raw,['width','height','faces']);valid(Array.isArray(raw.faces)&&raw.faces.length>0&&raw.faces.length<=47,'至少一个接面，最多 47 个接面。');
 const recipe={width:mm(raw.width),height:mm(raw.height),faces:raw.faces.map((v,i)=>{only(v,['parent','side','depth','label']);valid(v.parent==='base'||(/^face-[1-9]\d*$/.test(v.parent)&&Number(v.parent.slice(5))<=i),'接面必须引用之前的面。');valid(['top','right','bottom','left'].includes(v.side),'接面方向无效。');return{parent:v.parent,side:v.side,depth:mm(v.depth),label:label(v.label??'',40,true)};})};
 netDocument(recipe);return recipe;
}
function entry(v){only(v,KEYS);valid(typeof v.id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(v.id),'配方编号无效。');return{id:v.id,name:label(v.name,60),folder:label(v.folder,32),recipe:cleanRecipe(v.recipe)};}
export function checkedShelf(rows){valid(Array.isArray(rows)&&rows.length<=MAX_ENTRIES,'本机最多保存 60 个配方；不会自动删除旧配方。');const ids=new Set(),names=new Set();return rows.map(raw=>{const r=entry(raw),key=JSON.stringify([r.folder,r.name]);valid(!ids.has(r.id)&&!names.has(key),'编号或同目录名称重复；请另取名称，不会覆盖旧配方。');ids.add(r.id);names.add(key);return r;});}
export function parseLocalShelf(raw){if(raw===null)return[];try{return checkedShelf(JSON.parse(raw));}catch(e){throw Error('原有盒型库不能读取；没有覆盖。'+e.message);}}
export function writeShelf(storage,before,rows){const next=checkedShelf(rows);valid(storage.getItem(SHELF_KEY)===before,'盒型库已在其他窗口更新；请关闭后重开。');storage.setItem(SHELF_KEY,JSON.stringify(next));return next;}
export function describeNet(recipe){const d=netDocument(cleanRecipe(recipe)),n=new Map(d.nodes.map(p=>[p.id,p])),edges=d.edges.map(e=>({kind:e.lineType,a:[n.get(e.a).x,n.get(e.a).y],b:[n.get(e.b).x,n.get(e.b).y]}));return{w:d.width,h:d.height,faces:d.panels.length,cut:edges.filter(e=>e.kind==='CUT').length,crease:edges.filter(e=>e.kind==='CREASE').length,edges};}
async function digest(text){const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));return Array.from(new Uint8Array(buf),n=>n.toString(16).padStart(2,'0')).join('');}
export async function exportShelf(rows){const entries=checkedShelf(rows);return JSON.stringify({schema:SCHEMA,version:1,units:'mm',entries,sha256:await digest(JSON.stringify(entries))},null,2);}
export async function proposeImport(current,text){valid(typeof text==='string'&&text.length<=MAX_BYTES&&new TextEncoder().encode(text).length<=MAX_BYTES,'配方文件超过 1.3 MB。');const local=checkedShelf(current),f=JSON.parse(text);only(f,['schema','version','units','entries','sha256']);valid(f.schema===SCHEMA&&f.version===1&&f.units==='mm','格式、版本或单位不匹配；此处不是 DXF 导入。');const incoming=checkedShelf(f.entries);valid(f.sha256===await digest(JSON.stringify(incoming)),'配方内容校验失败，未导入。');let skipped=0;const added=[],out=[...local];
 for(const v of incoming){const old=out.find(e=>e.id===v.id||(e.name===v.name&&e.folder===v.folder));if(old){valid(old.name===v.name&&old.folder===v.folder&&JSON.stringify(old.recipe)===JSON.stringify(v.recipe),'已有同编号或同目录同名配方，但内容不同；本次取消，不覆盖。');skipped++;}else{out.push(v);added.push({folder:v.folder,name:v.name});}}return{rows:checkedShelf(out),added,skipped};}
