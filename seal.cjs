const fs=require('fs')
let s=fs.readFileSync('reef.js','utf8')
const a=s.indexOf('for(let a=0;a<grid.length;a++)'),b=s.indexOf('let geo=new T.BufferGeometry()',a)
s=s.slice(0,a)+`// Weld the dorsal seam and terminate the two ends with shared pole vertices.
const closed=index===0&&kind===0
const stride=closed?n:n+1
for(let a=0;a<grid.length;a++)for(let b=0;b<stride;b++){
 const [x,y,z,alpha]=grid[a](b/n)
 coords.push((x-(parent===tail?start:mid))*unit,(cy-y)*unit,z*unit)
 let tx=x,ty=y
 if(closed){
  const nose=T.MathUtils.smoothstep(x,574,615)
  tx-=nose*13
  ty=T.MathUtils.lerp(y,318,nose*.35)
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
`+s.slice(b)
s=s.replace('alphaTest:kind?.09:.44','alphaTest:closed?0:kind?.09:.44')
s=s.replace('if(closed){\n for(const front','if(closed){\n for(const front')
s=s.replace('diffuseColor.rgb*=1.21;',`\${closed?'diffuseColor.rgb=mix(vec3(.95,.188,.008),diffuseColor.rgb,smoothstep(.69,.98,diffuseColor.a));diffuseColor.a=1.;':''}
  diffuseColor.rgb*=1.21;`)
s=s.replace('surface(g,rings,40,0)',`if(i===0){
 // Taper the caudal peduncle into the fin instead of leaving a flat cut.
 for(let j=1;j<=5;j++){
  const t=j*pi/12
  rings.unshift(u=>[144-8*Math.sin(t),326-48*Math.cos(t)*Math.cos(u*2*pi),12*Math.cos(t)*Math.sin(u*2*pi),1])
 }
}
surface(g,rings,40,0)`)
s=s.replace('let strip=rows.map(r=>u=>','let strip=(i===0?rows.slice(0,10):rows).map(r=>u=>')
s=s.replace('[[449,340,60,357','[[449,340,53,357')
s=s.replace('surface(tail,tails[i].map','surface(tail,(i===0?[...tails[i],[151,282,370]]:tails[i]).map')
fs.writeFileSync('reef.js',s)

