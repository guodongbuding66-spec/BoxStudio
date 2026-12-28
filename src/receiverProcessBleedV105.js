// Derive the positive-bleed process ledger from the actual renderer's native
// clip counters and the independently validated V104 source geometry.
export function receiverProcessBleedV105(rec,objects,resources,copies){
 if(!rec||rec.actualBleedMm===0)return null;
 const geo=rec.bleedV104,n=objects.filter(o=>!o.critical).length;
 if(!Number.isFinite(rec.actualBleedMm)||rec.actualBleedMm<=0||!geo||geo.actualBleedMm!==rec.actualBleedMm||geo.authoredInkOnly!==true||geo.physicalCutUnchanged!==true||
    geo.cores?.length!==4||geo.cores.some(o=>!Number.isFinite(o?.boundsMm?.w)||!Number.isFinite(o?.boundsMm?.h)||o.boundsMm.w<1||o.boundsMm.h<1)||
    resources.receiverClipOperations!==objects.length||(resources.receiverOuterBleedOperations||0)!==n||
    (resources.receiverOuterRingOperations||0)!==n||!Number.isSafeInteger(copies)||copies<1)throw Error('四插孔正出血：实绘墨水、无墨核心或原生外延裁切次数不符。');
 return{schema:'boxstudio.receiver-process-bleed-v105',actualBleedMm:rec.actualBleedMm,
  coreCount:4,minimumRequiredCoreMm:1,authoredInkOnly:true,physicalCutUnchanged:true,
  sourceOuterClipOperations:n,sourceTrimIsolationOperations:n,
  printedOuterClipOperations:n*copies,printedTrimIsolationOperations:n*copies};
}
