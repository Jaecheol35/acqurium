const fs=require('fs')
let s=fs.readFileSync('reef.js','utf8')
s=s.replace('?? ?? ? Esc ?? ??','새우 관찰 · Esc 전체 보기').replace('??? ?? ? Esc ?? ??','말미잘 관찰 · Esc 전체 보기').replace('물고기를 눌러 추적','생물을 눌러 관찰').replace('opacity:.58','opacity:.27')
s=s.replace('for(let j=0;j<6;j++){',`shell.onBeforeCompile=s=>{
s.vertexShader='varying vec3 skin;\\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\\nskin=position;')
s.fragmentShader=noiseGL+'varying vec3 skin;\\n'+s.fragmentShader.replace('#include <color_fragment>',\`#include <color_fragment>
float spot=noise3(skin*37.);
float edge=smoothstep(.56,.76,abs(skin.x));
diffuseColor.rgb*=.51+.51*noise3(skin*17.)+.37*spot;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.72,.39),.38*edge+.64*smoothstep(.72,.91,spot));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.96,.79,.56),smoothstep(.8,.92,skin.y+.06*sin(skin.x*17.)));\`)}
for(let j=0;j<6;j++){`)
s=s.replace('ball(g,shell,.016',`obj(g,new T.PlaneGeometry(.124,.056),shade,0,-.019,0).rotation.x=-pi/2
 ball(g,shell,.016`).replace('for(let n=0;n<5;n++){',`filament(g,[v(.027,-.003,.005*side),v(.036,-.01,.014*side),v(.05,-.014,.012*side)],.00125,ivory)
 for(let sign of [-1,1])filament(g,[v(.049,-.014,.012*side),v(.054,-.014+sign*.002,.012*side),v(.059,-.015,.012*side)],.00087,shell)
 for(let n=0;n<5;n++){`)
s=s.replace('transformed.xz*=(.85','transformed.xz*=(.75').replace('tip*tip*3.1','tip*tip*4.3').replace('vec3(.96,1.,.67),smoothstep(.79,.99,tip)*.68','vec3(.96,1.,.67),smoothstep(.72,.97,tip)*.61+.08*sin(tip*35.)')
s=s.replace('geo.computeVertexNormals();return geo}', 'geo.computeVertexNormals();let n=geo.attributes.normal;for(let i=0;i<p.count;i++){let blend=v().fromBufferAttribute(n,i).lerp(v().fromBufferAttribute(p,i).normalize(),.48).normalize();n.setXYZ(i,...blend)}return geo}')
fs.writeFileSync('reef.js',s)
