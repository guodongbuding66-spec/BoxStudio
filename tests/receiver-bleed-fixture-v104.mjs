import{fixtureV102}from'./receiver-fixture-v102.mjs';
export function fixtureV104(options={thickness:5}){const s=fixtureV102(options);s.elements=s.elements.filter(e=>e.id!=='pair');s.elements.push({id:'edge-authored',type:'production-polygon',panelId:'lid-tuck',group:'artwork',x:20,y:-2,w:50,h:12,r:0,points:[[20,-2],[70,-2],[70,10],[20,10]],fillColor:'#df481a',zIndex:3});return s;}
export const stockV104={width:1480,height:1460,margin:4,gap:4,bleed:.5,orientation:'rotate',method:'rectangular',gripper:2,quantity:40};
