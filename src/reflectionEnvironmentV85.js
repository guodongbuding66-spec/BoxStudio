// Procedural reflection environments: local geometry and radiance, no third-party HDRI.
// Lighting presets describe relative rendering intensity, not measured lumens or print color.
export const REFLECTION_ENVIRONMENTS_V85=Object.freeze({
 softbox:{label:'三面柔光棚',wall:'#aaaaaa',panels:[[-5,4,0,3,7,'#ffffff',4],[5,3,0,3,7,'#ffffff',4],[0,6,-5,6,3,'#ffffff',4]]},
 window:{label:'大窗自然反射',wall:'#65717c',panels:[[-5,3,-2,2.5,5.7,'#dceaff',5],[-5,3,1,2.5,5.7,'#dceaff',5],[4,2,2,4,4,'#ffdfba',.75]]},
 strip:{label:'暗棚窄条高光',wall:'#30343d',panels:[[4,2,1,.7,8,'#ffffff',8],[-4,3,-1,1.05,8,'#b9d9ff',6],[0,6,4,4,1,'#ffffff',3.4]]},
 ring:{label:'环形美容补光',wall:'#83868a',panels:[[0,3,-5,5,5,'#ffffff',2.2,'ring'],[-4,3,1,4,5,'#fff0da',2.5],[5,4,3,2,5,'#e2eeff',2.8]]}
});
const clamp=(x,a,b,fallback)=>Number.isFinite(Number(x))?Math.min(b,Math.max(a,Number(x))):fallback;
export function reflectionSettingsV85(v={}){return{environmentRig:Object.hasOwn(REFLECTION_ENVIRONMENTS_V85,v.environmentRig)?v.environmentRig:'softbox',environmentIntensity:clamp(v.environmentIntensity,0,2,1),environmentAngle:clamp(v.environmentAngle,-180,180,0)};}
export function reflectionTextureV85(T,renderer,preset){
 const settings=REFLECTION_ENVIRONMENTS_V85[preset]||REFLECTION_ENVIRONMENTS_V85.softbox,room=new T.Scene();
 room.background=new T.Color(settings.wall);const walls=new T.Mesh(new T.BoxGeometry(20,20,20),new T.MeshBasicMaterial({color:settings.wall,side:T.BackSide}));room.add(walls);
 for(const [x,y,z,w,h,color,brightness,shape]of settings.panels){
  const geo=shape==='ring'?new T.RingGeometry(Math.min(w,h)*.29,Math.min(w,h)*.5,64):new T.PlaneGeometry(w,h);
  const mat=new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(brightness),side:T.DoubleSide});const light=new T.Mesh(geo,mat);light.position.set(x,y,z);light.lookAt(0,0,0);room.add(light);
 }
 const pmrem=new T.PMREMGenerator(renderer);
 try{return pmrem.fromScene(room,.04);}
 finally{pmrem.dispose();room.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});}
}
export function applyReflectionEnvironmentV85(T,engine,settings){
 const s=reflectionSettingsV85(settings);let env=engine.environments.get(s.environmentRig);
 if(!env){env=reflectionTextureV85(T,engine.renderer,s.environmentRig);engine.environments.set(s.environmentRig,env);}
 engine.scene.environment=env.texture;engine.scene.environmentIntensity=s.environmentIntensity;engine.scene.environmentRotation.set(0,s.environmentAngle*Math.PI/180,0);
 engine.environmentState={...s};return s;
}
