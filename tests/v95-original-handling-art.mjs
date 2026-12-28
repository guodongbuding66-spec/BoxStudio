import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import {HANDLING_SYMBOLS_V95 as icons,HANDLING_ART_V95 as art} from '../src/handlingArtworkV95.js';
import {HANDLING_SYMBOLS_V72,handlingParamsV72,handlingPrimitivesV73,handlingSvgV72,handlingPdfV72} from '../src/handlingSymbolsV72.js';
const out='artifacts/v95-original-handling';await mkdir(out,{recursive:true});
let checks=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const hash=s=>createHash('sha256').update(s).digest('hex'),unique=(v,m)=>eq(new Set(v).size,v.length,m);
const arity={M:2,L:2,C:6,Z:0};
function derivativeRoots(a,b,c,d){const A=-a+3*b-3*c+d,B=2*(a-2*b+c),C=b-a;if(Math.abs(A)<1e-14)return Math.abs(B)<1e-14?[]:[-C/B];const det=B*B-4*A*C;if(det<0)return [];return [(-B-Math.sqrt(det))/(2*A),(-B+Math.sqrt(det))/(2*A)];}
function curve(a,b,c,d,t){const u=1-t;return a*u*u*u+3*b*u*u*t+3*c*u*t*t+d*t*t*t;}
function bounds(paths){const box=[Infinity,Infinity,-Infinity,-Infinity];for(const p of paths){let start=null,current=null;const add=(x,y)=>{const r=p.stroke/2;box[0]=Math.min(box[0],x-r);box[1]=Math.min(box[1],y-r);box[2]=Math.max(box[2],x+r);box[3]=Math.max(box[3],y+r);};for(const [op,...v] of p.ops){
 if(op==='M'){start=current=v;add(...v);}
 else if(op==='L'){current=v;add(...v);}
 else if(op==='C'){const a=current,b=v.slice(0,2),c=v.slice(2,4),d=v.slice(4,6),ts=new Set([0,1,...derivativeRoots(a[0],b[0],c[0],d[0]),...derivativeRoots(a[1],b[1],c[1],d[1])]);for(const t of ts)if(t>=0&&t<=1)add(curve(a[0],b[0],c[0],d[0],t),curve(a[1],b[1],c[1],d[1],t));current=d;}
 else if(op==='Z'){add(...start);current=start;}
 }}
 return box;}
eq(icons.length,50,'50 actual new concepts');eq(Object.keys(art).length,50);eq(HANDLING_SYMBOLS_V72.filter(r=>!r.id.startsWith('v96-')).length,67,'all original R14 17+50 records retained in the expanded library');
for(const k of ['id','nameZh','nameEn','description','descriptionEn'])unique(icons.map(x=>x[k]),'distinct '+k);unique(icons.map(x=>hash(JSON.stringify(art[x.id]))),'actual unique vector geometry');
const result=[];
for(const r of icons){const a=art[r.id];ok(/^v95-[a-z]+(?:-[a-z]+)*$/.test(r.id));eq(r.label,r.nameZh);ok(r.nameZh.length>=2&&r.nameEn.length>=4&&r.description.length>=10&&r.descriptionEn.length>=20);ok(Array.isArray(r.keywords)&&r.keywords.includes(r.nameZh)&&r.keywords.includes(r.nameEn)&&r.keywords.length>=5);ok(r.notice.length>=16&&r.sourceKind==='original'&&r.license==='BoxStudio original');ok(r.width===40&&r.height===40);ok(Object.isFrozen(r)&&Object.isFrozen(a));ok(a.length>0);
 let count=0,commands=0,maxStroke=0;for(const p of a){count++;ok(typeof p.fill==='boolean'&&['nonzero','evenodd'].includes(p.rule));ok(Number.isFinite(p.stroke)&&p.stroke>=0&&p.stroke<=.1&&(p.fill||p.stroke>0));ok(p.cap==='round'&&p.join==='round');maxStroke=Math.max(maxStroke,p.stroke);ok(p.ops[0][0]==='M');let started=false,drew=false;for(const [op,...coords] of p.ops){commands++;ok(Object.hasOwn(arity,op)&&coords.length===arity[op]);ok(coords.every(n=>Number.isFinite(n)&&n>=0&&n<=1),'normalized control points '+r.id);if(op==='M')started=true;else{ok(started);if(op!=='Z')drew=true;}}ok(drew);}
 const b=bounds(a);ok(b.every(Number.isFinite)&&b[0]>=.02&&b[1]>=.02&&b[2]<=.98&&b[3]<=.98,'actual analytic painted bounds including stroke '+r.id);ok(b[2]-b[0]>.45&&b[3]-b[1]>.45,'sufficient visible occupied optical grid '+r.id);
 const el={icon:r.id,w:40,h:40};eq(handlingParamsV72(el),{});eq(handlingPrimitivesV73(el),a,'all outputs share original native primitive source');const svg=handlingSvgV72(el),pdf=handlingPdfV72(el,8,8,100,72/25.4).join('\n');ok(svg.includes('data-handling-art="v95"')&&!/<(?:image|text|use)\b/i.test(svg)&&!/(?:NaN|Infinity|url\()/i.test(svg),'actual native monochrome SVG');ok(pdf.includes('0 0 0 1 K')&&pdf.includes('0 0 0 1 k')&&!/(?:NaN|Infinity)/.test(pdf),'actual native single K PDF');
 result.push({id:r.id,nameZh:r.nameZh,nameEn:r.nameEn,category:r.category,paths:count,commands,maxStroke,bounds:b.map(x=>+x.toFixed(6)),vectorSha256:hash(JSON.stringify(a)),nativeSvgSha256:hash(svg)});
}
unique(result.map(r=>r.nativeSvgSha256),'actual merged renderer produces distinct SVG');
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
// Actual production SVG renderer at identical proportions, not hand-drawn sample art.
const cols=5,W=1560,cellW=296,cellH=151,top=118,H=top+Math.ceil(icons.length/cols)*cellH+20;
let content='<rect width="100%" height="100%" fill="#f5f6f8"/><text x="32" y="48" font-weight="700" fill="#18212f" font-size="30">BoxStudio · 50 原创储运标识</text><text x="32" y="78" fill="#526071" font-size="16">V95 · 原生单色矢量 / Native monochrome vectors · 非认证标签</text>';
icons.forEach((r,i)=>{const x=32+i%cols*cellW,y=top+Math.floor(i/cols)*cellH;const glyph=handlingSvgV72({icon:r.id,w:40,h:40});content+=`<g transform="translate(${x} ${y})"><rect width="280" height="137" rx="10" fill="white" stroke="#dde1e7"/><g transform="translate(16 15) scale(1.85)">${glyph}</g><g transform="translate(230 76) scale(.8)">${glyph}</g><text x="106" y="26" font-size="12" fill="#315cda">${esc(r.category)} · ${String(i+1).padStart(2,'0')}</text><text x="106" y="48" font-size="16" fill="#18212f" font-weight="600">${esc(r.nameZh.length>10?r.nameZh.slice(0,10)+'…':r.nameZh)}</text><text x="106" y="66" font-size="10.8" fill="#526071">${esc(r.nameEn.length>29?r.nameEn.slice(0,29)+'…':r.nameEn)}</text><text x="16" y="121" font-size="11" fill="#5f6d7d">${esc(r.id)}</text><text x="230" y="119" font-size="10" fill="#5f6d7d">32px</text></g>`;});
const contact=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Noto Sans CJK SC, sans-serif">${content}</svg>`;
await writeFile(out+'/original-contact-sheet.svg',contact);
await writeFile(out+'/model-results.json',JSON.stringify({status:'PASS',checks,total:icons.length,merged:HANDLING_SYMBOLS_V72.length,paths:result.reduce((n,r)=>n+r.paths,0),commands:result.reduce((n,r)=>n+r.commands,0),categories:Object.fromEntries([...new Set(icons.map(x=>x.category))].map(k=>[k,icons.filter(x=>x.category===k).length])),records:result},null,2));
console.log('PASS V95 original handling vectors:',checks,'assertions;',icons.length,'new distinct concepts,',result.reduce((n,r)=>n+r.paths,0),'native paths');
