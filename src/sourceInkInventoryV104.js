// Document source RGB inventory from actual registered native SVG. No ICC
// conversion, masks rendered, pixel sampling, inferred plate coverage or ink claims.
import {parseInkXmlV87} from './artworkPdfGeometryV87.js';
const MAX_COLORS=256,MAX_VISITS=350000,MAX_OBJECTS=10000;
const geom=new Set(['path','rect','polygon','polyline','circle','ellipse','line']);
const ignored=new Set(['clipPath','mask','metadata','defs','linearGradient','radialGradient','stop']);
const rgb=value=>{if(typeof value!=='string')return null;let s=value.toLowerCase().trim();if(s==='black')s='#000';if(s==='white')s='#fff';if(/^#[0-9a-f]{3}$/.test(s))s='#'+[...s.slice(1)].map(c=>c+c).join('');return /^#[0-9a-f]{6}$/.test(s)?s:null;};
const ref=s=>/^url\(#([\w:.-]+)\)$/.exec(String(s))?.[1];
const href=s=>/^#([\w:.-]+)$/.exec(String(s))?.[1];
export function sourceInkInventoryV104(svg,report){
 const status={schema:'boxstudio.source-rgb-inventory-v104',scope:'actual-registered-svg-source-declarations-not-coverage',status:'unsupported',colorSpace:'RGB-source-only',registeredObjectCount:0,colors:[],distinctColors:0,colorsTruncated:false,objectsWithImages:0,objectsWithGradients:0,objectsWithMasks:0,objectsWithUnknownPaint:0,unknownReferences:0,outputInkCoverageVerified:false};
 try{
  if(!report?.registered||!Array.isArray(report.objects)||report.objects.length>MAX_OBJECTS||report.errors?.length||!report.objects.length)throw Error('无完整原生注册图文。');
  const root=parseInkXmlV87(svg);if(root.attrs['data-boxstudio-layer']!=='print-artwork-only')throw Error('不是独立印刷 SVG。');
  const ids=new Map();const index=n=>{if(n.attrs.id){if(ids.has(n.attrs.id))throw Error('原生 ID 重复。');ids.set(n.attrs.id,n);}for(const c of n.children)index(c);};index(root);
  const layer=ids.get('v86-source-artwork');if(!layer||layer.children.length!==report.objects.length||layer.children.some((e,i)=>e.attrs['data-v86-source-id']!==report.objects[i]?.id))throw Error('实际图文与注册对象不同。');
  const colors=new Map();let visits=0;
  for(const [i,o]of report.objects.entries()){
   const source=ids.get('v86-object-'+(i+1));if(source?.tag!=='g')throw Error('缺少注册源图元。');
   const used=new Map(),flags={image:false,gradient:false,mask:false,unknown:false,refs:0};
   function visit(n,p,chain=[]){
    if(++visits>MAX_VISITS||chain.length>64)throw Error('源图文清单超出核验预算。');
    if(ignored.has(n.tag))return;
    const a=n.attrs;if(a.mask)flags.mask=true;
    const st={fill:a.fill??p.fill,stroke:a.stroke??p.stroke,color:a.color??p.color};
    const add=(v,kind)=>{if(v==='none'||v==='transparent')return;const c=rgb(v==='currentColor'||v==='currentcolor'?st.color:v);if(c){const r=used.get(c)||{fill:0,stroke:0,gradientStop:0};r[kind]++;used.set(c,r);return true;}return false;};
    function gradient(g,seen=[]){
     if(!g||!['linearGradient','radialGradient'].includes(g.tag)||seen.includes(g)){flags.refs++;flags.unknown=true;return;}
     flags.gradient=true;
     const stops=g.children.filter(c=>c.tag==='stop');
     if(!stops.length){const gref=href(g.attrs.href??g.attrs['xlink:href']);if(gref)gradient(ids.get(gref),[...seen,g]);else{flags.unknown=true;flags.refs++;}return;}
     for(const s of stops)if(!add(s.attrs['stop-color']??'#000000','gradientStop'))flags.unknown=true;
    }
    function paint(value,kind){if(value==='none'||value==='transparent')return;const gr=ref(value);if(gr)gradient(ids.get(gr));else if(!add(value,kind))flags.unknown=true;}
    if(n.tag==='image'){flags.image=true;return;}
    if(n.tag==='use'){const to=ids.get(href(a.href??a['xlink:href']));if(!to||chain.includes(to)){flags.refs++;flags.unknown=true;return;}visit(to,st,[...chain,to]);return;}
    if(geom.has(n.tag)){if(n.tag!=='line')paint(st.fill,'fill');paint(st.stroke,'stroke');}
    else if(n.tag!=='g'&&n.tag!=='svg'){flags.unknown=true;return;}
    for(const c of n.children)visit(c,st,chain);
   }
   visit(source,{fill:'#000000',stroke:'none',color:'#000000'},[source]);
   for(const [hex,r]of used){const row=colors.get(hex)||{hex,objectCount:0,fillUses:0,strokeUses:0,gradientStopUses:0};row.objectCount++;row.fillUses+=r.fill;row.strokeUses+=r.stroke;row.gradientStopUses+=r.gradientStop;colors.set(hex,row);}
   status.objectsWithImages+=+flags.image;status.objectsWithGradients+=+flags.gradient;status.objectsWithMasks+=+flags.mask;status.objectsWithUnknownPaint+=+flags.unknown;status.unknownReferences+=flags.refs;
  }
  status.registeredObjectCount=report.objects.length;status.distinctColors=colors.size;status.colorsTruncated=colors.size>MAX_COLORS;status.colors=[...colors.values()].sort((a,b)=>b.objectCount-a.objectCount||a.hex.localeCompare(b.hex)).slice(0,MAX_COLORS);
  status.status=(status.objectsWithUnknownPaint||status.objectsWithImages||status.objectsWithMasks||status.colorsTruncated)?'partial-source-inventory':'source-declarations-inventoried';return status;
 }catch(e){return {...status,colors:[],distinctColors:0,status:'unsupported',reason:String(e.message).slice(0,160)};}
}
