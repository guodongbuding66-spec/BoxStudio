// Original BoxStudio geometric artwork. No downloaded artwork, tracing, or third-party logo.
// Normalized native cubic/line path records feed SVG, PDF and actual folded texture renderers.
const path=(ops,{stroke=0,fill=true,rule='nonzero'}={})=>({ops,stroke,fill,rule,cap:'round',join:'round'});
const poly=points=>path([['M',...points[0]],...points.slice(1).map(p=>['L',...p]),['Z']]);
const line=(ops,stroke=.025)=>path(ops,{stroke,fill:false});
const circle=(x,y,r)=>[['M',x+r,y],['C',x+r,y+r*.55228475,x+r*.55228475,y+r,x,y+r],['C',x-r*.55228475,y+r,x-r,y+r*.55228475,x-r,y],['C',x-r,y-r*.55228475,x-r*.55228475,y-r,x,y-r],['C',x+r*.55228475,y-r,x+r,y-r*.55228475,x+r,y],['Z']];
const rotate=(x,y,a)=>[.5+(x-.5)*Math.cos(a)-(y-.5)*Math.sin(a),.5+(x-.5)*Math.sin(a)+(y-.5)*Math.cos(a)];
const radial=(points,n)=>Array.from({length:n},(_,i)=>poly(points.map(([x,y])=>rotate(x,y,2*Math.PI*i/n))));
const designs=[
 ['brand-ridge','层峦等高','茶礼 山脉 地貌 雕刻',[
  path([['M',.04,.73],['C',.26,.64,.32,.19,.52,.2],['C',.72,.21,.79,.64,.96,.52],['L',.96,.64],['C',.79,.75,.67,.34,.52,.35],['C',.36,.36,.27,.81,.04,.83],['Z']]),
  line([['M',.04,.91],['C',.25,.88,.40,.45,.55,.49],['C',.72,.54,.77,.82,.96,.74]],.027),
  line([['M',.25,.93],['C',.43,.8,.5,.63,.59,.66],['C',.72,.69,.79,.88,.96,.86]],.019),
  path(circle(.76,.17,.075))
 ]],
 ['brand-seed','芽线印记','茶礼 植物 种子',[
  path([['M',.5,.13],['C',.17,.35,.15,.6,.5,.87],['C',.83,.6,.83,.35,.5,.13],['Z'],['M',.5,.25],['C',.67,.43,.65,.59,.5,.75],['C',.35,.59,.33,.43,.5,.25],['Z']],{rule:'evenodd'}),
  // Central silhouette is separated by two carved outer leaves.
  line([['M',.11,.52],['C',.04,.32,.19,.17,.37,.12],['M',.89,.52],['C',.96,.32,.81,.17,.63,.12]],.026)
 ]],
 ['brand-veil','水雾绸缎','护理 香氛 曲线 丝带',[
  ...Array.from({length:5},(_,i)=>{const d=i*.12;return line([['M',.09,.2+d],['C',.32,.02+d,.49,.34+d,.7,.18+d],['C',.8,.11+d,.88,.11+d,.93,.19+d]],i===2?.049:.022);}),
  path(circle(.19,.09,.033)),path(circle(.82,.91,.033))
 ]],
 ['brand-petal','花窗印记','护理 花瓣 对称',[
  ...radial([[.5,.43],[.42,.24],[.5,.07],[.58,.24]],4),
  path(circle(.5,.5,.065)),line(circle(.5,.5,.43),.017)
 ]],
 ['brand-module','折面模组','工业 数码 模块 网格',[
  poly([[.09,.09],[.44,.09],[.44,.24],[.24,.24],[.24,.48],[.09,.48]]),
  poly([[.91,.91],[.56,.91],[.56,.76],[.76,.76],[.76,.52],[.91,.52]]),
  poly([[.52,.09],[.91,.09],[.91,.44],[.76,.44],[.76,.24],[.52,.24]]),
  poly([[.48,.91],[.09,.91],[.09,.56],[.24,.56],[.24,.76],[.48,.76]]),
  poly([[.5,.31],[.69,.5],[.5,.69],[.31,.5]])
 ]],
 ['brand-register','工序节拍','工业 精密 网格',[
  ...[.13,.28,.43,.58,.73].map((x,i)=>poly([[x,.16],[x+.076,.16],[x+.076,.77-i*.087],[x,.77-i*.087]])),
  line([['M',.09,.87],['L',.91,.87]],.035),path(circle(.88,.16,.04))
 ]],
 ['brand-orbit','星轨刻线','礼品 宇宙 星轨',[
  ...[.41,.31,.18].map(r=>line(circle(.5,.5,r),.017)),
  ...radial([[.5,.025],[.52,.17],[.5,.25],[.48,.17]],8),path(circle(.5,.5,.075)),
  path(circle(.72,.28,.04)),path(circle(.35,.64,.028))
 ]],
 ['brand-aster','四向星芒','礼品 星形 雕版',[
  ...radial([[.5,.08],[.55,.34],[.5,.46],[.45,.34]],8),
  line(circle(.5,.5,.43),.016),path(circle(.5,.5,.035))
 ]]
];
export const BRAND_ARTWORK_CATALOG_V86=Object.freeze(designs.map(([id,label,keywords])=>Object.freeze({id,label,category:'原创品牌',style:'original',keywords:keywords.split(' '),author:'BoxStudio 原创几何',license:'BoxStudio 原创 · 可免费用于包装设计',source:'/assets/brand-v86/SOURCES.txt'})));
export const BRAND_ARTWORK_PATHS_V86=Object.freeze({...Object.fromEntries(designs.map(([id,, ,paths])=>[id,Object.freeze(paths)])),'brand-band':Object.freeze([poly([[0,0],[1,0],[1,1],[0,1]])])});
