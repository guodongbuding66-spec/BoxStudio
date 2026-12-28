// Read compatibility only. The portable v1 schema does not identify a producing release.
// These 21 exact IDs are disjoint from the public catalogue. Never alias by label.
import {EXTRA_HANDLING_SYMBOLS_V82,HANDLING_ART_V82} from './compatibility/preview37/handlingArtworkV82.js';
const records=new Map(EXTRA_HANDLING_SYMBOLS_V82.map(s=>[s.id,s]));
export const preview37RecordV109=id=>typeof id==='string'?records.get(id):undefined;
export const preview37PrimitivesV109=id=>preview37RecordV109(id)?HANDLING_ART_V82[id]:undefined;
export function preview37SummaryV109(state){
 const elements=state?.markFacesV74?['front','side'].flatMap(face=>face===state.activeMarkFaceV74?state.elements||[]:state.markFacesV74[face]?.elements||[]):state?.elements||[];
 const legacy=elements.filter(e=>e?.type==='icon'&&preview37RecordV109(e.icon));
 return {objects:legacy.length,symbols:new Set(legacy.map(e=>e.icon)).size};
}
