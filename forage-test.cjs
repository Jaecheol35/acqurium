const {chromium}=require('playwright-core'),fs=require('fs')
;(async()=>{let b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});try{
let p=await b.newPage({viewport:{width:1000,height:650}})
p.on('pageerror',console.error);p.on('console',m=>console.log(m.text().slice(0,180)))
let src=fs.readFileSync('reef.js','utf8').replace('Math.min(timer.getDelta(),.06)','.04').replace('drawFishDepth();R.render(S,C);requestAnimationFrame(loop)','if(window.show){drawFishDepth();R.render(S,C)}').replace('loop()\n\n','loop()\n\n')+'\nwindow.sim={food,sandNodes,overlap,patches,loop,fishes,shrimp,anems,inspect(o){view(1);specimen=o;zoom=o.g?.position?.x!=null?.48:.76;pitch=.28}}'
let js=require('esbuild').buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,write:false,minify:true}).outputFiles[0].text
for(let [key,file] of [['__ATLAS__','fish.png'],['__STONE__','limestone.png']])js=js.replace(key,'data:image/png;base64,'+fs.readFileSync(file).toString('base64'))
await p.setContent(fs.readFileSync('template.html','utf8').replace('/*bundle*/',()=>js))
console.log(await p.evaluate(()=>{


let {food,loop,shrimp,sandNodes}=sim,stats=[],lo=shrimp.map(()=>2),hi=shrimp.map(()=>-2)
for(let n=0;n<8;n++){
 document.querySelector('#feed').click()
 let batch=food.slice(-24)
 for(let frame=0;frame<850;frame++){
  loop()
  shrimp.forEach(({g},i)=>{lo[i]=Math.min(lo[i],g.position.x);hi[i]=Math.max(hi[i],g.position.x)})
 }
 stats.push([batch.filter(o=>o.missed).length,batch.filter(o=>o.landed).length,batch.filter(o=>o.owner&&!o.parent).length,food.length])
}
return {stats,lo,hi,nodes:sandNodes.length}
}))
}finally{await b.close()}})()
