export const TEXT_PRESETS_V77=[
['organic','ORGANIC\n有机甄选','serif-sc','#347547'],['tea','山间好茶\nMOUNTAIN TEA','serif-sc','#34584a'],['coffee','COFFEE\nFRESHLY ROASTED','oswald','#603f2c'],['bakery','BAKERY\nFRESH EVERY DAY','playfair','#ba7848'],['natural','NATURAL\n自然 · 纯粹','sans-sc','#34584a'],['craft','HANDCRAFTED\nMADE WITH CARE','lato','#785b43'],['beauty','BEAUTY\nDAILY ESSENTIALS','manrope','#a76578'],['perfume','Perfume\nEAU DE PARFUM','playfair','#786587'],['premium','PREMIUM\n精选礼盒','serif-sc','#9f8139'],['fragile','FRAGILE\nHANDLE WITH CARE','oswald','#333333'],['fresh','FRESH\n保持新鲜','sans-sc','#497a57'],['honey','HONEY\n100% NATURAL','bitter','#a87720'],['floral','花间集\nBOTANICAL COLLECTION','serif-sc','#7c647d'],['welcome','WELCOME\nTHANK YOU FOR CHOOSING US','lato','#315cda'],['minimal','LESS IS MORE\nDESIGNED WITH PURPOSE','manrope','#333333'],['limited','LIMITED EDITION\n2026 COLLECTION','josefin','#394f70'],['newyear','新年快乐\nHAPPY NEW YEAR','serif-sc','#b13d3d'],['gift','A GIFT FOR YOU\nWITH LOVE','playfair','#a26d7b'],['eco','ECO FRIENDLY\nPLEASE RECYCLE','lexend','#4d7657'],['made','MADE IN CHINA\nQUALITY CHECKED','barlow','#333333'],['shipment','SHIPPING MARK\nCARTON NO. 001','mono','#333333'],['product','PRODUCT NAME\nNET WT. 250 g','barlow','#315cda'],['rice','稻香米\n田园甄选','serif-sc','#a4853f'],['studio','PAPER STUDIO\nDESIGN / PRINT / PACK','slab','#375479']
].map(([id,text,font,color])=>({id,text,font,color,name:text.split('\n')[0]}));

// These are editorial recipes, not fonts or outlines copied from another product.
// Old catalog stays exported unchanged so archived designs retain their provenance.
const recipesV82=[
 ['tea-note','茶与风土','食品饮品','山间茶信\n春采 / 第一批\nFIELD NOTES · 01','serif-sc','left','#31594a','#916743','lead'],
 ['roast-card','烘焙手记','食品饮品','ROAST JOURNAL\n批次 07\n深烘焙 · 风味笔记','mono','left','#553628','#9b6849','eyebrow'],
 ['orchard-date','果园日期','食品饮品','果园日历\nORCHARD\n采摘记录 / 01','sans-sc','right','#365d32','#97552e','lead'],
 ['grain-list','谷物分装','食品饮品','谷物样本\nGRAIN STUDY\n装量：待填写','serif-sc','center','#5d4b30','#6c7461','lead'],
 ['cacao-card','可可档案','食品饮品','FIELD EDITION\n可可档案\n配方编号 02','lato','left','#603b42','#a14e4c','eyebrow'],
 ['bakery-date','当日烘焙','食品饮品','手作烘焙\nBATCH / DAY\n日期：待填写','serif-sc','right','#823f31','#825c44','lead'],
 ['rosin','工坊标签','手作礼赠','器物志\nSTUDIO SERIES\n手作记录 / 03','serif-sc','left','#33454b','#925443','lead'],
 ['wrap','礼盒封签','手作礼赠','WRAPPED FOR YOU\n致收礼人\n留一句想说的话','lato','center','#784455','#5d534c','eyebrow'],
 ['linen','织物笔记','手作礼赠','织物笔记\nLINEN STUDIES\n色号与织法','sans-sc','left','#5c6253','#775f50','lead'],
 ['print-edition','限量编号','手作礼赠','EDITION / 001\n编号收藏\n系列与日期','mono','right','#443c55','#866940','eyebrow'],
 ['ceramic','陶艺落款','手作礼赠','泥与火\nPOTTERY EDITION\n工作室签名','serif-sc','center','#73432e','#66584e','lead'],
 ['flower-tag','花束便笺','手作礼赠','BLOOM NOTE\n花的来信\n写给今天的你','josefin','left','#536941','#a95769','eyebrow'],
 ['night-care','晚间护理','个护香氛','晚间护理\nNIGHT ROUTINE\n使用说明：待填写','serif-sc','center','#524761','#71655a','lead'],
 ['scent-archive','气味编号','个护香氛','SCENT ARCHIVE\n香调档案\n编号 / 06','mono','left','#5a4b40','#47675c','eyebrow'],
 ['soap-band','手工皂腰封','个护香氛','手工皂\nBOTANICAL SOAP\n香型与净含量','sans-sc','left','#526c60','#84624c','lead'],
 ['travel-set','旅行三件组','个护香氛','TRAVEL SET\n随身三件组\n各品名与规格','barlow','right','#425066','#806c59','eyebrow'],
 ['serial','序列标签','工业信息','PART RECORD\n配件识别卡\n图号：待填写','mono','left','#2e435a','#8f5838','eyebrow'],
 ['kit','套件物料','工业信息','套件清单\nKIT / ARCHIVE\n物料与数量','sans-sc','left','#3b4952','#765332','lead'],
 ['sample','样本标签','工业信息','MATERIAL INDEX\n材料样品\n表面 / 厚度','barlow','right','#354e62','#6c655c','eyebrow'],
 ['shelf','仓储定位','工业信息','仓位记录\nLOCATION CARD\n区域 · 货架 · 层位','sans-sc','right','#47564f','#775f43','lead'],
 ['book-spine','纸品题签','文化纸品','纸上风景\nPRINT EDITIONS\n工作室文集','serif-sc','center','#3c4c6a','#876f45','lead'],
 ['folio','作品档案','文化纸品','FOLIO / 02\n作品档案\n作者与版本','mono','left','#414151','#82665a','eyebrow'],
 ['ink','墨色编号','文化纸品','墨色样本\nINK LIBRARY\n颜色记录 / 08','sans-sc','right','#39424b','#564c88','lead'],
 ['stationery','纸笔套装','文化纸品','PAPER GOODS\n纸笔日常\n笔记与速写','slab','center','#314e61','#91634b','eyebrow']
];
export const TEXT_PRESETS_ALL_V82=[
 ...TEXT_PRESETS_V77.map(p=>({...p,category:'经典排版'})),
 ...recipesV82.map(([id,name,category,text,font,align,color,accent,layout])=>({id,name,category,text,font,align,color,accent,layout}))
];
