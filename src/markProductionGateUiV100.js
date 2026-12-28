// Presentation only: callers pass actual shared preflight results. This
// module does not implement, weaken, or duplicate any production rule.
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const label=face=>face==='front'?'正唛':face==='side'?'侧唛':'项目 / 数据';
const key=issue=>JSON.stringify([issue.severity,issue.code,issue.face,issue.elementId,issue.message]);
export function masterMarkBadgeV100(fixed){
 return fixed?'<aside class="v100-master-badge" data-v100-master-mode role="note"><b>主唛生产模板</b><span>固定运输规则 · 正侧唛共同核验</span><small>产地、目的国、尺寸/重量单位按已选模板固定。仅修改可编辑业务数据。</small></aside>':'';
}
export function markGateHtmlV100(report,pdfReport,{master=false}={}){
 const errors=report.errors||[],warnings=report.warnings||[],pdfErrors=pdfReport.errors||[],pdfWarnings=pdfReport.warnings||[],seen=new Set(),all=[];
 for(const [issues,pdfOnly] of [[errors,false],[warnings,false],[pdfErrors,true],[pdfWarnings,true]])for(const item of issues){const id=key(item);if(seen.has(id))continue;seen.add(id);all.push({...item,pdfOnly});}
 const blocked=!!pdfErrors.length,nonPdfBlocked=!!errors.length;
 return `<section class="v67-preflight v100-gate ${blocked||nonPdfBlocked?'error':'ok'}" data-v100-production-gate aria-labelledby="v100-gate-summary"><div class="v100-gate-title"><span class="v100-gate-dot" data-blocked="${blocked||nonPdfBlocked}" aria-hidden="true"></span><div><b id="v100-gate-summary">${blocked||nonPdfBlocked?'印刷输出存在阻止项':'当前印前检查通过'}</b><small>${master?'主唛模式 · 两面共享规则':'当前画板及实际生产规则'}</small></div><span data-v100-gate-count>${all.filter(i=>i.severity==='error').length} 阻止 · ${all.filter(i=>i.severity!=='error').length} 提示</span></div><div class="v100-gate-formats"><span>SVG / PNG 检查 <b>${errors.length?errors.length+' 阻止':'通过'}</b></span><span>PDF 检查 <b>${pdfErrors.length?pdfErrors.length+' 阻止':'通过'}</b></span></div><p>文件下载时会重新核验真实数据与字体。存在阻止项时不生成相应印刷文件；JSON 项目备份仍可下载。通过不是实物印刷或法规认证。</p>${all.length?`<div class="v100-gate-issues" role="list" aria-label="实际预检问题">${all.map((item,i)=>`<article role="listitem" class="v100-issue" data-v100-issue-severity="${esc(item.severity||'warning')}"><div><span class="v100-issue-label">${item.severity==='error'?'阻止':'提示'} · ${label(item.face)}${item.pdfOnly?' · PDF':''}</span><p>${esc(item.message)}</p></div>${item.face||item.elementId||item.severity==='error'?`<button type="button" data-v100-issue-jump="${i}" data-v100-issue-face="${esc(item.face||'')}" data-v100-issue-element="${esc(item.elementId||'')}" title="切换到相应画板或可编辑数据">${item.elementId?'定位对象':item.face?'查看画板':'查看数据'} →</button>`:''}</article>`).join('')}</div>`:'<small>实际固定规格、变量、几何外接框及编码规则当前无阻止项。输出仍须通过相应格式检查。</small>'}</section>`;
}
