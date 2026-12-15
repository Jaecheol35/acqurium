const fs=require('fs')
let s=fs.readFileSync('reef.js','utf8').replace(/textContent=Math.round\(frames.*?\.toLocaleString/,"textContent=(fps||'–')+' FPS · '+($('#wire').checked?info.lines:info.triangles).toLocaleString")
fs.writeFileSync('reef.js',s)
