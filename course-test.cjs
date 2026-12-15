const {chromium}=require('playwright-core'),fs=require('fs')
;(async()=>{let b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});try{
let p=await b.newPage({viewport:{width:920,height:620}})
p.on('pageerror',console.error);p.on('console',m=>console.log(m.text().slice(0,180)))
let src=fs.readFileSync('reef.js','utf8').replace('get state(){return state}', 'get debug(){return {last,travel,length,speed}},get state(){return state}').replace('Math.min(timer.getDelta(),.06)','.04').replace('drawFishDepth();R.render(S,C);requestAnimationFrame(loop);updateMetrics()','if(window.show){drawFishDepth();R.render(S,C)}').replace('loop()\n\n','loop()\n\n')+'\nwindow.sim={moray,photo(){fishes.forEach(f=>f.g.visible=false);C.position.set(0,.60,2.46);C.lookAt(0,.46,0);drawFishDepth();R.render(S,C)}}'
let js=require('esbuild').buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,write:false,minify:true}).outputFiles[0].text
for(let [key,file] of [['__ATLAS__','fish.png'],['__STONE__','limestone.png']])js=js.replace(key,'data:image/png;base64,'+fs.readFileSync(file).toString('base64'))
await p.setContent(fs.readFileSync('template.html','utf8').replace('/*bundle*/',()=>js))
for(let i=0;i<8;i++){
console.log(await p.evaluate(()=>{
let m=sim.moray,min=1,max=0,full=false,snap=false,course=-1
for(let j=0;j<2800;j++){
 m.update(.05,j*.05)
 if(m.state==='swim'){
 const {last,travel,length,speed}=m.debug
 course=last;min=Math.min(speed,min);max=Math.max(speed,max)
 if(travel>1&&travel<length-.6)full=true
 if(!snap&&travel>length*.51){sim.photo();snap=true}
 for(const c of m.centers)if(!Number.isFinite(c.x)||Math.abs(c.x)>1.46||Math.abs(c.z)>.465||c.y>.94||c.y<.06)throw Error('outside tank')
 }else if(full)return [course,min,max,m.state]
}
throw Error('No complete swim')
}))
if(i<4)await p.screenshot({path:'route'+i+'.jpg'})
}
}finally{await b.close()}})()
