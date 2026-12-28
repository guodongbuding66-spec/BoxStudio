import {
  V39_TOPOLOGY_SCHEMA,
  buildStructuralTopologyV39 as buildEngineTopologyV39,
  reconcileArtworkToTopologyV39 as reconcileEngineArtworkV39,
  topologyProductionGateV39 as engineProductionGateV39,
} from './structuralTopologyEngineV39.js';

export { V39_TOPOLOGY_SCHEMA };

function safeTopology(topology){
  const unresolved=new Set();
  const issues=(topology?.issues||[]).map(item=>{
    if(item.code!=='PANEL_REMAP_REVIEW')return item;
    for(const id of item.panels||[])unresolved.add(id);
    return{...item,severity:'error',code:'PANEL_REMAP_REQUIRED',detail:`Explicit panel identity review is required before production. ${item.detail}`};
  });
  const panelIdMap={...(topology?.panelIdMap||{})};
  for(const id of unresolved)delete panelIdMap[id];
  const errors=issues.filter(x=>x.severity==='error'),warnings=issues.filter(x=>x.severity==='warning');
  return{...topology,panelIdMap,issues,errors,warnings,ok:errors.length===0,stats:{...(topology?.stats||{}),errors:errors.length,warnings:warnings.length,unresolvedPanels:unresolved.size}};
}

export function buildStructuralTopologyV39(state,options={}){
  const topology=buildEngineTopologyV39(state,options);
  if(state?.structure?.windowV89!=null||options.doc?.metadata?.physicalWindowV89){const item={severity:'error',code:'PHYSICAL_WINDOW_REBUILD_UNSUPPORTED',detail:'真实开窗暂不支持通用 CAD 面重构；请使用原参数化结构刀版。'};topology.issues.push(item);}
  if((state?.structure?.template==='four-panel-sleeve'&&state.structure.sleeveCornerV110!=null)||options.doc?.metadata?.facetedSleeveV110)topology.issues.push({severity:'error',code:'FACETED_SLEEVE_REBUILD_UNSUPPORTED',detail:'倒角封套有 45° 折角，通用直角 CAD 重建不能保留；请使用参数化刀版。'});
  if((state?.structure?.template==='display-tray'&&state.structure.displayFrontV108!=null)||options.doc?.metadata?.slopedDisplayV108)topology.issues.push({severity:'error',code:'SLOPED_DISPLAY_REBUILD_UNSUPPORTED',detail:'低前沿斜边陈列托的短粘角铰链不得用通用 CAD 自动重构；请使用参数化刀版。'});
  if(state?.structure?.template==='tapered-glue-tray'||options.doc?.metadata?.taperedTrayV93)topology.issues.push({severity:'error',code:'TAPERED_TRAY_REBUILD_UNSUPPORTED',detail:'斜壁托盘实际斜铰链不得用通用 CAD 直角重构；使用参数化刀线与独立图文配准输出。'});
  return safeTopology(topology);
}

export function reconcileArtworkToTopologyV39(state,topology){
  return reconcileEngineArtworkV39(state,safeTopology(topology));
}

export function topologyProductionGateV39(state,topology){
  return engineProductionGateV39(state,safeTopology(topology));
}
