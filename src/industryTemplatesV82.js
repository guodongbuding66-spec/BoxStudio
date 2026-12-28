import {createIndustryProjectV80} from './industryTemplatesV80.js';
import {fitPolygonTemplateV80} from './templateFitV80.js';

// Original product briefs. Each has a real recommended structure and nominal
// internal dimensions (mm); no third-party packaging designs were imported.
const families=[
 ['声研','SONIC LAB','electronics','#e9edf3',['#315b86','#5c477c','#286869','#9b5935'],[
  ['无线耳机','headphones','drawer-box',[185,145,70]],['便携音箱','speaker','straight-tuck-end',[125,100,110]],['麦克风配件','mic','mailer-150010',[220,115,60]],['音频线材','cable','reverse-tuck-end',[100,55,155]]]],
 ['电序','VOLT WORKS','electronics','#e7f0ec',['#21675b','#285a88','#555f40','#645371'],[
  ['桌面充电器','plug','auto-lock-bottom',[105,85,120]],['数据转接器','usb','straight-tuck-end',[90,45,105]],['移动电源','battery','drawer-box',[115,170,50]],['智能路由器','router','fefco-0427',[240,190,85]]]],
 ['工格','TOOL GRID','hardware','#f6efdf',['#704d25','#885134','#355c69','#666647'],[
  ['扳手套装','wrench','roll-lock-mailer',[295,145,55]],['测量工具','ruler','reverse-tuck-end',[250,60,45]],['冲击钻附件','drill','auto-lock-bottom',[160,100,110]],['紧固件组合','hammer','double-wall-partition-tray',[220,155,50]]]],
 ['纸序','PAPER INDEX','office','#f1ece4',['#6a6553','#a14d58','#446e73','#694a78'],[
  ['便签纸','notebook','sleeve-carton',[110,110,45]],['书写笔组','pencil','drawer-box',[195,75,36]],['手账本','book-open','four-flap-folder',[230,165,45]],['手作剪纸工具','scissors','hinged-roll-end-box',[210,115,45]]]],
 ['居物','HOME OBJECT','home','#ebe9e0',['#4e6959','#8a5a44','#667183','#896a40'],[
  ['桌面小夜灯','lamp','auto-lock-bottom',[145,145,185]],['家居收纳配件','house','fefco-0203',[260,190,150]],['香氛礼盒','pack-1f56f','full-depth-lid-box',[175,120,85]],['便携雨具','umbrella','straight-tuck-end',[280,70,65]]]],
 ['光谱','SPECTRAL','gift','#eae7ed',['#565674','#935d74','#496e63','#93703f'],[
  ['眼镜收纳盒','glasses','drawer-box',[175,75,55]],['腕表礼盒','watch','lid-base-box',[115,115,80]],['摄影配件','camera','roll-end-lid-base-box',[160,140,95]],['首饰礼盒','gem','hexagonal-prism',[85,85,50]]]],
 ['发·序','DISPATCH','shipping','#f1e8d6',['#7b5536','#4e6353','#375b78','#665477'],[
  ['订阅包裹','package','mailer-150010',[290,220,85]],['电商发货箱','truck','side-seal-rsc',[350,270,200]],['仓储备件箱','warehouse','fefco-0203',[300,220,145]],['展示邮寄盒','box','fefco-0427',[245,180,80]]]],
 ['清源','REFILL HOUSE','care','#e6eee6',['#436653','#426b86','#947049','#83586d'],[
  ['植物护理','leaf','reverse-tuck-end',[100,65,180]],['清洁喷瓶','spray-can','auto-lock-bottom',[110,85,220]],['清洁刷具','brush','sleeve-carton',[200,95,45]],['替换装护理','droplet','straight-tuck-end',[95,65,145]]]]
];
export const INDUSTRY_PRESETS_V82=Object.freeze(families.flatMap(([brandZh,brand,category,background,colors,products],i)=>products.map(([product,asset,recommendedTemplate,dimensions],j)=>Object.freeze({
 id:`series-v82-${i}-${j}`,name:`${brandZh} · ${product}`,brand,brandZh,category,product,subtitle:product,series:brandZh,variant:j,sku:`${brand.replace(/\W+/g,'-')}-${String(j+1).padStart(2,'0')}`,background,accent:colors[j],asset,layout:['frame','band','gallery','pattern'][j],sizeFactor:1,recommendedTemplate,dimensions:Object.freeze({length:dimensions[0],width:dimensions[1],height:dimensions[2]})
}))));
// An explicit structure selection still wins over the recommended structure.
export function createIndustryProjectV82(current,preset,{templateId,title}={}){
 const chosen=templateId||preset.recommendedTemplate;
 return fitPolygonTemplateV80(createIndustryProjectV80(current,preset,{templateId:chosen,title,dimensions:chosen===preset.recommendedTemplate?preset.dimensions:undefined}));
}
