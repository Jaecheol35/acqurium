const fs=require('fs')
let s=fs.readFileSync('reef.js','utf8').replace('let dots=',fs.readFileSync('mill.txt','utf8')+'\nlet dots=')
s=s.replace('clock.value=t;sway(t)','clock.value=t;sway(t);watermill.update(dt)').replace('...anems.map(o=>o.tent)]','...anems.map(o=>o.tent),watermill.mill]').replace('o.tent===hit.object);pitch=.28','o.tent===hit.object)||watermill;pitch=.28').replace('zoom=specimen?.g?.position?.x!=null?.48:.76','zoom=specimen===watermill?1.43:specimen.g?.position?.x!=null?.48:.76').replace("let msg=specimen?", "let msg=specimen===watermill?'물레방앗간 · 드래그로 회전 · Esc 전체 보기':specimen?")
s=s.replace('sites.push(v(x-.02','if(Math.abs(x)>.3)sites.push(v(x-.02')
s=s.replace('let diff=Math.atan2(-aim.z',`if(Math.abs(p.x)<.35&&p.y<.46&&p.z>-.18&&p.z<.29){
 const strength=(1-T.MathUtils.smoothstep(Math.abs(p.x),.22,.35))*(1-T.MathUtils.smoothstep(p.y,.35,.46))
 aim.y+=.32*strength;aim.z+=(p.z>.045?.27:-.27)*strength
}
let diff=Math.atan2(-aim.z`)
fs.writeFileSync('reef.js',s)
