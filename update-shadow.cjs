const fs=require('fs')
let s=fs.readFileSync('reef.js','utf8')
s=s.replace('function reefMaterial(code){',`// Render just the fish along the light direction, independently of solid scenery.
const fishDepth=new T.WebGLRenderTarget(1024,512,{depthTexture:new T.DepthTexture(1024,512)})
const lightView=new T.OrthographicCamera(-1.78,1.78,1.15,-1.15,3,8)
lightView.position.copy(sun.position);lightView.lookAt(0,0,0);lightView.updateMatrixWorld()
lightView.layers.set(1)
const lightMatrix=new T.Matrix4().multiplyMatrices(lightView.projectionMatrix,lightView.matrixWorldInverse)
const depthOnly=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
function drawFishDepth(){
 const previous=S.overrideMaterial
 S.overrideMaterial=depthOnly
 R.setRenderTarget(fishDepth);R.render(S,lightView);R.setRenderTarget(null)
 S.overrideMaterial=previous
}
const waterShade=\`
uniform sampler2D fishDepth;
uniform mat4 lightMatrix;
float fishShade(vec3 world,float time){
 vec3 uvz=(lightMatrix*vec4(world,1.)).xyz*.5+.5;
 vec2 p=(world.xz+world.y*vec2(.31,-.24))*13.;
 vec2 wave=.64*sin(p.yx*1.43+time*.62)+.35*sin(p.xy*2.12-time*.53);
 wave+=.25*sin(p.xy*3.7+p.yx+time*1.27);
 vec2 texel=vec2(1./3.56,1./2.30);
 vec2 center=uvz.xy+wave*texel*.009;
 float radius=.016+.014*clamp(.85-world.y,0.,1.);
 vec2 dir=vec2(.707,.707);
 float coverage=0.;
 for(int i=0;i<16;i++){
  vec2 tap=center+dir*sqrt((float(i)+.5)/16.)*radius*texel;
  float height=(uvz.z-texture2D(fishDepth,tap).r)*5.;
  coverage+=smoothstep(.002,.018,height)*(1.-.37*smoothstep(.12,.86,height));
  dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
 }
 return 1.-coverage*(.295+.026*wave.x)/16.;
}
\`
function reefMaterial(code){`)
s=s.replace('s.uniforms.rockMap={value:rockMap};',`s.uniforms.fishDepth={value:fishDepth.depthTexture}
s.uniforms.lightMatrix={value:lightMatrix}
s.uniforms.rockMap={value:rockMap};`).replace('+noiseGL+s.fragmentShader.replace', '+noiseGL+waterShade+s.fragmentShader.replace').replace('1.12)*lightNet(w,t);','1.12)*lightNet(w,t);diffuseColor.rgb*=fishShade(w,t);')
s=s.replace('mesh.castShadow=!kind;', 'mesh.layers.enable(1);').replace('R.render(S,C);requestAnimationFrame(loop)','drawFishDepth();R.render(S,C);requestAnimationFrame(loop)')
fs.writeFileSync('reef.js',s)
