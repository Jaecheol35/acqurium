const {chromium}=require('playwright-core'),fs=require('fs')
;(async()=>{let b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});try{
let p=await b.newPage({viewport:{width:920,height:620}})
p.on('pageerror',console.error);p.on('console',m=>console.log(m.text().slice(0,180)))
let src=fs.readFileSync('reef.js','utf8').replace('Math.min(timer.getDelta(),.06)','.04').replace('drawFishDepth();R.render(S,C);requestAnimationFrame(loop);updateMetrics()','if(window.show){drawFishDepth();R.render(S,C)}').replace('loop()\n\n','loop()\n\n')+'\nwindow.sim={render(time){clock.value=time;sway(time);fishes.forEach(f=>f.g.visible=false);for(let j=0;j<time*30;j++)moray.update(1/30,j/30);C.position.set(...(time>8?[.75,.5,1.92]:[1.064,.268,.466]));C.lookAt(...(time>8?[.79,.385,.1]:[.885,.245,.184]));if(time===.94){C.position.set(.915,.62,.22);C.lookAt(.906,.245,.165)}drawFishDepth();R.render(S,C);return [moray.state,moray.head.visible,moray.trunk.visible,moray.centers[72].z]}}'
let js=require('esbuild').buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,write:false,minify:true}).outputFiles[0].text
for(let [key,file] of [['__ATLAS__','fish.png'],['__STONE__','limestone.png']])js=js.replace(key,'data:image/png;base64,'+fs.readFileSync(file).toString('base64'))
await p.setContent(fs.readFileSync('template.html','utf8').replace('/*bundle*/',()=>js))
for(let t of [.48,.94,7,11]){console.log(await p.evaluate(t=>sim.render(t),t));await p.screenshot({path:'dorsal'+t+'.jpg'})}
}finally{await b.close()}})()
