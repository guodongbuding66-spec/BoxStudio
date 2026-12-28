import {contactLabelsV101,pointLabelsV101} from './cutDiagnosticsV101.js';
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fix=v=>Number(v).toFixed(3);
const at=i=>`X ${fix(i.pointMm.x)} · Y ${fix(i.pointMm.y)} mm`;
const title=i=>`${contactLabelsV101[i.contactKind]}：${i.edgeIds.join(' × ')}`;
const guidance={crossing:'选择一条刀线，修改端点或线型，直到两线不再交叉。',touch:'请核对两个端点的拓扑连接；仅坐标相同不代表共用节点。',overlap:'请检查重复刀线并保留正确轮廓。标记位于重合段中点。',tolerance:'容差内邻近并非精确交点，请核对两线端点间距。'};
export const keyV101=i=>JSON.stringify(i.edgeIds);
export const pageSizeV101=6;
export function diagnosticPanelV101(issues,locks,active,page,show){
 if(!issues.length&&!locks.length)return '';
 const start=page*pageSizeV101,list=issues.slice(start,start+pageSizeV101),pages=Math.ceil(issues.length/pageSizeV101),chosen=issues.find(i=>keyV101(i)===active);
 return `<section class="v101-diag-panel" aria-label="刀线诊断" data-v101-panel>
 <div class="v101-diag-head"><strong><i aria-hidden="true"></i>刀线诊断</strong><span>${issues.length?issues.length+' 处刀线冲突':''}${issues.length&&locks.length?' · ':''}${locks.length?locks.length+' 项结构阻断':''}</span>
 ${issues.length?`<button data-v101-show aria-pressed="${show}">${show?'隐藏':'显示'}标记</button>`:''}${chosen?`<button data-v101-reset>查看全图</button>`:''}</div>
 ${issues.length?`<div class="v101-diag-list" aria-label="定位刀线" data-v101-issue-list>${list.map((i,j)=>`<button data-v101-locate="${start+j}" aria-pressed="${active===keyV101(i)}" aria-label="定位 ${esc(title(i))}，${esc(at(i))}"><b>${String(start+j+1).padStart(2,'0')}</b><span>${esc(i.edgeIds.join(' × '))}</span></button>`).join('')}${pages>1?`<div class="v101-pager"><button data-v101-prev ${page===0?'disabled':''}>上一页</button><small>${page+1} / ${pages}</small><button data-v101-next ${page+1===pages?'disabled':''}>下一页</button></div>`:''}</div>`:''}
 ${chosen?`<div class="v101-diag-story" role="status"><strong>${esc(contactLabelsV101[chosen.contactKind])}</strong> · ${pointLabelsV101[chosen.contactKind]} <b>${at(chosen)}</b><br>${guidance[chosen.contactKind]} <span>仅屏幕标记，不打印。</span></div><div class="v101-diag-edit">${chosen.edgeIds.map((id,k)=>`<button data-v101-inspect="${k}">检查 ${esc(id)}</button>`).join('')}</div>`:issues.length?`<small>选择编号以定位两条刀线。修正前不能导出生产文件。</small>`:''}
 ${locks.length?`<details class="v101-lock-audit"><summary>${locks.some(i=>i.code==='AUTOLOCK_MECHANISM_UNVERIFIED')?'锁底机理未验证':'箱型尺寸不适用'} · 查看阻断依据</summary>${locks.map(i=>`<div><b>${esc(i.title||i.code)}</b><p>${esc(i.detail)}</p></div>`).join('')}</details>`:''}</section>`;
}
export function diagnosticMarkersV101(issues,active,page,show){if(!show)return '';return `<g class="v101-diag-overlay" aria-label="屏幕上的刀线问题标记">${issues.slice(page*pageSizeV101,(page+1)*pageSizeV101).map((i,j)=>{const k=page*pageSizeV101+j;return `<g data-v101-marker="${k}" class="v101-diag-marker" role="button" tabindex="0" aria-label="定位 ${esc(title(i))}" aria-pressed="${keyV101(i)===active}" transform="translate(${i.pointMm.x} ${i.pointMm.y})"><g data-v101-fixed><circle class="v101-hit" r="15"/><path d="M -5 0 H 5 M 0 -5 V 5"/><path class="v101-callout" d="M 2 -2 L 13 -14"/><circle class="v101-number" cx="17" cy="-17" r="10"/><text x="17" y="-13.4">${k+1}</text></g></g>`;}).join('')}</g>`;}
