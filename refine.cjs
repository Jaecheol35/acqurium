const fs=require('fs')
let s=fs.readFileSync('reef.original.js','utf8')
function sub(a,b){if(!s.includes(a))throw Error(a);s=s.replace(a,()=>b)}
sub('S.fog=new T.FogExp2(0x006785,.16)','S.fog=new T.FogExp2(0x007291,.098)')
sub('0xcdfaff,0x8296bf,1.65','0xaffaff,0x83a3bd,1.32')
sub('sun.position.set(-2,5,2);S.add(sun)',`sun.position.set(-1.5,5,1.2);S.add(sun)
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap
sun.castShadow=true;sun.shadow.mapSize.set(2048,1024)
Object.assign(sun.shadow.camera,{left:-1.7,right:1.7,top:1.15,bottom:-1.15,near:3,far:8})
sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.002;sun.shadow.bias=-.00015
let rim=new T.DirectionalLight(0x80edff,1.25);rim.position.set(1,2,-4);S.add(rim)
const noiseGL=\`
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
\`
function reefMaterial(code){
const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.83})
m.customProgramCacheKey=()=>code
m.onBeforeCompile=s=>{
s.uniforms.t=clock
s.vertexShader='varying vec3 w;\\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\\nw=position;')
s.fragmentShader='uniform float t;varying vec3 w;\\n'+noiseGL+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\\n'+code+'\\ndiffuseColor.rgb*=1.+vec3(.65,1.05,1.12)*lightNet(w,t);')
};return m}
`)
sub('float a=.5+.22*sin(x*17.+t*.4)+.16*sin(x*39.-t*.21)+.12*sin(x*67.+t*.51);',`float a=.46+.16*sin(x*13.+t*.23)+.11*sin(x*28.-t*.21)+.08*sin(x*58.+t*.31)+.045*sin(x*111.+t*.5);
a*=.74+.26*sin(x*4.+t*.18);`)
sub('vec3(.18,.32,.32)*h*a*a','vec3(.29,.46,.41)*h*a*a')
sub('if(w.y>.4999)col+=.085*sin(w.z*95.+3.*sin(w.x*18.+t)+t);',`if(w.y>.4999){float f=sin(w.z*75.+sin(w.x*15.+t)*3.+t)+sin(w.x*54.+w.z*33.-t)+sin(w.z*143.+w.x*32.+sin(w.x*38.+t)*3.);col+=.065*f+.24*pow(abs(f)/3.,4.);}`)
s=s.slice(0,s.indexOf('let floor='))+`let floor=reefMaterial(\`
float grain=hash(floor(w*1150.));
float ripple=sin(w.z*133.+sin(w.x*21.)+noise3(w*24.)*3.);
diffuseColor.rgb*=(.49+.28*grain+.07*ripple)*vec3(.86,1.,1.18);
\`)
obj(S,sand,floor).receiveShadow=true
`+s.slice(s.indexOf('obj(S,new T.BoxGeometry'))
sub('let anems=[]',`let anems=[]
function stone(){
let geo=new T.IcosahedronGeometry(1,5),p=geo.attributes.position,seed=rand(0,200)
for(let i=0;i<p.count;i++){
let a=v().fromBufferAttribute(p,i),{x,y,z}=a
a.multiplyScalar(1+.13*Math.sin(x*6+seed)*Math.cos(7*y+z*4)+.078*Math.cos(11*z+seed+3*x)*Math.sin(y*12)+.05*Math.cos(24*x+y*18+seed)*Math.sin(z*21))
p.setXYZ(i,...a)}
geo.computeVertexNormals();return geo}
const shadeCanvas=document.createElement('canvas');shadeCanvas.width=shadeCanvas.height=128
let ctx=shadeCanvas.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
grad.addColorStop(0,'rgba(0,12,24,.94)');grad.addColorStop(.56,'rgba(0,18,24,.58)');grad.addColorStop(1,'rgba(0,25,35,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
let shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadeCanvas),transparent:true,depthWrite:false})
`)
sub('for(let i=0;i<19;i++)','obj(S,new T.PlaneGeometry(r*3.65,r*3.1),shade,x,.059,z).rotation.x=-pi/2;for(let i=0;i<19;i++)')
sub('new T.DodecahedronGeometry(1,1)','stone()')
sub('obj(S,mergeGeometries(pieces),new T.MeshStandardMaterial({vertexColors:true,flatShading:true}));',`let reef=obj(S,mergeGeometries(pieces),reefMaterial(\`
float n=noise3(w*25.)*.48+noise3(w*69.)*.3+noise3(w*181.)*.22;
float pores=noise3(w*330.);
if(max(max(vColor.r,vColor.g),vColor.b)<.32){
vec3 base=mix(diffuseColor.rgb,vec3(.23,.065,.115),smoothstep(.51,.69,n));
base=mix(base,vec3(.065,.17,.083),smoothstep(.58,.75,noise3(w*36.)));
diffuseColor.rgb=base*(.45+1.28*n)*(.46+pores)*(.48+.52*smoothstep(.04,.19,w.y));
}else diffuseColor.rgb*=.69+.6*pores;
\`));reef.castShadow=reef.receiveShadow=true;`)
sub('new T.SphereGeometry(1,7,6),mat(c),65','new T.SphereGeometry(1,9,10),tentacleMaterial(c),65')
sub('function sway(t)',`function tentacleMaterial(c){
let m=new T.MeshStandardMaterial({color:c,roughness:.33})
m.onBeforeCompile=s=>{s.uniforms.t=clock;s.vertexShader='uniform float t; varying float tip;\\n'+s.vertexShader.replace('#include <begin_vertex>',\`#include <begin_vertex>
tip=position.y*.5+.5;
transformed.xz*=.73+.72*smoothstep(.66,.92,tip);
transformed.x+=tip*tip*2.3*sin(t*1.75+instanceMatrix[3].x*41.+tip*3.);
transformed.z+=tip*1.5*cos(t+instanceMatrix[3].z*45.+tip*4.);\`);s.fragmentShader='varying float tip;\\n'+s.fragmentShader.replace('#include <color_fragment>',\`#include <color_fragment>
diffuseColor.rgb=mix(diffuseColor.rgb*(.25+.85*tip),vec3(.96,1.,.67),smoothstep(.79,.99,tip)*.68);\`)}
return m}
function sway(t)`)
sub('let body=ball(g,skins[i],0,0,0,1,h,.245);',`let body=obj(g,fishBody,skins[i],0,0,0,1,h,.245);body.castShadow=true;`)
sub('function skin(i)',`const fishBody=new T.SphereGeometry(1,64,40)
let bp=fishBody.attributes.position
for(let j=0;j<bp.count;j++){
let x=bp.getX(j),y=bp.getY(j),z=bp.getZ(j),taper=1-.44*Math.exp(-((x+.87)**2)/.06)
bp.setXYZ(j,x,y*taper*(1-.12*x)+.045*(1-x*x),z*taper*(1+.14*x))}
fishBody.computeVertexNormals()
function skin(i)`)
sub('][i])};return m}',`][i]+\`
vec2 cells=vec2(p.x*23.,p.y*13.);
cells.x+=mod(floor(cells.y),2.)*.5;
float scale=length(fract(cells)-.5);
float glint=smoothstep(.32,.48,scale)*(1.-smoothstep(.48,.55,scale));
diffuseColor.rgb*=.95+.13*glint-.22*smoothstep(.33,.96,p.y);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.96,.96,.84),.43*smoothstep(.24,.95,-p.y));
float gill=abs(p.x-.39+.18*(p.y-.08)*(p.y-.08));
diffuseColor.rgb*=1.-.34*(1.-smoothstep(.004,.026,gill))*(1.-smoothstep(.25,.6,abs(p.y)));
\`)};return m}`)
sub('let shape=new T.Shape(pts.map(a=>new T.Vector2(...a)));return obj(g,new T.ShapeGeometry(shape),new T.MeshStandardMaterial({color:c,side:T.DoubleSide}),0,0,0)',`let shape=new T.Shape(new T.CatmullRomCurve3(pts.map(([x,y])=>v(x,y,0)),true).getPoints(48).map(p=>new T.Vector2(p.x,p.y)))
let m=new T.MeshStandardMaterial({color:c,transparent:true,opacity:.86,side:T.DoubleSide,roughness:.38})
m.onBeforeCompile=s=>{s.vertexShader='varying vec2 fin;\\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\\nfin=position.xy;');s.fragmentShader='varying vec2 fin;\\n'+s.fragmentShader.replace('#include <color_fragment>',\`#include <color_fragment>
float ray=pow(.5+.5*cos(atan(fin.y,-fin.x)*88.),4.);
diffuseColor.rgb*=.74+.41*ray;diffuseColor.a*=.78+.22*ray;\`)}
return obj(g,new T.ShapeGeometry(shape),m,0,0,0)`)
sub('[-.61,.39],[-.5,0],[-.61,-.39]','[-.55,.36],[-.53,.21],[-.49,0],[-.53,-.21],[-.55,-.36]')
fs.writeFileSync('reef.js',s)
