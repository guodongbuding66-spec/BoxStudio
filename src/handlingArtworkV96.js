// R15: eight genuinely distinct, supplementary original shipping cues.
// No coordinates/assets from the supplied EPS/AI/SVG files or any logo.
// Identical optical scale and native vector contract to V95.
const records=[],vectors=Object.create(null);
function path(spec,stroke=4.5,fill=false){
 const words=spec.trim().split(/\s+/),ops=[];
 for(let i=0;i<words.length;){const op=words[i++],n={M:2,L:2,C:6,Z:0}[op];if(n===undefined)throw Error('Invalid V96 opcode');const p=words.slice(i,i+n).map(Number);if(p.length!==n||p.some(v=>!Number.isFinite(v)||v<0||v>100))throw Error('Invalid V96 coords');i+=n;ops.push(Object.freeze([op,...p.map(x=>Math.round(x*1e4)/1e6)]));}
 return Object.freeze({ops:Object.freeze(ops),fill,rule:'nonzero',stroke:stroke/100,cap:'round',join:'round'});
}
const S=(d,w=4.5)=>path(d,w),F=d=>path(d,0,true);
const rect=(x,y,w,h,line=4.5)=>S(`M ${x} ${y} L ${x+w} ${y} L ${x+w} ${y+h} L ${x} ${y+h} Z`,line);
const line=(x,y,X,Y,w=4.5)=>S(`M ${x} ${y} L ${X} ${Y}`,w);
const roundRect=(x,y,w,h,r=7,line=4.5)=>S(`M ${x+r} ${y} L ${x+w-r} ${y} C ${x+w} ${y} ${x+w} ${y} ${x+w} ${y+r} L ${x+w} ${y+h-r} C ${x+w} ${y+h} ${x+w} ${y+h} ${x+w-r} ${y+h} L ${x+r} ${y+h} C ${x} ${y+h} ${x} ${y+h} ${x} ${y+h-r} L ${x} ${y+r} C ${x} ${y} ${x} ${y} ${x+r} ${y} Z`,line);
function circle(x,y,r,w=4.5,fill=false){const k=r*.55228475;return path(`M ${x+r} ${y} C ${x+r} ${y+k} ${x+k} ${y+r} ${x} ${y+r} C ${x-k} ${y+r} ${x-r} ${y+k} ${x-r} ${y} C ${x-r} ${y-k} ${x-k} ${y-r} ${x} ${y-r} C ${x+k} ${y-r} ${x+r} ${y-k} ${x+r} ${y} Z`,fill?0:w,fill);}
const box=(x,y,w,h,sw=4.5)=>[rect(x,y,w,h,sw),line(x+w/2,y,x+w/2,y+h*.34,sw)];
const down=(x,y,Y,sw=5)=>[line(x,y,x,Y-8,sw),F(`M ${x} ${Y} L ${x-6} ${Y-10} L ${x+6} ${Y-10} Z`)];
const mark=(x,y,h=22)=>[line(x,y,x,y+h*.64,5.5),circle(x,y+h,3,0,true)];
function add(id,nameZh,nameEn,category,keywords,description,descriptionEn,notice,...art){
 const key='v96-'+id;if(vectors[key])throw Error('Duplicate V96 ID');vectors[key]=Object.freeze(art.flat(Infinity));records.push(Object.freeze({id:key,label:nameZh,nameZh,nameEn,category,keywords:Object.freeze([...new Set([nameZh,nameEn,...keywords.split('|')])]),description,descriptionEn,notice,sourceKind:'original',license:'BoxStudio original',width:40,height:40}));
}
// Rounded instruction card, deliberately not the prescribed triangular
// safety sign or a regulated hazard label.
add('general-caution','注意 · 阅读具体说明','Caution – read instructions','保护','一般注意|小心|警示|注意事项|caution|general caution|attention|read warning',
 '随真实、具体的储运注意事项使用，不表示某种法定危险等级。','Use alongside the actual specific handling instruction; no regulated hazard class is represented.','原创辅助提示；不能代替法定警示、危险品标识或详细安全操作说明。',
 roundRect(18,12,64,76,11,5),line(50,28,50,61,8),circle(50,72,4.4,0,true));

// Hands at the sides of a parcel, rather than V95 support-base's hands below.
add('handle-with-care','小心搬运','Handle with care','搬运','轻拿轻放|小心装卸|妥善搬运|handle with care|careful handling|gentle',
 '对需要一般谨慎装卸的包装使用；不必然表示内容易碎，也不指定托底搬法。','Ask handlers to treat the package carefully, without claiming fragility or requiring a specific support technique.','仅在实际货物需要时使用；具体搬运、承载和设备条件依货品及现场流程。',
 box(34,25,32,41,4.5),
 S('M 13 85 L 13 59 C 13 52 8 49 8 44 L 8 34 C 8 29 14 29 16 34 L 22 48 L 22 28 C 22 23 28 23 28 29 L 28 57 L 33 52 C 37 48 42 53 39 57 L 29 73 L 24 85',4.5),
 S('M 87 85 L 87 59 C 87 52 92 49 92 44 L 92 34 C 92 29 86 29 84 34 L 78 48 L 78 28 C 78 23 72 23 72 29 L 72 57 L 67 52 C 63 48 58 53 61 57 L 71 73 L 76 85',4.5));

// The GWP reference defines contents weight as the package plus contents,
// i.e. gross weight. Leave the real numeric value to existing G.W. print data.
add('gross-weight-info','包装毛重信息','Gross weight information','运输','毛重|重量|含包装重量|G.W.|GW|gross weight|contents weight|weigh',
 '标记包装加内容物的实际毛重信息，应与真实 G.W. 数值及单位一起使用；本图不产生或填写重量。','Identify gross weight (package plus contents); pair with the verified G.W. value and unit. This graphic does not supply a weight.','图标不含默认重量、承载或计量证明；请相邻排列真实毛重字段和单位。',
 box(30,10,40,35),line(14,52,86,52,6),roundRect(19,56,62,31,7,5),
 S('M 34 77 L 34 69 C 34 62 66 62 66 69 L 66 77 M 50 73 L 58 66',4),
 circle(50,73,2.6,0,true));

// Generic heavy handling alert. The upright person and load do not
// illustrate bending or prescribe a possibly unsafe lifting technique.
add('heavy-lift-warning','重件搬抬注意','Heavy item – lifting caution','搬运','重物|重件|搬抬风险|腰背负荷|heavy lift|heavy item|lifting caution|back strain',
 '搬运重或笨重货件前须评估实际毛重、体积与机械辅助，不将图形当作抬举姿势教程。','Assess weight, size and mechanical assistance before moving a heavy or bulky package; this is not lifting-technique instruction.','不表示具体重量等级、允许人工抬举或工伤预防认证；根据批准的作业流程使用。',
 circle(21,22,8),S('M 21 31 L 20 57 L 12 84 M 20 57 L 31 84 M 21 37 L 33 46 L 43 46',5),
 box(44,38,44,43,4.5),down(67,11,31,5),mark(38,11,15),line(8,90,92,90,4));

// Positive pallet jack already exists in V95; this is its genuinely useful
// negative counterpart, distinct from old two-wheeled noHandTruck.
add('no-pallet-jack','禁止托盘搬运车','Do not use pallet jack','搬运','禁地牛|禁托盘车|禁止液压搬运车|no pallet jack|no pallet truck|pump truck',
 '此件或托盘不适合托盘搬运车（地牛），改用获准的方式；与两轮手推车禁用不同。','Do not move this package with a pallet jack; select the approved alternative. Distinct from the two-wheel hand truck restriction.','仅为设备使用限制提示；真实许可与搬运位置、重量、托盘结构及现场要求有关。',
 S('M 14 16 L 25 16 L 31 45 L 37 67 L 91 67 L 91 74 L 35 74 L 24 53 M 14 16 L 14 29',5),
 box(43,32,40,29,4),circle(35,81,6),circle(80,80,5),line(14,87,86,15,7));

// Static-sensitive ELECTRONIC CONTENT instruction only: circuit chip and
// generic discharge cue, with no hand-in-triangle or ESD-safe certification.
add('static-sensitive','静电敏感 · 谨慎操作','Static-sensitive contents','保护','静电敏感|防静电操作|电子元件|static sensitive|electrostatic|ESD sensitivity',
 '仅表示已确认静电敏感的内容物，须依产品防静电操作流程；不表示包装具备 ESD 安全性能。','Identifies verified static-sensitive contents requiring the product’s static-control process. Does not claim ESD-safe packaging.','此原创提示不是 ESD 保护、静电防护等级或任何 IEC/ANSI 认证标志。',
 roundRect(34,39,44,44,5,4.5),rect(45,50,22,22,3.5),
 S('M 43 39 L 43 32 M 56 39 L 56 32 M 69 39 L 69 32 M 43 83 L 43 91 M 56 83 L 56 91 M 69 83 L 69 91 M 34 48 L 26 48 M 34 61 L 26 61 M 34 74 L 26 74 M 78 48 L 86 48 M 78 61 L 86 61 M 78 74 L 86 74',3.8),
 F('M 26 8 L 13 29 L 25 29 L 21 44 L 40 21 L 28 21 L 33 8 Z'));

// A plain cardboard material cue moving toward a separate open bin, not an
// association logo, Mobius loop, material coding mark or claim of recycling.
add('paperboard-sort','纸板按当地规则分类','Sort paperboard locally','回收','纸板分类|纸箱分类|当地回收|corrugated sorting|cardboard collection|sort paper',
 '将真实纸板包装按当地材料收集规定分类；涂层或污染等情况可能改变处置方式。','Sort actual paperboard according to local collection instructions; coatings and contamination can change acceptance.','原创分类提示；不是 Corrugated Recycles 协会标志、可回收保证、环保或纸源认证。',
 S('M 16 12 L 84 12 L 84 21 L 16 21 Z M 16 36 L 84 36 L 84 45 L 16 45 Z M 17 21 C 23 21 23 36 29 36 C 35 36 35 21 41 21 C 47 21 47 36 53 36 C 59 36 59 21 65 21 C 71 21 71 36 77 36 C 82 36 82 21 83 21',3.9),
 down(50,50,67,4),S('M 22 70 L 78 70 L 72 88 L 28 88 Z M 17 70 L 83 70',5));

// Discarded wrapper and collection container, no person/Tidyman silhouette.
add('dispose-properly','请勿乱丢包装','Dispose of packaging properly','回收','勿乱扔|勿乱丢|指定容器|litter|dispose properly|do not litter|waste collection',
 '将包装放入当地适用的指定收集容器，不随意丢弃。','Place packaging in the suitable designated local collection container; do not litter.','不表示可回收、可堆肥或环保认证；危险污染物需按专门处置规则处理。',
 S('M 28 13 L 42 18 L 54 12 L 66 24 L 76 20 L 70 39 L 54 35 L 44 42 L 27 32 Z M 42 18 L 44 42 M 54 12 L 54 35',4.5),
 down(50,47,62,4.5),S('M 26 66 L 74 66 L 69 90 L 31 90 Z M 20 66 L 80 66 M 43 73 L 43 83 M 57 73 L 57 83',5));
export const HANDLING_SYMBOLS_V96=Object.freeze(records);
export const HANDLING_ART_V96=Object.freeze(vectors);
