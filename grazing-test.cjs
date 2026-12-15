const {chromium}=require('playwright-core'),fs=require('fs')
;(async()=>{let b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});try{
let p=await b.newPage({viewport:{width:1000,height:650}})
p.on('pageerror',console.error);p.on('console',m=>console.log(m.text().slice(0,180)))
let src=fs.readFileSync('reef.js','utf8').replace('Math.min(timer.getDelta(),.06)','.04').replace('drawFishDepth();R.render(S,C);requestAnimationFrame(loop)','if(window.show){drawFishDepth();R.render(S,C)}').replace('loop()\n\n','loop()\n\n')+'\nwindow.sim={patches,loop,fishes,shrimp,anems,inspect(o){view(1);specimen=o;zoom=o.g?.position?.x!=null?.48:.76;pitch=.28}}'
let js=require('esbuild').buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,write:false,minify:true}).outputFiles[0].text
for(let [key,file] of [['__ATLAS__','fish.png'],['__STONE__','limestone.png']])js=js.replace(key,'data:image/png;base64,'+fs.readFileSync(file).toString('base64'))
await p.setContent(fs.readFileSync('template.html','utf8').replace('/*bundle*/',()=>js))
console.log(await p.evaluate(()=>{
let counts=[0,0,0,0],moves=0,fail=0,contacts=0,retreats=0
for(let i=0;i<1500;i++){
 sim.loop()
 for(let f of sim.fishes){
 if(f.site&&f.arrived){
 if(!f.active){if(f.tracked){if(f.tracked===f.site)fail++;else moves++}f.tracked=f.site}
 if(f.touched&&!f.was){contacts++;f.lastPos=f.g.position.clone()}
 f.was=f.touched;f.active=true
 }else if(f.active){counts[f.taps]++;f.active=false;f.was=false;if(f.lastPos.distanceTo(f.g.position)>.045)retreats++}
 }}
 for(let i=0;i<400&&!sim.fishes.some(f=>f.site&&f.arrived);i++)sim.loop()
const before=sim.fishes.filter(f=>f.site&&f.arrived).length
document.querySelector('#feed').click();sim.loop()
const after=sim.fishes.filter(f=>f.site).length
if(!before||after||fail||!moves||counts[0]||counts[1]||retreats!==counts[2]+counts[3])throw Error('Grazing regression')
return {counts,moves,fail,contacts,retreats,before,after}
}))
}finally{await b.close()}})()
