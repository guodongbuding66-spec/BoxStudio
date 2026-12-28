// UI-only processing legend. Never reused as an export-layer serializer.
// Values deliberately match the actual v107 native preview patterns.
export const NATIVE_LINE_LEGEND_V114=Object.freeze([
 {kind:'CUT',label:'裁切',color:'#273448',dash:''},
 {kind:'CREASE',label:'压痕',color:'#315cda',dash:'3 2'},
 {kind:'PERF',label:'虚切',color:'#a14a10',dash:'2 2'},
 {kind:'GLUE',label:'粘接',color:'#176447',dash:'5 2 1 2'}
].map(Object.freeze));
export const FALLBACK_LINE_LEGEND_V114=Object.freeze([
 {kind:'BLEED',label:'出血参考',color:'#176447',dash:'2 3',notDrawn:true},
 {kind:'CUT',label:'裁切',color:'#1f2830',dash:''},
 {kind:'CREASE',label:'压痕',color:'#c36a6a',dash:'4 3'}
].map(Object.freeze));
const item=r=>'<li data-v114-line="'+r.kind+'"'+(r.notDrawn?' data-v114-not-drawn="true"':'')+'><svg viewBox="0 0 38 12" width="38" height="12" aria-hidden="true"><line x1="2" y1="6" x2="36" y2="6" stroke="'+r.color+'" stroke-width="1.8" stroke-linecap="butt"'+(r.dash?' stroke-dasharray="'+r.dash+'"':'')+'/></svg><span class="v114-line-label">'+r.label+' <b>'+r.kind+'</b></span><small data-v114-count="'+r.kind+'">'+(r.notDrawn?'此图未显示':'')+'</small></li>';
export function lineLegendV114(native=false){
 const rows=native?NATIVE_LINE_LEGEND_V114:FALLBACK_LINE_LEGEND_V114;
 return '<section class="v59-line-legend v114-die-legend" data-v114-legend="'+(native?'native':'fallback')+'" aria-label="刀线加工类型图例"><header><strong>刀线图例</strong><button type="button" data-v114-mono aria-pressed="false" aria-label="单色刀线核查">单色核查</button></header><ul>'+rows.map(item).join('')+'</ul><small class="v114-legend-note">'+(native?'边数来自当前真实刀线；单色仅用于核查，不改变生产图纸。':'简化预览只显示裁切和压痕；出血参考未绘。')+'</small></section>';
}
export function bindLineLegendV114(stage,nativeNet){
 const legend=stage.querySelector('[data-v114-legend]');if(!legend)return;
 const mono=legend.querySelector('[data-v114-mono]');mono.onclick=()=>{const on=mono.getAttribute('aria-pressed')!=='true';mono.setAttribute('aria-pressed',String(on));stage.dataset.v114Monochrome=String(on);};
 const refresh=()=>{const svg=nativeNet?.querySelector('svg'),fallback=nativeNet?null:stage.querySelector('.v59-stage-canvas svg');for(const node of legend.querySelectorAll('[data-v114-count]')){
  const kind=node.dataset.v114Count;if(kind==='BLEED')continue;
  const group=svg?.querySelector('[data-line-type="'+kind+'"]'),count=svg?(group?.querySelectorAll('path[data-edge-id]').length??0):fallback?(kind==='CUT'?fallback.querySelectorAll('.cut').length:kind==='CREASE'?fallback.querySelectorAll('.crease').length:0):null;
  const text=count==null?'—':count+' 条';
  if(node.textContent!==text)node.textContent=text;
 }};
 // The native net is replaced on parameter updates or inspection sweeps;
 // observe just this container, not the whole document.
 const target=nativeNet||stage.querySelector('.v59-stage-canvas');if(target)new MutationObserver(refresh).observe(target,{childList:true,subtree:true});
 refresh();
}
