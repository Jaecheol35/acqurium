const {chromium}=require('playwright-core'),fs=require('fs')
;(async()=>{let b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});try{
let p=await b.newPage({viewport:{width:750,height:480}})
p.on('pageerror',console.error);p.on('console',m=>console.log(m.text().slice(0,180)))
let js=require('esbuild').buildSync({stdin:{contents:fs.readFileSync('reef.js','utf8')+'\nwindow.school=fishes;window.pellets=food',resolveDir:process.cwd()},bundle:true,write:false,minify:true}).outputFiles[0].text
await p.setContent(fs.readFileSync('template.html','utf8').replace('/*bundle*/',()=>js.replace('__ATLAS__','data:image/png;base64,'+fs.readFileSync('fish.png').toString('base64'))))
await p.click('#feed')
console.log(await p.evaluate(async()=>{let min=1,max=-1,turn=0,range=[],start=school[0].swim.value.x;for(let i=0;i<24;i++){await new Promise(requestAnimationFrame);for(let f of school){min=Math.min(min,f.vel.y);max=Math.max(max,f.vel.y);turn=Math.max(turn,Math.abs(f.fins[0].hinge.rotation.y+f.fins[1].hinge.rotation.y));range.push(f.fins[0].hinge.rotation.z)}}return [min,max,turn,Math.min(...range),Math.max(...range),school[0].swim.value.x-start,pellets.length]}))
}finally{await b.close()}})()
