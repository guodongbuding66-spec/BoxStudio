// Original ideal two-corner glued-bottom linkage. Not a template, manufacturing
// approval, artwork transformation, or a 0713/105010 dieline. Lengths in mm.
const add=(a,b)=>a.map((x,i)=>x+b[i]), sub=(a,b)=>a.map((x,i)=>x-b[i]);
const mul=(a,t)=>a.map(x=>x*t), dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>Math.hypot(...a), unit=a=>mul(a,1/norm(a));
function rotate(v,k,angle){
 const c=Math.cos(angle),s=Math.sin(angle);
 return add(add(mul(v,c),mul(cross(k,v),s)),mul(k,dot(k,v)*(1-c)));
}
export function preGluePoseV112({length:L,width:W,height:H,opening}) {
 if(![L,W,H,opening].every(Number.isFinite)||Math.min(L,W,H)<1||Math.max(L,W,H)>2000||opening<0||opening>90)throw Error('长宽高须为 1–2000 mm，开筒角须在 0–90°。');
 const d=W/2;
 if(L<=d||H<d)throw Error('原理台要求长 > 半宽、高 ≥ 半宽，否则胶翼或平折底片放不进盒筒。');
 const t=opening*Math.PI/180,c=opening===90?0:Math.cos(t),s=opening===90?1:Math.sin(t);
 // A diagonal on the major sheet U+a coincides with V+b on the minor sheet.
 // This vector equation with both sheets hinged to the tube gives sin(alpha)
 // = (1-cos(theta))/sin(theta) = tan(theta/2); use the latter near zero.
 const sa=opening===90?1:Math.tan(t/2),ca=Math.sqrt(Math.max(0,(1-sa)*(1+sa)));
 const A=[0,0,0],U=[1,0,0],V=[c,s,0],a=[0,sa,ca],b=[s*sa,-c*sa,ca];
 const B=mul(U,L),D=mul(V,W),C=add(B,D),P=mul(add(U,a),d),Q=mul(a,d);
 const axis=unit(add(U,a)),radial=v=>sub(v,mul(axis,dot(axis,v)));
 const r0=radial(a),r1=radial(V),wingAngle=Math.atan2(dot(axis,cross(r0,r1)),dot(r0,r1));
 // Derive the wing from the major sheet by rotating its flat coordinates about
 // its physical diagonal. Derive the side tab separately about its wall root.
 const wing=[A,rotate(P,axis,wingAngle),rotate(Q,axis,wingAngle)];
 const minor=[A,mul(add(V,b),d),mul(V,d)];
 const flip=p=>[C[0]-p[0],C[1]-p[1],p[2]],major=[A,B,add(B,mul(a,d)),P];
 const pairs=[{id:'A',main:major,wing,minor},{id:'C',main:major.map(flip),wing:wing.map(flip),minor:minor.map(flip)}];
 const top=p=>add(p,[0,0,H]),corners=[A,B,C,D];
 const walls=corners.map((p,i)=>{const q=corners[(i+1)%4];return[p,q,top(q),top(p)];});
 const seamGap= W*s-2*d*sa; // perpendicular separation of the two main free edges; not empty area or lock strength
 return {length:L,width:W,height:H,opening,foldAngle:Math.asin(sa)*180/Math.PI,wingAngle:Math.abs(wingAngle)*180/Math.PI,pairs,walls,corners,depth:d,glueArea:d*d/2,glueError:Math.max(...pairs.flatMap(({wing,minor})=>wing.map((p,i)=>norm(sub(p,minor[i]))))),seamGap:Math.max(0,seamGap)};
}
