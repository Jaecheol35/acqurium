const fs=require('fs')
let s=fs.readFileSync('reef.js','utf8')
s=s.replace('let reef=obj(S,mergeGeometries(pieces)',fs.readFileSync('den.txt','utf8')+'\nlet reef=obj(S,carveDen(mergeGeometries(pieces))')
s=s.replace('if(Math.abs(x)>.3)sites.push','if(Math.abs(x)>.3&&x!==.96)sites.push')
s=s.replace('const watermill=makeMill()', 'const watermill=makeMill()\n'+fs.readFileSync('moray.txt','utf8').replace('pinBack: {','{'))
s=s.replace('watermill.update(dt)','watermill.update(dt);moray.update(dt,t)')
s=s.replace('watermill.mill],true)[0]','watermill.mill,moray.den,moray.root],true).find(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return true})')
s=s.replace('||watermill;pitch=.28;zoom=specimen===watermill','||((hit.object.parent===moray.den||moray.root.getObjectById(hit.object.id))?moray:watermill);pitch=specimen===moray?.09:.28;zoom=specimen===moray?1.16:specimen===watermill')
s=s.replace('focus=specimen?', 'focus=specimen===moray?moray.focus:specimen?')
s=s.replace('let msg=specimen===watermill?', "let msg=specimen===moray?'곰치 관찰 · 드래그로 회전 · Esc 전체 보기':specimen===watermill?")
s=s.replace('aim.add(f.avoid)',`if(moray.trunk.visible){
 let closest=.22,away=null
 for(let k=0;k<moray.centers.length;k+=4){
  const c=moray.centers[k],d=p.distanceTo(c)
  if(c.z>.045&&d<closest){closest=d;away=c}
 }
 if(away)aim.addScaledVector(p.clone().sub(away).normalize(),(.22-closest)*2.6)
}
aim.add(f.avoid)`)
fs.writeFileSync('reef.js',s)
let test=fs.readFileSync('clown-test.cjs','utf8')
test=test.slice(0,test.indexOf('window.sim='))+`window.sim={render(time){clock.value=time;sway(time);fishes.forEach(f=>f.g.visible=false);for(let j=0;j<time*30;j++)moray.update(1/30,j/30);C.position.set(...(time>15?[.75,.5,1.92]:[.75,.307,.68]));C.lookAt(...(time>15?[.79,.385,.1]:[.96,.245,.087]));drawFishDepth();R.render(S,C);return moray.state}}'\n`+test.slice(test.indexOf("let js=require"))
test=test.slice(0,test.indexOf('console.log(await p.evaluate'))+`for(let t of [1,7,18]){console.log(await p.evaluate(t=>sim.render(t),t));await p.screenshot({path:'moray'+t+'.jpg'})}
`+test.slice(test.indexOf('}finally'))
fs.writeFileSync('moray-test.cjs',test.replace('640,height:520','920,height:620'))
