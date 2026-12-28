// BoxStudio original generic logistics pictograms. Hand-drawn on a 100-unit
// optical grid, compiled to the pre-existing normalized native V73 primitives.
// No imported logo, icon font, image, web asset, text or external SVG parser.
// These are supplementary instructions/information, NOT regulatory labels,
// official ISO artwork, carrier approval, handling qualification or certification.
const rows=[], art=Object.create(null);
const round=n=>Math.round(n*1e6)/1e6;
function path(d,{fill=false,stroke=4.5,rule='nonzero'}={}){
 const tokens=d.trim().split(/[\s,]+/),ops=[];
 for(let i=0;i<tokens.length;){const op=tokens[i++],arity={M:2,L:2,C:6,Z:0}[op];if(arity===undefined)throw Error('V95 native primitive: '+op);const src=tokens.slice(i,i+arity).map(Number);if(src.length!==arity||!src.every(Number.isFinite))throw Error('V95 invalid primitive');i+=arity;ops.push(Object.freeze([op,...src.map(n=>round(n/100))]));}
 return Object.freeze({ops:Object.freeze(ops),fill,rule,stroke:round(stroke/100),cap:'round',join:'round'});
}
const S=(d,stroke=4.5)=>path(d,{stroke});
const F=(d,stroke=0,rule='nonzero')=>path(d,{fill:true,stroke,rule});
const R=(x,y,w,h,sw=4.5)=>S(`M ${x} ${y} L ${x+w} ${y} L ${x+w} ${y+h} L ${x} ${y+h} Z`,sw);
const FR=(x,y,w,h)=>F(`M ${x} ${y} L ${x+w} ${y} L ${x+w} ${y+h} L ${x} ${y+h} Z`);
const L=(x,y,X,Y,sw=4.5)=>S(`M ${x} ${y} L ${X} ${Y}`,sw);
function circle(x,y,r,fill=false,sw=4.5){
 const k=r*.5522847498,d=`M ${x+r} ${y} C ${x+r} ${y+k} ${x+k} ${y+r} ${x} ${y+r} C ${x-k} ${y+r} ${x-r} ${y+k} ${x-r} ${y} C ${x-r} ${y-k} ${x-k} ${y-r} ${x} ${y-r} C ${x+k} ${y-r} ${x+r} ${y-k} ${x+r} ${y} Z`;
 return fill?F(d):S(d,sw);
}
const A=(x,y,X,Y,sw=4.5,size=9)=>{const l=Math.hypot(X-x,Y-y),u=(X-x)/l,v=(Y-y)/l,p=X-size*u,q=Y-size*v;return [S(`M ${x} ${y} L ${p} ${q}`,sw),F(`M ${X} ${Y} L ${p-v*size*.48} ${q+u*size*.48} L ${p+v*size*.48} ${q-u*size*.48} Z`)];};
const cross=(x=79,y=22,r=8)=>[L(x-r,y-r,x+r,y+r,6),L(x-r,y+r,x+r,y-r,6)];
const slash=()=>L(14,86,86,14,7);
const snow=(x,y,r,sw=3.8)=>Array.from({length:6},(_,i)=>{const a=i*Math.PI/3,b=a+Math.PI/6,c=a-Math.PI/6,X=x+r*Math.cos(a),Y=y+r*Math.sin(a),q=x+r*.58*Math.cos(a),t=y+r*.58*Math.sin(a);return S(`M ${x} ${y} L ${X} ${Y} M ${q} ${t} L ${q+r*.31*Math.cos(b+Math.PI/2)} ${t+r*.31*Math.sin(b+Math.PI/2)} M ${q} ${t} L ${q+r*.31*Math.cos(c-Math.PI/2)} ${t+r*.31*Math.sin(c-Math.PI/2)}`,sw);});
const carton=(x,y,w,h,sw=4.5)=>[R(x,y,w,h,sw),L(x+w*.5,y,x+w*.5,y+h*.38,sw)];
const pallet=(x,y,w)=>[FR(x,y,w,5),FR(x+3,y+5,9,6),FR(x+w*.5-4,y+5,8,6),FR(x+w-12,y+5,9,6),L(x,y+11,x+w,y+11,3.5)];
const boxIso=(x=18,y=18,w=66,h=65)=>{const m=x+w/2,t=y+h*.18,b=y+h*.38,z=y+h*.78;return [S(`M ${m} ${y} L ${x+w} ${t} L ${x+w} ${z} L ${m} ${y+h} L ${x} ${z} L ${x} ${t} Z M ${x} ${t} L ${m} ${b} L ${x+w} ${t} M ${m} ${b} L ${m} ${y+h}`),L(x+w*.25,y+h*.09,x+w*.75,y+h*.28,4)];};
const notices={
 instruction:'原创储运辅助说明；仅在货物和承运要求确实适用时使用，不替代法定/合同标识。',
 equipment:'仅提示使用或禁用搬运方式；按货物重量、人员培训、设备许可和现场安全流程确认。',
 stack:'仅提示经确认的堆码方式；需核实内容物刚性、承载、托盘及实际稳定性。',
 cold:'仅表示经确认的温控要求；实际温度、时限和运输方案须按货品说明另标。',
 packaging:'仅表示包装工艺建议或已选方式，不表示防护性能/运输试验已通过。',
 warehouse:'仅作仓储作业提示；按产品与仓库批准程序执行。',
 transport:'仅为计划/业务信息，不表示承运商、航线、运输资格或已完成运输。',
 recycle:'仅为处置/分类提示；不保证当地可回收、可降解或符合任何环保认证。',
 material:'仅为材料信息提示；实际材料由使用者确认，不表示可回收、食品接触或认证。',
 unpack:'仅为一般开箱提示；先确认实际封口、内容物和安全作业要求。'
};
function add(id,nameZh,nameEn,category,keywords,description,descriptionEn,kind,...primitives){
 const key='v95-'+id;if(art[key])throw Error('duplicate '+key);
 const vector=Object.freeze(primitives.flat(Infinity));if(!vector.length)throw Error('empty '+key);
 art[key]=vector;
 rows.push(Object.freeze({id:key,label:nameZh,nameZh,nameEn,category,keywords:Object.freeze([...new Set([nameZh,nameEn,...keywords.split('|')])]),description,descriptionEn,sourceKind:'original',notice:notices[kind],license:'BoxStudio original',width:40,height:40}));
}

// Direction and protection: clearly different situations, not extra styles of
// the legacy up/fragile/keep-dry marks.
add('keep-level','保持水平','Keep level','方向','平放|勿倾斜|水平搬运|horizontal|flat|level|tilt',
 '搬运和放置时维持水平；是否允许倾斜由货物要求决定。','Keep the package level where the contents require it.','instruction',
 carton(24,14,52,35),R(10,60,80,19,4.5),circle(50,69.5,6,false,3.6),L(30,64,30,75,3),L(70,64,70,75,3));
add('no-drop','禁止跌落','Do not drop','保护','勿摔|防摔|禁止抛落|drop|fall|impact|shock',
 '避免让包装件自由跌落或撞击地面。','Avoid dropping the package or letting it strike the floor.','instruction',
 S('M 25 13 L 66 17 L 62 44 L 21 40 Z M 46 15 L 44 28'),A(44,50,44,77),L(16,86,84,86),L(18,74,28,79,3.8),L(70,74,60,79,3.8),slash());
add('anti-vibration','防振缓冲','Protect from vibration','保护','减振|振动敏感|缓冲|vibration|damping|cushion',
 '要求针对振动采取与货物匹配的缓冲保护措施。','Use product-appropriate protection against vibration.','instruction',
 carton(29,20,42,38),S('M 12 27 C 22 32 7 41 17 46 C 27 51 12 57 20 62 M 88 27 C 78 32 93 41 83 46 C 73 51 88 57 80 62',4),
 S('M 30 65 L 36 70 L 30 75 L 36 80 M 47 65 L 53 70 L 47 75 L 53 80 M 64 65 L 70 70 L 64 75 L 70 80',3.8),L(20,87,80,87,5));
add('protect-puncture','防止刺穿','Protect from puncture','保护','勿刺穿|穿刺|尖锐物|puncture|piercing|sharp',
 '不要让尖锐物戳穿纸箱或保护包装。','Prevent sharp objects from puncturing the protective package.','instruction',
 carton(38,23,45,55),F('M 11 43 L 26 43 L 37 50 L 26 57 L 11 57 Z'),cross(22,25,8),L(39,50,47,50,3));
add('protect-scratch','防止刮擦','Protect from scratches','保护','防划伤|防磨|表面防护|scratch|abrasion|surface',
 '需要保护外露表面免受划伤或擦损。','Protect exposed surfaces from scratches and abrasion.','instruction',
 R(19,28,59,54,4.5),S('M 20 28 L 45 14 L 87 14 L 87 66 L 78 82 M 45 14 L 45 28',4),
 S('M 31 49 L 41 39 M 38 58 L 53 43 M 48 63 L 59 52',4),cross(81,23,7));
add('dust-protect','防尘防污','Protect from dust','保护','尘土|灰尘|洁净保存|dust|dirt|cover',
 '使用适合货物的外覆或防尘措施，保持货物免受粉尘污染。','Protect the goods with a suitable dust cover or enclosure.','instruction',
 carton(29,50,42,31),S('M 13 43 L 22 34 L 78 34 L 87 43 Z',5),L(13,43,13,51),L(87,43,87,51),
 circle(26,18,3,true),circle(45,12,2.7,true),circle(64,20,3,true),circle(78,13,2.7,true),L(18,88,82,88,4));
add('no-freeze','禁止冻结','Do not freeze','保护','勿冻结|防冻|禁止冷冻|freeze|freezing|frost',
 '仅对明确不得冻结的货物使用；最低允许温度另行标注。','Use only for goods that must not freeze; state their approved minimum temperature separately.','cold',
 snow(50,50,31),slash());
add('cold-storage','冷藏存放','Refrigerated storage','保护','冷藏|冷链|冰箱|chilled|refrigeration|cold chain',
 '要求按货品已批准的冷藏条件存放，不默认给出温度或时限。','Store under the product’s specified refrigeration conditions; no default temperature is implied.','cold',
 R(25,10,50,80,5),L(25,37,75,37,4),L(35,18,35,29,4),L(35,45,35,57,4),snow(53,62,17,3.4));
add('avoid-magnet','避免磁场','Keep away from strong magnets','保护','磁场|磁铁|磁敏|magnet|magnetic|field',
 '仅用于货物说明确有磁场限制的商品，不表示磁屏蔽能力或航空货运合规。','Use for products with confirmed magnetic-field restrictions only; does not imply shielding or air eligibility.','instruction',
 S('M 25 18 L 25 51 C 25 76 75 76 75 51 L 75 18 L 59 18 L 59 51 C 59 57 41 57 41 51 L 41 18 Z',4.5),
 FR(25,18,16,13),FR(59,18,16,13),S('M 44 15 L 50 8 L 56 15 M 44 82 L 50 90 L 56 82',3),slash());

// Handling equipment: the figures are an instruction cue, not a training diagram.
const liftPerson=(side)=>side==='left'?[circle(19,22,7),S('M 19 30 L 16 53 L 12 82 M 16 53 L 27 82 M 18 38 L 30 48 L 36 45',5)]:[circle(81,22,7),S('M 81 30 L 84 53 L 88 82 M 84 53 L 73 82 M 82 38 L 70 48 L 64 45',5)];
add('two-person-lift','两人协同搬抬','Two-person lift','搬运','双人|两人抬|协同|team lift|two people|two person',
 '仅在经评估需要并允许双人协同时使用；优先遵循机械辅助和重量限制。','Indicate a team lift only when the assessed load and local process allow it.','equipment',
 liftPerson('left'),liftPerson('right'),carton(36,34,28,27,4));
add('support-base','托底搬运','Support from below','搬运','托底|双手托|支撑底部|support base|carry from below',
 '搬运时从坚固底面托住包装，不从薄弱部位提拉。','Support the load at its suitable base rather than lifting it by weak features.','equipment',
 carton(29,14,42,38),S('M 9 78 L 20 66 L 32 67 L 40 59 C 44 56 49 60 46 65 L 42 73 L 28 81 L 18 88 M 91 78 L 80 66 L 68 67 L 60 59 C 56 56 51 60 54 65 L 58 73 L 72 81 L 82 88',4.5));
const handTruck=()=>[S('M 18 13 L 27 13 L 53 72 L 81 72 M 19 13 L 12 19 M 52 72 L 49 79',5),circle(48,83,8),S('M 34 32 L 62 23 L 78 69 L 50 69 Z M 49 27 L 55 38',4.5)];
add('hand-truck','使用手推车','Use hand truck','搬运','手推车|小车|两轮搬运|hand truck|dolly|trolley',
 '可使用适合该货物并获准的手推搬运车。','Use a suitable and permitted hand truck for this load.','equipment',handTruck());
const forklift=()=>[S('M 10 62 L 10 44 L 24 44 L 24 20 L 52 20 L 64 44 L 64 72 L 16 72 Z M 24 44 L 48 44 L 48 29 M 69 18 L 69 68 L 90 68 L 90 74 L 64 74',4.5),circle(23,78,8),circle(56,78,8),R(73,47,18,17,3.5)];
add('forklift','使用叉车','Use forklift','搬运','叉车|叉举|叉运|forklift|fork lift|lift truck',
 '仅在包装承载与指定叉入位置适用时，交由获准叉车操作。','Use a forklift only at suitable approved handling locations.','equipment',forklift());
const jack=()=>[S('M 14 18 L 25 18 L 32 52 L 39 69 L 89 69 L 89 76 L 34 76 L 24 59 M 14 18 L 14 28',5),circle(34,82,6),circle(81,82,5),carton(41,34,42,33,4)];
add('pallet-jack','使用托盘搬运车','Use pallet jack','搬运','地牛|液压托盘车|托盘叉车|pallet jack|pallet truck|pump truck',
 '仅在托盘与设备匹配、载荷符合要求时使用托盘搬运车。','Use a pallet jack only with compatible load and pallet.','equipment',jack());
add('no-forklift','禁止叉车搬运','Do not use forklift','搬运','禁止叉举|禁叉|勿用叉车|no forklift|no forks',
 '此件不适合叉车处理；选择批准的替代搬运方式。','Do not move this package by forklift; use the approved alternative.','equipment',forklift(),slash());
add('no-drag','禁止拖拽','Do not drag','搬运','勿拖地|禁止拉拖|drag|pull|do not drag',
 '避免在地面拖动包装件，以免破坏底部或内容物。','Do not drag the package along the floor.','equipment',
 carton(14,37,45,38),S('M 59 49 C 72 49 74 34 87 34',5),A(69,24,88,24,4,8),L(11,84,89,84),slash());
add('no-step','禁止踩踏','Do not step on package','搬运','禁止踩|不可站立|勿踏|no step|do not stand|foot',
 '不可踩踏或站在包装件上。','Do not step or stand on the package.','equipment',
 carton(21,58,58,23),S('M 31 15 L 49 15 L 52 35 L 75 42 C 81 44 81 50 77 53 L 28 53 L 28 43 Z M 29 46 L 77 46',4.5),slash());

// Stack pattern/readout: conditional instructions only; never carrying-capacity claims.
add('column-stack','柱式对齐堆码','Column stacking','堆码','柱式|对齐|整齐堆叠|column stack|aligned stacking',
 '在适合该箱体强度与货物条件时采用上下竖缝对齐的堆码方式。','Align layers when the verified package and load call for column stacking.','stack',
 R(20,12,60,63),L(50,12,50,75),L(20,33,80,33),L(20,54,80,54),pallet(15,80,70));
add('interlock-stack','交错堆码','Interlocking stack','堆码','交错|咬合|错缝|interlock|brick stacking|stagger',
 '仅当货物刚性、稳定性及承载验证适合时采用交错堆码。','Use interlocking layers only where verified rigid loads and stability allow them.','stack',
 R(14,12,72,63),L(14,33,86,33),L(14,54,86,54),L(38,12,38,33),L(62,12,62,33),L(50,33,50,54),L(38,54,38,75),L(62,54,62,75),pallet(10,80,80));
add('no-overhang','码放不得悬垂','No pallet overhang','堆码','不得超托盘|不悬空|不外伸|no overhang|pallet edge',
 '箱件不得超出适用托盘的有效承托边界。','Keep cartons within their suitable pallet support boundary.','stack',
 carton(10,24,80,45),pallet(25,74,50),S('M 25 74 L 25 12 M 75 74 L 75 12',2.8),cross(15,17,6),cross(85,17,6));
add('heavy-bottom','重货置底','Heavy goods at bottom','堆码','重下轻上|底层重件|heavy bottom|weight below|load stability',
 '经承载与稳定性确认后，将较重货件置于适当较低位置。','Position heavier approved loads lower for verified stack stability.','stack',
 R(28,11,44,24,4),R(15,40,70,22,4),FR(15,66,70,17),A(82,14,82,37,4,8),pallet(12,85,76));
add('layer-divider','使用层间隔板','Use layer divider','堆码','隔板|衬板|层间板|separator sheet|layer pad|divider',
 '使用与该载荷匹配的层间衬板或隔板，不以此图标证明承重。','Use a suitable layer pad or divider for the actual load.','stack',
 R(22,12,56,26,4),L(50,12,50,38,3.8),FR(12,47,76,7),R(22,63,56,25,4),L(50,63,50,88,3.8),A(6,36,16,47,3.8,7),A(94,36,84,47,3.8,7));
add('level-top','保持码垛顶层平整','Keep stack top level','堆码','平顶|顶层找平|level stack|flat top|even top',
 '形成经确认的平整顶层，禁止因空位或突出物形成不稳定承托面。','Maintain a suitable level top surface for the approved stack.','stack',
 L(10,30,90,30,6),R(16,39,68,38,4),L(16,58,84,58),L(38,39,38,58,3.8),L(61,39,61,58,3.8),L(50,58,50,77,3.8),pallet(12,82,76),A(50,9,50,25,4,7));

// Packaging preparation: instructions express the actual operation, never a
// statement that a parcel has passed carrier or lab testing.
add('tape-h','H 型胶带封箱','H-pattern tape sealing','包装','胶带|H封箱|封口加固|tape|h tape|sealing',
 '按包装规定在箱盖中缝和两侧接缝封胶带，材料规格另确认。','Seal the center seam and both end seams as specified for the package.','packaging',
 R(15,20,70,60,4.5),FR(45,21,10,58),FR(12,17,76,9),FR(12,74,76,9),L(15,50,45,50,2.8),L(55,50,85,50,2.8));
add('double-box','双重外箱防护','Double-box packaging','包装','套箱|内外箱|双箱|box in box|double box|outer carton',
 '按货物要求在内箱与外箱之间保留适合的缓冲保护。','Use separate inner and outer cartons with suitable interstitial cushioning.','packaging',
 R(12,13,76,74,5),R(30,31,40,38,4.5),L(50,31,50,45,3.8),L(17,19,25,27,3.5),L(75,27,83,19,3.5),L(17,81,25,73,3.5),L(75,73,83,81,3.5));
add('corner-guards','使用护角','Use corner guards','包装','护角条|角部防护|corner guard|edge protector|corners',
 '根据载荷与捆扎方式使用匹配的护角，保护包装边角。','Use suitable corner guards to protect package edges and corners.','packaging',
 R(24,24,52,52,3.8),S('M 12 36 L 12 12 L 36 12 M 64 12 L 88 12 L 88 36 M 88 64 L 88 88 L 64 88 M 36 88 L 12 88 L 12 64',8));
add('void-fill','填充箱内空隙','Fill voids','包装','填充|填隙|填料|缓冲空隙|void fill|dunnage|packing filler',
 '选用适合货物的填隙材料，减少箱内移位，不默认任何特定填料。','Fill empty space with suitable packing material to limit movement.','packaging',
 R(11,17,78,66,4.5),R(34,36,32,28,4.5),circle(24,29,4),circle(49,26,4),circle(75,29,4),circle(22,50,4),circle(78,50,4),circle(25,71,4),circle(50,73,4),circle(75,71,4));
add('individual-wrap','逐件独立缓冲','Cushion items individually','包装','分件包裹|独立包裹|单件缓冲|individual wrapping|separate cushioning',
 '分别保护每件货品，避免互相碰撞；材料应符合具体货物要求。','Protect individual items separately to reduce contact and movement.','packaging',
 S('M 11 30 C 11 24 15 20 21 20 L 36 20 C 42 20 46 24 46 30 L 46 72 C 46 78 42 82 36 82 L 21 82 C 15 82 11 78 11 72 Z M 54 30 C 54 24 58 20 64 20 L 79 20 C 85 20 89 24 89 30 L 89 72 C 89 78 85 82 79 82 L 64 82 C 58 82 54 78 54 72 Z',4.5),
 R(20,35,17,30,3.8),R(63,35,17,30,3.8),L(12,73,21,82,2.8),L(37,20,46,29,2.8),L(54,73,63,82,2.8),L(80,20,89,29,2.8));
add('banding','使用打包带','Use strapping','包装','捆扎|绑带|打包绑带|strapping|banding|strap',
 '根据包装强度、护角与实际载荷要求使用打包带。','Apply suitable strapping according to package and load requirements.','packaging',
 boxIso(15,15,70,70),S('M 35 21 L 70 32 L 70 74 M 25 32 L 25 74 L 60 85',7));
add('stretch-film','使用缠绕膜','Use stretch wrap','包装','缠膜|拉伸膜|裹膜|stretch wrap|stretch film|wrap pallet',
 '以适宜的缠绕膜固定包装或托盘货件；不等同防水或承载认证。','Use suitable stretch film for the package or pallet load; no waterproofing claim is implied.','packaging',
 carton(13,26,56,53),S('M 13 63 L 69 42 M 13 74 L 69 53 M 13 52 L 69 31',3.8),S('M 69 53 L 79 49 L 79 27 C 79 20 91 20 91 27 L 91 65 C 91 72 79 72 79 65 L 79 49 M 79 28 C 79 35 91 35 91 28',4));
add('spill-bag','液体二次防漏袋','Secondary spill containment','包装','液体包装|防漏袋|二次密封|spill bag|liquid|containment',
 '仅在液体运输规则允许且需要时，按要求设置二次防漏容器或袋。','Use appropriate secondary spill containment when required and permitted.','packaging',
 S('M 16 15 L 84 15 L 84 83 L 16 83 Z M 16 24 L 84 24',4.5),
 S('M 43 35 L 57 35 L 57 45 L 65 53 L 65 70 L 35 70 L 35 53 L 43 45 Z M 43 35 L 43 28 L 57 28 L 57 35',4),L(36,59,64,59,3));

// Warehouse cues and transport information.
add('keep-off-floor','离地存放','Keep off floor','仓储','离地|架高|垫高|off floor|raised storage|rack',
 '在货物要求适用时采用足够承载的支撑架或托盘离地存放。','Store above the floor on a suitable load-bearing support when required.','warehouse',
 carton(28,14,44,40),L(15,62,85,62,6),L(23,62,23,83,5),L(77,62,77,83,5),L(9,89,91,89,3.8),A(50,83,50,65,3.6,7));
add('ventilated-storage','通风存放','Ventilated storage','仓储','空气流通|通风|换气|ventilate|air circulation|ventilation',
 '在产品规定允许时留出实际通风空间；保持所需防尘与温湿度。','Allow ventilation where the product’s approved storage conditions require it.','warehouse',
 R(27,28,46,48,4.5),S('M 27 51 L 73 51 M 39 28 L 39 41 M 61 28 L 61 41',3.8),A(9,19,33,19,4,8),A(38,19,66,19,4,8),A(67,85,39,85,4,8),A(36,85,10,85,4,8));
add('fifo','先进先出','First in, first out','仓储','FIFO|周转|批次管理|库存|first in first out|stock rotation',
 '按批准的库存轮换流程优先发出先入库货件；到期管理可能要求 FEFO。','Use the approved FIFO stock-rotation process; expiry-based products may require FEFO.','warehouse',
 carton(12,48,31,30,4),carton(57,48,31,30,4),A(36,36,70,36,4.5,9),circle(24,23,13),S('M 24 14 L 24 23 L 30 27',3.8),L(12,87,88,87,4));
const truck=()=>[R(9,27,52,42,4.5),S('M 61 39 L 78 39 L 91 52 L 91 69 L 61 69 M 68 44 L 76 44 L 85 54 L 68 54 Z',4.5),circle(26,76,8),circle(76,76,8)];
add('road-freight','公路运输','Road freight','运输','陆运|卡车|汽车运输|truck|road|road freight',
 '仅用于业务信息表示计划使用的公路运输方式。','Indicate road transport as a business-information cue only.','transport',truck());
add('air-freight','航空运输','Air freight','运输','空运|飞机|航空货运|air cargo|air freight|aeroplane|airplane',
 '仅表示计划航空运输；不表示货物已满足航空运输条件。','Indicate planned air transport; no airworthiness or cargo acceptance claim.','transport',
 F('M 46 10 C 46 6 54 6 54 10 L 56 35 L 89 54 L 89 62 L 56 53 L 56 74 L 69 84 L 69 89 L 50 83 L 31 89 L 31 84 L 44 74 L 44 53 L 11 62 L 11 54 L 44 35 Z'));
add('sea-freight','海洋运输','Sea freight','运输','海运|船舶|货轮|ocean freight|sea freight|ship|vessel',
 '仅表示计划海洋运输方式，不表示已订舱、装船或船舶认证。','Indicate planned sea transport only.','transport',
 S('M 9 59 L 91 59 L 80 75 L 23 75 Z M 22 59 L 22 38 L 44 38 L 44 59 M 47 59 L 47 27 L 68 27 L 68 59 M 70 59 L 70 43 L 81 43 L 81 59',4.5),
 S('M 10 86 C 17 78 24 94 31 86 C 38 78 45 94 52 86 C 59 78 66 94 73 86 C 80 78 87 94 93 86',3.8));
add('rail-freight','铁路运输','Rail freight','运输','火车|铁路货运|rail|train|rail freight',
 '仅表示计划使用铁路货运。','Indicate planned rail transport as business information only.','transport',
 R(13,25,74,43,4.5),L(13,34,87,34,4),L(36,34,36,68,3.8),L(64,34,64,68,3.8),circle(28,75,7),circle(72,75,7),L(8,86,92,86,5),L(19,91,81,91,3.5));
add('secure-load','固定运输货物','Secure load for transport','运输','固定货载|系固|防移位|tie down|load restraint|secure cargo',
 '采用经批准的货载固定方式；不提供捆绑力、载荷或合规证明。','Secure the load by an approved method; this is not a load-restraint rating.','transport',
 carton(30,26,40,39),L(9,78,91,78,6),S('M 15 77 L 30 26 L 70 26 L 85 77',5),circle(14,77,4,true),circle(86,77,4,true));

// Consumer unpacking. Generic instructions, not safety-label substitutes.
add('open-seam','沿封口处打开','Open along seam','拆包','开箱|从封口打开|开口|open here|open seam|unpack',
 '从包装指定封口位置打开，避免伤及内部商品。','Open at the specified closure seam to avoid damaging contents.','unpack',
 R(20,46,60,39,4.5),S('M 20 46 L 12 24 L 42 24 L 50 46 L 58 24 L 88 24 L 80 46 M 50 46 L 50 85',4.5),A(50,38,50,10,4.5,9));
add('no-blade','勿用刀具开箱','Do not use blade to open','拆包','禁止刀片|禁止美工刀|不用刀|no knife|no cutter|no blade',
 '不要用刀具切入包装，以免损坏内容物；采用规定开箱方式。','Do not insert a blade into the package; use the specified opening method.','unpack',
 S('M 14 39 L 64 39 L 79 49 L 79 60 L 14 60 Z M 24 39 L 24 60 M 40 46 L 55 46',4.5),F('M 79 48 L 91 48 L 91 54 L 79 58 Z'),slash());
add('remove-straps','先解除打包带','Remove straps before opening','拆包','拆绑带|解除捆扎|解绑|remove strapping|unstrap|remove bands',
 '按适当的安全流程释放捆扎带，再打开包装件。','Release strapping using the suitable safe procedure before opening.','unpack',
 carton(23,35,54,46),S('M 45 35 L 45 81 M 55 35 L 55 81 M 45 35 C 35 27 37 15 49 15 C 60 15 66 21 69 28',5),A(69,28,81,12,4,9));
add('inspect-damage','查验包装破损','Inspect package for damage','拆包','验货|检查破损|箱损|inspect damage|check package|inspection',
 '收货开箱前检查包装可见破损，按交接流程记录实际情况。','Check visible package damage before opening and record actual findings as required.','unpack',
 S('M 14 17 L 66 17 L 66 48 M 66 72 L 66 82 L 14 82 Z M 14 46 L 29 42 L 23 54 L 35 62 L 26 72',4.5),circle(66,54,17),L(77,68,91,84,6));

// Disposal / material information: no recycleability or certification implied.
add('flatten-carton','压平纸箱','Flatten carton','回收','纸箱压平|折平|压扁|flatten cardboard|flatten box',
 '仅按当地回收要求或复用流程压平适宜的空纸箱。','Flatten suitable empty cartons when required by local collection or reuse instructions.','recycle',
 A(50,10,50,37,5,10),S('M 22 44 L 62 44 L 85 58 L 45 58 Z M 22 44 L 12 37 L 48 37 L 62 44 M 45 58 L 45 70 L 85 70 L 85 58 M 22 44 L 22 56 L 45 70 M 12 78 L 88 78',4.5),L(22,86,78,86,4));
add('separate-materials','拆分包装材料','Separate packaging materials','回收','材料分离|分类|纸塑分离|separate materials|sort packaging',
 '按当地收集要求分离纸板、薄膜或其他可拆组件。','Separate detachable packaging components according to local collection instructions.','recycle',
 R(12,12,33,32,4.5),S('M 55 12 L 88 12 L 88 44 L 55 44 Z M 62 18 L 81 37',4),A(29,48,29,67,4,8),A(72,48,72,67,4,8),R(13,67,32,20,4),R(56,67,32,20,4));
add('reuse-pack','适用时重复使用包装','Reuse packaging if suitable','回收','重复利用|再利用|复用|reuse|returnable|reusable',
 '仅在包装完好、尺寸与使用要求适合时重复使用；不作环保或复用次数声明。','Reuse only if the package remains suitable and undamaged; no reuse-rate claim.','recycle',
 carton(32,33,36,36),S('M 15 54 C 14 27 33 12 50 12 C 65 12 76 20 84 32',4.5),F('M 90 41 L 75 33 L 86 27 Z'),S('M 85 53 C 86 78 68 89 50 89 C 35 89 24 80 16 68',4.5),F('M 10 59 L 25 67 L 14 73 Z'));
add('empty-container','按要求清空容器','Empty container as instructed','回收','清空|排空|空容器|empty container|empty packaging',
 '仅在内容物可安全处理且当地处置要求适用时清空容器；危险残余物须走专用流程。','Empty only where the contents can be handled safely and local collection allows; hazardous residues need their own process.','recycle',
 S('M 22 19 L 38 19 L 38 32 L 56 49 L 43 65 L 16 43 L 22 32 Z M 22 19 L 16 13 L 31 7 L 38 19',4.5),
 S('M 60 51 C 55 60 54 66 60 69 C 66 66 65 60 60 51 Z M 75 67 C 70 76 69 82 75 85 C 81 82 80 76 75 67 Z',3.8),L(48,89,88,89,4));
add('film-separate','薄膜单独收集','Collect film separately','回收','薄膜分类|塑料袋|单独投放|film dropoff|plastic film|separate collection',
 '薄膜与袋类按当地指定收集方式处置，不表示可投入普通回收桶。','Follow local dedicated film or bag collection rules; not a curbside-recycling claim.','recycle',
 S('M 12 26 L 21 26 L 21 14 L 29 14 L 29 31 L 39 31 L 39 14 L 47 14 L 47 26 L 55 26 L 50 68 L 17 68 Z M 23 44 L 25 61 M 44 44 L 42 61',4),A(56,50,71,50,4.5,8),
 S('M 65 59 L 91 59 L 86 86 L 70 86 Z M 62 59 L 94 59',4.5),R(70,36,16,13,3.5));
add('paperboard-info','瓦楞纸板信息','Corrugated paperboard information','材料','纸板|瓦楞结构|纸箱材料|corrugated|paperboard|cardboard',
 '表示使用者已核实的瓦楞纸板材料信息，不是承载、回收、环保或食品接触证明。','Identify verified corrugated paperboard material only; no certification or load rating.','material',
 R(13,22,74,12,4.5),R(13,65,74,12,4.5),S('M 14 36 C 20 36 20 63 26 63 C 32 63 32 36 38 36 C 44 36 44 63 50 63 C 56 63 56 36 62 36 C 68 36 68 63 74 63 C 80 63 80 36 86 36',4.5));
add('film-info','薄膜材料信息','Film material information','材料','薄膜|塑料膜|包装膜|minimal film|film material|roll film',
 '表示已核实的薄膜材料；未指定树脂类别，也不表示可回收、可降解或认证。','Identify confirmed film material only, without resin-type or recyclability claims.','material',
 S('M 15 21 L 53 21 C 67 21 67 79 53 79 L 15 79 C 29 79 29 21 15 21 Z M 53 79 L 90 79 L 90 43 L 64 43',4.5),S('M 15 21 C 2 21 2 79 15 79 C 28 79 28 21 15 21 Z M 15 36 C 9 36 9 64 15 64 C 21 64 21 36 15 36 Z',4.5),L(69,49,84,49,3.8));

export const HANDLING_SYMBOLS_V95=Object.freeze(rows);
export const HANDLING_ART_V95=Object.freeze(art);
