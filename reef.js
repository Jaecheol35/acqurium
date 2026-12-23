import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const $=s=>document.querySelector(s),pick=$('#pick'),hint=$('#hint'),R=new T.WebGLRenderer({antialias:true}),canvas=R.domElement,S=new T.Scene,C=new T.PerspectiveCamera(40,1,.003,30),v=(...a)=>new T.Vector3(...a),rand=(a=0,b=1)=>a+Math.random()*(b-a),pi=Math.PI,clamp=T.MathUtils.clamp
document.body.prepend(canvas)
R.setPixelRatio(Math.min(devicePixelRatio,1.6))
onresize=()=>{R.setSize(innerWidth,innerHeight);C.aspect=innerWidth/innerHeight;C.updateProjectionMatrix()};onresize()
S.background=new T.Color(0x021625)
S.fog=new T.FogExp2(0x007291,.098)
S.add(new T.HemisphereLight(0xaffaff,0x83a3bd,1.32))
const sun=new T.DirectionalLight(0xfff6da,2.1);sun.position.set(-1.5,5,1.2);S.add(sun)
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap
sun.castShadow=true;sun.shadow.mapSize.set(2048,1024)
Object.assign(sun.shadow.camera,{left:-1.7,right:1.7,top:1.15,bottom:-1.15,near:3,far:8})
sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.002;sun.shadow.bias=-.00015
let rim=new T.DirectionalLight(0x80edff,1.25);rim.position.set(1,2,-4);S.add(rim)
const noiseGL=`
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float noise3(vec3 p){
vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+1.),f.x),f.y),f.z);}
float lightNet(vec3 w,float t){
vec2 p=(w.xz+w.y*vec2(.31,-.24))*13.;
p+=.64*sin(p.yx*1.43+t*.62)+.35*sin(p.xy*2.12-t*.53);
vec3 a=vec3(p,t*.21);
mat3 m=mat3(-2.,-1.,2.,3.,-2.,1.,1.,2.,2.);
vec3 b=m*a*.49,c=m*b*.46,d=m*c*.44;
float f=min(length(fract(b)-.5),min(length(fract(c)-.5),length(fract(d)-.5)));
return pow(clamp(f*1.83,0.,1.),6.);}
`
const rockMap=new T.TextureLoader().load('__STONE__')
rockMap.wrapS=rockMap.wrapT=T.RepeatWrapping;rockMap.colorSpace=T.SRGBColorSpace
// Render just the fish along the light direction, independently of solid scenery.
const fishDepth=new T.WebGLRenderTarget(1024,512,{depthTexture:new T.DepthTexture(1024,512)})
const lightView=new T.OrthographicCamera(-1.78,1.78,1.15,-1.15,3,8)
lightView.position.set(-.38,5,.42);lightView.lookAt(0,0,0);lightView.updateMatrixWorld()
lightView.layers.set(1)
const lightMatrix=new T.Matrix4().multiplyMatrices(lightView.projectionMatrix,lightView.matrixWorldInverse)
const depthOnly=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
function drawFishDepth(){
 if(!displayFlags.value.y)return
 const previous=S.overrideMaterial
 S.overrideMaterial=depthOnly
 R.setRenderTarget(fishDepth);R.render(S,lightView);R.setRenderTarget(null)
 S.overrideMaterial=previous
}
const waterShade=`
uniform sampler2D fishDepth;
uniform mat4 lightMatrix;
float fishShade(vec3 world,float time){
 vec3 uvz=(lightMatrix*vec4(world,1.)).xyz*.5+.5;
 vec2 p=(world.xz+world.y*vec2(.31,-.24))*13.;
 vec2 wave=.64*sin(p.yx*1.43+time*.62)+.35*sin(p.xy*2.12-time*.53);
 wave+=.25*sin(p.xy*3.7+p.yx+time*1.27);
 vec2 texel=vec2(1./3.56,1./2.30);
 vec2 center=uvz.xy+wave*texel*.006;
 float radius=.021;
 vec2 dir=vec2(.707,.707);
 float coverage=0.;
 for(int i=0;i<16;i++){
  vec2 tap=center+dir*sqrt((float(i)+.5)/16.)*radius*texel;
  float height=(uvz.z-texture2D(fishDepth,tap).r)*5.;
  coverage+=smoothstep(.002,.018,height)*(1.-.14*smoothstep(.12,.86,height));
  dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
 }
 float shade=pow(coverage/16.,.66); return 1.-shade*(.69+.026*wave.x);
}
`
function reefMaterial(code){
const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.83})
m.customProgramCacheKey=()=>code
m.onBeforeCompile=s=>{
s.uniforms.t=clock
s.vertexShader='varying vec3 w;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nw=position;')
s.uniforms.fishDepth={value:fishDepth.depthTexture}
s.uniforms.lightMatrix={value:lightMatrix}
s.fragmentShader=s.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\ndiffuseColor.rgb*=1.+displayFlags.z*vec3(.65,1.05,1.12)*lightNet(w,t);if(displayFlags.y>.5)diffuseColor.rgb*=fishShade(w,t);')
s.uniforms.rockMap={value:rockMap};s.fragmentShader='uniform sampler2D rockMap;uniform float t;varying vec3 w;\n'+noiseGL+waterShade+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+code+'\n')
};return m}

const sphere=new T.SphereGeometry(1,24,16),low=new T.IcosahedronGeometry(1,0),mats=new Map()
function mat(c){if(c.isMaterial)return c;if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c}));return mats.get(c)}
function add(parent,o,x=0,y=0,z=0){parent.add(o);o.position.set(x,y,z);return o}
function obj(p,g,c,x,y,z,a=1,b=1,d=1){let o=add(p,new T.Mesh(g,mat(c)),x,y,z);o.scale.set(a,b,d);return o}
const ball=(p,c,...args)=>obj(p,sphere,c,...args),group=(p,...args)=>add(p,new T.Group(),...args)
const clock={value:0},box=new T.BoxGeometry(3,1,1)
obj(S,box,new T.ShaderMaterial({side:T.BackSide,uniforms:{t:clock},vertexShader:'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
varying vec3 w;uniform float t;
void main(){float h=w.y+.5;float x=w.x+w.z*.51-h*.36;
float a=.46+.16*sin(x*13.+t*.23)+.11*sin(x*28.-t*.21)+.08*sin(x*58.+t*.31)+.045*sin(x*111.+t*.5);
a*=.74+.26*sin(x*4.+t*.18);
vec3 col=mix(vec3(.009,.085,.18),vec3(.015,.63,.76),pow(h,1.65));
col+=vec3(.29,.46,.41)*h*a*a;
if(w.y>.4999){float f=sin(w.z*75.+sin(w.x*15.+t)*3.+t)+sin(w.x*54.+w.z*33.-t)+sin(w.z*143.+w.x*32.+sin(w.x*38.+t)*3.);col+=.065*f+.24*pow(abs(f)/3.,4.);}
gl_FragColor=vec4(col,1.);}`}),0,.5,0)
add(S,new T.LineSegments(new T.EdgesGeometry(box),new T.LineBasicMaterial({color:0x8efaff,transparent:true,opacity:.43})),0,.5,0)
let sand=new T.PlaneGeometry(3,1,180,60);sand.rotateX(-pi/2)
let pos=sand.attributes.position,colors=[]
for(let i=0;i<pos.count;i++){let x=pos.getX(i),z=pos.getZ(i);pos.setY(i,.044+.008*Math.sin(12*x+z*5)+rand(0,.004));let k=rand(.78,1);colors.push(k,k*.86,k*.61)}
sand.setAttribute('color',new T.Float32BufferAttribute(colors,3));sand.computeVertexNormals()
let floor=reefMaterial(`
float grain=hash(floor(w*1150.));
float ripple=sin(w.z*133.+sin(w.x*21.)+noise3(w*24.)*3.);
diffuseColor.rgb*=(.55+.19*grain+.045*ripple)*vec3(.86,1.,1.18);
`)
obj(S,sand,floor).receiveShadow=true
obj(S,new T.BoxGeometry(3,.031,1),0x9b9277,0,.0155,0)
let pieces=[]
function stamp(g,c,p,size,q){let geo=g.clone();if(geo.index)geo=geo.toNonIndexed();geo.deleteAttribute('uv');geo.scale(...size);if(q)geo.applyQuaternion(q);geo.translate(...p);let arr=[];for(let i=0;i<geo.attributes.position.count;i++)arr.push(...new T.Color(c).toArray());geo.setAttribute('color',new T.Float32BufferAttribute(arr,3));pieces.push(geo)}
const tube=new T.CylinderGeometry(.72,1,1,6),up=v(0,1,0)
function twig(a,b,r,c){stamp(tube,c,a.clone().lerp(b,.5),[r,a.distanceTo(b),r],new T.Quaternion().setFromUnitVectors(up,b.clone().sub(a).normalize()))}
for(let i=0;i<1250;i++){let r=rand(.002,.012);stamp(low,[0xecdaac,0xa69483,0xfff3cd,0x948d87][i%4],v(rand(-1.48,1.48),.051,rand(-.48,.48)),[r,r*.55,r*.8])}
function branch(p,r,n,c){let b=p.clone().add(v(rand(-1,1),rand(.7,1.6),rand(-.6,.6)).multiplyScalar(r));twig(p,b,r*.19,c);stamp(low,c,b,[r*.18,r*.18,r*.18]);if(n)for(let i=0;i<3;i++)branch(b,r*.75,n-1,c)}
let anems=[],sites=[]
function stone(detail){
let geo=new T.IcosahedronGeometry(1,detail),p=geo.attributes.position,seed=rand(0,200)
for(let i=0;i<p.count;i++){
let a=v().fromBufferAttribute(p,i),{x,y,z}=a
geo.attributes.normal.setXYZ(i,x+.13*Math.cos(11*z+seed+3*x),y+.12*Math.sin(12*x+seed),z+.16*Math.cos(y*13+seed));a.multiplyScalar(1+.13*Math.sin(x*6+seed)*Math.cos(7*y+z*4)+.078*Math.cos(11*z+seed+3*x)*Math.sin(y*12)+.05*Math.cos(24*x+y*18+seed)*Math.sin(z*21))
p.setXYZ(i,...a)}
geo.computeVertexNormals();let n=geo.attributes.normal;for(let i=0;i<p.count;i++){let blend=v().fromBufferAttribute(n,i).lerp(v().fromBufferAttribute(p,i).normalize(),.48).normalize();n.setXYZ(i,...blend)}return geo}
const shadeCanvas=document.createElement('canvas');shadeCanvas.width=shadeCanvas.height=128
let ctx=shadeCanvas.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
grad.addColorStop(0,'rgba(0,12,24,.94)');grad.addColorStop(.56,'rgba(0,18,24,.58)');grad.addColorStop(1,'rgba(0,25,35,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
let shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadeCanvas),transparent:true,depthWrite:false})

const rockBeds=[[-1.15,-.18,.36,.26],[-.83,.02,.22,.23],[-.55,-.23,.16,.2],[.03,-.31,.13,.19],[.58,-.16,.24,.26],[.96,-.22,.42,.28],[1.23,.04,.18,.18],[.44,.19,.11,.15],[-1.27,.25,.12,.13]]
for(let [x,z,h,r] of rockBeds){
obj(S,new T.PlaneGeometry(r*3.4,r*2.7),shade,x,.059,z).rotation.x=-pi/2;for(let i=0;i<19;i++){let a=i*2.4,k=i?rand(.26,.59):1,dx=i?Math.cos(a)*r*.68:0,dz=i?Math.sin(a)*r*.65:0
stamp(stone(i===0?10:k>.505?8:6),[0x394859,0x63596a,0x475967,0x365662,0x796279][i%5],v(x+dx,.045+h*k*.4,z+dz),[r*k,h*k*.65,r*k*.84],new T.Quaternion().setFromEuler(new T.Euler(rand(-.2,.2),rand(0,6),rand(-.3,.3))))}
branch(v(x-.065,h*.8,z-.055),.065,4,[0xff775b,0xca7bfa,0xffae49,0xe95079][anems.length%4])
let base=v(x+.04,h+.035,z+.038),c=[0xfd649d,0x61f6b1,0xffa854,0xbd82ff][anems.length%4]
if(Math.abs(x)>.3&&x!==.96)sites.push(v(x-.02,.045+h*.72,.49))
ball(S,new T.MeshStandardMaterial({color:c,roughness:.32}),...base,.061,.039,.056)
ball(S,0x823b31,base.x,base.y+.039,base.z,.013,.005,.008)
let tent=new T.InstancedMesh(new T.SphereGeometry(1,8,12),tentacleMaterial(c),128);S.add(tent);anems.push({base,tent})
}
﻿// Moray den. Remove the rock faces crossing the passage, including their shadow geometry.
function carveDen(geo){
 const p=geo.attributes.position,indices=[]
 for(let k=0;k<p.count;k+=3){
  const x=(p.getX(k)+p.getX(k+1)+p.getX(k+2))/3-.96
  const y=(p.getY(k)+p.getY(k+1)+p.getY(k+2))/3-.245
  if(p.getZ(k)>-.245&&Math.hypot(x/.115,y/.094)<1)continue
  indices.push(k,k+1,k+2)
 }
 geo.setIndex(indices);return geo
}
for(let j=0;j<17;j++){
 const a=j*2*pi/17
 stamp(stone(4),0x63596a,v(.96+.142*Math.cos(a),.245+.12*Math.sin(a),.035+.011*Math.cos(5*a)),[.057,.049,.082],new T.Quaternion().setFromAxisAngle(v(0,0,1),a))
}

const carved=carveDen(mergeGeometries(pieces)).toNonIndexed()
pieces=[carved]
for(let j=0;j<23;j++){
 const a=j*2*pi/23
 stamp(stone(3),0x63596a,v(.96+.116*Math.cos(a),.245+.094*Math.sin(a),.083+.009*Math.cos(5*a)),[.036+.007*Math.sin(7*a),.034,.037],new T.Quaternion().setFromAxisAngle(v(0,0,1),a))
}
let reef=obj(S,mergeGeometries(pieces),reefMaterial(`
float n=noise3(w*25.)*.48+noise3(w*69.)*.3+noise3(w*181.)*.22;
float pores=noise3(w*330.);
if(max(max(vColor.r,vColor.g),vColor.b)<.32){
vec3 weights=pow(abs(normalize(cross(dFdx(w),dFdy(w)))),vec3(3.));
weights/=dot(weights,vec3(1.));
vec3 p=w*2.95;
vec3 stone=texture2D(rockMap,p.yz).rgb*weights.x+texture2D(rockMap,p.xz).rgb*weights.y+texture2D(rockMap,p.xy).rgb*weights.z;
diffuseColor.rgb=stone*(.57+.51*n)*(.48+.52*smoothstep(.04,.19,w.y));
}else diffuseColor.rgb*=.69+.6*pores;
`));reef.castShadow=reef.receiveShadow=true;pieces=[]
// Sample exposed faces so grazing targets and turf share the same surface.
const patches=[]
reef.updateMatrixWorld()
for(let origin of sites){
 const hit=new T.Raycaster(origin,v(0,0,-1)).intersectObject(reef)[0]
 if(!hit||hit.point.z>.206||hit.point.y<.143)continue
 const point=hit.point,patch=group(S,...point),blades=[]
 for(let j=0;j<390;j++){
  let a=rand(0,2*pi),r=Math.sqrt(rand())*.039,x=Math.cos(a)*r,y=Math.sin(a)*r*.63
  let blade=new T.ConeGeometry(rand(.0008,.0026),rand(.008,.021),4)
  blade.rotateX(rand(.44,1.33));blade.rotateZ(rand(-.65,.65))
  blade.translate(x,y,rand(-.006,.002)-r*.13)
  let arr=[],col=new T.Color([0x5a821d,0x95bb27,0x395f12,0x789923,0xa6bb3e][j%5])
  for(let k=0;k<blade.attributes.position.count;k++)arr.push(...col.toArray())
  blade.setAttribute('color',new T.Float32BufferAttribute(arr,3));blades.push(blade)
 }
 obj(patch,mergeGeometries(blades),new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}),0,0,0)
 patches.push({patch,point,owner:null})
}
const dummy=new T.Object3D()
function tentacleMaterial(c){
let m=new T.MeshStandardMaterial({color:c,roughness:.33})
m.onBeforeCompile=s=>{s.uniforms.t=clock;s.vertexShader='uniform float t; varying float tip;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
tip=position.y*.5+.5;
transformed.xz*=(.75-.43*tip)+1.15*smoothstep(.69,.91,tip);
transformed.x+=tip*tip*4.3*sin(t*1.75+instanceMatrix[3].x*41.+tip*3.);
transformed.z+=tip*1.5*cos(t+instanceMatrix[3].z*45.+tip*4.);`);s.fragmentShader='varying float tip;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
diffuseColor.rgb=mix(diffuseColor.rgb*(.25+.85*tip),vec3(.96,1.,.67),smoothstep(.72,.97,tip)*.61+.08*sin(tip*35.));`)}
return m}
function sway(t){
 for(let {base,tent} of anems){
  for(let i=0;i<128;i++){
   let a=i*2.39996,r=Math.sqrt((i+8)/136),l=.042+.011*Math.sin(i*23)+.006*Math.cos(t*1.4+i)
   dummy.rotation.set(r*.9*Math.sin(a),0,-r*.9*Math.cos(a)-.095*Math.sin(t*1.7+a))
   dummy.position.set(.048*r*Math.cos(a),.022,.045*r*Math.sin(a)).add(base).addScaledVector(up.clone().applyQuaternion(dummy.quaternion),l*.81)
   dummy.scale.set(.0056,l,.0056);dummy.updateMatrix();tent.setMatrixAt(i,dummy.matrix)
  }
  tent.instanceMatrix.needsUpdate=true
 }
 for(let {patch} of patches)patch.scale.y+=(1-patch.scale.y)*.003
}
const fishAndShrimpScale=.75
const shrimpHeight=.077-.024*(1-fishAndShrimpScale)
const fishes=[],shrimp=[],food=[],targets=[]
﻿const names=['흰동가리','블루탱','커퍼밴드 나비고기','진주비늘 나비고기','옐로탱']
const atlas=new T.TextureLoader().load('__ATLAS__')
atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy())
// x, dorsal edge, belly edge, half thickness, extended dorsal and anal fin limits
const profiles=[
[[144,278,374,12],[178,278,374,21,190,432],[215,260,386,34,171,450],[260,230,405,48,178,447],[300,204,417,54,199,418],[330,193,418,60,164,423],[368,190,419,66,139,475],[402,190,420,65,145,468],[444,194,419,62,188,423],[490,209,405,55],[535,230,388,45],[568,253,370,35],[596,279,350,22],[610,300,335,12],[614,315,322,1]],
[[728,292,365,12],[765,292,361,22,240,425],[810,280,376,32,202,454],[863,253,394,46,175,469],[923,223,423,56,154,468],[987,206,442,64,144,470],[1040,201,450,64,148,460],[1090,211,446,60,176,447],[1140,232,430,53],[1180,267,412,40],[1214,309,391,27],[1235,340,375,13],[1241,354,364,1]],
[[115,939,996,10],[152,923,1006,18,730,1140],[200,888,1044,29,714,1140],[250,843,1080,38,709,1135],[306,802,1099,45,705,1148],[350,784,1100,49,716,1122],[390,792,1097,48,742,1100],[426,819,1088,43,808,1089],[468,887,1069,34],[500,950,1052,23],[532,988,1036,13],[570,1005,1033,8],[605,1010,1029,5],[609,1019,1023,1]],
[[741,934,994,10],[780,911,1015,19,793,1115],[829,871,1040,29,778,1110],[884,829,1067,39,762,1098],[936,800,1083,46,754,1088],[993,782,1080,51,754,1090],[1048,786,1071,49,772,1077],[1094,813,1053,41],[1131,866,1025,33],[1165,905,1005,22],[1196,930,981,14],[1234,943,964,6],[1240,954,959,1]]]
const tails=[[[10,310,356],[25,267,392],[60,246,414],[92,251,406],[120,266,389],[145,278,374]],[[646,261,406],[674,268,397],[710,284,377],[730,292,365]],[[14,931,980],[33,880,1024],[57,860,1044],[84,891,1025],[117,939,996]],[[642,872,1056],[674,888,1035],[706,914,1013],[744,934,994]]]
function photoFish(g,index,id){
let i=index===4?1:index,rows=profiles[i],start=rows[0][0],end=rows.at(-1)[0],mid=(start+end)/2,cy=[322,329,965,953][i],unit=2/(end-start)
let tail=group(g,-1,0,0)
const swim={value:v(id*2.399,.11,0)},fins=[]
// One travelling wave from head to tail. All meshes sample the same axial coordinate.
const wave=`
uniform vec3 swim;
float bend(float x){
 float u=clamp((1.-x)*.4,0.,1.);
 return swim.y*(.055+1.8*u*u*u)*sin(swim.x-4.4*u)+swim.z*u*u;
}
`
function surface(parent,grid,n,kind){
let coords=[],uv=[],tri=[],opacity=[]
// Weld the dorsal seam and terminate the two ends with shared pole vertices.
const closed=index===0&&kind===0
const stride=closed?n:n+1
for(let a=0;a<grid.length;a++)for(let b=0;b<stride;b++){
 const [x,y,z,alpha]=grid[a](b/n)
 coords.push((x-(parent===tail?start:mid))*unit,(cy-y)*unit,z*unit)
 let tx=x,ty=y
 if(closed){
  const nose=T.MathUtils.smoothstep(x,574,615)
  tx-=nose*13+7*T.MathUtils.smoothstep(x,500,560)*(1-T.MathUtils.smoothstep(y,236,266))
  if(y<240&&x>440)ty+=12*T.MathUtils.smoothstep(x,440,480)*(1-T.MathUtils.smoothstep(y,215,240))
  ty=T.MathUtils.lerp(ty,318,nose*.35)
 }
 uv.push(tx/1254,1-ty/1254);opacity.push(alpha)
 const q=a*stride+b,r=a*stride+(b+1)%stride
 if(a&&(closed||b<n))tri.push(q-stride,q,r,r-stride,q-stride,r)
}
if(closed){
 for(const front of [false,true]){
  const base=front?(grid.length-1)*stride:0,pole=coords.length/3
  coords.push(((front?615:136)-mid)*unit,(cy-(front?318.5:326))*unit,0)
  uv.push((front?601:141)/1254,1-(front?318:326)/1254);opacity.push(1)
  for(let j=0;j<n;j++){
   const u=base+j,w=base+(j+1)%n
   if(front)tri.push(u,pole,w);else tri.push(w,pole,u)
  }
 }
}
let geo=new T.BufferGeometry()
for(let [name,data,size] of [['position',coords,3],['uv',uv,2],['density',opacity,1]])geo.setAttribute(name,new T.Float32BufferAttribute(data,size))
geo.setIndex(tri);geo.computeVertexNormals()
let m=new T.MeshStandardMaterial({map:atlas,side:T.DoubleSide,roughness:.51,transparent:!!kind,depthWrite:!kind,alphaTest:closed?0:kind?.09:.44})
m.forceSinglePass=true
m.customProgramCacheKey=()=>kind+'-'+index
m.onBeforeCompile=s=>{
s.uniforms.swim=swim
s.vertexShader=wave+'attribute float density;varying float dens;\n'+s.vertexShader
.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
float axial=position.x-${kind===2?'1.0':'0.0'};
float slope=(bend(axial+.01)-bend(axial-.01))*50.;
mat2 rot=mat2(1.,slope,-slope,1.)*inversesqrt(1.+slope*slope);
objectNormal.xz=rot*objectNormal.xz;`)
.replace('#include <begin_vertex>',`#include <begin_vertex>
dens=density;
transformed.xz=vec2(position.x,bend(axial))+rot*vec2(0.,position.z);`)
s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,diffuseColor.rgb*0.78,0.48);');s.fragmentShader='varying float dens;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
${index===4?'float lum=dot(diffuseColor.rgb,vec3(.26,.58,.16));if(distance(vMapUv*1254.,vec2(1144.,965.))>23.)diffuseColor.rgb=vec3(1.,.74,.018)*(.68+.55*lum);':''}
${kind?'diffuseColor.a*=clamp(dens+.15*pow(.5+.5*sin(vMapUv.x*1400.+vMapUv.y*310.),5.),.2,1.);':''}
${closed?'diffuseColor.rgb=mix(vec3(.95,.188,.008),diffuseColor.rgb,smoothstep(.69,.98,diffuseColor.a));diffuseColor.a=1.;':''}
  diffuseColor.rgb*=1.21;`)}
let mesh=obj(parent,geo,m,0,0,0);mesh.layers.enable(1);mesh.userData.id=id;targets.push(mesh);return mesh}
// Elliptical cross sections with photographic UVs shared by both flanks
let curve=new T.CatmullRomCurve3(rows.map(([x,a,b])=>v(x,a,b)))
const samples=45
let rings=Array.from({length:samples+1},(_,j)=>{
let {x,y:a,z:b}=curve.getPoint(j/samples),k=x>=end?rows.length-1:Math.max(1,rows.findIndex(r=>r[0]>=x)),r=rows[k-1],s=rows[k],d=T.MathUtils.lerp(r[3],s[3],(x-r[0])/(s[0]-r[0]))
return u=>[x,(a+b)/2-(b-a)*.5*Math.cos(u*2*pi),d*Math.sin(u*2*pi),1]})
if(i===0){
 // Taper the caudal peduncle into the fin instead of leaving a flat cut.
 for(let j=1;j<=3;j++){
  const t=j*pi/8
  rings.unshift(u=>[144-8*Math.sin(t),326-48*Math.cos(t)*Math.cos(u*2*pi),12*Math.cos(t)*Math.sin(u*2*pi),1])
 }
}
surface(g,rings,24,0)
for(let side of [1,2]){
let strip=(i===0?rows.slice(0,10):rows).map(r=>u=>[r[0],T.MathUtils.lerp(r[side]+(side===1?3:-3),r[side+3]??r[side],u),Math.sin(u*pi)*3,.95-u*(i>1?.31:.44)])
if(i===0||i>1){
const ends=[
[[151,224,250],[160,203,264],[178,190,278]],
[],
[[83,815,830],[90,778,888],[106,751,919],[115,743,939]],
[[706,844,857],[718,819,904],[741,800,934]]
]
const lower=[[[157,405,409],[163,390,425],[178,374,432]],[],[[81,1080,1095],[91,1026,1122],[115,996,1135]],[[708,1074,1088],[719,1035,1105],[741,994,1111]]]
let extra=(side===1?ends:lower)[i].map(([x,a,b])=>u=>[x,side===1?b+(a-b)*u:a+(b-a)*u,3*Math.sin(u*pi),.88-.19*u])
strip.splice(0,1,...extra)}
surface(g,strip,8,1)}
surface(tail,(i===0?[...tails[i],[151,282,370]]:tails[i]).map(([x,a,b])=>u=>[x,a+(b-a)*u,3*Math.sin(pi*u),i>1?.39+.28*Math.sin(pi*u):.57+.26*Math.sin(pi*u)]),12,2)
// Pectoral fans, hinged just behind each gill. UVs follow the rays in the atlas.
const [ox,oy,depth,ex,ey,span]=[[449,340,53,357,336,62],[1082,375,54,1000,330,47],[406,1016,44,312,1018,48],[1072,1000,41,988,1000,41]][i]
for(const side of [-1,1]){
 const hinge=group(g,(ox-mid)*unit,(cy-oy)*unit,side*depth*unit)
 const geo=new T.PlaneGeometry(1,1,9,14),pos=geo.attributes.position,uv=geo.attributes.uv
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
  shader.vertexShader='uniform float stroke;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   transformed.y+=position.x*position.x*.43*sin(stroke+position.x*4.);`)
 }
 obj(hinge,geo,mat,0,0,0)
 fins.push({hinge,side,stroke})
}
return {swim,fins}}
for(let j=0;j<20;j++){
let i=j%5,g=group(S,((j+Math.floor(j/5)*2)%5-2)*.54+rand(-.1,.1),.32+Math.floor(j/5)*.15,rand(.09,.35))
const sizeRank=(Math.floor(j/5)+i*3)%4
g.scale.setScalar(fishAndShrimpScale*[.075*.75,.086,.09,.085,.083][i]*[.87,.96,1.045,1.13][sizeRank]*rand(.99,1.01))
let rig=photoFish(g,i,j)

let dir=j%3?1:-1
g.rotation.set(0,dir===1?0:pi,0,'YZX')
  fishes.push({g,...rig,vel:v(dir*.13,0,0),goal:null,time:0,turn:0,lift:0,beat:j*1.71,speed:.13})
pick.add(new Option(names[i]+'  '+String(1+Math.floor(j/5)).padStart(2,'0'),j))}
const shellSphere=new T.SphereGeometry(1,17,12)
const shellPart=(p,c,...args)=>obj(p,shellSphere,c,...args)
const shell=new T.MeshStandardMaterial({color:0xe83316,roughness:.22}),ivory=new T.MeshStandardMaterial({color:0xfff9d8,roughness:.27})
const glass=new T.MeshStandardMaterial({color:0xffb976,roughness:.16,transparent:true,opacity:.27,depthWrite:false})
function filament(g,pts,r,c){return obj(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts),14,r,5,false),c,0,0,0)}
shell.onBeforeCompile=s=>{
s.vertexShader='varying vec3 skin;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nskin=position;')
s.fragmentShader=noiseGL+'varying vec3 skin;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
float spot=noise3(skin*37.);
float edge=smoothstep(.56,.76,abs(skin.x));
diffuseColor.rgb*=.51+.51*noise3(skin*17.)+.37*spot;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.72,.39),.38*edge+.64*smoothstep(.72,.91,spot));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.96,.79,.56),smoothstep(.8,.92,skin.y+.06*sin(skin.x*17.)));`)}
for(let j=0;j<6;j++){
 let g=group(S,-1.08+j*.435,shrimpHeight,.364+.024*Math.sin(j)),legs=[],feelers=[]
 obj(g,new T.PlaneGeometry(.124,.056),shade,0,-.019,0).rotation.x=-pi/2
 shellPart(g,shell,.016,.004,0,.023,.011,.01)
 shellPart(g,glass,.017,.003,0,.024,.012,.011)
 for(let n=0;n<7;n++){
  let x=-.004-n*.006,y=.007-.0005*n*n,k=1-n*.078
  let segment=shellPart(g,n===5?ivory:shell,x,y,0,.0075,.011*k,.01*k)
  segment.rotation.z=n*.125
  shellPart(g,ivory,x,y+.009*k,0,.006,.0022,.0029)
  for(let side of [-1,1])shellPart(g,0xffae59,x,y-.003,.009*k*side,.002,.002,.001)
 }
 for(let k=-2;k<=2;k++){
  let fan=shellPart(g,k%2?ivory:shell,-.048,-.012,k*.0038,.011,.0015,.0038)
  fan.rotation.y=k*.31;fan.rotation.z=.26
 }
 filament(g,[v(-.01,.016,0),v(.021,.015,0),v(.047,.012,0)],.002,ivory)
 for(let side of [-1,1]){
  shellPart(g,0x160c0a,.033,.011,.008*side,.0034,.0036,.0035)
  shellPart(g,0xffffff,.034,.0125,.0108*side,.0009,.0009,.0009)
  filament(g,[v(.027,-.003,.005*side),v(.036,-.01,.014*side),v(.05,-.014,.012*side)],.00125,ivory)
 for(let sign of [-1,1])filament(g,[v(.049,-.014,.012*side),v(.054,-.014+sign*.002,.012*side),v(.059,-.015,.012*side)],.00087,shell)
 for(let n=0;n<5;n++){
   let joint=group(g,.025-.006*n,-.002,side*.006)
   filament(joint,[v(),v(.005,.002,.011*side),v(.003,-.009,.017*side),v(.012-.004*n,-.022,.021*side)],.00093,ivory)
   legs.push({joint,side,n})
  }
  for(let n=0;n<2;n++){
   let root=group(g,.033,.006,side*.005)
   filament(root,[v(),v(.026,.029,.014*side),v(.059,.044,.035*side),v(.108-.032*n,.029+n*.036,.061*side)],.00062,ivory)
   feelers.push({root,side,n})
  }
 }
 g.scale.setScalar(fishAndShrimpScale)
 shrimp.push({g,legs,feelers,route:[],pace:rand(.043,.076),step:rand(0,6),pause:0})}
﻿function makeMill(){
 const mill=group(S,0,0,.055),hub=group(mill,.083,.194,.06)
 const timber=0x703922,oak=0xb46b35,iron=0x33414a,gold=0xf6b95b
 const glow=new T.MeshStandardMaterial({color:0xffdb87,emissive:0xff9c28,emissiveIntensity:1.25})
 function block(parent,c,x,y,z,w,h,d,angle=0){
  const o=obj(parent,new T.BoxGeometry(w,h,d),c,x,y,z)
  o.rotation.z=angle;o.castShadow=o.receiveShadow=true;return o
 }
 function pin(parent,c,x,y,z,r,h){
  const o=obj(parent,new T.CylinderGeometry(r,r,h,24),c,x,y,z)
  o.rotation.x=pi/2;return o
 }
 // Stone plinth and half-timbered gable.
 obj(mill,new T.PlaneGeometry(.66,.39),shade,0,.058,.033).rotation.x=-pi/2
 block(mill,0x655c50,-.012,.055,0,.406,.028,.21)
 for(let i=0;i<11;i++)block(mill,[0x968572,0xb3a084,0x776956][i%3],-.196+i*.0367,.06,.108,.035,.027,.018)
 const house=group(mill,-.115,0,0)
 block(house,0xe4be83,0,.156,0,.162,.177,.148)
 const face=new T.Shape([new T.Vector2(-.081,0),new T.Vector2(.081,0),new T.Vector2(0,.087)])
 obj(house,new T.ExtrudeGeometry(face,{depth:.148,bevelEnabled:false}),0xe8c58d,0,.244,-.074)
 for(let side of [-1,1]){
  for(let x of [-.077,0,.077])block(house,timber,x,.158,side*.077,.011,.184,.01)
  for(let y of [.08,.157,.241])block(house,timber,0,y,side*.079,.17,.011,.012)
  block(house,timber,0,.279,side*.077,.011,.082,.011)
  block(house,timber,side*.052,.282,.105,.161,.015,.013,-side*.81)
  for(let i=0;i<7;i++){
   const x=.008+i*.0155
   block(house,[0x943d28,0xc15934,0xa34629][i%3],side*x,.345-x*1.05,0,.031,.012,.21,-side*.81)
  }
 }
 block(house,0x753323,0,.345,0,.018,.014,.219)
 block(house,0x94644c,-.058,.312,-.034,.033,.099,.036)
 block(house,0x633825,-.058,.361,-.034,.043,.013,.046)
 for(let [x,y] of [[-.039,.20],[.039,.20],[.039,.118]]){
  block(house,timber,x,y,.08,.046,.054,.012)
  block(house,glow,x,y,.087,.035,.042,.004)
  block(house,timber,x,y,.09,.004,.043,.004);block(house,timber,x,y,.09,.036,.004,.004)
  block(house,oak,x,y-.026,.09,.054,.006,.019)
 }
 for(let i=0;i<5;i++)block(house,i%2?oak:timber,-.061+i*.01,.115,.083,.0095,.071,.01)
 ball(house,gold,-.024,.113,.092,.003,.003,.003)
 // Axle, braces, two rims and open buckets.
 for(let z of [.001,.119]){
  for(let side of [-1,1])block(mill,timber,.083+side*.032,.13,z,.014,.145,.015,side*.46)
  pin(mill,iron,.083,.194,z,.021,.019)
 }
 pin(mill,gold,.083,.194,.059,.009,.165)
 for(let side of [-1,1]){
  let ring=obj(hub,new T.RingGeometry(.086,.102,72),new T.MeshStandardMaterial({color:oak,side:T.DoubleSide}),0,0,side*.034)
  obj(hub,new T.TorusGeometry(.102,.003,7,64),timber,0,0,side*.034)
  obj(hub,new T.TorusGeometry(.086,.0025,7,64),timber,0,0,side*.034)
 }
 pin(hub,timber,0,0,0,.024,.077)
 const step=pi/6
 for(let j=0;j<12;j++){
  const blade=group(hub);blade.rotation.z=j*step
  block(blade,j%2?oak:0xd3914c,.093,0,0,.034,.006,.068,-.17)
  block(blade,timber,.109,-.004,0,.005,.013,.069)
  if(j%2===0)block(blade,oak,.05,0,0,.087,.012,.019)
  for(let side of [-1,1])pin(blade,gold,.094,0,side*.035,.0033,.003)
 }
 // Perforated air stone and supply hose.
 filament(mill,[v(.161,.068,.055),v(.188,.056,-.052),v(.24,.052,-.22),v(.27,.054,-.54)],.004,iron)
 block(mill,iron,.163,.074,.06,.057,.019,.052)
 block(mill,0x78a3ad,.163,.085,.06,.047,.006,.041)
 for(let k=-2;k<=2;k++)ball(mill,0x172934,.163+.008*k,.088,.06,.002,.001,.002)
 const bubbles=new T.InstancedMesh(new T.SphereGeometry(1,10,8),new T.ShaderMaterial({
  transparent:true,depthWrite:false,vertexShader:`varying vec3 n;void main(){
   n=normalize(normalMatrix*mat3(instanceMatrix)*normal);
   gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 n;void main(){vec3 q=normalize(n);
   float rim=pow(1.-abs(q.z),1.6);
   float shine=pow(max(dot(q,normalize(vec3(-.45,.65,.62))),0.),48.);
   float glint=pow(max(dot(q,normalize(vec3(.4,-.76,.5))),0.),24.);
   gl_FragColor=vec4(mix(vec3(.37,.84,1.),vec3(1.),shine+glint+.28),min(1.,.07+rim+shine+glint*.67));}`
 }),230)
 mill.add(bubbles);bubbles.frustumCulled=false
 const air=[],pose=new T.Object3D()
 let rotation=0,omega=.84,acc=0
 function update(dt){
  acc+=dt
  while(acc>=.027){
   acc-=.027
   air.push({x:rand(.151,.177),y:.089,z:rand(.043,.077),r:rand(.0024,.0073),speed:rand(.225,.36),phase:rand(0,6),state:0})
  }
  let lift=0
  for(let i=air.length-1;i>=0;i--){
   const a=air[i]
   if(a.state===0){
    a.y+=a.speed*dt
    const theta=Math.atan2(a.y-.194,a.x-.083)
    const next=rotation+Math.ceil((theta-rotation)/step)*step
    const radius=(a.x-.083)/Math.cos(next)
    if(next<.5&&next-theta<.13&&radius>.079&&radius<.105){
     a.state=1;a.offset=next-rotation;a.radius=radius;a.release=rand(.32,.89)
    }else if(a.y>.226)a.state=2
   }
   if(a.state===1){
    let angle=rotation+a.offset-.065
    a.x=.083+a.radius*Math.cos(angle);a.y=.194+a.radius*Math.sin(angle)
    lift+=Math.cos(angle)*a.r/.005
    if(angle>a.release)a.state=2
   }else if(a.state===2){
    a.y+=a.speed*dt;a.x+=dt*.035*Math.sin(a.phase+a.y*23);a.z+=dt*.022*Math.cos(a.phase+a.y*31)
   }
   if(a.y>.99)air.splice(i,1)
  }
  // Buoyant air in the buckets supplies torque. Water drag limits the speed.
  omega+=dt*(lift*.047-.65*omega*omega)
  rotation+=dt*omega;hub.rotation.z=rotation
  bubbles.count=air.length
  air.forEach((a,i)=>{
   const r=a.r*(1+.26*a.y)
   pose.position.set(a.x,a.y,a.z);pose.scale.set(r,r*.94,r);pose.updateMatrix();bubbles.setMatrixAt(i,pose.matrix)
  })
  bubbles.instanceMatrix.needsUpdate=true
 }
 for(let i=0;i<240;i++)update(1/60)
 return {mill,hub,update,base:v(0,.126,.105)}
}
const watermill=makeMill()
﻿function makeMoray(){
 const den=group(S,.96,.245,0),root=group(S),head=group(root),jaw=group(head,.005,-.006,0)
 const inside=new T.CylinderGeometry(1,1,.305,36,1,true)
 inside.rotateX(pi/2);inside.scale(.108,.091,1)
 const lining=new T.MeshStandardMaterial({map:rockMap,color:0x635753,roughness:1,side:T.DoubleSide})
 obj(den,inside,lining,0,0,-.078)
 {
  const back=new T.CircleGeometry(1,36)
  obj(den,back,new T.MeshBasicMaterial({color:0x020506,side:T.DoubleSide}),0,0,-.027,.114,.097,1)
 }
 // Pigment coordinates stay attached to the skin as each ring bends.
﻿ function spotted(tube){
  const m=new T.MeshStandardMaterial({roughness:.46,side:T.DoubleSide})
  m.customProgramCacheKey=()=>tube?'moray-body-spots':'moray-face-spots'
  m.onBeforeCompile=s=>{
   s.vertexShader=(tube?'attribute vec3 restSkin;\n':'')+'varying float denLight;varying vec3 pigment;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   denLight=smoothstep(-.038,.135,(modelMatrix*vec4(position,1.)).z);
   pigment=${tube?'restSkin':'position'};`)
   s.fragmentShader=noiseGL+'varying float denLight;varying vec3 pigment;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   // Evaluate cells in undeformed 3D skin space, without a cylindrical UV seam.
   vec3 q=pigment*vec3(68.,74.,74.)*(1.+.30*smoothstep(-.012,.080,pigment.x));
   q.x+=.26*sin(q.y*1.18+q.z*.84)+.18*sin(q.z*2.4+q.x*.7);
   q.y+=.24*sin(q.x*1.4+q.z)+.09*cos(2.6*q.z);
   q.z+=.21*cos(q.x*1.1-q.y*1.7);
   float grain=noise3(q*8.);
   vec3 cell=floor(q),local=fract(q);
   float first=10.,second=10.;
   for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){
    vec3 off=vec3(float(x),float(y),float(z)),k=cell+off;
    vec3 site=off+.15+.7*vec3(hash(k),hash(k+17.),hash(k+39.));
    float d=length(site-local);
    second=min(second,max(d,first));first=min(first,d);
   }
   float gap=second-first;
   float aa=clamp(fwidth(gap)*.56,.018,.22);
   float rim=.094+.025*sin(q.x*2.+q.y)+.04*(grain-.5);
   vec3 brown=mix(vec3(.018,.007,.012),vec3(.089,.027,.021),noise3(q*1.2));
   vec3 cream=mix(vec3(.68,.42,.16),vec3(1.,.89,.62),.28+.72*noise3(q*.68));
   vec3 skin=mix(cream,brown,smoothstep(rim-aa,rim+aa,gap));
   diffuseColor.rgb=skin*(.81+.32*grain)*(.09+.91*denLight);`)
  }
  return m
 }
 const hide=spotted(false),mouth=new T.MeshStandardMaterial({color:0x522333,side:T.DoubleSide,roughness:.47}),ivory=0xf3deba
 jaw.position.set(.003,-.007,0)
 // Closed jaw cross-sections: longitudinal station, lip height, outer height, half width (mm).
 function muzzle(parent,rows,lower){
  const coords=[],indices=[],lining=[],n=28
  const stations=new T.CatmullRomCurve3(rows.map(r=>v(r[0],r[2],r[3])))
  const lip=new T.CatmullRomCurve3(rows.map(r=>v(r[0],r[1],0)))
  const steps=(rows.length-1)*4
  for(let i=0;i<=steps;i++){
   const {x,y,z}=stations.getPoint(i/steps),base=lip.getPoint(i/steps).y
   for(let j=0;j<=n;j++){
    const a=pi*j/n
    coords.push(x*.001,(base+(y-base)*Math.sin(a)**.78)*.001,z*Math.cos(a)*.001)
    const k=i*(n+1)+j
    if(i&&j)indices.push(k-n-2,k-1,k,k-n-2,k,k-n-1)
   }
   if(i){const k=i*(n+1);lining.push(k-n-1,k,k+n,k-n-1,k+n,k-1)}
  }
  for(const [faces,material] of [[indices,hide],[lining,mouth]]){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));geo.setIndex(faces);geo.computeVertexNormals()
   obj(parent,geo,material,0,0,0)
  }
 }
 muzzle(head,[[-22,-4,-4,0],[-12,-9,31,28],[0,-9,35,31],[16,-7,32,30],[36,-6,26,26],[55,-6,19,22],[71,-7,12,17],[82,-8,6,10],[86,-8,-2,5],[87,-7,-7,0]],false)
 muzzle(jaw,[[-11,0,0,0],[-5,0,-21,25],[9,0,-23,28],[29,1,-19,25],[52,1,-15,21],[69,0,-12,16],[77,-1,-9,10],[81,-3,-3,0]],true)
 const neck=new T.SphereGeometry(1,28,20)
 neck.scale(.034,.034,.031);neck.translate(-.005,0,0)
 obj(head,neck,hide,0,0,0)
 const tooth=new T.ConeGeometry(.00098,.0053,6)
 for(let side of [-1,1]){
  const eye=group(head,.048,.009,side*.022)
  eye.rotation.y=side*.23
  ball(eye,0x471e15,0,0,0,.0074,.0074,.0036)
  ball(eye,0xe6a04b,0,0,.0022*side,.0064,.0064,.0026)
  ball(eye,0x21345b,0,0,.0034*side,.0052,.0052,.002)
  ball(eye,0x050817,0,0,.004*side,.004,.004,.002)
  ball(eye,0xffffff,.0019,.002,.0056*side,.0012,.0012,.0006)
  ball(head,0x351a12,.077,.006,.010*side,.0021,.002,.002)
  ball(head,0x24100c,-.008,-.005,.0307*side,.0017,.006,.0013).rotation.z=-.35
  for(let k=0;k<13;k++){
   const u=k/12,x=.026+.056*u,z=side*(.024-.009*u-.009*u**6)
   const scale=.53+.53*u+.16*Math.sin(k*4.)
   obj(head,tooth,ivory,x,-.0084-.002*u**3,z,1,scale,1).rotation.z=pi-.36
   obj(jaw,tooth,ivory,x-.005,.0015,z*.93,1,scale*.79,1).rotation.z=.38
  }
 }

 // The soft lining folds behind the teeth as the jaw closes.
 const throat=new T.PlaneGeometry(1,1,16,8)
 const tissue=obj(head,throat,mouth,0,0,0)
 tissue.frustumCulled=false
 function flexThroat(){
  const p=throat.attributes.position
  for(let k=0;k<p.count;k++){
   const u=throat.attributes.uv.getX(k)*2-1,h=throat.attributes.uv.getY(k)
   const x=.013+.027*u*u
   const bottom=v(x-.003,.0006,u*.021).applyQuaternion(jaw.quaternion).add(jaw.position)
   p.setXYZ(k,T.MathUtils.lerp(bottom.x,x,h)-.003*Math.sin(pi*h),T.MathUtils.lerp(bottom.y,-.005,h),u*(.021+.002*h))
  }
  p.needsUpdate=true;throat.computeVertexNormals();throat.computeBoundingSphere()
 }
 const segments=72,sides=18,body=new T.BufferGeometry(),tri=[],uv=[]
 for(let i=0;i<=segments;i++)for(let j=0;j<=sides;j++){
  uv.push(i/segments,j/sides)
  const a=i*(sides+1)+j
  if(i&&j)tri.push(a-sides-2,a-1,a,a-sides-2,a,a-sides-1)
 }
 const pos=new T.Float32BufferAttribute(new Float32Array(uv.length/2*3),3)
 pos.setUsage(T.DynamicDrawUsage);body.setAttribute('position',pos);body.setAttribute('uv',new T.Float32BufferAttribute(uv,2));body.setIndex(tri)
 // A solid, rounded dorsal fold shares the spine and rest-space markings.
 const fold=new T.BufferGeometry(),ribs=12,faces=[],rest=[],crest=[]
 for(let i=0;i<=segments;i++){
  const u=i/segments,r=.034*(1-.23*u)*(1-.99*T.MathUtils.smoothstep(u,.39,1))
  const h=.025*T.MathUtils.smoothstep(u,.035,.22)*(1-T.MathUtils.smoothstep(u,.58,1))
  for(let j=0;j<=sides;j++){
   const angle=2*pi*j/sides
   rest.push(-u*.60,r*(1+.26*u)*Math.cos(angle),r*.91*Math.sin(angle))
  }
  for(let j=0;j<=ribs;j++){
   const angle=2*pi*j/ribs,f=.5+.5*Math.cos(angle)
   const thick=Math.min(.0055,r*.32)
   crest.push(-u*.60,r*(1+.26*u)-thick+(h+thick)*f,thick*Math.sin(angle)*(1.28-.62*f))
   const k=i*(ribs+1)+j
   if(i&&j)faces.push(k-ribs-2,k-1,k,k-ribs-2,k,k-ribs-1)
  }
 }
 body.setAttribute('restSkin',new T.Float32BufferAttribute(rest,3))
 const edgePos=new T.Float32BufferAttribute(new Float32Array(crest.length),3).setUsage(T.DynamicDrawUsage)
 fold.setAttribute('position',edgePos);fold.setAttribute('restSkin',new T.Float32BufferAttribute(crest,3));fold.setIndex(faces)
 const dorsal=obj(root,fold,spotted(true),0,0,0)
 dorsal.frustumCulled=false;dorsal.layers.enable(1)
 const trunk=obj(root,body,spotted(true),0,0,0)
 trunk.frustumCulled=false;trunk.layers.enable(1)
 head.traverse(o=>{if(o.isMesh)o.layers.enable(1)})
﻿ // Keep the tunnel approach fixed, and choose a new open-water course per outing.
 const courses=[
  [[.68,.29,.33],[.45,.37,.365],[.345,.51,.29],[.54,.60,.198],[.87,.58,.22],[1.13,.46,.315]],
  [[.65,.41,.322],[.43,.62,.215],[.22,.75,.02],[.035,.78,-.15],[-.18,.695,-.19],[-.15,.61,.105],[.24,.635,.305],[.68,.75,.265],[1.04,.65,.20],[1.25,.485,.275]],
  [[.61,.285,.355],[.22,.30,.366],[-.18,.26,.36],[-.575,.32,.35],[-.915,.43,.336],[-1.16,.585,.25],[-1.02,.713,.05],[-.59,.685,-.06],[-.12,.56,.01],[.31,.51,.16],[.75,.63,.22],[1.11,.52,.28]],
  [[.66,.34,.346],[.36,.49,.32],[.04,.57,.185],[-.29,.52,.195],[-.54,.63,.07],[-.42,.77,-.15],[-.08,.765,-.22],[.33,.639,-.08],[.73,.73,.03],[1.07,.713,.18],[1.275,.52,.286]]
 ]
 const tunnel=[[.96,.245,-.21],[.96,.245,.07],[.893,.25,.184]]
 const home=[[1.24,.31,.255],[1.08,.244,.16],[.96,.245,.05],[.96,.245,-.205]]
 function makeCourse(points){
  const curve=new T.CatmullRomCurve3([...tunnel,...points,...home].map(a=>v(...a)))
  curve.arcLengthDivisions=1000
  return curve
 }
 const resting=makeCourse(courses[0])
 let path=resting,length=path.getLength(),bag=[],last=-1,stroke=0,phase=0,speed=.18
 let cruise=.18,amplitude=1,waves=10,tempo=5.8,glide=.5,slowdown=.6,nextTrip=1
 function launch(){
  if(!bag.length){
   bag=courses.map((_,k)=>k)
   for(let i=bag.length-1;i>0;i--){
    const j=Math.floor(rand(0,i+1));[bag[i],bag[j]]=[bag[j],bag[i]]
   }
   if(bag.at(-1)===last)[bag[0],bag[bag.length-1]]=[bag.at(-1),bag[0]]
  }
  last=bag.pop()
  const drift=rand(-.032,.032),rise=rand(-.036,.034)
  path=makeCourse(courses[last].map(([x,y,z])=>[
   x+rand(-.035,.035),y+rise+rand(-.018,.018),
   y<.49?clamp(z+rand(-.017,.017),.303,.372):z+drift+rand(-.026,.026)
  ]))
  length=path.getLength()
  cruise=rand(.178,.249);speed=.105;phase=rand(0,2*pi)
  amplitude=rand(.78,1.19);waves=rand(8.4,11.6);tempo=rand(4.7,6.2)
  glide=rand(.27,.71);slowdown=rand(.45,.85)
 }

 // The two copies of each seam vertex must share the same lighting normal.
 function smoothRidge(geo,count){
  geo.computeVertexNormals()
  const n=geo.attributes.normal
  for(let i=0;i<=segments;i++){
   const a=i*(count+1),b=a+count
   const x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b)
   const r=Math.hypot(x,y,z)||1
   n.setXYZ(a,x/r,y/r,z/r);n.setXYZ(b,x/r,y/r,z/r)
  }
 }
 const span=.60,centers=Array.from({length:segments+1},()=>v())
 const along=v(),across=v(),vertical=v(),frame=new T.Matrix4(),focus=v(),point=v()
 let state='peek',age=0,visits=0,wait=5,travel=0,wide=0
 function update(dt,t){
  age+=dt
  const smooth=T.MathUtils.smoothstep
  if(state==='peek'){
   travel=.418+.017*Math.sin(age*1.8)
   if(age>wait){age=0;state='retreat'}
  }else if(state==='retreat'){
   travel=.418-.358*smooth(age,0,1.9)
   if(age>2){state='hidden';age=0;wait=rand(3,6)}
  }else if(state==='hidden'){
   travel=.06
   if(age>wait){
    if(++visits>=nextTrip){
     launch();state='swim';nextTrip=visits+2+Math.floor(rand(0,3))
    }else{path=resting;length=path.getLength();state='emerge'}
    age=0
   }
  }else if(state==='emerge'){
   travel=.06+.358*smooth(age,0,2.6)
   if(age>2.6){state='peek';age=0;wait=rand(4,8)}
  }else{
   const progress=travel/length
   const coast=Math.exp(-(((progress-glide)*length/.205)**2))
   const burst=Math.exp(-(((progress-glide)*length-.53)**2)/.085)
   const pace=cruise*(1+.13*Math.sin(phase+age*1.45)+.22*burst)*(1-slowdown*coast)
   const approach=smooth(travel,length-.56,length-.18)
   speed+=(pace*(1-.26*approach)-speed)*(1-Math.exp(-dt*3.3))
   travel+=dt*speed
   if(travel>length+span){state='hidden';travel=.06;age=0;wait=rand(3,6)}
  }
  const swimming=state==='swim'
  const effort=swimming?clamp(speed/cruise,.26,1.36):.8
  stroke+=dt*(swimming?tempo*(.42+.58*effort):4.1)
  jaw.rotation.z=-.049-.34*(.5+.5*Math.sin(3.25*t+.3*Math.sin(t)))
  flexThroat()
  let first=segments+1,last=-1
  for(let i=0;i<=segments;i++){
   const u=i/segments,d=travel-u*span,c=centers[i]
   path.getPointAt(clamp(d/length,0,1),c)
   const outside=smooth(c.z,.025,.23)
   const beat=stroke-(swimming?waves:9)*u
   const flex=outside*(swimming?amplitude:1)*(.6+.4*effort)
   c.z+=flex*(.008+.035*u)*Math.sin(beat)
   c.y+=flex*(.008+.008*u)*Math.sin(beat*.62+phase)
   c.x+=flex*.012*Math.sin(beat*.49+phase)+outside*.009*Math.sin(t*1.37+phase-u*4)
   if(d>.012&&d<length-.012){first=Math.min(i,first);last=i}
  }
  head.visible=travel<length-.02&&travel>.018&&state!=="hidden"
  for(let i=0;i<=segments;i++){
   const c=centers[i],u=i/segments
   along.subVectors(centers[Math.max(0,i-1)],centers[Math.min(segments,i+1)]).normalize()
   if(!along.lengthSq())along.set(0,0,1)
   across.crossVectors(along,up).normalize()
   if(swimming)across.applyAxisAngle(along,.17*Math.sin(stroke*.41-u*3+phase)*smooth(c.z,.035,.18))
   vertical.crossVectors(across,along)
   if(!i){head.position.copy(c);head.quaternion.setFromRotationMatrix(frame.makeBasis(along,vertical,across))}
   const ripple=Math.sin(stroke*.86-u*16)+.38*Math.sin(stroke*1.24-u*25)
   for(let j=0;j<=ribs;j++){
    const k=i*(ribs+1)+j,alt=crest[3*k+1],side=crest[3*k+2]
    const tip=(.5+.5*Math.cos(2*pi*j/ribs))**2*smooth(u,.035,.20)*(1-smooth(u,.62,1))
    point.copy(c).addScaledVector(vertical,alt+.0018*tip*ripple).addScaledVector(across,side+.005*tip*ripple)
    edgePos.setXYZ(k,point.x,point.y,point.z)
   }
   const radius=.034*(1-.23*u)*(1-.99*smooth(u,.39,1))
   for(let j=0;j<=sides;j++){
    const a=2*pi*j/sides
    point.copy(c).addScaledVector(vertical,radius*Math.cos(a)*(1+.26*u)).addScaledVector(across,radius*.91*Math.sin(a))
    pos.setXYZ(i*(sides+1)+j,...point)
   }
  }
  trunk.visible=last>first&&state!=="hidden"
  dorsal.visible=trunk.visible
  fold.setDrawRange(first*ribs*6,Math.max(0,last-first)*ribs*6)
  edgePos.needsUpdate=true;smoothRidge(fold,ribs);fold.computeBoundingSphere()
  body.setDrawRange(first*sides*6,Math.max(0,last-first)*sides*6)
  pos.needsUpdate=true;smoothRidge(body,sides);body.computeBoundingSphere()
  const full=state==='swim'?smooth(travel,.4,.9)*(1-smooth(travel,length-.09,length+.48)):0
  wide+=(full-wide)*(1-Math.exp(-dt*5))
  point.copy(centers[0]).lerp(centers[36],wide)
  if(point.z<.065)point.set(.96,.245,.065)
  focus.lerp(point,dt?1-Math.exp(-dt*9):1)
 }
 update(0,0)
 return {root,den,update,focus,centers,trunk,head,get state(){return state},get wide(){return wide}}
}
const moray=makeMoray()


let dots=new T.BufferGeometry(),xyz=new Float32Array(1100*3)
for(let i=0;i<xyz.length;i+=3)xyz.set([rand(-1.48,1.48),rand(),rand(-.49,.49)],i)
dots.setAttribute('position',new T.BufferAttribute(xyz,3));S.add(new T.Points(dots,new T.PointsMaterial({size:.003,color:0xc1ffff,transparent:true,opacity:.45})))
let specimen=null
let mode=0,yaw=0,pitch=.095,zoom=1,drag,notice=0,buttons=[...document.querySelectorAll('footer button')]
function view(i){specimen=null;mode=i;yaw=0;pitch=i===2?0:.095;zoom=1;buttons.forEach((b,j)=>b.classList.toggle('active',j===i));notice=0}
buttons.forEach((b,i)=>b.onclick=()=>view(i));$('#reset').onclick=()=>view(0);pick.onchange=()=>view(mode||1)
// A connected sand grid, with clearance for the shell and tail.
const sandNodes=[],grid=new Map()
for(let i=-35;i<=35;i++)for(let j=-11;j<=11;j++){
 const x=i*.04,z=j*.04
 if(Math.abs(x)<.27&&z>-.12&&z<.24)continue
 if(rockBeds.some(([rx,rz,h,r])=>Math.hypot(x-rx,(z-rz)*1.15)<1.22*r+.044))continue
 const node={p:v(x,0,z),links:[]}
 for(const [u,w] of [[i-1,j],[i,j-1]]){
  const other=grid.get(u+','+w)
  if(other){other.links.push(node);node.links.push(other)}
 }
 grid.set(i+','+j,node)
}
const start=grid.get('0,10')
sandNodes.push(start);start.open=true
for(const node of sandNodes)for(const other of node.links)if(!other.open){other.open=true;sandNodes.push(other)}
function closestSand(p){
 let best=Infinity,found
 for(const node of sandNodes){
  let d=(node.p.x-p.x)**2+(node.p.z-p.z)**2
  if(d<best){best=d;found=node}
 }
 return found
}
function pathTo(p,end){
 const first=closestSand(p),queue=[first],parent=new Map([[first,null]])
 for(const node of queue){
  if(node===end)break
  for(const other of node.links)if(!parent.has(other)){queue.push(other);parent.set(other,node)}
 }
 const route=[]
 for(let n=end;n;n=parent.get(n))route.push(n.p)
 return route.reverse()
}
for(const a of shrimp){const p=closestSand(a.g.position).p;a.g.position.set(p.x,shrimpHeight,p.z)}
function consume(pellet){
 S.remove(pellet);food.splice(food.indexOf(pellet),1)
}
function forage(dt){
 for(const pellet of food){
  if(pellet.landed)continue
  const p=pellet.position
  p.y-=dt*pellet.rate
  if(pellet.missed){
   p.x+=dt*.016*Math.sin(t*4+pellet.id);p.z+=dt*.009*Math.cos(t*3+pellet.id)
  }
  if(p.y<=.061){
   p.y=.061;pellet.landed=true
   const a=shrimp.filter(q=>!q.meal).sort((q,r)=>q.g.position.distanceToSquared(p)-r.g.position.distanceToSquared(p))[0]
   if(a){a.meal=pellet;pellet.owner=a;a.pause=0;a.route=pathTo(a.g.position,closestSand(p))}
  }
 }
 shrimp.forEach((a,i)=>{
  const {g,legs,feelers}=a,p=g.position
  if(!a.meal){
   const next=food.filter(o=>o.landed&&!o.owner).sort((l,r)=>p.distanceToSquared(l.position)-p.distanceToSquared(r.position))[0]
   if(next){a.meal=next;next.owner=a;a.pause=0;a.route=pathTo(p,closestSand(next.position))}
  }
  if(!a.meal&&!a.route.length&&t>=a.pause){
   const options=sandNodes.filter(n=>n.p.distanceTo(p)>.32)
   a.route=pathTo(p,options[Math.floor(rand(0,options.length))])
   a.pace=rand(.048,.084)
  }
  while(a.route.length&&Math.hypot(a.route[0].x-p.x,a.route[0].z-p.z)<.028)a.route.shift()
  if(a.meal&&p.distanceTo(a.meal.position)<.081)a.route.length=0
  const dest=a.route[0]||a.meal?.position
  let speed=0
  if(dest){
   const dx=dest.x-p.x,dz=dest.z-p.z,dist=Math.hypot(dx,dz)
   const diff=Math.atan2(-dz,dx)-g.rotation.y,turn=Math.atan2(Math.sin(diff),Math.cos(diff))
   g.rotation.y+=clamp(turn,-dt*3.8,dt*3.8)
   const eating=a.meal&&!a.route.length&&(a.chew||dist<.055*fishAndShrimpScale)
   if(eating){
    if(!a.chew&&Math.abs(turn)<.24){a.chew=t;a.pickup=dest.clone()}
    if(a.chew){
    const u=clamp((t-a.chew)/1.45,0,1)
    const grasp=v(.034,-.009,0).multiplyScalar(fishAndShrimpScale).applyQuaternion(g.quaternion).add(p)
    dest.lerpVectors(a.pickup,grasp,T.MathUtils.smoothstep(u,0,.48))
    a.meal.scale.setScalar(.006*(1-u))
    g.rotation.z=-.21-.07*Math.sin(22*t)
    if(u>=1){consume(a.meal);a.meal=null;a.chew=0;a.pause=t+rand(.4,1.2)}}
   }else{
    speed=(a.meal?.115:a.pace)*Math.max(0,Math.cos(turn))
    p.x+=dx/dist*dt*speed;p.z+=dz/dist*dt*speed
   }
  }else if(a.pause<=t)a.pause=t+rand(.6,3.2)
  if(!a.chew)g.rotation.z*=Math.exp(-8*dt)
  a.step+=dt*(2+speed*135)
  p.y=shrimpHeight+.001*Math.sin(a.step)
  for(let {joint,n,side} of legs){let phase=a.step+n*1.6+side*1.57;joint.rotation.z=.36*Math.sin(phase);joint.rotation.x=.19*side*Math.cos(phase)}
  for(let {root,n,side} of feelers){root.rotation.y=side*.28*Math.sin(2*t+i+n);root.rotation.z=.21*Math.cos(t*2.8+i+side+n)}
 })
}
$('#feed').onclick=()=>{
 if(food.length>72)return
 const x=rand(-.85,.85),candidates=sandNodes.filter(n=>n.p.z>.18&&n.p.z<.44&&Math.abs(n.p.x-x)<.31)
 // Choose two different failed catches per 24 pellets (8.33% each).
 const slips=new Set()
 while(slips.size<2)slips.add(Math.floor(rand(0,24)))
 for(let i=0;i<24;i++){
  const spot=candidates[Math.floor(rand(0,candidates.length))].p
  const pellet=ball(S,0xffa132,spot.x+rand(-.014,.014),rand(.91,.99),spot.z+rand(-.012,.012),.006,.006,.006)
  registerMaterial(pellet.material);pellet.material.wireframe=$('#wire').checked;pellet.slippery=slips.has(i);pellet.rate=rand(.049,.063);food.push(pellet)
 }
 notice=performance.now()+2500
}
const pointers=new Map()
let pinchDistance=0
function setZoom(value){zoom=clamp(value,.32,1.8)}
function fingerDistance(){
 const [a,b]=pointers.values()
 return Math.hypot(a.x-b.x,a.y-b.y)
}
function restartGesture(canTap){
 drag=null
 pinchDistance=0
 if(pointers.size===2)pinchDistance=fingerDistance()
 if(pointers.size===1){
  const [point]=pointers.values()
  drag={...point,yaw,pitch,canTap}
 }
}
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId)
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 restartGesture(pointers.size===1)
}
canvas.onpointermove=e=>{
 const point=pointers.get(e.pointerId)
 if(!point)return
 point.x=e.clientX
 point.y=e.clientY
 if(pointers.size===2){
  const distance=fingerDistance()
  if(distance && pinchDistance)setZoom(zoom*pinchDistance/distance)
  pinchDistance=distance
 }else if(drag){
  yaw=drag.yaw-(point.x-drag.x)*.006
  pitch=clamp(drag.pitch+(point.y-drag.y)*.005,mode===2?-1.45:0,1.48)
 }
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
 if(!pointers.delete(e.pointerId))return
 const tapped=e.type==='pointerup' && drag?.canTap && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5
 restartGesture(false)
 if(tapped){let ray=new T.Raycaster();ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},C);let hit=ray.intersectObjects([...targets.filter(o=>fishes[o.userData.id].g.visible),...shrimp.map(o=>o.g),...anems.map(o=>o.tent),watermill.mill,moray.den,moray.root],true).find(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return true});if(hit&&hit.object.userData.id==null){view(1);specimen=shrimp.find(o=>o.g===hit.object.parent)||anems.find(o=>o.tent===hit.object)||((hit.object.parent===moray.den||moray.root.getObjectById(hit.object.id))?moray:watermill);pitch=specimen===moray?.09:.28;zoom=specimen===moray?1.16:specimen===watermill?1.72:specimen.g?.position?.x!=null?.48:.76}else if(hit){pick.value=hit.object.userData.id;view(1)}}
}
canvas.onwheel=e=>setZoom(zoom*Math.exp(e.deltaY*.001))
onkeydown=e=>{if(e.key==='Escape')view(0)}
let timer=new T.Clock(),t=0
﻿const limitsLo=v(-1.34,.135,-.365),limitsHi=v(1.34,.885,.365)
const axes=[v(1,0,0),v(0,1,0),v(0,0,1)]
// Local extents include the fin fan and maximum lateral excursion of the tail.
for(const [j,f] of fishes.entries()){
 const [back,low,high]=[[1.61,.73,.81],[1.37,.62,.76],[1.46,.91,1.10],[1.44,.71,.84],[1.37,.62,.76]][j%5]
 const k=f.g.scale.x
 f.box={offset:v((1.05-back)/2,(high-low)/2,0).multiplyScalar(k),center:v(),dirs:axes.map(()=>v()),half:[(1.05+back)*k/2,(low+high)*k/2,.76*k]}
 f.radius=Math.hypot(...f.box.half)
 f.savedRotation=new T.Quaternion();f.avoid=v();f.steer=v();f.previous=v();f.drift=v()
}
function orient(f){
 const b=f.box
 b.center.copy(b.offset).applyQuaternion(f.g.quaternion).add(f.g.position)
 for(let i=0;i<3;i++)b.dirs[i].copy(axes[i]).applyQuaternion(f.g.quaternion)
}
const normal=v(),cross=v(),delta=v(),relative=v(),passing=v()
function extent(b,n){
 return b.half[0]*Math.abs(n.dot(b.dirs[0]))+b.half[1]*Math.abs(n.dot(b.dirs[1]))+b.half[2]*Math.abs(n.dot(b.dirs[2]))
}
// Separating-axis test, including edge-to-edge contact on banked turns.
function overlap(a,b){
 delta.subVectors(a.center,b.center)
 let depth=Infinity
 for(let i=0;i<15;i++){
  const n=i<3?a.dirs[i]:i<6?b.dirs[i-3]:cross.crossVectors(a.dirs[Math.floor((i-6)/3)],b.dirs[i%3])
  if(i>=6){if(n.lengthSq()<1e-10)continue;n.normalize()}
  const signed=delta.dot(n),gap=extent(a,n)+extent(b,n)-Math.abs(signed)
  if(gap<=0)return 0
  if(gap<depth){depth=gap;normal.copy(n).multiplyScalar(signed<0?-1:1)}
 }
 return depth
}
function anticipate(dt){
 for(const f of fishes){orient(f);f.previous.copy(f.g.position);f.savedRotation.copy(f.g.quaternion);f.steer.set(0,0,0)}
 for(let i=0;i<fishes.length;i++)for(let j=i+1;j<fishes.length;j++){
  const a=fishes[i],b=fishes[j]
  delta.subVectors(a.box.center,b.box.center)
  if(delta.lengthSq()>.49)continue
  relative.subVectors(a.vel,b.vel)
  const ahead=clamp(-delta.dot(relative)/(relative.lengthSq()+.0001),0,.8)
  passing.copy(delta).addScaledVector(relative,ahead)
  const miss=passing.length(),margin=(a.g.scale.x+b.g.scale.x)*1.23
  if(miss>=margin)continue
  if(miss<.025){
   cross.crossVectors(relative,up)
   if(cross.lengthSq()<.00001)cross.set(0,0,1)
   cross.normalize()
   if(cross.dot(passing)<0)cross.negate()
   passing.addScaledVector(cross,.032)
  }
  passing.normalize().multiplyScalar(.21*(1-miss/margin)*(1-.45*ahead))
  a.steer.add(passing);b.steer.sub(passing)
 }
 for(const f of fishes)f.avoid.lerp(f.steer.clampLength(0,.235),1-Math.exp(-dt*8))
}
// At a wall, only remove the blocked components of the contact normal.
const moveA=v(),moveB=v()
function freeDirection(out,p,sign){
 out.copy(normal).multiplyScalar(sign)
 for(const k of ['x','y','z']){
  if((out[k]>0&&p[k]>=limitsHi[k]-1e-6)||(out[k]<0&&p[k]<=limitsLo[k]+1e-6))out[k]=0
 }
 return out.lengthSq()
}
function separate(dt){
 for(const f of fishes){f.g.position.clamp(limitsLo,limitsHi);orient(f)}
 for(let pass=0;pass<64;pass++){
  let worst=0
  for(let i=0;i<fishes.length;i++)for(let j=i+1;j<fishes.length;j++){
   const a=fishes[i],b=fishes[j]
   if(a.box.center.distanceToSquared(b.box.center)>(a.radius+b.radius)**2)continue
   const d=overlap(a.box,b.box)
   if(!d)continue
   worst=Math.max(worst,d)
   const wa=(a.arrived?.03:1)/a.g.scale.x**2,wb=(b.arrived?.03:1)/b.g.scale.x**2
   const distance=d+.00035
   const massA=wa*freeDirection(moveA,a.g.position,1)
   const massB=wb*freeDirection(moveB,b.g.position,-1)
   const mass=massA+massB
   if(mass<.025*(wa+wb)){
    moveA.copy(normal);moveB.copy(normal).negate()
   }
   const divisor=mass<.025*(wa+wb)?wa+wb:Math.max(mass,.2*(wa+wb))
   const share=wa/(wa+wb)
   const closing=Math.min(0,relative.subVectors(a.vel,b.vel).dot(normal))
   for(const f of [a,b]){
    const fraction=f===a?share:share-1
    f.g.position.addScaledVector(f===a?moveA:moveB,distance*(f===a?wa:wb)/divisor).clamp(limitsLo,limitsHi)
    f.box.center.copy(f.box.offset).applyQuaternion(f.g.quaternion).add(f.g.position)
    if(closing<0){
     f.vel.addScaledVector(normal,-closing*fraction)
     f.drift.addScaledVector(normal,-closing*fraction*.58).clampLength(0,.15)
     f.avoid.addScaledVector(normal,-closing*fraction*.45).clampLength(0,.24)
    }
   }
  }
  if(worst===0)break
  if(pass===63){
   // Reject only unresolved poses and any new contacts created by their rollback.
   const blocked=new Set()
   for(let round=0;round<fishes.length;round++){
    const count=blocked.size
    for(let i=0;i<fishes.length;i++)for(let j=i+1;j<fishes.length;j++){
     const a=fishes[i],b=fishes[j]
     if(!overlap(a.box,b.box))continue
     for(const f of [a,b]){
      f.g.position.copy(f.previous);f.g.quaternion.copy(f.savedRotation);orient(f)
      f.speed*=.7;blocked.add(f)
     }
    }
    if(count===blocked.size)break
   }
  }
 }
 for(const f of fishes)f.vel.subVectors(f.g.position,f.previous).divideScalar(Math.max(.0001,dt)).clampLength(0,.58)
}
anticipate(.016);separate(.016)

﻿const renderPanel=$('#renderPanel'),toggle=$('#renderToggle')
const settings={wire:false,textures:true,shadows:true,caustics:true,normals:false}
const displayFlags={value:new T.Vector4(1,1,1,0)}
const renderMaterials=new Set()
function registerMaterial(m){
 if(!m.isMeshStandardMaterial||renderMaterials.has(m))return
 renderMaterials.add(m)
 const original=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>key+'|display-v1'
 m.onBeforeCompile=function(shader,renderer){
  original.call(this,shader,renderer)
  shader.uniforms.displayFlags=displayFlags
  shader.fragmentShader='uniform vec4 displayFlags;\n'+shader.fragmentShader
   .replace('#include <roughnessmap_fragment>',`if(displayFlags.x<.5)diffuseColor.rgb=vec3(.44,.55,.59);
    #include <roughnessmap_fragment>`)
   .replace('#include <tonemapping_fragment>',`if(displayFlags.w>.5)gl_FragColor=vec4(normal*.5+.5,1.);
    #include <tonemapping_fragment>`)
 }
}
S.traverse(o=>{if(o.isMesh)registerMaterial(o.material)})
function applyDisplay(){
 const wire=$('#wire').checked,shadows=$('#shadows').checked
 displayFlags.value.set(+$('#textures').checked,+shadows,+$('#caustics').checked,+$('#normals').checked)
 for(const m of renderMaterials)m.wireframe=wire
 shade.visible=shadows&&!wire&&!$('#normals').checked
 R.shadowMap.enabled=shadows
 geometryChanged=true
}
function panelOpen(show){
 geometryChanged=true;renderPanel.hidden=!show;toggle.setAttribute('aria-expanded',String(show))
}
toggle.onclick=()=>panelOpen(renderPanel.hidden)
renderPanel.onchange=applyDisplay
$('#renderDefault').onclick=()=>{
 for(const [key,value] of Object.entries(settings))$('#'+key).checked=value
 applyDisplay()
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!renderPanel.hidden){panelOpen(false);e.stopPropagation()}},true)
let lastSample=performance.now(),frames=0,geometryChanged=true,fps=0
function updateMetrics(){
 frames++
 const now=performance.now()
 if(now-lastSample>=600){fps=Math.round(frames*1000/(now-lastSample));lastSample=now;frames=0;geometryChanged=true}
 if(!geometryChanged||renderPanel.hidden)return
 geometryChanged=false
 const info=R.info.render
 if(!renderPanel.hidden)$('#metrics').textContent=(fps||'–')+' FPS · '+($('#wire').checked?info.lines:info.triangles).toLocaleString('ko-KR')+($('#wire').checked?' 선분':' 삼각형')
 }

let idleTimer
function showControls(){
 document.body.classList.remove('idle')
 clearTimeout(idleTimer)
 idleTimer=setTimeout(()=>document.body.classList.add('idle'),10000)
}
for(const event of ['pointermove','pointerdown','wheel','keydown']){
 window.addEventListener(event,showControls,{capture:true,passive:true})
}
showControls()
function loop(){
let dt=Math.min(timer.getDelta(),.06);t+=dt;clock.value=t;sway(t);watermill.update(dt);moray.update(dt,t)
for(let i=1;i<xyz.length;i+=3)xyz[i]=(xyz[i]+dt*.019)%1
dots.attributes.position.needsUpdate=true
forage(dt)
const drifting=food.filter(o=>!o.landed&&!o.missed)
anticipate(dt)
for(let [j,f] of fishes.entries()){
let {g,vel,swim,fins}=f,p=g.position;g.visible=mode!==2||j!==+pick.value
if(t>f.time||!f.goal||p.distanceTo(f.goal)<.09){f.goal=v(rand(-1.28,1.28),rand(.22,.87),rand(-.29,.35));f.time=t+rand(3,9)}
let near=null,d=10
for(let a of drifting){if(!a.parent||a.missed)continue;let l=p.distanceTo(a.position);if(l<d){near=a;d=l}}
if(near&&d<g.scale.x+.027&&t>=(f.biteReady||0)){
 if(near.slippery){near.missed=true;near.rate=.095;near.position.y-=.014}
 else consume(near)
 f.biteReady=t+rand(.23,.44)
 near=null
}
if(f.nextBite==null)f.nextBite=1+j*.63
if(f.site&&(near||t>f.deadline)){
 f.site.owner=null;f.site=null;f.arrived=0;f.nextBite=t+rand(4,9);f.relocating=false
 f.goal=v(p.x*.82,.62,.32)
}
if(!drifting.length&&!f.site&&t>f.nextBite&&(j%5===1||j%5===4)){
 const free=patches.filter(a=>!a.owner&&a!==f.lastPatch)
 // Leave a neighbouring patch open for fish already feeding.
 if(free.length>(f.relocating?0:1)){
  f.site=free.sort((a,b)=>p.distanceTo(a.point)-p.distanceTo(b.point))[0]
  f.site.owner=f;f.arrived=0;f.deadline=t+22
  f.slant=clamp((f.site.point.x-p.x)*1.4,-.54,.54)
  f.tapCount=Math.random()<.5?2:3
  f.taps=0;f.touched=false;f.pause=rand(.18,.38)
 }else if(f.relocating&&t>f.nextBite+2){f.relocating=false;f.nextBite=t+rand(5,10)}
}
let aim=(near?.position||f.goal).clone().sub(p).normalize().multiplyScalar(near?.34:.115+.012*(j%5))
if(p.z<.19&&p.y<.59&&Math.abs(p.x)>.48){aim.z+=.22;aim.y+=.14}
// Steer through an arc, slowing before tight turns and alternating strokes with glides.
const ease=rate=>1-Math.exp(-dt*rate)
const pace=.86+.14*Math.sin(t*1.65+j*2.3)
for(const axis of ['x','z']){
 const edge=axis==='x'?1.36:.4
 aim[axis]-=Math.sign(p[axis])*.41*T.MathUtils.smoothstep(Math.abs(p[axis]),edge-.15,edge)
}
aim.y+=.012*Math.sin(t*1.14+j)
if(f.site){
 const {point,patch}=f.site
 const stage=point.clone().add(v(-.15*Math.sin(f.slant),.053,.15*Math.cos(f.slant)))
 if(!f.arrived&&p.distanceTo(stage)<.068){
  f.arrived=t;f.entry=p.clone();f.entryRot=g.rotation.clone()
  f.tapStart=t+.78+f.pause;f.deadline=t+7
 }
 if(f.arrived){
  const smooth=T.MathUtils.smoothstep,age=t-f.arrived,u=t-f.tapStart
  const settle=smooth(age,0,.78)
  // Quick contact followed by a longer reverse stroke and a variable hover.
  const reach=smooth(u,0,.155)-smooth(u,.19,.54)
  const backing=smooth(u,.18,.31)-smooth(u,.31,.56)
  const heading=pi/2-f.slant+.037*Math.sin(age*4)*(1-reach)
  const pitch=-.21-.10*reach+.046*backing
  const turn=heading-f.entryRot.y
  g.rotation.y=f.entryRot.y+Math.atan2(Math.sin(turn),Math.cos(turn))*settle
  g.rotation.z=T.MathUtils.lerp(f.entryRot.z,pitch,settle)
  g.rotation.x=f.entryRot.x*(1-settle)
  // Locate the mouth below the centreline of the tang model.
  const mouth=v(1,-.116,0).multiplyScalar(g.scale.x).applyQuaternion(g.quaternion)
  const gap=.062*(1-reach)+.007
  const target=point.clone().sub(mouth).add(v(-gap*Math.cos(heading),.017*(1-reach),gap*Math.sin(heading)))
  const prev=p.clone()
  p.lerpVectors(f.entry,target,settle)
  vel.subVectors(p,prev).divideScalar(Math.max(dt,.001))
  f.speed=.022;f.turn=0;f.lift=0
  swim.value.set(swim.value.x+dt*(5+5*reach),.044+.035*reach,0)
  f.beat+=dt*(8+6*backing)
  for(let {hinge,side,stroke} of fins){
   hinge.rotation.y=side*(.55+.23*Math.sin(f.beat)+.36*backing)
   hinge.rotation.z=.25*Math.cos(f.beat)-.25*backing;stroke.value=f.beat
  }
  if(u>=.155&&!f.touched){
   f.touched=true;f.taps++;patch.scale.y=Math.max(.43,patch.scale.y-.095)
  }
  if(u>=.56){
   f.touched=false
   if(f.taps<f.tapCount)f.tapStart=t+rand(.14,.36)
   else{
    f.lastPatch=f.site;f.site.owner=null;f.site=null;f.arrived=0
    f.relocating=!f.relocating;f.nextBite=t+(f.relocating?.04:rand(10,22))
    f.goal=v(p.x*.78,.55,.31);f.time=t+3
   }
  }
  continue
 }
 aim.copy(stage).sub(p).clampLength(0,.177)
}
if(Math.abs(p.x)<.35&&p.y<.46&&p.z>-.18&&p.z<.29){
 const strength=(1-T.MathUtils.smoothstep(Math.abs(p.x),.22,.35))*(1-T.MathUtils.smoothstep(p.y,.35,.46))
 aim.y+=.32*strength;aim.z+=(p.z>.045?.27:-.27)*strength
}
if(moray.trunk.visible){
 let closest=.22,away=null
 for(let k=0;k<moray.centers.length;k+=4){
  const c=moray.centers[k],d=p.distanceTo(c)
  if(c.z>.045&&d<closest){closest=d;away=c}
 }
 if(away)aim.addScaledVector(p.clone().sub(away).normalize(),(.22-closest)*2.6)
}
aim.add(f.avoid)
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
let thrust=0,steering=0
for(const {hinge,side,stroke} of fins){
 const phase=f.beat+side*f.turn*.19
 const spread=.53+.27*Math.cos(phase)+.095*side*f.turn+.12*Math.abs(f.lift)
 const sweep=.14+.36*Math.sin(phase)+.31*f.lift+.085*side*f.turn
 hinge.rotation.set(side*(.35*Math.cos(phase)+.29*f.lift),side*spread,sweep,'YZX')
 stroke.value=phase
 thrust+=.5*(Math.cos(phase)*Math.sin(spread)-.135*Math.cos(spread-.27*Math.cos(phase)))
 steering+=side*Math.sin(spread)*.5
}
g.rotation.y+=steering*.34*dt
let forward=f.speed*Math.cos(g.rotation.z)
vel.set(Math.cos(g.rotation.y)*forward,f.speed*Math.sin(g.rotation.z)+.052*f.lift*(1+.25*Math.sin(f.beat))+.018*thrust,-Math.sin(g.rotation.y)*forward)
f.drift.multiplyScalar(Math.exp(-dt*5))
vel.add(f.drift);p.addScaledVector(vel,dt)
}
separate(dt)
let fish=fishes[+pick.value].g,focus=specimen===moray?moray.focus:specimen?(specimen.g?.position||specimen.base.clone().add(v(0,.054,0))):mode?fish.position:v(0,.48,0)
C.fov=mode===2?clamp(85*zoom,42,112):40;C.updateProjectionMatrix()
if(mode===2){C.position.copy(focus);let dir=v(Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.sin(yaw)*Math.cos(pitch)).applyQuaternion(fish.quaternion);C.lookAt(focus.clone().add(dir))}
else{let dist=zoom*(specimen===moray?.49+.64*moray.wide:mode?.49:Math.max(2.95,4.64/C.aspect)+.49);C.position.copy(focus).addScaledVector(v(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)),dist);C.lookAt(focus)}
let msg=specimen===moray?'곰치 관찰 · 드래그로 회전 · Esc 전체 보기':specimen===watermill?'물레방앗간 · 드래그로 회전 · Esc 전체 보기':specimen?(specimen.g?'새우 관찰 · Esc 전체 보기':'말미잘 관찰 · Esc 전체 보기'):performance.now()<notice?'먹이를 뿌렸어요 · 물고기들이 모여듭니다':['드래그로 회전　·　휠·핀치로 확대/축소　·　생물·물레방앗간 클릭','추적 중　·　드래그로 회전　·　Esc 전체 보기','물고기 시점　·　드래그로 둘러보기　·　Esc 전체 보기'][mode]
if(hint.textContent!==msg)hint.textContent=msg
drawFishDepth();R.render(S,C);requestAnimationFrame(loop);updateMetrics()}
loop()







