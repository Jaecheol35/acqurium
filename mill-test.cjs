const {chromium}=require('playwright-core'),fs=require('fs')
;(async()=>{let b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});try{
let p=await b.newPage({viewport:{width:1000,height:650}})
p.on('pageerror',console.error);p.on('console',m=>console.log(m.text().slice(0,180)))
let src=fs.readFileSync('reef.js','utf8').replace('Math.min(timer.getDelta(),.06)','.04').replace('drawFishDepth();R.render(S,C);requestAnimationFrame(loop)','if(window.show){drawFishDepth();R.render(S,C)}').replace('loop()\n\n','loop()\n\n')+'\nwindow.sim={watermill,patches,loop,fishes,shrimp,anems,inspect(o){view(1);specimen=o;zoom=o.g?.position?.x!=null?.48:.76;pitch=.28}}'
let js=require('esbuild').buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,write:false,minify:true}).outputFiles[0].text
for(let [key,file] of [['__ATLAS__','fish.png'],['__STONE__','limestone.png']])js=js.replace(key,'data:image/png;base64,'+fs.readFileSync(file).toString('base64'))
await p.setContent(fs.readFileSync('template.html','utf8').replace('/*bundle*/',()=>js))
await p.evaluate(()=>{window.show=true;sim.loop()})
await p.mouse.click(462,395)
await p.evaluate(()=>sim.loop())
await p.screenshot({path:'mill.jpg'})
console.log(await p.locator('#hint').innerText())
console.log(await p.evaluate(()=>{
let w=sim.watermill,a=w.hub.rotation.z,min=10,max=0
for(let i=0;i<1800;i++){let prev=w.hub.rotation.z;w.update(1/60);let speed=(w.hub.rotation.z-prev)*60;min=Math.min(speed,min);max=Math.max(speed,max)}
return {turns:(w.hub.rotation.z-a)/(2*Math.PI),min,max}
}))
}finally{await b.close()}})()
