// Historical browser fixtures intentionally contain demonstration shipping marks
// which do not necessarily satisfy modern registered-ink preflight. Keep those
// fixtures and their UI tests intact. The positive export witness is explicitly
// the independently selected synthetic artwork, on the identical 0427 structure.
import {buildProductionPdf,buildDxf} from '../src/export.js';
import {buildSingleArtworkSvgV86} from '../src/imposedArtworkV86.js';
import {artworkPdfFromSvgV87} from '../src/artworkPdfV87.js';
import {auditReceiverPdfBytesV103} from '../src/receiverPdfBytesV103.js';
import {defaultsForTemplate,generateGeometry} from '../src/geometry.js';
export function requireLegacyReceiverRefusalR33(state){
 const original=JSON.stringify(state);let refusal='';
 try{buildProductionPdf(state);}catch(e){refusal=String(e.message);}
 if(!/四个真实插孔/.test(refusal)||JSON.stringify(state)!==original)throw Error('Old combined 0427 PDF must explicitly refuse the four physical slots without changing the project.');
 return refusal;
}
export async function registeredArtworkR33(state,artwork){
 const original=JSON.stringify(state);const candidate=structuredClone(state);
 candidate.elements=structuredClone(artwork);candidate.hiddenGroups={};
 if(!candidate.elements.length)throw Error('Explicit registered artwork witness must contain the real authored elements.');
 requireLegacyReceiverRefusalR33(candidate);
 const structure=buildDxf(candidate),registered=buildSingleArtworkSvgV86(candidate),pdf=await artworkPdfFromSvgV87(registered);
 const receiver=registered.report.receiverSlotsV102,report=pdf.report;
 if(receiver?.slots.length!==4||receiver?.clipRule!=='evenodd'||report.resources.receiverClipOperations!==artwork.length||report.objects.length!==artwork.length||!report.inkOnly||report.actualBleedMm!==0||report.structuralLines||pdf.bytes.length<=1000||buildDxf({...candidate,elements:[]})!==structure)throw Error('Four-slot native SVG/PDF registration, ink-only output or structural DXF mismatch.');
 const audit=await auditReceiverPdfBytesV103(pdf.bytes,receiver,report);
 if(audit.fullReceiverClipOperations!==artwork.length||JSON.stringify(state)!==original)throw Error('Actual four-hole native PDF byte count or source immutability mismatch.');
 return {svg:registered.svg,pdf:pdf.bytes,dxf:structure,report,receiver,audit,candidate};
}
export function ordinaryImageOrFillR33(source,original){
 const s=structuredClone(source);s.structure=defaultsForTemplate('straight-tuck-end');s.hiddenGroups={};s.dielineV38=null;s.topologyV39=null;
 const panel=generateGeometry(s.structure).panelMap.front;
 const art=structuredClone(original);art.panelId=panel.id;
 if(art.type==='image'){art.x=8;art.y=8;art.w=30;art.h=15;}
 else if(art.type==='production-polygon'){art.x=0;art.y=0;art.w=panel.w;art.h=panel.h;art.points=[[0,0],[panel.w,0],[panel.w,panel.h],[0,panel.h]];}
 s.elements=[art];return buildProductionPdf(s);
}
