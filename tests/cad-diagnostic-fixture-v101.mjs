export function fixtureV101(){
 // Closed bow-tie, in a larger sheet to permit real focus/fit. Every legal
 // neighboring segment shares one node ID, not merely coincident endpoints.
 const p=[[20,20],[100,80],[20,80],[100,20]];
 return{schema:'boxstudio-dieline-v38',version:1,width:250,height:180,template:'r20-synthetic-cad',settings:{bleedMm:0,safeMm:0},metadata:{},panels:[],zones:{bleed:[],safe:[],glue:[]},nodes:p.map(([x,y],k)=>({id:'n'+(k+1),x,y})),edges:p.map((_,k)=>({id:'cut-'+(k+1),a:'n'+(k+1),b:'n'+((k+1)%4+1),curve:'line',lineType:'CUT'}))};
}
