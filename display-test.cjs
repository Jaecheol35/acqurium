const {chromium}=require('playwright-core')
;(async()=>{const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1050,height:690}})
 p.on('pageerror',console.error);p.on('console',m=>console.log(m.text().slice(0,400)))
 await p.goto(require('url').pathToFileURL(process.cwd()+'/Reef.html').href)
 await p.selectOption('select','2');await p.mouse.move(360,340);await p.mouse.wheel(0,-380);await p.click('#renderToggle')
 for(const id of ['wire','textures','wire','normals','shadows','caustics','renderDefault']){
  await p.click('#'+id)
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  console.log(id,await p.locator('#metrics').innerText())
  if(['wire','textures','normals'].includes(id)&&!(id==='wire'&&!await p.isChecked('#wire')))await p.screenshot({path:id+'.jpg'})
 }
}finally{await b.close()}})()
