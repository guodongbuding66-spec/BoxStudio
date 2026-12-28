export function versionNumber(text=''){
  const match=String(text).match(/V?(\d+)\.(\d+)(?:\.(\d+))?/i);
  return match?Number(match[1])*1000000+Number(match[2])*1000+Number(match[3]||0):-1;
}
// Historical UI modules must neither downgrade the product nor write identical DOM.
export function setUiVersion(version,doc=document){
  const brand=doc.querySelector('.brand small');
  const badges=Array.from(doc.querySelectorAll('.brand [data-v67-version]'));
  const current=Math.max(versionNumber(doc.title),versionNumber(brand?.textContent),...badges.map(node=>versionNumber(node.textContent)),...Array.from(doc.querySelectorAll('.brand [data-v65-version],.brand [data-v64-version]'),node=>versionNumber(node.textContent)));
  if(versionNumber(version)<current)return false;
  let changed=false;
  // Local candidate packages have their own source identity; a normal
  // public Git build has no candidate marker and keeps the usual product badge.
  const round=doc.querySelector('meta[name="boxstudio-candidate-round"]')?.content;
  const validRound=/^[1-9]\d{0,4}$/.test(round||'');
  const label=validRound?version+' · R'+round:version;
  if(brand&&brand.textContent!==label){brand.textContent=label;changed=true}
  for(const badge of badges)if(badge.textContent!==label){badge.textContent=label;changed=true}
  const title=`BoxStudio ${label}`+(validRound?' 本地候选':'');
  if(doc.title!==title){doc.title=title;changed=true}
  return changed;
}
