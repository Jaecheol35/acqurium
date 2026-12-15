const fs=require('fs')
let s=fs.readFileSync('reef.js','utf8')
s=s.replace('for(let [x,z,h,r] of [[-1.15','const rockBeds=[[-1.15').replace('[-1.27,.25,.12,.13]]){','[-1.27,.25,.12,.13]]\nfor(let [x,z,h,r] of rockBeds){')
s=s.replace('shrimp.push({g,x:g.position.x,legs,feelers})','shrimp.push({g,legs,feelers,route:[],pace:rand(.043,.076),step:rand(0,6),pause:0})')
let a=s.indexOf("$('#feed').onclick"),b=s.indexOf('canvas.onpointerdown',a)
s=s.slice(0,a)+`// A connected sand grid, with clearance for the shell and tail.
const sandNodes=[],grid=new Map()
for(let i=-35;i<=35;i++)for(let j=-11;j<=11;j++){
 const x=i*.04,z=j*.04
 if(Math.abs(x)<.27&&z>-.12&&z<.24)continue
 if(rockBeds.some(([rx,rz,h,r])=>Math.hypot(x-rx,(z-rz)*1.15)<1.22*r+.044))continue
 const node={p:v(x,0,z),links:[]}
 for(const [u,w] of [[i-1,j],[i,j-1]]){
  const other=grid.get(u+','+w)
  if(other){other.links.push(node);node.links.push(other)}
 }
 grid.set(i+','+j,node)
}
const start=grid.get('0,10')
sandNodes.push(start);start.open=true
for(const node of sandNodes)for(const other of node.links)if(!other.open){other.open=true;sandNodes.push(other)}
function closestSand(p){
 let best=Infinity,found
 for(const node of sandNodes){
  let d=(node.p.x-p.x)**2+(node.p.z-p.z)**2
  if(d<best){best=d;found=node}
 }
 return found
}
function pathTo(p,end){
 const first=closestSand(p),queue=[first],parent=new Map([[first,null]])
 for(const node of queue){
  if(node===end)break
  for(const other of node.links)if(!parent.has(other)){queue.push(other);parent.set(other,node)}
 }
 const route=[]
 for(let n=end;n;n=parent.get(n))route.push(n.p)
 return route.reverse()
}
for(const a of shrimp){const p=closestSand(a.g.position).p;a.g.position.set(p.x,.077,p.z)}
function consume(pellet){
 S.remove(pellet);food.splice(food.indexOf(pellet),1)
}
function forage(dt){
 for(const pellet of food){
  if(pellet.landed)continue
  const p=pellet.position
  p.y-=dt*pellet.rate
  if(pellet.missed){
   p.x+=dt*.016*Math.sin(t*4+pellet.id);p.z+=dt*.009*Math.cos(t*3+pellet.id)
  }
  if(p.y<=.061){
   p.y=.061;pellet.landed=true
   const a=shrimp.filter(q=>!q.meal).sort((q,r)=>q.g.position.distanceToSquared(p)-r.g.position.distanceToSquared(p))[0]
   if(a){a.meal=pellet;pellet.owner=a;a.pause=0;a.route=pathTo(a.g.position,closestSand(p))}
  }
 }
 shrimp.forEach((a,i)=>{
  const {g,legs,feelers}=a,p=g.position
  if(!a.meal){
   const next=food.find(o=>o.landed&&!o.owner)
   if(next){a.meal=next;next.owner=a;a.pause=0;a.route=pathTo(p,closestSand(next.position))}
  }
  if(!a.meal&&!a.route.length&&t>=a.pause){
   const options=sandNodes.filter(n=>n.p.distanceTo(p)>.32)
   a.route=pathTo(p,options[Math.floor(rand(0,options.length))])
   a.pace=rand(.048,.084)
  }
  while(a.route.length&&Math.hypot(a.route[0].x-p.x,a.route[0].z-p.z)<.028)a.route.shift()
  const dest=a.route[0]||a.meal?.position
  let speed=0
  if(dest){
   const dx=dest.x-p.x,dz=dest.z-p.z,dist=Math.hypot(dx,dz)
   const diff=Math.atan2(-dz,dx)-g.rotation.y,turn=Math.atan2(Math.sin(diff),Math.cos(diff))
   g.rotation.y+=clamp(turn,-dt*3.8,dt*3.8)
   const eating=a.meal&&p.distanceTo(a.meal.position)<.053&&!a.route.length
   if(eating){
    if(!a.chew)a.chew=t
    const u=clamp((t-a.chew)/1.45,0,1)
    a.meal.scale.setScalar(.006*(1-u))
    g.rotation.z=-.21-.07*Math.sin(22*t)
    if(u>=1){consume(a.meal);a.meal=null;a.chew=0;a.pause=t+rand(.4,1.2)}
   }else{
    speed=(a.meal?.115:a.pace)*Math.max(0,Math.cos(turn))
    p.x+=dx/dist*dt*speed;p.z+=dz/dist*dt*speed
   }
  }else if(a.pause<=t)a.pause=t+rand(.6,3.2)
  if(!a.chew)g.rotation.z*=Math.exp(-8*dt)
  a.step+=dt*(2+speed*135)
  p.y=.077+.001*Math.sin(a.step)
  for(let {joint,n,side} of legs){let phase=a.step+n*1.6+side*1.57;joint.rotation.z=.36*Math.sin(phase);joint.rotation.x=.19*side*Math.cos(phase)}
  for(let {root,n,side} of feelers){root.rotation.y=side*.28*Math.sin(2*t+i+n);root.rotation.z=.21*Math.cos(t*2.8+i+side+n)}
 })
}
$('#feed').onclick=()=>{
 if(food.length>72)return
 const x=rand(-.85,.85),candidates=sandNodes.filter(n=>n.p.z>.18&&n.p.z<.44&&Math.abs(n.p.x-x)<.31)
 const slips=new Set()
 while(slips.size<2)slips.add(Math.floor(rand(0,24)))
 for(let i=0;i<24;i++){
  const spot=candidates[Math.floor(rand(0,candidates.length))].p
  const pellet=ball(S,0xffa132,spot.x+rand(-.014,.014),rand(.91,.99),spot.z+rand(-.012,.012),.006,.006,.006)
  pellet.slippery=slips.has(i);pellet.rate=rand(.049,.063);food.push(pellet)
 }
 notice=performance.now()+2500
}
`+s.slice(b)
a=s.indexOf('shrimp.forEach(({g,x,legs,feelers}');b=s.indexOf('anticipate(dt)',a)
s=s.slice(0,a)+`forage(dt)
const drifting=food.filter(o=>!o.landed&&!o.missed)
`+s.slice(b)
s=s.replace('for(let a of food){let l=p.distanceTo(a.position);if(l<d){near=a;d=l}}','for(let a of drifting){if(!a.parent||a.missed)continue;let l=p.distanceTo(a.position);if(l<d){near=a;d=l}}')
s=s.replace('if(near&&d<.086){S.remove(near);food.splice(food.indexOf(near),1)}',`if(near&&d<g.scale.x+.027&&t>=(f.biteReady||0)){
 if(near.slippery){near.missed=true;near.rate=.095;near.position.y-=.014}
 else consume(near)
 f.biteReady=t+rand(.23,.44)
 near=null
}`)
s=s.replace('if(!food.length&&!f.site','if(!drifting.length&&!f.site')
s=s.replace(/for\(let i=food.length-1;.*\n/,'')
fs.writeFileSync('reef.js',s)
