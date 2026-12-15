const fs=require('fs')
let s=fs.readFileSync('reef.js','utf8')
const replace=(a,b)=>{if(!s.includes(a))throw Error(a);s=s.replace(a,()=>b)}
replace('let tail=group(g,(start-mid)*unit,0,0)',`let tail=group(g,-1,0,0)
const swim={value:v(id*2.399,.11,0)},fins=[]
// One travelling wave from head to tail. All meshes sample the same axial coordinate.
const wave=\`
uniform vec3 swim;
float bend(float x){
 float u=clamp((1.-x)*.4,0.,1.);
 return swim.y*(.055+1.8*u*u*u)*sin(swim.x-4.4*u)+swim.z*u*u;
}
\``)
let a=s.indexOf('s.uniforms.t=clock',s.indexOf('function photoFish')),b=s.indexOf('s.fragmentShader=',a)
s=s.slice(0,a)+`s.uniforms.swim=swim
s.vertexShader=wave+'attribute float density;varying float dens;\\n'+s.vertexShader
.replace('#include <beginnormal_vertex>',\`#include <beginnormal_vertex>
float axial=position.x-\${kind===2?'1.0':'0.0'};
float slope=(bend(axial+.01)-bend(axial-.01))*50.;
mat2 rot=mat2(1.,slope,-slope,1.)*inversesqrt(1.+slope*slope);
objectNormal.xz=rot*objectNormal.xz;\`)
.replace('#include <begin_vertex>',\`#include <begin_vertex>
dens=density;
transformed.xz=vec2(position.x,bend(axial))+rot*vec2(0.,position.z);\`)
`+s.slice(b)
replace('return tail}',`// Pectoral fans, hinged just behind each gill. UVs follow the rays in the atlas.
const [ox,oy,depth,ex,ey,span]=[[449,340,60,357,336,62],[1082,375,54,1000,330,47],[406,1016,44,312,1018,48],[1072,1000,41,988,1000,41]][i]
for(const side of [-1,1]){
 const hinge=group(g,(ox-mid)*unit,(cy-oy)*unit,side*depth*unit)
 const geo=new T.PlaneGeometry(1,1,14,18),pos=geo.attributes.position,uv=geo.attributes.uv
 for(let k=0;k<pos.count;k++){
  const u=uv.getX(k),r=uv.getY(k)*2-1,reach=u*(1-.25*r*r)
  const dx=(ex-ox)*reach,dy=(ey-oy)*reach+r*span*(.13+.87*u)
  pos.setXYZ(k,dx*unit,-dy*unit,side*.056*Math.sin(pi*u)*(1-r*r))
  uv.setXY(k,(ox+dx)/1254,1-(oy+dy)/1254)
 }
 geo.computeVertexNormals()
 const mat=new T.MeshStandardMaterial({map:atlas,color:index===4?0xffdf42:0xffffff,transparent:true,opacity:.74,depthWrite:false,side:T.DoubleSide,roughness:.42})
 mat.forceSinglePass=true
 const stroke={value:0}
 mat.onBeforeCompile=shader=>{
  shader.uniforms.stroke=stroke
  shader.vertexShader='uniform float stroke;\\n'+shader.vertexShader.replace('#include <begin_vertex>',\`#include <begin_vertex>
   transformed.y+=position.x*position.x*.43*sin(stroke+position.x*4.);\`)
 }
 obj(hinge,geo,mat,0,0,0)
 fins.push({hinge,side,stroke})
}
return {swim,fins}}`)
replace('let tail=photoFish(g,i,j)','let rig=photoFish(g,i,j)')
replace('fishes.push({g,tail,vel:v(dir*.13,0,0),goal:null,time:0})',`g.rotation.set(0,dir===1?0:pi,0,'YZX')
  fishes.push({g,...rig,vel:v(dir*.13,0,0),goal:null,time:0,turn:0,lift:0,beat:j*1.71,speed:.13})`)
replace('let {g,vel,tail}=f','let {g,vel,swim,fins}=f')
a=s.indexOf('  vel.lerp(aim');if(a<0)a=s.indexOf('vel.lerp(aim')
b=s.indexOf('for(let i=food.length',a)
s=s.slice(0,a)+`// Steer through an arc, slowing before tight turns and alternating strokes with glides.
const ease=rate=>1-Math.exp(-dt*rate)
const pace=.86+.14*Math.sin(t*1.65+j*2.3)
for(const axis of ['x','z']){
 const edge=axis==='x'?1.36:.4
 aim[axis]-=Math.sign(p[axis])*.41*T.MathUtils.smoothstep(Math.abs(p[axis]),edge-.15,edge)
}
aim.y+=.012*Math.sin(t*1.14+j)
let diff=Math.atan2(-aim.z,aim.x)-g.rotation.y
diff=Math.atan2(Math.sin(diff),Math.cos(diff))
if(Math.abs(diff)>2.82&&Math.abs(f.turn)>.4)diff=Math.sign(f.turn)*Math.abs(diff)
f.turn+=(clamp(diff*3.1,-2.45,2.45)-f.turn)*ease(6)
g.rotation.y+=f.turn*dt
f.lift+=(clamp(aim.y/.14,-1,1)-f.lift)*ease(4)
const speed=Math.min(near?.34:.185,aim.length())*pace*(1-.65*Math.min(1,Math.abs(diff)/pi))
f.speed+=(speed-f.speed)*ease(3.6)
const pitchTarget=clamp(Math.atan2(aim.y,.065+Math.hypot(aim.x,aim.z)),-.58,.58)
g.rotation.z+=(pitchTarget-g.rotation.z)*ease(3.8)
g.rotation.x+=(-.105*f.turn-g.rotation.x)*ease(4)
const drive=clamp(f.speed/.28,0,1)
swim.value.x+=dt*(5.1+drive*10.4+.36*(j%5))
swim.value.y=(.065+.092*drive)*pace
swim.value.z=.078*f.turn
f.beat+=dt*(6.6+3.1*drive+2.9*Math.abs(f.lift)+.24*(j%5))
let thrust=0
for(const {hinge,side,stroke} of fins){
 const phase=f.beat+side*f.turn*.19
 const spread=.53+.27*Math.cos(phase)+.095*side*f.turn+.12*Math.abs(f.lift)
 const sweep=.14+.36*Math.sin(phase)+.31*f.lift+.085*side*f.turn
 hinge.rotation.set(side*(.35*Math.cos(phase)+.29*f.lift),side*spread,sweep,'YZX')
 stroke.value=phase
 thrust+=.5*Math.cos(phase)*Math.sin(spread)
}
let forward=f.speed*Math.cos(g.rotation.z)
vel.set(Math.cos(g.rotation.y)*forward,f.speed*Math.sin(g.rotation.z)+.052*f.lift+.018*thrust,-Math.sin(g.rotation.y)*forward)
p.addScaledVector(vel,dt);p.clamp(v(-1.36,.135,-.39),v(1.36,.91,.4))
}
`+s.slice(b)
fs.writeFileSync('reef.js',s)
