import {STRUCTURE_AUDITED_V101} from './structureRevisionV101.js';
import {assertAuditedStructureExportV101} from './structureProductionGateV101.js';
import {buildStructuralTopologyV39,topologyProductionGateV39} from './structuralTopologyV39.js';
import {productionStateFromTopologyV39} from './productionPdfV39.js';
export function applyDielineV77(state,doc){
 if(state.structure?.windowV89!=null)throw Error('结构开窗的孔拓扑暂不支持通用 CAD 重构；请在画板参数的物理开窗面板修改/移除，原尺寸刀版仍可单独导出。');
 if(STRUCTURE_AUDITED_V101.includes(state.structure?.template)){assertAuditedStructureExportV101(state,{doc});throw Error('此结构的原生修订及实际面板折叠关系不能用通用 CAD 自动重构；请使用结构参数，或另存独立刀版重新核对。');}
 if((state.structure?.template==='four-panel-sleeve'&&state.structure.sleeveCornerV110!=null)||doc?.metadata?.facetedSleeveV110)throw Error('倒角封套的 45° 铰链不能用通用直角 CAD 替换。请在结构参数编辑，或另存独立刀版。');
 if((state.structure?.template==='display-tray'&&state.structure.displayFrontV108!=null)||doc?.metadata?.slopedDisplayV108)throw Error('低前沿斜边托的四段短粘角铰链不能用通用 CAD 替换。请在结构参数编辑，或另存独立刀版。');
 if(state.structure?.template==='tapered-glue-tray'||doc?.metadata?.taperedTrayV93)throw Error('斜壁托盘的真实斜铰链不能由通用 CAD 假定直角重构；请在结构参数编辑，或另存独立刀版。');
 const topology=buildStructuralTopologyV39(state,{doc}),gate=topologyProductionGateV39(state,topology);
 if(!topology.ok||!gate.ok)throw new Error('请先检查刀版：'+[...topology.errors,...gate.errors].map(e=>e.detail||e.code).slice(0,3).join('；'));
 const result=productionStateFromTopologyV39(state,topology);
 if(result.reconciled.orphaned.length)throw new Error('修改后有图文失去所属面，请先在刀版面板映射中确认。');
 const next=result.state;next.dielineV38=structuredClone(topology.doc);next.page='editor';next.editorTab='Structure';next.foldProgress=100;next.topologyV39.graph=structuredClone(topology.graph);return next;
}
