import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const $=s=>document.querySelector(s),pick=$('#pick'),hint=$('#hint'),R=new T.WebGLRenderer({antialias:true}),canvas=R.domElement,S=new T.Scene,C=new T.PerspectiveCamera(40,1,.003,30),v=(...a)=>new T.Vector3(...a),rand=(a=0,b=1)=>a+Math.random()*(b-a),pi=Math.PI,clamp=T.MathUtils.clamp
document.body.prepend(canvas)
R.setPixelRatio(Math.min(devicePixelRatio,1.6))
onresize=()=>{R.setSize(innerWidth,innerHeight);C.aspect=innerWidth/innerHeight;C.updateProjectionMatrix()};onresize()
S.background=new T.Color(0x021625)
S.fog=new T.FogExp2(0x006785,.16)
S.add(new T.HemisphereLight(0xcdfaff,0x8296bf,1.65))
const sun=new T.DirectionalLight(0xfff6da,2.1);sun.position.set(-2,5,2);S.add(sun)
const sphere=new T.SphereGeometry(1,24,16),low=new T.IcosahedronGeometry(1,0),mats=new Map()
function mat(c){if(c.isMaterial)return c;if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c}));return mats.get(c)}
function add(parent,o,x=0,y=0,z=0){parent.add(o);o.position.set(x,y,z);return o}
function obj(p,g,c,x,y,z,a=1,b=1,d=1){let o=add(p,new T.Mesh(g,mat(c)),x,y,z);o.scale.set(a,b,d);return o}
const ball=(p,c,...args)=>obj(p,sphere,c,...args),group=(p,...args)=>add(p,new T.Group(),...args)
const clock={value:0},box=new T.BoxGeometry(3,1,1)
obj(S,box,new T.ShaderMaterial({side:T.BackSide,uniforms:{t:clock},vertexShader:'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
varying vec3 w;uniform float t;
void main(){float h=w.y+.5;float x=w.x+w.z*.51-h*.36;
float a=.5+.22*sin(x*17.+t*.4)+.16*sin(x*39.-t*.21)+.12*sin(x*67.+t*.51);
vec3 col=mix(vec3(.009,.085,.18),vec3(.015,.63,.76),pow(h,1.65));
col+=vec3(.18,.32,.32)*h*a*a;
if(w.y>.4999)col+=.085*sin(w.z*95.+3.*sin(w.x*18.+t)+t);
gl_FragColor=vec4(col,1.);}`}),0,.5,0)
add(S,new T.LineSegments(new T.EdgesGeometry(box),new T.LineBasicMaterial({color:0x8efaff,transparent:true,opacity:.43})),0,.5,0)
let sand=new T.PlaneGeometry(3,1,180,60);sand.rotateX(-pi/2)
let pos=sand.attributes.position,colors=[]
for(let i=0;i<pos.count;i++){let x=pos.getX(i),z=pos.getZ(i);pos.setY(i,.044+.008*Math.sin(12*x+z*5)+rand(0,.004));let k=rand(.78,1);colors.push(k,k*.86,k*.61)}
sand.setAttribute('color',new T.Float32BufferAttribute(colors,3));sand.computeVertexNormals()
let floor=new T.MeshStandardMaterial({vertexColors:true})
floor.onBeforeCompile=s=>{s.uniforms.t=clock;s.vertexShader='varying vec3 w;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nw=position;');s.fragmentShader='uniform float t;varying vec3 w;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
vec2 p=w.xz*29.;float f=sin(p.x+1.6*sin(p.y+t*.6))+sin(p.y*1.32+sin(p.x+t*.4))+sin(p.x*.73+p.y+t*.7);
diffuseColor.rgb*=.63+.48*pow(1.-abs(f)/3.,15.);`)}
obj(S,sand,floor)
obj(S,new T.BoxGeometry(3,.045,1),0x9b9277,0,.022,0)
let pieces=[]
function stamp(g,c,p,size,q){let geo=g.clone();if(geo.index)geo=geo.toNonIndexed();geo.deleteAttribute('uv');geo.scale(...size);if(q)geo.applyQuaternion(q);geo.translate(...p);let arr=[];for(let i=0;i<geo.attributes.position.count;i++)arr.push(...new T.Color(c).toArray());geo.setAttribute('color',new T.Float32BufferAttribute(arr,3));pieces.push(geo)}
const tube=new T.CylinderGeometry(.72,1,1,6),up=v(0,1,0)
function twig(a,b,r,c){stamp(tube,c,a.clone().lerp(b,.5),[r,a.distanceTo(b),r],new T.Quaternion().setFromUnitVectors(up,b.clone().sub(a).normalize()))}
for(let i=0;i<1250;i++){let r=rand(.002,.012);stamp(low,[0xecdaac,0xa69483,0xfff3cd,0x948d87][i%4],v(rand(-1.48,1.48),.051,rand(-.48,.48)),[r,r*.55,r*.8])}
function branch(p,r,n,c){let b=p.clone().add(v(rand(-1,1),rand(.7,1.6),rand(-.6,.6)).multiplyScalar(r));twig(p,b,r*.19,c);stamp(low,c,b,[r*.18,r*.18,r*.18]);if(n)for(let i=0;i<3;i++)branch(b,r*.75,n-1,c)}
let anems=[]
for(let [x,z,h,r] of [[-1.15,-.18,.36,.26],[-.83,.02,.22,.23],[-.55,-.23,.16,.2],[.03,-.31,.13,.19],[.58,-.16,.24,.26],[.96,-.22,.42,.28],[1.23,.04,.18,.18],[.44,.19,.11,.15],[-1.27,.25,.12,.13]]){
for(let i=0;i<19;i++){let a=i*2.4,k=i?rand(.26,.59):1,dx=i?Math.cos(a)*r*.68:0,dz=i?Math.sin(a)*r*.65:0
stamp(new T.DodecahedronGeometry(1,1),[0x394859,0x63596a,0x475967,0x365662,0x796279][i%5],v(x+dx,.045+h*k*.4,z+dz),[r*k,h*k*.65,r*k*.84],new T.Quaternion().setFromEuler(new T.Euler(rand(-.2,.2),rand(0,6),rand(-.3,.3))))}
branch(v(x-.065,h*.8,z-.055),.065,4,[0xff775b,0xca7bfa,0xffae49,0xe95079][anems.length%4])
let base=v(x+.04,h+.035,z+.038),c=[0xfd649d,0x61f6b1,0xffa854,0xbd82ff][anems.length%4]
ball(S,c,...base,.077,.03,.07)
let tent=new T.InstancedMesh(new T.SphereGeometry(1,7,6),mat(c),65);S.add(tent);anems.push({base,tent})
}
obj(S,mergeGeometries(pieces),new T.MeshStandardMaterial({vertexColors:true,flatShading:true}));pieces=[]
const dummy=new T.Object3D()
function sway(t){for(let {base,tent} of anems){for(let i=0;i<65;i++){let a=i*2.4,r=Math.sqrt(i/65),l=.038+.015*Math.sin(i*23);dummy.position.copy(base).add(v(.073*r*Math.cos(a)+.009*Math.sin(t*2+i*.1),l*.8,.065*r*Math.sin(a)));dummy.rotation.set(r*.7*Math.sin(a),0,-r*.7*Math.cos(a)-.25*Math.sin(t*2+i*.1));dummy.scale.set(.006,l,.006);dummy.updateMatrix();tent.setMatrixAt(i,dummy.matrix)}tent.instanceMatrix.needsUpdate=true}}
const fishes=[],shrimp=[],food=[],targets=[]
const names=['흰동가리','블루탱','옐로탱','나비고기'],palette=[0xff6811,0x1850f7,0xffdc08,0xfff4c5]
function skin(i){
let m=new T.MeshStandardMaterial({color:palette[i],roughness:.45})
m.customProgramCacheKey=()=>String(i)
m.onBeforeCompile=s=>{s.vertexShader='varying vec3 p;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\np=position;');s.fragmentShader='varying vec3 p;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+[
'float d=min(abs(p.x-.51+.08*p.y),min(abs(p.x+.11+.11*cos(5.*p.y)),abs(p.x+.75)));if(d<.152)diffuseColor.rgb=vec3(.009);if(d<.105)diffuseColor.rgb=vec3(1.);',
'if((p.y>.18+.18*p.x && p.x<.7)||(p.x<.08&&abs(p.y+.38*p.x+.16)<.19))diffuseColor.rgb=vec3(.004,.01,.05);if(length((p.xy-vec2(-.23,.32))*vec2(1.,1.7))<.34)diffuseColor.rgb=vec3(.02,.25,.99);',
'if(p.x<-.64&&abs(p.y)<.05)diffuseColor.rgb=vec3(1.);',
'if(p.x<-.35||p.y>.62)diffuseColor.rgb=vec3(1.,.52,.01);if(abs(p.x-.62+.14*p.y)<.115||length(p.xy-vec2(-.42,.31))<.23)diffuseColor.rgb=vec3(.008);'
][i])};return m}
let skins=names.map((_,i)=>skin(i))
function fin(g,c,pts){let shape=new T.Shape(pts.map(a=>new T.Vector2(...a)));return obj(g,new T.ShapeGeometry(shape),new T.MeshStandardMaterial({color:c,side:T.DoubleSide}),0,0,0)}
for(let j=0;j<20;j++){
let i=j%4,g=group(S,(j%5-2)*.55+rand(-.12,.12),.31+Math.floor(j/5)*.155,rand(.08,.36)),h=[.39,.52,.68,.62][i],c=i===1||i===3?0xffcf0b:palette[i]
g.scale.setScalar(rand(.065,.094))
let body=ball(g,skins[i],0,0,0,1,h,.245);targets.push(body);body.userData.id=j
let tail=group(g,-.81,0,0)
fin(tail,c,[[0,.07],[-.61,.39],[-.5,0],[-.61,-.39],[0,-.07]])
for(let k of [-1,1]){
fin(g,i===1?0x12276b:c,[[.55,k*h*.78],[.23,k*h*1.09],[-.47,k*h*1.10],[-.91,k*h*.52],[-.63,k*h*.65],[0,k*h*.93]])
ball(g,0xffefbc,.68,.11,.164*k,.089,.089,.032)
ball(g,0x061328,.7,.11,.188*k,.063,.065,.022)
ball(g,0xffffff,.72,.135,.209*k,.016,.016,.009)
ball(g,c,.02,-.105,.236*k,.23,.096,.042).rotation.z=.32}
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

