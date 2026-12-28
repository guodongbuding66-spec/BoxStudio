import {guideTargetsV85} from './boxGroupsV85.js';
import {visualRectV82,solvePlacementV82} from './snapPlacementV82.js';
import {resolveElementRect} from './geometry.js';
import {isPackageNoticeVisible} from './variables.js';
function boxRect(e,g){const r=resolveElementRect(e,g);return visualRectV82({...e,x:r.absX,y:r.absY});}
// Fixed panel=true for new artwork and the image editor. The regular move tool may re-anchor across folds.
export function boxPlacementV82(state,g,el,dx,dy,tolerance,{skip=false,fixed=false}={}){
 const b=boxRect(el,g),p=g.panelMap[el.panelId];
 if(!b||!p)return{dx,dy,guides:[]};
 const targets=state.elements.filter(e=>e.id!==el.id&&!e.hidden&&!state.hiddenGroups?.[e.group]&&!e.v61PanelFill&&g.panelMap[e.panelId]&&(e.type!=='notice'||isPackageNoticeVisible(state.variables))).map(e=>boxRect(e,g)).concat(Object.values(g.panelMap).map(p=>({...p,frame:true})),guideTargetsV85(state,g));
 const limits=fixed?{x:[-el.x,Math.max(-el.x,p.w-el.w-el.x)],y:[-el.y,Math.max(-el.y,p.h-el.h-el.y)]}:{};
 return solvePlacementV82(b,targets,dx,dy,{tolerance,enabled:state.smartGuidesV77!==false&&!skip,limits});
}
export function boxSnapInsertV82(state,g,tolerance){
 const el=state.elements.find(e=>e.id===state.selectedId);
 if(!el||el.locked||el.v61PanelFill||!['text','notice','image','icon','shape'].includes(el.type))return;
 const delta=boxPlacementV82(state,g,el,0,0,tolerance,{fixed:true});
 el.x+=delta.dx;el.y+=delta.dy;
}
export function boxToleranceV82(svg,g){
 // Independent of screen zoom, CSS viewbox letterboxing or browser scaling.
 const m=svg?.getScreenCTM?.();return m&&Math.hypot(m.a,m.b)>0?6/Math.hypot(m.a,m.b):1.6;
}
