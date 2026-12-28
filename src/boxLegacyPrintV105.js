// Paper box only. Face-local, y-down millimetres, as used by the live editor.
// Materialized SVG strokes and the separate shipping-mark rendering keep their own pens.
import {getFontV74,fontGlyphIssuesV74} from './fontSystemV74.js';
import {fontWeightV79} from './fontCatalogV79.js';
import {textOutlineCommands} from './ttfOutline.js';
import {textCommandBoundsV76,moveTextCommandsV76,rotateTextCommandsV76} from './textLayoutV76.js';
import {renderTemplate} from './variables.js';
export const boxInkLineV105=(s,e)=>s.schema!=='boxstudio-standalone-mark'&&e.type==='line'&&!e.svgSourceId&&!e.crossPanelSourceId&&!e.assetIdV74&&!e.patternIdV76;
export const lineWidthMmV105=2;
export function lineEndpointsV105(e,x=e.x,y=e.y){
 const w=Number(e.w),h=Number(e.h),a=(Number(e.r)||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),dx=(c*w-s*h)/2,dy=(s*w+c*h)/2,cx=x+w/2,cy=y+h/2;
 return{x1:cx-dx,y1:cy-dy,x2:cx+dx,y2:cy+dy};
}
export const plainFaceFontV105=(s,e)=>s.schema!=='boxstudio-standalone-mark'&&e.type==='text'&&!!e.fontIdV74&&!e.textStyleV76&&!e.textRunsV77?.length;
export function localPlainGlyphsV105(e,vars={}){
 const text=renderTemplate(e.template,vars),font=getFontV74(e.fontIdV74,fontWeightV79(e));
 if(!font)throw Error('文字的项目字体尚未加载，暂不可验证实际字形。');
 const issues=fontGlyphIssuesV74(e,text);if(issues.length)throw Error(issues[0]);
 // The live /box SVG and imposition both use this same inset, in local millimetres.
 return textOutlineCommands(font,text,4,1,e.fontSize||5);
}
export function plainGlyphsOnPageV105(e,vars,x,y){
 return moveTextCommandsV76(rotateTextCommandsV76(localPlainGlyphsV105(e,vars),e.r||0,e.w,e.h),x,y);
}
export function checkPlainFrameV105(e,vars){
 const commands=localPlainGlyphsV105(e,vars),b=textCommandBoundsV76(commands);
 if(!commands.length||!b.w||!b.h||b.minX<0||b.minY<0||b.maxX>e.w||b.maxY>e.h)throw Error('实际字形超出排版框或为空，请先调整文字框。');
}
