const {chromium}=require('playwright-core'),fs=require('fs')
;(async()=>{let b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});try{
let p=await b.newPage({viewport:{width:1000,height:650}})
p.on('pageerror',console.error);p.on('console',m=>console.log(m.text().slice(0,180)))
let src=fs.readFileSync('reef.js','utf8').replace('Math.min(timer.getDelta(),.06)','.04').replace('drawFishDepth();R.render(S,C);requestAnimationFrame(loop)','if(window.show){drawFishDepth();R.render(S,C)}').replace('loop()\n\n','loop()\n\n')+'\nwindow.sim={overlap,patches,loop,fishes,shrimp,anems,inspect(o){view(1);specimen=o;zoom=o.g?.position?.x!=null?.48:.76;pitch=.28}}'
let js=require('esbuild').buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,write:false,minify:true}).outputFiles[0].text
for(let [key,file] of [['__ATLAS__','fish.png'],['__STONE__','limestone.png']])js=js.replace(key,'data:image/png;base64,'+fs.readFileSync(file).toString('base64'))
await p.setContent(fs.readFileSync('template.html','utf8').replace('/*bundle*/',()=>js))
console.log(await p.evaluate(()=>{

const {fishes,loop,overlap}=sim
const sizes=Array.from({length:5},(_,i)=>fishes.filter((_,j)=>j%5===i).map(f=>Math.round(f.g.scale.x*1000)))
let max=0,checks=0,fast=0,min=Infinity
for(let frame=0;frame<2400;frame++){
 if([100,160,300,600,950,1650,1670,1700].includes(frame))document.querySelector('#feed').click()
 loop()
 for(let i=0;i<20;i++){
  const a=fishes[i]
  fast=Math.max(fast,a.g.position.distanceTo(a.previous))
  for(let j=i+1;j<20;j++){
   const b=fishes[j]
   const d=overlap(a.box,b.box)
   max=Math.max(d,max);checks++
   min=Math.min(min,a.g.position.distanceTo(b.g.position))
  }
 }
}
if(!Number.isFinite(max)||max>.00001)throw Error('Overlap '+max)
return {checks,max,fast,min,sizes}
}))
}finally{await b.close()}})()
