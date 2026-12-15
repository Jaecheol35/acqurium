const {chromium}=require('playwright-core'),fs=require('fs')
;(async()=>{let b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});try{
let p=await b.newPage({viewport:{width:1000,height:650}})
p.on('pageerror',console.error);p.on('console',m=>console.log(m.text().slice(0,180)))
let src=fs.readFileSync(process.argv[2],'utf8').replace('Math.min(timer.getDelta(),.06)','.04').replace('drawFishDepth();R.render(S,C);requestAnimationFrame(loop)','if(window.show){drawFishDepth();R.render(S,C)}').replace('loop()\n\n','loop()\n\n')+'\nwindow.sim={capture(i){clock.value=1;sway(1);C.position.set(...[[0,.8,3.5],[2.8,1.4,2.8],[-2.6,1.6,2.8],[0,3,.6],[-.82,.39,.52]][i]);C.lookAt(...(i===4?[-.83,.29,.06]:[0,.47,0]));drawFishDepth();R.render(S,C);return R.info.render.triangles},counts(){const count=g=>{let n=0;g.traverse(o=>{if(o.isMesh)n+=(o.geometry.index||o.geometry.attributes.position).count/3*(o.count??1)});return n};return [count(S),count(reef),count(anems[0].tent)*9,fishes.reduce((n,f)=>n+count(f.g),0),shrimp.reduce((n,a)=>n+count(a.g),0),count(watermill.mill)]}}'
let js=require('esbuild').buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,write:false,minify:true}).outputFiles[0].text
for(let [key,file] of [['__ATLAS__','fish.png'],['__STONE__','limestone.png']])js=js.replace(key,'data:image/png;base64,'+fs.readFileSync(file).toString('base64'))
await p.evaluate(()=>{let x=482;Math.random=()=>((x=Math.imul(1664525,x)+1013904223>>>0)/4294967296)});await p.setContent(fs.readFileSync('template.html','utf8').replace('/*bundle*/',()=>js))
console.log(await p.evaluate(()=>sim.counts()))
let counts=[]
for(let i=0;i<5;i++){counts.push(await p.evaluate(i=>sim.capture(i),i));if(i===0||i===4)await p.screenshot({path:process.argv[2]+i+'.jpg'})}
console.log(counts,counts.reduce((a,b)=>a+b)/5)
}finally{await b.close()}})()
