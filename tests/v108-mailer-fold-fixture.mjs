import {defaultState,cloneState} from '../src/model.js';
import {defaultsForTemplate,generateGeometry} from '../src/geometry.js';
import {createArtworkPathV86} from '../src/artworkPathV86.js';
import {ellipseNodesV87} from '../src/compoundPathV87.js';
export function mailerFixture(size={}){
 let s=cloneState(defaultState);Object.assign(s,{structure:{...defaultsForTemplate('mailer-150010'),...size},projectId:'r27-original-mailer',projectName:'飞机盒 · 原创方向核样',elements:[],dielineV38:null,hiddenGroups:{},lockedGroups:{}});
 const g=generateGeometry(s.structure);let nodes=[[18,32],[28,32],[28,96],[65,96],[65,108],[18,108]].map(p=>({p,in:p,out:p,kind:'corner'}));
 s=createArtworkPathV86(s,g,'lid',nodes,{id:'r27-L',closed:true,style:{fill:'#e51e42',stroke:'none',strokeWidth:.1}});
 s=createArtworkPathV86(s,g,'lid',ellipseNodesV87(54,44,9),{id:'r27-dot',closed:true,style:{fill:'#124be0',stroke:'none',strokeWidth:.1}});
 s.selectedId=null;s.sceneV71={outputLongEdge:1024,finish:'matte',shadow:false,yaw:.6,pitch:.45,roughness:.9};return s;
}
