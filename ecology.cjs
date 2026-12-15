const fs=require('fs')
let s=fs.readFileSync('pre-reef.js','utf8')
function rep(a,b){if(!s.includes(a))throw Error(a);s=s.replace(a,()=>b)}
function cut(a,b,c){let i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0)throw Error(a);s=s.slice(0,i)+c+s.slice(j)}
rep('function reefMaterial(code)',`const rockMap=new T.TextureLoader().load('__STONE__')
rockMap.wrapS=rockMap.wrapT=T.RepeatWrapping;rockMap.colorSpace=T.SRGBColorSpace
function reefMaterial(code)`)
rep("s.fragmentShader='uniform float t;varying vec3 w;", "s.uniforms.rockMap={value:rockMap};s.fragmentShader='uniform sampler2D rockMap;uniform float t;varying vec3 w;")
cut('vec3 base=mix(diffuseColor','}else diffuseColor',`vec3 weights=pow(abs(normalize(cross(dFdx(w),dFdy(w)))),vec3(3.));
weights/=dot(weights,vec3(1.));
vec3 p=w*2.95;
vec3 stone=texture2D(rockMap,p.yz).rgb*weights.x+texture2D(rockMap,p.xz).rgb*weights.y+texture2D(rockMap,p.xy).rgb*weights.z;
diffuseColor.rgb=stone*(.57+.51*n)*(.48+.52*smoothstep(.04,.19,w.y));
`)
rep('1,7),p=geo','1,10),p=geo')
rep('return geo}', 'geo.computeVertexNormals();return geo}')
rep('let anems=[]','let anems=[],sites=[]')
rep('ball(S,c,...base,.077,.03,.07)',`sites.push(v(x-.02,.045+h*.72,.49))
ball(S,new T.MeshStandardMaterial({color:c,roughness:.32}),...base,.061,.039,.056)
ball(S,0x823b31,base.x,base.y+.039,base.z,.013,.005,.008)`)
rep('new T.SphereGeometry(1,9,10),tentacleMaterial(c),65','new T.SphereGeometry(1,8,16),tentacleMaterial(c),128')
rep('const dummy=new',`// Sample exposed faces so grazing targets and turf share the same surface.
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
const dummy=new`)
rep('transformed.xz*=.73+.72*smoothstep(.66,.92,tip);','transformed.xz*=(.85-.43*tip)+1.15*smoothstep(.69,.91,tip);')
rep('tip*tip*2.3','tip*tip*3.1')
cut('function sway(t)','const fishes=',`function sway(t){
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
`)
cut('for(let j=0;j<6;j++){','let dots=',`const shell=new T.MeshStandardMaterial({color:0xe83316,roughness:.22}),ivory=new T.MeshStandardMaterial({color:0xfff9d8,roughness:.27})
const glass=new T.MeshStandardMaterial({color:0xffb976,roughness:.16,transparent:true,opacity:.58,depthWrite:false})
function filament(g,pts,r,c){return obj(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts),14,r,5,false),c,0,0,0)}
for(let j=0;j<6;j++){
 let g=group(S,-1.08+j*.435,.077,.364+.024*Math.sin(j)),legs=[],feelers=[]
 ball(g,shell,.016,.004,0,.023,.011,.01)
 ball(g,glass,.017,.003,0,.024,.012,.011)
 for(let n=0;n<7;n++){
  let x=-.004-n*.006,y=.007-.0005*n*n,k=1-n*.078
  let segment=ball(g,n===5?ivory:shell,x,y,0,.0075,.011*k,.01*k)
  segment.rotation.z=n*.125
  ball(g,ivory,x,y+.009*k,0,.006,.0022,.0029)
  for(let side of [-1,1])ball(g,0xffae59,x,y-.003,.009*k*side,.002,.002,.001)
 }
 for(let k=-2;k<=2;k++){
  let fan=ball(g,k%2?ivory:shell,-.048,-.012,k*.0038,.011,.0015,.0038)
  fan.rotation.y=k*.31;fan.rotation.z=.26
 }
 filament(g,[v(-.01,.016,0),v(.021,.015,0),v(.047,.012,0)],.002,ivory)
 for(let side of [-1,1]){
  ball(g,0x160c0a,.033,.011,.008*side,.0034,.0036,.0035)
  ball(g,0xffffff,.034,.0125,.0108*side,.0009,.0009,.0009)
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
 shrimp.push({g,x:g.position.x,legs,feelers})}
`)
cut('shrimp.forEach','for(let f of food)',`shrimp.forEach(({g,x,legs,feelers},i)=>{
 let a=t*.39+i;g.position.x=x+.127*Math.sin(a);g.position.y=.077+.001*Math.sin(23*a);g.rotation.y=pi/2*(1-Math.tanh(5*Math.cos(a)))
 for(let {joint,n,side} of legs){let phase=13*t+n*1.6+side*1.57;joint.rotation.z=.36*Math.sin(phase);joint.rotation.x=.19*side*Math.cos(phase)}
 for(let {root,n,side} of feelers){root.rotation.y=side*.28*Math.sin(2*t+i+n);root.rotation.z=.21*Math.cos(t*2.8+i+side+n)}
})
`)
rep('let aim=(near',`if(f.nextBite==null)f.nextBite=1+j*.63
if(!near&&!food.length&&!f.site&&t>f.nextBite&&(j%5===1||j%5===4)){
 f.site=patches.filter(a=>!a.owner).sort((a,b)=>p.distanceTo(a.point)-p.distanceTo(b.point))[0]
 if(f.site){f.site.owner=f;f.arrived=0;f.deadline=t+14}
}
if(f.site&&(near||t>f.deadline)){
 f.site.owner=null;f.site=null;f.nextBite=t+rand(9,23);f.goal=null
 if(!near)f.goal=v(p.x*.82,.62,.32)
}
let aim=(near`)
rep('let diff=Math.atan2(-aim.z,aim.x)',`if(f.site){
 const {point,patch}=f.site
 const stage=point.clone().add(v(0,.062,.163))
 if(!f.arrived&&p.distanceTo(stage)<.076){f.arrived=t;f.deadline=t+4.3}
 if(f.arrived){
  const age=t-f.arrived,press=age<1?0:Math.pow((1-Math.cos((age-1)*2*pi/.83))*.5,2)
  const pitch=-.31-.18*press,len=g.scale.x
  const target=point.clone().add(v(0,-Math.sin(pitch)*len+.009,Math.cos(pitch)*len+.049-.041*press))
  const angle=pi/2-g.rotation.y
  g.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*ease(5)
  g.rotation.z+=(pitch-g.rotation.z)*ease(12);g.rotation.x*=Math.exp(-dt*6)
  p.lerp(target,ease(14));f.speed=.024;f.turn=0;vel.set(0,0,0)
  swim.value.set(swim.value.x+dt*5,.048,0)
  for(let {hinge,side,stroke} of fins){hinge.rotation.y=side*(.64+.29*Math.sin(t*9));hinge.rotation.z=.24*Math.cos(t*9);stroke.value=t*9}
  if(press>.7)patch.scale.y=Math.max(.43,patch.scale.y-dt*.7)
  continue
 }
 aim.copy(stage).sub(p).clampLength(0,.177)
}
let diff=Math.atan2(-aim.z,aim.x)`)
fs.writeFileSync('reef.js',s)
