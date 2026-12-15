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
function reefMaterial(code){
const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.83})
m.customProgramCacheKey=()=>code
m.onBeforeCompile=s=>{
s.uniforms.t=clock
s.vertexShader='varying vec3 w;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nw=position;')
s.fragmentShader='uniform float t;varying vec3 w;\n'+noiseGL+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+code+'\ndiffuseColor.rgb*=1.+vec3(.65,1.05,1.12)*lightNet(w,t);')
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
let anems=[]
function stone(){
let geo=new T.IcosahedronGeometry(1,7),p=geo.attributes.position,seed=rand(0,200)
for(let i=0;i<p.count;i++){
let a=v().fromBufferAttribute(p,i),{x,y,z}=a
geo.attributes.normal.setXYZ(i,x+.13*Math.cos(11*z+seed+3*x),y+.12*Math.sin(12*x+seed),z+.16*Math.cos(y*13+seed));a.multiplyScalar(1+.13*Math.sin(x*6+seed)*Math.cos(7*y+z*4)+.078*Math.cos(11*z+seed+3*x)*Math.sin(y*12)+.05*Math.cos(24*x+y*18+seed)*Math.sin(z*21))
p.setXYZ(i,...a)}
return geo}
const shadeCanvas=document.createElement('canvas');shadeCanvas.width=shadeCanvas.height=128
let ctx=shadeCanvas.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
grad.addColorStop(0,'rgba(0,12,24,.94)');grad.addColorStop(.56,'rgba(0,18,24,.58)');grad.addColorStop(1,'rgba(0,25,35,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
let shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadeCanvas),transparent:true,depthWrite:false})

for(let [x,z,h,r] of [[-1.15,-.18,.36,.26],[-.83,.02,.22,.23],[-.55,-.23,.16,.2],[.03,-.31,.13,.19],[.58,-.16,.24,.26],[.96,-.22,.42,.28],[1.23,.04,.18,.18],[.44,.19,.11,.15],[-1.27,.25,.12,.13]]){
obj(S,new T.PlaneGeometry(r*3.4,r*2.7),shade,x,.059,z).rotation.x=-pi/2;for(let i=0;i<19;i++){let a=i*2.4,k=i?rand(.26,.59):1,dx=i?Math.cos(a)*r*.68:0,dz=i?Math.sin(a)*r*.65:0
stamp(stone(),[0x394859,0x63596a,0x475967,0x365662,0x796279][i%5],v(x+dx,.045+h*k*.4,z+dz),[r*k,h*k*.65,r*k*.84],new T.Quaternion().setFromEuler(new T.Euler(rand(-.2,.2),rand(0,6),rand(-.3,.3))))}
branch(v(x-.065,h*.8,z-.055),.065,4,[0xff775b,0xca7bfa,0xffae49,0xe95079][anems.length%4])
let base=v(x+.04,h+.035,z+.038),c=[0xfd649d,0x61f6b1,0xffa854,0xbd82ff][anems.length%4]
ball(S,c,...base,.077,.03,.07)
let tent=new T.InstancedMesh(new T.SphereGeometry(1,9,10),tentacleMaterial(c),65);S.add(tent);anems.push({base,tent})
}
let reef=obj(S,mergeGeometries(pieces),reefMaterial(`
float n=noise3(w*25.)*.48+noise3(w*69.)*.3+noise3(w*181.)*.22;
float pores=noise3(w*330.);
if(max(max(vColor.r,vColor.g),vColor.b)<.32){
vec3 base=mix(diffuseColor.rgb,vec3(.174,.067,.105),smoothstep(.51,.69,n));
base=mix(base,vec3(.058,.108,.076),smoothstep(.58,.75,noise3(w*36.)));
diffuseColor.rgb=base*(.45+1.28*n)*(.63+.69*pores)*(.48+.52*smoothstep(.04,.19,w.y));
}else diffuseColor.rgb*=.69+.6*pores;
`));reef.castShadow=reef.receiveShadow=true;pieces=[]
const dummy=new T.Object3D()
function tentacleMaterial(c){
let m=new T.MeshStandardMaterial({color:c,roughness:.33})
m.onBeforeCompile=s=>{s.uniforms.t=clock;s.vertexShader='uniform float t; varying float tip;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
tip=position.y*.5+.5;
transformed.xz*=.73+.72*smoothstep(.66,.92,tip);
transformed.x+=tip*tip*2.3*sin(t*1.75+instanceMatrix[3].x*41.+tip*3.);
transformed.z+=tip*1.5*cos(t+instanceMatrix[3].z*45.+tip*4.);`);s.fragmentShader='varying float tip;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
diffuseColor.rgb=mix(diffuseColor.rgb*(.25+.85*tip),vec3(.96,1.,.67),smoothstep(.79,.99,tip)*.68);`)}
return m}
function sway(t){for(let {base,tent} of anems){for(let i=0;i<65;i++){let a=i*2.4,r=Math.sqrt(i/65),l=.038+.015*Math.sin(i*23);dummy.position.copy(base).add(v(.073*r*Math.cos(a)+.009*Math.sin(t*2+i*.1),l*.8,.065*r*Math.sin(a)));dummy.rotation.set(r*.7*Math.sin(a),0,-r*.7*Math.cos(a)-.25*Math.sin(t*2+i*.1));dummy.scale.set(.006,l,.006);dummy.updateMatrix();tent.setMatrixAt(i,dummy.matrix)}tent.instanceMatrix.needsUpdate=true}}
const fishes=[],shrimp=[],food=[],targets=[]
const names=['흰동가리','블루탱','옐로탱','나비고기'],palette=[0xff6811,0x1850f7,0xffdc08,0xfff4c5]
const fishBody=new T.SphereGeometry(1,64,40)
let bp=fishBody.attributes.position
for(let j=0;j<bp.count;j++){
let x=bp.getX(j),y=bp.getY(j),z=bp.getZ(j),taper=1-.44*Math.exp(-((x+.87)**2)/.06)
bp.setXYZ(j,x,y*taper*(1-.12*x)+.045*(1-x*x),z*taper*(1+.14*x))}
fishBody.computeVertexNormals()
function skin(i){
let m=new T.MeshStandardMaterial({color:palette[i],roughness:.45})
m.customProgramCacheKey=()=>String(i)
m.onBeforeCompile=s=>{s.vertexShader='varying vec3 p;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\np=position;');s.fragmentShader='varying vec3 p;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+[
'float d=min(abs(p.x-.51+.08*p.y),min(abs(p.x+.11+.11*cos(5.*p.y)),abs(p.x+.75)));if(d<.152)diffuseColor.rgb=vec3(.009);if(d<.105)diffuseColor.rgb=vec3(1.);',
'if((p.y>.18+.18*p.x && p.x<.7)||(p.x<.08&&abs(p.y+.38*p.x+.16)<.19))diffuseColor.rgb=vec3(.004,.01,.05);if(length((p.xy-vec2(-.23,.32))*vec2(1.,1.7))<.34)diffuseColor.rgb=vec3(.02,.25,.99);',
'if(p.x<-.64&&abs(p.y)<.05)diffuseColor.rgb=vec3(1.);',
'if(p.x<-.35||p.y>.62)diffuseColor.rgb=vec3(1.,.52,.01);if(abs(p.x-.62+.14*p.y)<.115||length(p.xy-vec2(-.42,.31))<.23)diffuseColor.rgb=vec3(.008);'
][i]+`
vec2 cells=vec2(p.x*23.,p.y*13.);
cells.x+=mod(floor(cells.y),2.)*.5;
float scale=length(fract(cells)-.5);
float glint=smoothstep(.32,.48,scale)*(1.-smoothstep(.48,.55,scale));
diffuseColor.rgb*=.95+.13*glint-.22*smoothstep(.33,.96,p.y);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.96,.96,.84),.43*smoothstep(.24,.95,-p.y));
float gill=abs(p.x-.39+.18*(p.y-.08)*(p.y-.08));
diffuseColor.rgb*=1.-.34*(1.-smoothstep(.004,.026,gill))*(1.-smoothstep(.25,.6,abs(p.y)));
`)};return m}
let skins=names.map((_,i)=>skin(i))
function fin(g,c,pts){let shape=new T.Shape(new T.CatmullRomCurve3(pts.map(([x,y])=>v(x,y,0)),true).getPoints(48).map(p=>new T.Vector2(p.x,p.y)))
let m=new T.MeshStandardMaterial({color:c,transparent:true,opacity:.86,side:T.DoubleSide,roughness:.38})
m.onBeforeCompile=s=>{s.vertexShader='varying vec2 fin;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfin=position.xy;');s.fragmentShader='varying vec2 fin;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
float ray=pow(.5+.5*cos(atan(fin.y,-fin.x)*88.),4.);
diffuseColor.rgb*=.74+.41*ray;diffuseColor.a*=.78+.22*ray;`)}
return obj(g,new T.ShapeGeometry(shape),m,0,0,0)}
for(let j=0;j<20;j++){
let i=j%4,g=group(S,(j%5-2)*.55+rand(-.12,.12),.31+Math.floor(j/5)*.155,rand(.08,.36)),h=[.39,.52,.68,.62][i],c=i===1||i===3?0xffcf0b:palette[i]
g.scale.setScalar(rand(.065,.094))
let body=obj(g,fishBody,skins[i],0,0,0,1,h,.245);body.castShadow=true;targets.push(body);body.userData.id=j
let tail=group(g,-.81,0,0)
fin(tail,c,[[0,.07],[-.55,.36],[-.53,.21],[-.49,0],[-.53,-.21],[-.55,-.36],[0,-.07]])
for(let k of [-1,1]){
fin(g,i===1?0x12276b:c,[[.55,k*h*.78],[.23,k*h*1.09],[-.47,k*h*1.10],[-.84,k*h*.33],[-.63,k*h*.24],[0,k*h*.49]])
ball(g,0xffefbc,.68,.11,.164*k,.089,.089,.032)
ball(g,0x061328,.7,.11,.188*k,.063,.065,.022)
ball(g,0xffffff,.72,.135,.209*k,.016,.016,.009)
let flipper=fin(g,c,[[0,0],[-.25,.048],[-.46,-.055],[-.42,-.18],[-.29,-.2]])
flipper.position.set(.23,-.032,k*.238);flipper.rotation.y=k*.25
let mouth=new T.QuadraticBezierCurve3(v(.994,-.035,0),v(.965,-.05,k*.061),v(.89,-.061,k*.105))
obj(g,new T.TubeGeometry(mouth,12,.009,6,false),0x602d20,0,0,0)}
let dir=j%3?1:-1
fishes.push({g,tail,vel:v(dir*.13,0,0),goal:null,time:0})
pick.add(new Option(names[i]+'  '+String(1+Math.floor(j/4)).padStart(2,'0'),j))}
for(let j=0;j<6;j++){
let g=group(S,-1.18+j*.46,.071,.34+.06*Math.sin(j))
for(let i=0;i<8;i++)ball(g,i%3===1?0xffeed7:0xf54524,.024-i*.009,.012*Math.sin(i*.58),0,.009,.009,.008)
for(let k of [-1,1]){ball(g,0x111111,.032,.007,.006*k,.003,.003,.003)
for(let i=0;i<5;i++)ball(g,0xff874c,.02-i*.008,-.009,.009*k,.001,.015,.001).rotation.x=-k*.7
let line=new T.BufferGeometry().setFromPoints([v(.025,0,0),v(.05,.021,.012*k),v(.098,.034,.04*k)])
g.add(new T.Line(line,new T.LineBasicMaterial({color:0xffd9b4})))}
shrimp.push({g,x:g.position.x})}
let dots=new T.BufferGeometry(),xyz=new Float32Array(1100*3)
for(let i=0;i<xyz.length;i+=3)xyz.set([rand(-1.48,1.48),rand(),rand(-.49,.49)],i)
dots.setAttribute('position',new T.BufferAttribute(xyz,3));S.add(new T.Points(dots,new T.PointsMaterial({size:.003,color:0xc1ffff,transparent:true,opacity:.45})))
let mode=0,yaw=0,pitch=.095,zoom=1,drag,notice=0,buttons=[...document.querySelectorAll('footer button')]
function view(i){mode=i;yaw=0;pitch=i===2?0:.095;zoom=1;buttons.forEach((b,j)=>b.classList.toggle('active',j===i));notice=0}
buttons.forEach((b,i)=>b.onclick=()=>view(i));$('#reset').onclick=()=>view(0);pick.onchange=()=>view(mode||1)
$('#feed').onclick=()=>{if(food.length>72)return;let x=rand(-.76,.76);for(let i=0;i<24;i++)food.push(ball(S,0xffa132,x+rand(-.22,.22),rand(.91,.99),rand(.16,.38),.006,.006,.006));notice=performance.now()+2500}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,pitch,mode]}
canvas.onpointermove=e=>{if(!drag)return;yaw=drag[2]-(e.clientX-drag[0])*.006;pitch=clamp(drag[3]+(e.clientY-drag[1])*.005,mode===2?-1.45:0,1.48)}
canvas.onpointerup=e=>{if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<5){let ray=new T.Raycaster();ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},C);let hit=ray.intersectObjects(targets.filter(o=>o.parent.visible))[0];if(hit){pick.value=hit.object.userData.id;view(1)}}drag=null}
canvas.onpointercancel=()=>drag=null
canvas.onwheel=e=>zoom=clamp(zoom*Math.exp(e.deltaY*.001),.32,1.8)
onkeydown=e=>{if(e.key==='Escape')view(0)}
let timer=new T.Clock(),t=0
function loop(){
let dt=Math.min(timer.getDelta(),.06);t+=dt;clock.value=t;sway(t)
for(let i=1;i<xyz.length;i+=3)xyz[i]=(xyz[i]+dt*.019)%1
dots.attributes.position.needsUpdate=true
shrimp.forEach(({g,x},i)=>{let a=t*.58+i;g.position.x=x+.154*Math.sin(a);g.position.y=.073+.003*Math.sin(16*a);g.rotation.y=pi/2*(1-Math.tanh(5*Math.cos(a)))})
for(let f of food)f.position.y-=dt*.061
for(let [j,f] of fishes.entries()){
let {g,vel,tail}=f,p=g.position;g.visible=mode!==2||j!==+pick.value
if(t>f.time||!f.goal||p.distanceTo(f.goal)<.09){f.goal=v(rand(-1.28,1.28),rand(.22,.87),rand(-.29,.35));f.time=t+rand(3,9)}
let near=null,d=10
for(let a of food){let l=p.distanceTo(a.position);if(l<d){near=a;d=l}}
if(near&&d<.086){S.remove(near);food.splice(food.indexOf(near),1)}
let aim=(near?.position||f.goal).clone().sub(p).normalize().multiplyScalar(near?.34:.115+.012*(j%5))
for(let o of fishes){let delta=p.clone().sub(o.g.position),l=delta.length();if(l<.16&&l>0)aim.addScaledVector(delta,(.16-l)*1.35/l)}
if(p.z<.19&&p.y<.59&&Math.abs(p.x)>.48){aim.z+=.22;aim.y+=.14}
vel.lerp(aim,1-Math.exp(-dt*(near?4:2)));p.addScaledVector(vel,dt);p.clamp(v(-1.36,.135,-.39),v(1.36,.91,.4))
let heading=Math.atan2(-vel.z,vel.x),diff=heading-g.rotation.y
g.rotation.order='YXZ';g.rotation.y+=Math.atan2(Math.sin(diff),Math.cos(diff))*Math.min(dt*5,1);g.rotation.z=clamp(Math.atan2(vel.y,Math.hypot(vel.x,vel.z)),-.52,.52);tail.rotation.y=.48*Math.sin(t*(near?19:11)+j)}
for(let i=food.length-1;i>=0;i--)if(food[i].position.y<.064){S.remove(food[i]);food.splice(i,1)}
let fish=fishes[+pick.value].g,focus=mode?fish.position:v(0,.48,0)
C.fov=mode===2?clamp(85*zoom,42,112):40;C.updateProjectionMatrix()
if(mode===2){C.position.copy(focus);let dir=v(Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.sin(yaw)*Math.cos(pitch)).applyQuaternion(fish.quaternion);C.lookAt(focus.clone().add(dir))}
else{let dist=zoom*(mode?.49:Math.max(2.95,4.64/C.aspect)+.49);C.position.copy(focus).addScaledVector(v(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)),dist);C.lookAt(focus)}
let msg=performance.now()<notice?'먹이를 뿌렸어요 · 물고기들이 모여듭니다':['드래그로 회전　·　휠로 확대　·　물고기를 눌러 추적','추적 중　·　드래그로 회전　·　Esc 전체 보기','물고기 시점　·　드래그로 둘러보기　·　Esc 전체 보기'][mode]
if(hint.textContent!==msg)hint.textContent=msg
R.render(S,C);requestAnimationFrame(loop)}
loop()


