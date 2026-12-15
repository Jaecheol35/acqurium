const fs=require('fs')
let s=fs.readFileSync('reef.js','utf8')
s=s.replace("s.vertexShader='varying float denLight;", "s.vertexShader=(tube?'attribute vec3 restSkin;\\n':'')+'varying float denLight;")
s=s.replace('vec3(-uv.x*.60,.034*cos(uv.y*6.283185),.031*sin(uv.y*6.283185))','restSkin')
let a=s.indexOf('   vec3 q=pigment*111.'),b=s.indexOf('   diffuseColor.rgb=skin*',a)
s=s.slice(0,a)+`   // Evaluate cells in undeformed 3D skin space, without a cylindrical UV seam.
   vec3 q=pigment*vec3(68.,74.,74.);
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
   float rim=.105+.025*sin(q.x*2.+q.y)+.04*(grain-.5);
   vec3 brown=mix(vec3(.018,.007,.012),vec3(.089,.027,.021),noise3(q*1.2));
   vec3 cream=mix(vec3(.68,.42,.16),vec3(1.,.89,.62),.28+.72*noise3(q*.68));
   vec3 skin=mix(cream,brown,smoothstep(rim-aa,rim+aa,gap));
`+s.slice(b)
s=s.replace(' const trunk=obj(root,body',` // A solid, rounded dorsal fold shares the spine and rest-space markings.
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
 const trunk=obj(root,body`)
s=s.replace('   const radius=.034*(1-.23*u)',`   const ripple=Math.sin(t*4.7-u*16)+.38*Math.sin(t*7-u*25)
   for(let j=0;j<=ribs;j++){
    const k=i*(ribs+1)+j,alt=crest[3*k+1],side=crest[3*k+2]
    const tip=(.5+.5*Math.cos(2*pi*j/ribs))**2*smooth(u,.035,.20)*(1-smooth(u,.62,1))
    point.copy(c).addScaledVector(vertical,alt+.0018*tip*ripple).addScaledVector(across,side+.005*tip*ripple)
    edgePos.setXYZ(k,point.x,point.y,point.z)
   }
   const radius=.034*(1-.23*u)`)
s=s.replace('  body.setDrawRange(first',`  dorsal.visible=trunk.visible
  fold.setDrawRange(first*ribs*6,Math.max(0,last-first)*ribs*6)
  edgePos.needsUpdate=true;fold.computeVertexNormals();fold.computeBoundingSphere()
  body.setDrawRange(first`)
fs.writeFileSync('reef.js',s)
let test=fs.readFileSync('face-test.cjs','utf8').replace('drawFishDepth();R.render(S,C);return',`if(time===.94){C.position.set(.915,.62,.22);C.lookAt(.906,.245,.165)}drawFishDepth();R.render(S,C);return`).replace("path:'moray'","path:'dorsal'")
fs.writeFileSync('dorsal-test.cjs',test)
