const fs=require('fs')
let s=fs.readFileSync('reef.js','utf8').replace('vec3 q=pigment*92.;','vec3 q=pigment*111.;').replace('size=.24+.126','size=.222+.134').replace('x,-.0068-.002*u**3','x,-.0084-.002*u**3').replace('-.055-.38*','-.049-.34*')
s=s.replace(' const segments=72,sides=18',` // The soft lining folds behind the teeth as the jaw closes.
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
 const segments=72,sides=18`).replace('let first=segments+1,last=-1','flexThroat()\n  let first=segments+1,last=-1')
fs.writeFileSync('reef.js',s)
