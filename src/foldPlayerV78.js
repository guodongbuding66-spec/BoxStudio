import { createFoldClockV78, foldPlanV78, foldPhaseV78 } from './foldMotionV78.js';
import {iconV67} from './uiIconsV67.js';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function styles(){
 if(document.querySelector('[data-v94-structure-styles]'))return;
 const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./structureControlsV94.css',import.meta.url).href;link.dataset.v94StructureStyles='true';document.head.append(link);
}
export function mountFoldPlayerV78(host, { graph, proof, progress = 100, onCommit = () => {}, onFrame = () => {}, onInteraction=()=>{}, mini = false }) {
  styles();const plan = foldPlanV78(graph), d = document.createElement('section'); d.className = 'v78-fold-player v94-fold-player' + (mini ? ' compact' : ''); d.dataset.v78Player = mini ? 'sidebar' : 'stage';
  d.setAttribute('aria-label','折叠装配预览');
  const button=(attr,icon,label,inner='')=>`<button type="button" ${attr} title="${label}" aria-label="${label}">${iconV67(icon,18)}${inner}</button>`;
  const stages=[{progress:0,label:'展开'},...plan.phases.filter(p=>p.end<.9999).map(p=>({progress:Math.round(p.end*100),label:p.label})),{progress:100,label:'成型'}].sort((a,b)=>a.progress-b.progress);
  const uniqueStages=stages.filter((p,i)=>i===0||p.progress!==stages[i-1].progress);
  d.innerHTML = `<div class="v78-fold-heading"><b>折叠装配</b><span data-v78-phase aria-live="off"></span><output data-v78-percent aria-hidden="true" aria-live="off">${Math.round(progress)}%</output><label class="v115-fold-value" title="精确装配进度，输入后回车或离开输入框确认"><input data-v115-fold-number type="number" min="0" max="100" step="0.1" inputmode="decimal" aria-label="${mini?'侧栏':''}精确装配进度百分比" aria-invalid="false"><small aria-hidden="true">%</small></label></div>
    <div class="v94-fold-scrub"><input data-v78-progress aria-label="${mini ? '侧栏' : ''}折叠装配进度" type="range" min="0" max="100" step=".1" value="${progress}"><div class="v94-fold-ends" aria-hidden="true"><span>展开 0%</span><span>成型 100%</span></div></div>
    <div class="v78-fold-transport"><button type="button" data-v94-variant="solid" data-v78-play ${mini ? '' : 'data-v49-play'} aria-label="播放折叠动画" aria-pressed="false">${iconV67('play',18)}</button>${button('data-v78-direction aria-pressed="false"','reverse','切换为展开方向','<span data-v94-fold-direction>折叠</span>')}${button('data-v78-loop aria-pressed="false"','loop','往返循环')}${button('data-v78-fit','fit','适配视图')}${mini?'':button('data-v78-map aria-pressed="false"','dieline','2D 联动','<span>2D 联动</span>')}</div>
    <div class="v78-fold-settings"><label>速度<select data-v78-speed aria-label="折叠播放速度"><option value=".25">0.25×</option><option value=".5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></label><label>时长<select data-v78-duration aria-label="折叠动画时长"><option value="3000">3 秒</option><option value="5000" selected>5 秒</option><option value="8000">8 秒</option><option value="12000">12 秒</option></select></label></div>
    ${mini ? '' : `<nav class="v78-fold-phases" aria-label="装配阶段">${uniqueStages.map(p=>`<button type="button" data-v78-stage="${p.progress}" title="${esc(p.label)}" aria-pressed="false">${esc(p.label)}</button>`).join('')}</nav>`}
    <p class="v115-fold-status" data-v115-fold-status role="status" hidden></p><p data-v94-sequence-note hidden>正在查看高级折叠序列；拖动、输入进度或播放将返回通用装配预览。</p>`;
  host.append(d);
  const range = d.querySelector('[data-v78-progress]'), play = d.querySelector('[data-v78-play]'), phase = d.querySelector('[data-v78-phase]'), percent = d.querySelector('[data-v78-percent]'),direction=d.querySelector('[data-v78-direction]'),loop=d.querySelector('[data-v78-loop]');
  let previousLabel = '', previousPercent = '', previousRunning = null, previousDirection=null, sequence=false,dirty=false;
  const numeric=d.querySelector('[data-v115-fold-number]'),status=d.querySelector('[data-v115-fold-status]');
  const shown=v=>String(Math.round(v*10)/10);
  function numericSync(s){if(!dirty){const next=sequence?'':shown(s.progress);if(numeric.value!==next)numeric.value=next;const hint=sequence?'—':'';if(numeric.placeholder!==hint)numeric.placeholder=hint;if(numeric.getAttribute('aria-invalid')!=='false')numeric.setAttribute('aria-invalid','false');}}
  function note(text='',invalid=false){status.textContent=text;status.hidden=!text;numeric.setAttribute('aria-invalid',String(invalid));}
  function update(s){
      const stage=foldPhaseV78(plan,s.progress),text=sequence?'高级序列':!plan.edges.length?'未确认折线':s.progress===100?'成型预览':stage.id==='closed'?'折叠预览':stage.label,n=sequence?'—':Math.round(s.progress)+'%';
      if(range.value!==String(s.progress))range.value=String(s.progress);
      range.style.setProperty('--v94-fold-progress',s.progress+'%');range.setAttribute('aria-valuetext',sequence?'高级序列，通用进度待恢复':shown(s.progress)+'%，'+text);numericSync(s);
      if (text !== previousLabel) { phase.textContent = text; previousLabel = text; }
      if (n !== previousPercent) { percent.textContent = n; previousPercent = n; }
      if (s.running !== previousRunning) { play.innerHTML = iconV67(s.running?'pause':'play',18); play.setAttribute('aria-pressed', String(s.running));play.title=s.running?'暂停折叠动画':'播放折叠动画';play.setAttribute('aria-label',play.title);previousRunning = s.running; }
      if(previousDirection!==s.direction){direction.querySelector('[data-v94-fold-direction]').textContent=s.direction===1?'折叠':'展开';direction.title=s.direction===1?'当前折叠方向，点击切换为展开':'当前展开方向，点击切换为折叠';direction.setAttribute('aria-label',direction.title);direction.setAttribute('aria-pressed',String(s.direction===-1));previousDirection=s.direction;}
      loop.setAttribute('aria-pressed', String(s.loop));d.dataset.v94Running=String(s.running);d.dataset.v94Sequence=String(sequence);d.querySelector('[data-v94-sequence-note]').hidden=!sequence;
      for(const b of d.querySelectorAll('[data-v78-stage]'))b.setAttribute('aria-pressed',String(!sequence&&Math.abs(Number(b.dataset.v78Stage)-s.progress)<.05));
  }
  const clock = createFoldClockV78({ progress, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    onFrame(value) { proof()?.setProgress(value); onFrame(value); }, onCommit, onChange:update
  });
  const activate=()=>{onInteraction();sequence=false;dirty=false;note();proof()?.prepareMotionFrame?.();},seek=value=>{activate();clock.seek(value);},start=()=>{activate();clock.play();};
  play.onclick = () => { if(clock.getState().running)clock.pause();else start(); };
  range.oninput = () => {dirty=false;note();seek(Number(range.value));};
  const validNumeric=()=>numeric.value!==''&&numeric.validity.valid&&Number.isFinite(numeric.valueAsNumber);
  const discardNumeric=(message='')=>{dirty=false;numericSync(clock.getState());note(message);};
  function commitNumeric({blur=false}={}){
    if(!dirty)return;
    if(!validNumeric()){
      if(blur)discardNumeric('无效进度未应用；保留上一预览。');
      else note('输入 0–100，步进 0.1%；尚未更改。',true);
      return;
    }
    const value=numeric.valueAsNumber;dirty=false;note();seek(value);
  }
  numeric.onfocus=()=>{if(clock.getState().running)clock.pause();note();};
  numeric.oninput=()=>{dirty=true;note(validNumeric()?'':'输入 0–100，步进 0.1%；尚未更改。',!validNumeric());};
  numeric.onblur=()=>commitNumeric({blur:true});
  numeric.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();commitNumeric();}else if(e.key==='Escape'){e.preventDefault();discardNumeric();}};

  direction.onclick = () => clock.configure({ direction: -clock.getState().direction });
  loop.onclick = () => clock.configure({ loop: !clock.getState().loop });
  d.querySelector('[data-v78-speed]').onchange = e => clock.configure({ speed: Number(e.target.value) });
  d.querySelector('[data-v78-duration]').onchange = e => clock.configure({ durationMs: Number(e.target.value) });
  d.querySelector('[data-v78-fit]').onclick = () => { if(clock.getState().running)clock.pause(); proof()?.fitView?.(); };
  d.querySelectorAll('[data-v78-stage]').forEach(b => b.onclick = () => seek(Number(b.dataset.v78Stage)));
  d.querySelector('[data-v78-map]')?.addEventListener('click',e=>{const grid=host.closest('.v49-linked-grid');const visible=grid?.classList.toggle('v78-show-map');e.currentTarget.setAttribute('aria-pressed',String(Boolean(visible)));});
  const modeChange=e=>{if(mini||!d.isConnected)return;const next=e.detail?.mode==='sequence';if(next!==sequence){if(next&&clock.getState().running)clock.pause(false);sequence=next;update(clock.getState());}};
  if(!mini)window.addEventListener('boxstudio:v94-fold-mode',modeChange);
  const visibility = () => { if (document.hidden&&clock.getState().running) clock.pause(); }; document.addEventListener('visibilitychange', visibility);
  // Native buttons already respond to Space and Enter. Don't double-fire
  // their own click (or let Space on another transport button start playback).
  clock.configure({});
  return { ...clock, seek, play:start, plan, element: d, dispose() { clock.dispose(); document.removeEventListener('visibilitychange', visibility);window.removeEventListener('boxstudio:v94-fold-mode',modeChange); d.remove(); } };
}
