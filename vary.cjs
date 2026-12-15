const fs=require('fs')
let s=fs.readFileSync('reef.js','utf8')
s=s.slice(0,s.indexOf(' const path=new T.CatmullRomCurve3([[.96'))+fs.readFileSync('courses.txt','utf8')+'\n'+s.slice(s.indexOf(' // The two copies'))
s=s.replace('const length=path.getLength(),span=.60','const span=.60')
s=s.replace("if(age>wait){state=++visits%3===1?'swim':'emerge';age=0}",`if(age>wait){
    if(++visits>=nextTrip){
     launch();state='swim';nextTrip=visits+2+Math.floor(rand(0,3))
    }else{path=resting;length=path.getLength();state='emerge'}
    age=0
   }`)
s=s.replace('travel=.06+age*.185',`const progress=travel/length
   const coast=Math.exp(-(((progress-glide)*length/.205)**2))
   const burst=Math.exp(-(((progress-glide)*length-.53)**2)/.085)
   const pace=cruise*(1+.13*Math.sin(phase+age*1.45)+.22*burst)*(1-slowdown*coast)
   const approach=smooth(travel,length-.56,length-.18)
   speed+=(pace*(1-.26*approach)-speed)*(1-Math.exp(-dt*3.3))
   travel+=dt*speed`)
s=s.replace('  jaw.rotation.z=-.049',`  const swimming=state==='swim'
  const effort=swimming?clamp(speed/cruise,.26,1.36):.8
  stroke+=dt*(swimming?tempo*(.42+.58*effort):4.1)
  jaw.rotation.z=-.049`)
s=s.replace('   c.z+=outside*(.011+.038*u)*Math.sin(5.8*t-10*u)\n   c.y+=outside*.012*Math.sin(3*t-8*u)\n   c.x+=outside*.013*Math.sin(t*2.1-u*7)',`   const beat=stroke-(swimming?waves:9)*u
   const flex=outside*(swimming?amplitude:1)*(.6+.4*effort)
   c.z+=flex*(.008+.035*u)*Math.sin(beat)
   c.y+=flex*(.008+.008*u)*Math.sin(beat*.62+phase)
   c.x+=flex*.012*Math.sin(beat*.49+phase)+outside*.009*Math.sin(t*1.37+phase-u*4)`)
s=s.replace('across.crossVectors(along,up).normalize();vertical.crossVectors(across,along)',`across.crossVectors(along,up).normalize()
   if(swimming)across.applyAxisAngle(along,.17*Math.sin(stroke*.41-u*3+phase)*smooth(c.z,.035,.18))
   vertical.crossVectors(across,along)`)
s=s.replace('Math.sin(t*4.7-u*16)+.38*Math.sin(t*7-u*25)','Math.sin(stroke*.86-u*16)+.38*Math.sin(stroke*1.24-u*25)')
fs.writeFileSync('reef.js',s)
