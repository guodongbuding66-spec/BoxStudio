import assert from 'node:assert/strict';
import {workspacePrefsV83,workspaceWidthsV83,DEFAULT_LAYOUT_V83} from '../src/layoutV83.js';
import {fitZoomV94} from '../src/workspaceFitV94.js';
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++};
for(const w of [901,1024,1150,1280,1360,1440,1680,1920])for(const left of [true,false])for(const inspector of [true,false])for(const preview of [true,false])for(const stack of [true,false]){
 const a=workspaceWidthsV83(w,{left,inspector,preview,stack,leftWidth:340,inspectorWidth:420,previewWidth:380});
 check(a.canvas>=400,`${w} minimum canvas ${a.canvas}`);check(a.rail+a.left+a.canvas+a.right===w,'all columns exact');check(!a.split||a.right===a.inspector+a.preview,'split widths');check(left||a.left===0,'left close');check(inspector||a.inspector===0,'inspector close');check(preview||a.preview===0,'preview close');
}
check(workspaceWidthsV83(1440,DEFAULT_LAYOUT_V83).canvas>=720,'new wide default');check(!workspaceWidthsV83(1440,DEFAULT_LAYOUT_V83).split,'new stacked default');
check(workspaceWidthsV83(1440,{...DEFAULT_LAYOUT_V83,stack:false}).split,'explicit legacy side-by-side honored');check(workspacePrefsV83({stack:false}).stack===false,'saved legacy preference remains');
for(const [cw,ch] of [[344,450],[720,500],[864,750],[1440,850]])for(const [bw,bh] of [[783,423],[550,950],[100,100],[3500,70],[70,3500]])for(const p of [32,40,48]){
 let z=fitZoomV94({baseWidth:bw,baseHeight:bh,clientWidth:cw,clientHeight:ch,paddingX:p,paddingY:p,min:1,max:800});
 check(Number.isInteger(z),'integer fit');if(z>1)check(z/100*bw<=cw-p-1+1e-7&&z/100*bh<=ch-p-1+1e-7,'conservative fit does not crop');
}
check(fitZoomV94({baseWidth:30,baseHeight:40,clientWidth:0,clientHeight:0})===null,'hidden surface ignored');
check(fitZoomV94({baseWidth:100,baseHeight:100,clientWidth:30,clientHeight:120,paddingX:40})===null,'unpadded viewport must be valid');
check(fitZoomV94({baseWidth:NaN,baseHeight:100,clientWidth:400,clientHeight:300})===null,'nonfinite geometry rejected');
console.log('PASS V94 workspace layout/fit',checks,'checks');
