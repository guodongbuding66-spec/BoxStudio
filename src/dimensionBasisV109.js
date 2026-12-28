// A reading never mutates the die. Only an explicit, sample-bounded reinterpretation
// changes the three original engine inputs. V88 owns all measured allowance data.
import {generateGeometry} from './geometry.js';
import {setLegacyModeV88} from './legacyCalibrationV88.js';
import {dielineDocumentFromStateV38} from './dielineCadV38.js';
import {buildDielineSvgV38} from './productionExportV38.js';
const axes=['L','W','H'],keys=['length','width','height'],r=n=>Math.round(n*1000)/1000;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export const BASIS_NAMES_V109=Object.freeze({manufacturing:'折线基准',internal:'内尺寸估算',external:'外尺寸估算'});
export const formatBasisV109=(v,unit='mm')=>unit==='in'?String(Math.round(v/25.4*1e6)/1e6):String(r(v));
function get(s){if(!['mailer-150010','side-seal-rsc'].includes(s?.template))throw Error('仅支持原生 150010 飞机盒和侧封 RSC。');const g=generateGeometry(s);if(g.physicalWindowV89?.status==='invalid')throw Error('请先修正无效物理开窗，再核对折线。');return {g,m:g.legacyMeasurementV88};}
export function basisReadingV109(s,basis='manufacturing'){
 const {g,m}=get(s);if(!Object.hasOwn(BASIS_NAMES_V109,basis))throw Error('未知尺寸基准。');
 if(basis!=='manufacturing'&&!m.calibration.active)throw Error('未找到有效的同工艺实测样本，不能换算成品内外尺寸。');
 const values=basis==='manufacturing'?m.basis:basis==='internal'?m.inside:m.external;
 const p=g.panelMap,rect=(id,k,h)=>({id,k,h,x:p[id].x,y:p[id].y,w:p[id].w,height:p[id].h});
 const refs=s.template==='mailer-150010'?[rect('base','L',true),rect('base','W',false),rect('front','H',false)]:[rect('front','L',true),rect('left','W',true),rect('front','H',false)];
 return{basis,values:{...values},reference:{...m.basis},references:refs,active:m.calibration.active,sample:m.calibration.active?m.calibration.label:null,reason:m.calibration.reason,mode:m.mode};
}
export function planBasisChangeV109(s,target,policy='equivalent'){
 const {m}=get(s);if(!Object.hasOwn(BASIS_NAMES_V109,target)||!['equivalent','reinterpret'].includes(policy))throw Error('未知操作。');
 const targetRead=basisReadingV109(s,target),currentBasis={...m.basis},source={...m.display};
 let next=setLegacyModeV88(s,m,target);
 if(policy==='reinterpret'){
  if(!m.calibration.active)throw Error('保留数字重建刀版需要有效实测样本。');
  for(let i=0;i<3;i++){const k=axes[i];next[keys[i]]=r(Number(s[keys[i]])+source[k]-targetRead.values[k]);}
 }
 const checked=get(next).m;
 if(m.calibration.active&&!checked.calibration.active)throw Error(checked.calibration.reason);
 if(axes.some((k,i)=>Math.abs(checked.raw[k]-next[keys[i]])>.00051))throw Error('换算超出原生刀版范围，未应用。');
 const expected=policy==='equivalent'?currentBasis:source,actual=policy==='equivalent'?checked.basis:checked.display;
 if(axes.some(k=>Math.abs(expected[k]-actual[k])>.00051))throw Error('所选目标超出当前盒型可验证的尺寸范围。');
 return {next,source,sourceMode:m.mode,target,policy,before:currentBasis,after:{...checked.basis},inputAfter:{...checked.display},geometryChanged:axes.some(k=>Math.abs(currentBasis[k]-checked.basis[k])>.00051)};
}
export function basisProofV109(s,basis='manufacturing',unit='mm'){
 if(!['mm','in'].includes(unit))throw Error('未知显示单位。');
 const read=basisReadingV109(s,basis),doc=dielineDocumentFromStateV38({structure:s}),w=doc.width,h=doc.height;
 const scale=Math.max(w,h)/85,pad=scale*2.4,head=scale*6.8,foot=scale*5.4,W=w+2*pad,H=h+head+foot;
 const num=formatBasisV109,txt=(v)=>num(v,unit),v=(x)=>r(x);
 const net=buildDielineSvgV38(doc,{includeZones:false}).replace(/^.*?<svg[^>]*>/s,'').replace(/<\/svg>$/,'').replace(/ id="layer-([^"]+)"/g,' class="sheet-$1"').replace(/ vector-effect="non-scaling-stroke"/g,'');
 // Mark actual crease/cut spans only. Whole-box measured differences do not locate
 // individual inner and outer walls; avoid inventing where those surfaces sit.
 const arrows=read.references.map(({id,k,h:horizontal,x,y,w:pw,height:ph})=>{
  let a,b;if(horizontal){a=[x,y+.42*ph];b=[x+pw,a[1]];}else{a=[x+pw*(k==='W'?.76:.25),y];b=[a[0],y+ph];}
  const dx=horizontal?1:0,dy=horizontal?0:1,leg=Math.min(scale*1.05,(horizontal?pw:ph)*.20),wing=leg*.39;
  const arrow=(p,dir)=>'M '+[v(p[0]+dir*dx*leg-dy*wing),v(p[1]+dir*dy*leg+dx*wing)].join(' ')+' L '+p.map(v).join(' ')+' L '+[v(p[0]+dir*dx*leg+dy*wing),v(p[1]+dir*dy*leg-dx*wing)].join(' ');
  const cx=(a[0]+b[0])/2,cy=(a[1]+b[1])/2;return '<g data-axis="'+k+'" data-panel="'+id+'" data-span-mm="'+read.reference[k]+'" data-value-mm="'+read.values[k]+'"><path d="M '+a.map(v).join(' ')+' L '+b.map(v).join(' ')+' '+arrow(a,1)+' '+arrow(b,-1)+'" fill="none" stroke="#2352a0" stroke-width="'+v(scale*.25)+'"/><text transform="translate('+v(cx)+' '+v(cy)+')'+(!horizontal?' rotate(-90)':'')+'" text-anchor="middle" dy="-.32em" font-weight="650" font-size="'+v(scale*1.95)+'" stroke="#fff" stroke-width="'+v(scale*.58)+'" paint-order="stroke fill" fill="#17396e">'+k+' '+txt(read.values[k])+'</text></g>';
 }).join('');
 const label=BASIS_NAMES_V109[basis],title='尺寸核对稿 · '+label,summary=axes.map(k=>k+' '+txt(read.values[k])).join('   /   ')+' '+unit;
 return{...read,svg:'<svg xmlns="http://www.w3.org/2000/svg" width="'+v(W)+'mm" height="'+v(H)+'mm" viewBox="0 0 '+v(W)+' '+v(H)+'" font-family="sans-serif" role="img" aria-label="'+title+'" data-proof-only="dimension-basis-v109"><title>'+title+' · '+summary+'</title><rect width="100%" height="100%" fill="white"/><style>.sheet-CUT path{stroke:#495667;stroke-width:'+v(scale*.14)+'}.sheet-CREASE path{stroke:#a26528;stroke-width:'+v(scale*.13)+';stroke-dasharray:'+v(scale*.8)+' '+v(scale*.45)+'}</style><text x="'+pad+'" y="'+v(scale*2.4)+'" font-size="'+v(scale*1.65)+'" fill="#18212f" font-weight="700">'+title+'</text><text x="'+pad+'" y="'+v(scale*4.8)+'" font-size="'+v(scale*1.4)+'" fill="#36516d">'+s.template+' · '+summary+'</text><g transform="translate('+pad+' '+head+')">'+net+arrows+'</g><g font-size="'+v(scale*1.1)+'" fill="#384b60"><text x="'+pad+'" y="'+v(H-scale*2.95)+'">箭头定位实际面板。估算值不是单侧壁面位置；原生刀线不含标注。</text><text x="'+pad+'" y="'+v(H-scale*1.05)+'">核对用，不作生产刀版。'+(basis!=='manufacturing'?' 样本：'+esc(read.sample):' 尺寸为名义刀版基准。')+'</text></g></svg>'};
}
