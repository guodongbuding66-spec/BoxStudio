import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {HANDLING_SYMBOLS_V96 as icons,HANDLING_ART_V96 as art} from '../src/handlingArtworkV96.js';
import {HANDLING_SYMBOLS_V72 as rows,handlingParamsV72,handlingPrimitivesV73,handlingSvgV72,handlingPdfV72} from '../src/handlingSymbolsV72.js';
const out='artifacts/v96-original-handling';await mkdir(out,{recursive:true});
const baseline=JSON.parse(await readFile(new URL('./fixtures/handling-v95-r14-baseline.json',import.meta.url),'utf8'));
let checks=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const hash=x=>createHash('sha256').update(x).digest('hex'),unique=(v,m)=>eq(new Set(v).size,v.length,m),arity={M:2,L:2,C:6,Z:0};
function extrema(a,b,c,d){const A=-a+3*b-3*c+d,B=2*(a-2*b+c),C=b-a;if(Math.abs(A)<1e-14)return Math.abs(B)<1e-14?[]:[-C/B];const D=B*B-4*A*C;return D<0?[]:[(-B-Math.sqrt(D))/(2*A),(-B+Math.sqrt(D))/(2*A)];}
function cubic(a,b,c,d,t){const u=1-t;return a*u*u*u+3*b*u*u*t+3*c*u*t*t+d*t*t*t;}
function bounds(paths){const result=[Infinity,Infinity,-Infinity,-Infinity];for(const p of paths){let start=null,current=null;const add=(x,y)=>{const r=p.stroke/2;result[0]=Math.min(result[0],x-r);result[1]=Math.min(result[1],y-r);result[2]=Math.max(result[2],x+r);result[3]=Math.max(result[3],y+r);};for(const [op,...v] of p.ops){
 if(op==='M'){start=current=v;add(...v);}
 else if(op==='L'){current=v;add(...v);}
 else if(op==='C'){const a=current,b=v.slice(0,2),c=v.slice(2,4),d=v.slice(4,6);for(const t of new Set([0,1,...extrema(a[0],b[0],c[0],d[0]),...extrema(a[1],b[1],c[1],d[1])]))if(t>=0&&t<=1)add(cubic(a[0],b[0],c[0],d[0],t),cubic(a[1],b[1],c[1],d[1],t));current=d;}
 else if(op==='Z'){add(...start);current=start;}
 }}return result;}
eq(icons.length,8,'8 independently useful added semantics');eq(Object.keys(art).length,8);eq(rows.length,75,'67 fixed original identities plus 8');
eq(rows.slice(0,67).map(x=>x.id),baseline.rows.map(x=>x.id),'R14 exact stable IDs and order');unique(rows.map(x=>x.id),'combined IDs unique');
for(const r of baseline.rows){
 const e=r.samples[0].element;eq(hash(JSON.stringify(handlingPrimitivesV73(e))),r.primitives,'exact original R14 path content: '+r.id);
 for(const s of r.samples){eq(hash(handlingSvgV72(s.element)),s.svg,'exact original R14 SVG bytes: '+r.id);eq(hash(handlingPdfV72(s.element,8,9,120,72/25.4).join('\n')),s.pdf,'exact original R14 PDF ops incl rotation: '+r.id);}
}
for(const k of ['id','nameZh','nameEn','description','descriptionEn'])unique(icons.map(r=>r[k]),'new distinct '+k);
const result=[];
for(const r of icons){
 const paths=art[r.id];ok(/^v96-[a-z]+(?:-[a-z]+)*$/.test(r.id));eq(r.label,r.nameZh);ok(r.keywords.includes(r.nameZh)&&r.keywords.includes(r.nameEn)&&r.keywords.length>=5);ok(r.description.length>=12&&r.descriptionEn.length>=20&&r.notice.length>=15);eq(r.sourceKind,'original');eq(r.license,'BoxStudio original');eq([r.width,r.height],[40,40]);
 let commands=0;for(const p of paths){ok(Object.isFrozen(p)&&Object.isFrozen(p.ops)&&p.rule==='nonzero'&&p.cap==='round'&&p.join==='round');ok(Number.isFinite(p.stroke)&&p.stroke>=0&&p.stroke<=.1&&(p.fill||p.stroke>0));eq(p.ops[0][0],'M');let drew=false;for(const [op,...coords] of p.ops){commands++;ok(arity[op]!==undefined&&coords.length===arity[op]&&coords.every(n=>Number.isFinite(n)&&n>=0&&n<=1));if(op==='L'||op==='C')drew=true;}ok(drew);}
 const b=bounds(paths);ok(b.every(Number.isFinite)&&b[0]>=.02&&b[1]>=.02&&b[2]<=.98&&b[3]<=.98,'precise actual Bézier/rounded stroke bounds: '+r.id);ok(b[2]-b[0]>.45&&b[3]-b[1]>.45,'occupied optical grid '+r.id);
 eq(handlingPrimitivesV73({icon:r.id}),paths);eq(handlingParamsV72({icon:r.id,grossWeight:1000}),{},'no fabricated numeric marking');
 const svg=handlingSvgV72({icon:r.id,w:40,h:40}),pdf=handlingPdfV72({icon:r.id,w:40,h:40,r:0},8,9,120,72/25.4).join('\n');ok(svg.includes('data-handling-art="v96"')&&!/<(?:text|image|use)\b/i.test(svg)&&!/(?:NaN|Infinity|url\()/i.test(svg));ok(pdf.includes('0 0 0 1 K')&&pdf.includes('0 0 0 1 k')&&!/(?:NaN|Infinity)/.test(pdf));
 result.push({id:r.id,label:r.label,nameEn:r.nameEn,category:r.category,paths:paths.length,commands,bounds:b.map(x=>+x.toFixed(6)),nativeSvgSha256:hash(svg),primitiveSha256:hash(JSON.stringify(paths))});
}
unique(rows.map(r=>hash(handlingSvgV72({icon:r.id,w:40,h:40}))),'75 unique actual native glyph hashes');
const gross=icons.find(r=>r.id==='v96-gross-weight-info');ok(gross.description.includes('真实 G.W.')&&gross.notice.includes('不含默认重量'));
const stat=icons.find(r=>r.id==='v96-static-sensitive');ok(stat.notice.includes('不是 ESD 保护')&&stat.description.includes('不表示包装具备 ESD'));
const paper=icons.find(r=>r.id==='v96-paperboard-sort');ok(paper.notice.includes('不是 Corrugated Recycles')&&paper.description.includes('当地'));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
function splitZh(s,n=19){return [...s].reduce((a,c,i)=>{if(i%n===0)a.push('');a[a.length-1]+=c;return a;},[]);}
function words(s,n=56){let result=[''];for(const w of s.split(' ')){if(result.at(-1).length+w.length+1>n)result.push('');result[result.length-1]+=(result.at(-1)?' ':'')+w;}return result;}
const W=1260,H=1036,body=icons.map((r,i)=>{const x=30+i%2*608,y=104+Math.floor(i/2)*226,g=handlingSvgV72({icon:r.id,w:40,h:40});return `<g transform="translate(${x} ${y})"><rect width="590" height="210" rx="12" fill="#fff" stroke="#dde1e7"/><g transform="translate(26 25) scale(2.6)">${g}</g><g transform="translate(65 139) scale(.8)">${g}</g><text x="58" y="191" fill="#526071" font-size="11">32px</text><text x="158" y="29" fill="#315cda" font-size="13">${esc(r.category)} · ${String(i+1).padStart(2,'0')}</text><text x="158" y="57" fill="#18212f" font-size="20" font-weight="650">${esc(r.nameZh)}</text><text x="158" y="81" fill="#526071" font-size="14">${esc(r.nameEn)}</text>${splitZh(r.description).map((l,n)=>`<text x="158" y="${110+n*20}" fill="#526071" font-size="13">${esc(l)}</text>`).join('')}<text x="158" y="192" fill="#5f6d7d" font-size="11">${esc(r.id)} · 原创辅助提示</text></g>`;}).join('');
await writeFile(out+'/supplement-contact-sheet.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="Noto Sans CJK SC, sans-serif"><rect width="100%" height="100%" fill="#f5f6f8"/><text x="30" y="44" fill="#18212f" font-size="30" font-weight="700">BoxStudio · 8 个新增实用唛头标识</text><text x="30" y="76" fill="#526071" font-size="15">V96 · 原生单色矢量 / Original supplementary cues · 非认证标志</text>${body}</svg>`);
await writeFile(out+'/model-results.json',JSON.stringify({status:'PASS',checks,newCount:icons.length,total:rows.length,priorExact:baseline.rows.length,priorSvgPdfSamples:baseline.rows.length*3*2,paths:result.reduce((n,r)=>n+r.paths,0),commands:result.reduce((n,r)=>n+r.commands,0),records:result},null,2));
console.log('PASS V96 original supplementation:',checks,'checks;',icons.length,'new,',rows.length,'total, original 67 unchanged byte for byte');
