const {chromium}=require('playwright-core'),fs=require('fs')
;(async()=>{let b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});try{
let p=await b.newPage({viewport:{width:1000,height:650}})
p.on('pageerror',console.error);p.on('console',m=>console.log(m.text().slice(0,180)))
let src=fs.readFileSync('reef.js','utf8').replace('Math.min(timer.getDelta(),.06)','.04').replace('drawFishDepth();R.render(S,C);requestAnimationFrame(loop)','if(window.show){drawFishDepth();R.render(S,C)}').replace('loop()\n\n','loop()\n\n')+'\nwindow.sim={patches,loop,fishes,shrimp,anems,inspect(o){view(1);specimen=o;zoom=o.g?.position?.x!=null?.48:.76;pitch=.28}}'
let js=require('esbuild').buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,write:false,minify:true}).outputFiles[0].text
for(let [key,file] of [['__ATLAS__','fish.png'],['__STONE__','limestone.png']])js=js.replace(key,'data:image/png;base64,'+fs.readFileSync(file).toString('base64'))
await p.setContent(fs.readFileSync('template.html','utf8').replace('/*bundle*/',()=>js))
console.log(await p.evaluate(()=>{let grazers=new Set();for(let i=0;i<800;i++){sim.loop();sim.fishes.forEach((f,j)=>{if(f.site&&f.arrived)grazers.add(j)})}return [sim.patches.length,[...grazers],sim.patches.map(o=>o.patch.scale.y)]}))
for(let name of ['shrimp','anems']){await p.evaluate(n=>{window.show=true;sim.inspect(sim[n][2]);sim.loop()},name);await p.screenshot({path:name+'.jpg'})}
}finally{await b.close()}})()
