const fs=require('fs')
const js=require('esbuild').buildSync({entryPoints:['reef.js'],bundle:true,minify:true,write:false}).outputFiles[0].text
fs.writeFileSync('Reef.html',fs.readFileSync('template.html','utf8').replace('/*bundle*/',()=>js.replace('__ATLAS__','data:image/png;base64,'+fs.readFileSync('fish.png').toString('base64'))))

