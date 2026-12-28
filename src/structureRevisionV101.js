// R20 corrected corrugated topology is opt-in by exact versioned new-project
// defaults. No historical project (even if missing a field) is migrated by
// merely loading it, editing a dimension, or inspecting a thumbnail.
export const STRUCTURE_REVISED_V101=Object.freeze(['fefco-0427','fefco-0203']);
export const STRUCTURE_AUDITED_V101=Object.freeze([...STRUCTURE_REVISED_V101,'auto-lock-bottom']);
export function structureRevisionV101(s){
 if(!STRUCTURE_REVISED_V101.includes(s?.template))return null;
 if(!Object.hasOwn(s,'topologyRevisionV101'))return 'legacy';
 if(s.topologyRevisionV101!==1)throw Error('此盒型的结构修订版本无效；请恢复原工程备份或从盒型库新建。');
 return 'revised';
}
export function newTopologyDefaultsV101(s){if(STRUCTURE_REVISED_V101.includes(s.template))s.topologyRevisionV101=1;return s;}
export function mergeStructureDefaultsV101(defaults,input={}){
 const s={...defaults,...input};
 // A full existing structure declares its own template. Missing version
 // in that record means legacy, never the current new-template default.
 if(STRUCTURE_REVISED_V101.includes(s.template)&&input.template===s.template&&!Object.hasOwn(input,'topologyRevisionV101'))delete s.topologyRevisionV101;
 return s;
}
