import { STORAGE_KEY } from '../src/model.js';
import { generateGeometry } from '../src/geometry.js';
import { dielineDocumentFromStateV38 } from '../src/dielineCadV38.js';
const win=window,doc=document;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function waitFor(fn,label,timeout=12000){const end=Date.now()+timeout;while(Date.now()<end){try{const v=fn();if(v)return v}catch{}await sleep(50)}throw new Error(`Timed out: ${label}`)}
function assert(ok,msg){if(!ok)throw new Error(msg)}
async function signal(path,detail){await fetch(`${path}?${path.includes('fail')?'message':'detail'}=${encodeURIComponent(detail)}`).catch(()=>{})}
try{
  await waitFor(()=>win.BoxStudioV40?.freeAccess,'BoxStudioV40 bootstrap');
  const shell=await waitFor(()=>doc.querySelector('.workspace.v40-shell'),'V0.40 editor shell');
  assert(doc.title==='BoxStudio V0.40','title was not upgraded to V0.40');
  assert(doc.body.dataset.v40Free==='true','free-access marker missing');
  assert(doc.body.dataset.v40ApprovalRequired==='false','approval must not gate default workflow');
  assert(shell.querySelector('.v40-mode-panel'),'left mode panel missing');
  assert(shell.querySelector('.v40-rightdeck'),'right 3D/inspector deck missing');
  assert(doc.querySelector('.v40-project-context')?.innerText.trim(),'project context missing from top bar');
  const preview=shell.querySelector('.v40-preview-content');assert(preview&&!preview.hidden,'3D Preview must be the default persistent right deck');
  assert(shell.querySelector('[data-v40-right="preview"]')?.classList.contains('active'),'3D Preview tab must start active');
  assert(doc.querySelector('.v40-top-controls [data-v40-view="split"]'),'Split control missing');
  const hosted=doc.querySelector('#v36OpenHosted');if(hosted)assert(win.getComputedStyle(hosted).display==='none','Hosted/RBAC launcher must not be in default editor flow');

  (await waitFor(()=>doc.querySelector('.v40-top-controls [data-v40-action="preflight"]'),'Preflight top control')).click();
  await waitFor(()=>doc.querySelector('.tabbar [data-tab="Preflight"]')?.classList.contains('active'),'Preflight tab');
  assert(doc.body.innerText.includes('Quality check')||doc.body.innerText.includes('Preflight'),'Preflight did not render');
  (await waitFor(()=>doc.querySelector('.v40-top-controls [data-v40-action="export"]'),'Export top control after redraw')).click();
  await waitFor(()=>doc.querySelector('.tabbar [data-tab="Export"]')?.classList.contains('active'),'Export tab');
  await waitFor(()=>doc.querySelector('[data-v40-production-pdf]'),'free production export control');
  assert(doc.querySelector('.v40-mode-panel').innerText.includes('No paywall'),'free export policy is not visible');

  (await waitFor(()=>doc.querySelector('.tabbar [data-tab="Structure"]'),'Structure tab after redraw')).click();
  const length=await waitFor(()=>doc.querySelector('[data-v40-structure="length"]'),'V0.40 structure mirror');
  const original=win.BoxStudioEditor.getState(),before=Number(length.value),after=before+7.5;
  const modify=(input,n)=>{input.value=String(n);input.dispatchEvent(new Event('change',{bubbles:true}));};
  const field=k=>waitFor(()=>doc.querySelector('[data-v40-structure="'+k+'"]'),'V0.40 '+k);
  const stored=()=>JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}');
  modify(length,after);
  await waitFor(()=>Math.abs(stored().structure?.length-after)<.001,'mirrored structure persistence');
  const current=win.BoxStudioEditor.getState();assert(current.structure.length===after,'length must commit in the live editor as well as storage');
  const oldGeometry=generateGeometry(original.structure),newGeometry=generateGeometry(current.structure);assert(newGeometry.panelMap.front.w-oldGeometry.panelMap.front.w===7.5&&newGeometry.panelMap.back.w-oldGeometry.panelMap.back.w===7.5&&newGeometry.width-oldGeometry.width===15,'both RSC length panels and actual native unfolded width must follow the parameter');
  await waitFor(()=>doc.querySelector('.v40-project-context')?.textContent.includes(String(after)),'persisted dimension shown in project context');
  const nextLength=await field('length');modify(nextLength,0);
  await waitFor(()=>nextLength.getAttribute('aria-invalid')==='true'&&doc.querySelector('[data-v40-structure-status]')?.textContent.trim(),'invalid size reports rejection');
  assert(win.BoxStudioEditor.getState().structure.length===after&&stored().structure.length===after,'invalid size must not silently clamp or overwrite the drawing');
  for(const k of ['width','height','thickness']){
   const input=await field(k),n=Number(input.value)+(k==='thickness'?.25:5);modify(input,n);await waitFor(()=>Math.abs(stored().structure?.[k]-n)<.001&&Math.abs(win.BoxStudioEditor.getState().structure[k]-n)<.001,'mirrored '+k+' commit');
  }
  const withCad=win.BoxStudioEditor.getState();withCad.dielineV38=dielineDocumentFromStateV38(withCad);withCad.dielineV38.nodes[0].x+=.25;win.BoxStudioEditor.commitState(withCad);
  const blocked=await field('length');modify(blocked,after+5);
  await waitFor(()=>blocked.getAttribute('aria-invalid')==='true'&&doc.querySelector('[data-v40-structure-status]')?.textContent.includes('已编辑刀版'),'edited CAD prevents implicit regeneration');
  assert(JSON.stringify(stored().dielineV38)===JSON.stringify(withCad.dielineV38)&&stored().structure.length===after,'edited knife-line draft must be preserved byte for byte in state');
  win.BoxStudioEditor.commitState({...withCad,dielineV38:null});
  const restoredLength=await field('length');assert(Number(restoredLength.value)===after,'valid canonical parameter remains readable');

  const cad=await waitFor(()=>doc.querySelector('[data-v40-open-cad]'),'Dieline CAD launcher');cad.click();
  await waitFor(()=>doc.querySelector('#boxstudio-v38-cad'),'Dieline CAD open');
  (await waitFor(()=>doc.querySelector('#boxstudio-v38-cad [data-v38-action="close"]'),'Dieline CAD close control')).click();
  await waitFor(()=>!doc.querySelector('#boxstudio-v38-cad'),'Dieline CAD close');

  (await waitFor(()=>doc.querySelector('.v40-top-controls [data-v40-view="split"]'),'Split top control after redraw')).click();
  await waitFor(()=>doc.querySelector('#boxstudio-v35-review'),'2D/3D review open');
  (await waitFor(()=>doc.querySelector('#boxstudio-v35-review #v35Close'),'2D/3D close control')).click();
  await waitFor(()=>!doc.querySelector('#boxstudio-v35-review'),'2D/3D review close');

  const detail=`PASS free=true approval=false shell=4-zone preview=persistent structure=${before}->${after} cad=ok split=ok export=anonymous all-dimensions=ok invalid=blocked edited-cad=preserved`;
  doc.getElementById('log').textContent=detail;doc.body.dataset.v40E2e='pass';await signal('/__v40_pass__',detail);
}catch(error){const detail=`FAIL ${error?.stack||error}`;doc.getElementById('log').textContent=detail;doc.body.dataset.v40E2e='fail';await signal('/__v40_fail__',detail);throw error}
