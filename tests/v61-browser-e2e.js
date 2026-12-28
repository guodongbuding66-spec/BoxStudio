import {requireLegacyReceiverRefusalR33,registeredArtworkR33,ordinaryImageOrFillR33} from './receiver-legacy-export-r33.js';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const waitFor=async(fn,label,timeout=45000)=>{const end=Date.now()+timeout;while(Date.now()<end){try{const v=fn();if(v)return v}catch{}await sleep(50)}throw new Error(`Timeout: ${label}`)};
const signal=async(kind,text)=>{try{await fetch(`/__v61_${kind}__`,{method:'POST',body:text})}catch{}};
try{
  const api=await waitFor(()=>window.BoxStudioV61,'V0.61 API',30000);await waitFor(()=>document.querySelector('[data-v61-studio]'),'Artwork Workspace');
  if(!window.BoxStudioV60)throw new Error('V0.60 image workflow not mounted with V0.61.');
  const panelSelect=document.querySelector('[data-v61-panel]'),panelId=panelSelect?.value;if(!panelId)throw new Error('No target panel in Artwork Workspace.');
  if(document.querySelector('[data-v61-studio]').dataset.controlsOpen==='false')document.querySelector('[data-v61-controls]').click();
  {
    const color=document.querySelector('[data-v61-color]');color.value='#0f766e';color.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-v61-apply]')?.click();
  }
  {
    const fill=api.getState().elements.find(e=>e.v61PanelFill&&e.panelId===panelId);if(!fill||fill.fillColor!=='#0f766e')throw new Error('Panel fill did not reach the current editor state.');
    const poly=await waitFor(()=>document.querySelector(`#designSvg [data-v61-panel-fill="${CSS.escape(panelId)}"]`),'2D panel fill');if(poly.getAttribute('fill')!=='#0f766e')throw new Error('2D panel color mismatch.');
    const [{buildLinkedWorkspaceModelV49},{buildArtworkAtlas},{buildTextureProofModel}]=await Promise.all([import('../src/linkedWorkspaceV49.js'),import('../src/panelArtwork.js'),import('../src/threeArtworkProof.js')]);const state=api.getState(),linked=buildLinkedWorkspaceModelV49(state),atlas=buildArtworkAtlas(state,linked.review.geo);if(!atlas.plans.some(p=>p.panelId===panelId&&p.commands.some(c=>c.type==='polygon'&&c.fillColor==='#0f766e')))throw new Error('Panel color missing from Artwork Atlas.');const proof=buildTextureProofModel(state,linked.review.geo,linked.review.graph);if(!proof.atlas.plans.some(p=>p.panelId===panelId&&p.commands.some(c=>c.type==='polygon')))throw new Error('Panel color missing from 3D proof atlas.');
    const color=document.querySelector('[data-v61-color]');color.value='#1d4ed8';color.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-v61-all]')?.click();
  }
  {
    const [{buildLinkedWorkspaceModelV49},{printablePanelsV61},{buildProductionPdf}]=await Promise.all([import('../src/linkedWorkspaceV49.js'),import('../src/artworkStudioV61.js'),import('../src/export.js')]);let state=api.getState(),linked=buildLinkedWorkspaceModelV49(state),expected=printablePanelsV61(linked.review.geo).length,stats=api.getStats();if(stats.styledPanels!==expected)throw new Error(`Apply-all mismatch ${stats.styledPanels}/${expected}`);if(!state.elements.filter(e=>e.v61PanelFill).every(e=>e.fillColor==='#1d4ed8'))throw new Error('Apply-all color mismatch.');
    api.setView('2d');await waitFor(()=>document.body.dataset.v61ArtworkView==='2d','2D view mode');const mini=document.querySelector('[data-v58-mini3d]');if(mini&&!mini.hidden&&getComputedStyle(mini).display!=='none')throw new Error('Mini 3D should be hidden in 2D mode.');api.setView('split');await waitFor(()=>document.body.dataset.v61ArtworkView==='split','split mode');await waitFor(()=>document.querySelector('[data-v58-mini3d]'),'split live 3D');
    if(!document.querySelector('[data-v61-tool="image"]')||!document.querySelector('#v60ArtworkFile'))throw new Error('Logo/Image handoff to V0.60 missing.');
    document.querySelector('[data-v61-tool="marks"]')?.click();await waitFor(()=>document.querySelector('[data-v58-marks-studio]'),'Shipping Mark Studio shortcut');state=api.getState();if(state.elements.filter(e=>e.v61PanelFill).length!==expected)throw new Error('Panel colors were lost when switching to Marks.');document.querySelector('.tabbar [data-tab="Design"]')?.click();await waitFor(()=>document.querySelector('[data-v61-studio]'),'return to Artwork Workspace');if(api.getStats().styledPanels!==expected)throw new Error('Panel colors were lost after returning from Marks.');
    const active=api.getState(),fills=active.elements.filter(e=>e.v61PanelFill);
    requireLegacyReceiverRefusalR33(active);
    const native=await registeredArtworkR33(active,fills);if(native.report.resources.vectors<fills.length||!native.svg.includes('#1d4ed8'))throw new Error('The real panel-color edits must reach registered vector SVG/PDF.');
    const pdf=ordinaryImageOrFillR33(active,fills[0]);if(pdf.length<1000)throw new Error('Supported no-hole combined PDF failed after Artwork Workspace edits.');
    const isMobile=window.innerWidth<=500;if(isMobile&&document.documentElement.scrollWidth>window.innerWidth+4)throw new Error(`Mobile overflow ${document.documentElement.scrollWidth}>${window.innerWidth}`);const text=`PASS V0.61 panel styling through 2D/3D/production, live core state, Artwork Workspace quick tools, 2D+3D views, Marks handoff, explicit old 0427 refusal, registered native vector RGB/SVG + structure DXF, no-hole combined PDF, mobile=${isMobile} panels=${expected}`;document.body.dataset.pass=text;await signal('pass',text);
  }
}catch(error){const text=`FAIL ${error?.stack||error}`;document.body.dataset.fail=text;await signal('fail',text);throw error;}
