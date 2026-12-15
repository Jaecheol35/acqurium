const {chromium}=require('playwright-core'),fs=require('fs')
;(async()=>{let b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});try{
let p=await b.newPage({viewport:{width:640,height:520}})
p.on('pageerror',console.error);p.on('console',m=>console.log(m.text().slice(0,180)))
let src=fs.readFileSync('reef.js','utf8').replace('Math.min(timer.getDelta(),.06)','.04').replace('drawFishDepth();R.render(S,C);requestAnimationFrame(loop);updateMetrics()','if(window.show){drawFishDepth();R.render(S,C)}').replace('loop()\n\n','loop()\n\n')+'\nwindow.sim={render(time){clock.value=1;fishes.forEach((f,j)=>{f.g.visible=j===0});let f=fishes[0];f.g.position.set(0,.65,0);f.g.rotation.set(0,0,0);f.swim.value.set(time*.8,.135,.06);C.position.set(.215*Math.cos(time),.65,.215*Math.sin(time));C.lookAt(f.g.position);drawFishDepth();R.render(S,C)},patches,loop,fishes,shrimp,anems,inspect(o){view(1);specimen=o;zoom=o.g?.position?.x!=null?.48:.76;pitch=.28}}'
let js=require('esbuild').buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,write:false,minify:true}).outputFiles[0].text
for(let [key,file] of [['__ATLAS__','fish.png'],['__STONE__','limestone.png']])js=js.replace(key,'data:image/png;base64,'+fs.readFileSync(file).toString('base64'))
await p.setContent(fs.readFileSync('template.html','utf8').replace('/*bundle*/',()=>js))
console.log(await p.evaluate(()=>sim.fishes.filter((_,i)=>i%5===0).map(f=>{
const geo=f.g.children.find(o=>o.isMesh).geometry,indices=geo.index.array,edges=new Map()
for(let j=0;j<indices.length;j+=3)for(let k=0;k<3;k++){
const a=indices[j+k],b=indices[j+(k+1)%3],key=Math.min(a,b)*10000+Math.max(a,b)
edges.set(key,(edges.get(key)||0)+1)
}
const open=[...edges.values()].filter(n=>n!==2).length
if(open||geo.attributes.position.array.some(n=>!Number.isFinite(n)||Math.abs(n)>1.7))throw Error('invalid hull')
return open
})))
for(let t of [0,3.14159,2.65,.48]){await p.evaluate(t=>sim.render(t),t);await p.screenshot({path:'clown'+t+'.png'})}
}finally{await b.close()}})()
