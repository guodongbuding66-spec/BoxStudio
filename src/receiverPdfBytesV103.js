// Narrow independent verifier for BoxStudio's native PDF 1.7 serializer.
// Reads actual bytes via conventional xref offsets, not renderer metadata.
// It is not a general PDF parser, RIP, PDF/X certification or color proof.
import {parsePathV87,pathPdfV87} from './artworkPdfGeometryV87.js';
import {packageShaV81} from './projectPackageV81.js';
const stop=m=>{throw Error('四插孔实际 PDF 核验：'+m);},latin=b=>new TextDecoder('latin1').decode(b);
const MAX=96*1024*1024,ICC_MAX=8*1024*1024;
async function inflate(data,limit){
 if(typeof DecompressionStream==='undefined')stop('浏览器无法核验原生压缩流。');
 const r=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate')).getReader(),parts=[];let size=0;
 try{while(true){const step=await r.read();if(step.done)break;size+=step.value.byteLength;if(size>limit){await r.cancel();stop('原生流数据超过核验上限。');}parts.push(step.value);}}
 catch(e){stop('原生 Flate 流无法核验：'+e.message);}
 const out=new Uint8Array(size);let pos=0;for(const p of parts){out.set(p,pos);pos+=p.length;}return out;
}
const occurrences=(txt,sub)=>{let n=0,pos=0;while((pos=txt.indexOf(sub,pos))>=0){n++;pos+=sub.length;}return n;};
function parseNativePdf(input){
 if(!(input instanceof Uint8Array)||input.length<100||input.length>MAX||latin(input.subarray(0,8))!=='%PDF-1.7')stop('不支持的原生 PDF 字节。');
 const tail=latin(input.subarray(Math.max(0,input.length-512))),start=/startxref\n(\d+)\n%%EOF\n$/.exec(tail);if(!start)stop('缺少单一原生 xref。');const xref=+start[1];if(!Number.isSafeInteger(xref)||xref<15||xref>=input.length)stop('xref 偏移超界。');
 const lines=latin(input.subarray(xref)).split('\n'),count=/^0 (\d+)$/.exec(lines[1]||'');const n=+(count?.[1]||0);if(lines[0]!=='xref'||!Number.isInteger(n)||n<6||n>20001||lines[2]!=='0000000000 65535 f '||lines[n+2]!=='trailer'||lines[n+4]!=='startxref'||+lines[n+5]!==xref||lines[n+6]!=='%%EOF'||lines.length!==n+8)stop('非 BoxStudio 单一原生 xref 表。');
 const trailer=/^<< \/Size (\d+) \/Root (\d+) 0 R \/Info (\d+) 0 R >>$/.exec(lines[n+3]||'');if(!trailer||+trailer[1]!==n)stop('xref 尾部不一致。');
 const offsets=[0];for(let id=1;id<n;id++){const m=/^(\d{10}) 00000 n $/.exec(lines[id+2]||'');if(!m||+m[1]<=offsets[id-1]||+m[1]>=xref)stop('原生对象偏移无效。');offsets.push(+m[1]);}
 const get=id=>{
  if(!Number.isInteger(id)||id<=0||id>=n)stop('PDF 原生对象无效。');const a=offsets[id],b=offsets[id+1]??xref,head=id+' 0 obj\n',end='\nendobj\n';
  if(latin(input.subarray(a,a+head.length))!==head||latin(input.subarray(b-end.length,b))!==end)stop('原生对象边界不符。');
  const body=input.subarray(a+head.length,b-end.length),preview=latin(body.subarray(0,Math.min(body.length,2*1024*1024))),marker=preview.indexOf('\nstream\n');
  if(marker<0)return{dict:latin(body),data:null};
  const dict=preview.slice(0,marker),offset=marker+8,len=/\/Length (\d+) >>$/.exec(dict),size=+(len?.[1]||-1);
  if(!len||!Number.isSafeInteger(size)||size<0||offset+size>body.length||!['\nendstream','endstream'].includes(latin(body.subarray(offset+size))))stop('原生流长度不符。');
  return{dict,data:body.subarray(offset,offset+size)};
 };
 return{get,count:n,root:+trailer[2]};
}
const ref=(dict,key)=>{const m=new RegExp('/'+key+' (\\d+) 0 R').exec(dict);if(!m)stop('缺少 '+key+' 的原生引用。');return +m[1];};
async function stream(obj,limit){
 if(!obj.data)stop('原生内容流缺失。');
 const f=/\/Filter \/(\w+)/.exec(obj.dict);
 if(f&&f[1]!=='FlateDecode')stop('不支持的原生内容压缩类型。');
 if(f)return inflate(obj.data,limit);
 if(obj.data.length>limit)stop('原生流过大。');return obj.data;
}
export async function auditReceiverPdfBytesV103(pdf,receiver,renderer,profile=null){
 const raw=parseNativePdf(pdf),catalog=raw.get(raw.root).dict;
 if(!/\/Type \/Catalog\b/.test(catalog))stop('原生 Catalog 不符。');
 const pages=raw.get(ref(catalog,'Pages')).dict,k=/\/Kids \[(\d+) 0 R\]/.exec(pages);if(!k||!/\/Count 1\b/.test(pages))stop('不是已核验的单张原生页。');
 const page=raw.get(+k[1]).dict,content=latin(await stream(raw.get(ref(page,'Contents')),4*1024*1024)),x=/\/XObject << \/(X\d+) (\d+) 0 R >>/.exec(page);
 if(!x||occurrences(content,'/'+x[1]+' Do')!==1||/\b(?:rg|RG|k|K|f|f\*|S)\b/.test(content))stop('实际页必须只引用一个原生图文源 Form，不能叠加白底或其它内容。');
 const form=raw.get(+x[2]);if(!/\/Subtype \/Form\b/.test(form.dict))stop('实际页未引用原生 Form。');
 const body=latin(await stream(form,MAX)),seq=pathPdfV87(parsePathV87(receiver.clipPathD))+'\nW* n',count=occurrences(body,seq);
 if(count<1||count!==renderer?.resources?.receiverClipOperations)stop('实际 Form 中完整外环+四孔原生 W* 裁切次数或坐标不同。');
 let bleedBytes=null;
 if(receiver.bleedV104){
  const b=receiver.bleedV104,n=renderer.objects?.filter(o=>!o.critical).length,outer=occurrences(body,pathPdfV87(parsePathV87(b.outerBleedPathD))+'\nW n'),ring=occurrences(body,pathPdfV87(parsePathV87(b.outerRingPathD))+'\nW* n');
  if(!Number.isSafeInteger(n)||outer!==n||ring!==n||outer!==(renderer.resources?.receiverOuterBleedOperations||0)||ring!==(renderer.resources?.receiverOuterRingOperations||0))stop('实际 Form 中外围出血路径与原始 CUT 隔离环次数或坐标不同。');
  bleedBytes={actualBleedMm:receiver.actualBleedMm,outerBleedOperations:outer,outerRingOperations:ring,coreCount:b.cores.length};
 }
 let iccSha=null,iccBytes=0,mode='rgb';
 if(profile){
  mode='icc-cmyk';
  const icc=/\/BS88CMYK \[\/ICCBased (\d+) 0 R\]/.exec(form.dict);
  if(!icc||!/\/BS88CMYK (?:cs|CS)\b/.test(body)&&!(renderer.technicalCodesKOnly&&renderer.technicalCodePolicy?.objectCount===count))stop('实际原生 Form 缺少所选 ICCBased 过程色引用。');
  const o=raw.get(+icc[1]);if(!/\/N 4\b/.test(o.dict)||!/\/Alternate \/DeviceCMYK\b/.test(o.dict))stop('实际 ICC 嵌入不是四通道输出。');
  const bytes=await stream(o,ICC_MAX);if(bytes.length<128||latin(bytes.subarray(16,20))!=='CMYK'||latin(bytes.subarray(36,40))!=='acsp')stop('实际嵌入 ICC 字节头无效。');
  iccSha=await packageShaV81(bytes);iccBytes=bytes.length;
  if(iccSha!==profile.sha256||iccSha!==renderer.profileSha256||/(?:^|\s)(?:rg|RG)(?:\s|$)/.test(body))stop('原生过程色实际 ICC SHA-256 不匹配或混入未核验 RGB 画笔。');
  if(renderer.technicalCodesKOnly&&renderer.technicalCodePolicy?.objectCount>0){
   if(!/(?:^|\n)0 0 0 1 k(?:\n|$)/.test(body)||!/(?:^|\n)0 0 0 0 k(?:\n|$)/.test(body))stop('实际单 K 技术码或零墨挖空命令缺失。');
   let knockout=false;for(let j=1;j<raw.count;j++){const v=raw.get(j);if(!v.data&&/\/Type \/ExtGState\b/.test(v.dict)&&/\/OP false \/op false \/OPM 0\b/.test(v.dict))knockout=true;}
   if(!knockout)stop('实际原生挖空状态未找到。');
  }
 }else if(/\/BS88CMYK \[\/ICCBased/.test(form.dict))stop('RGB 交接不能夹带过程色 ICC。');
 return{schema:'boxstudio.receiver-pdf-bytes-v103',status:'verified-native-bytes',mode,sourceFormObject:+x[2],fullReceiverClipOperations:count,iccSha256:iccSha,iccByteCount:iccBytes,...(bleedBytes?{bleedBytesV104:bleedBytes}:{}),pdfX:false,physicalPressVerified:false};
}
