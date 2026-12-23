function startWorlds(enabled,visit){
 const T=THREE
 const canvas=document.querySelector('canvas')
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
 const world=new T.Scene()
 const camera=new T.PerspectiveCamera(36,1,.1,100)
 camera.position.z=16
 const sun=new T.DirectionalLight(0xffe6b2,2.4)
 sun.position.set(-6,9,4)
 world.add(sun,new T.HemisphereLight(0xfffaff,0x8292ae,1.9))
 const rim=new T.DirectionalLight(0xa6ffff,2)
 rim.position.set(3,4,-5)
 world.add(rim)
 const skies=['#163056','#55a7ca','#dd946c','#864b54','#273665','#082d43'].map(c=>new T.Color(c))
 const haze=['#a5e5e2','#fff6cc','#ffe7ad','#ffc789','#94b0cb','#37aba9'].map(c=>new T.Color(c))
 const gold=0xe6a348,stone=0x9caea1,wood=0x803f2c,teal=0x177678,light=0x80fff1
 const tau=Math.PI*2
 const cube=new T.BoxGeometry()
 const ball=new T.IcosahedronGeometry(1,1)
 const ring=new T.TorusGeometry(1,.035,8,64)
 const materials=new Map()
 function group(parent,x=0,y=0,z=0){
  const node=new T.Group()
  node.position.set(x,y,z)
  parent.add(node)
  return node
 }
 function mesh(parent,geometry,color,x,y,z,w=1,h=w,d=w){
  if(!materials.has(color)){
   materials.set(color,color===light?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,flatShading:true}))
  }
  const node=new T.Mesh(geometry,materials.get(color))
  node.position.set(x,y,z)
  node.scale.set(w,h,d)
  parent.add(node)
  return node
 }
 function drum(parent,x,y,z,top,bottom,h,color,n=16){
  return mesh(parent,new T.CylinderGeometry(top,bottom,h,n),color,x,y,z)
 }
 function orbit(parent,radius,y,color){
  const hoop=mesh(parent,ring,color,0,y,0,radius)
  hoop.rotation.x=Math.PI/2
  return hoop
 }
 let seed=92
 function rand(){
  seed=seed*16807%2147483647
  return seed/2147483647
 }
 const islands=enabled.map((_,i)=>{
  const root=group(world)
  const land=group(root,0,-1.05)
  land.rotation.x=.32
  drum(land,0,-.8,0,3.55,2.4,1.45,0x455b67,11)
  drum(land,0,-.16,0,3.6,3.65,.32,i===5?teal:0x7dac50,22)
  for(let j=0;j<36;j++){
   const a=j*2.4,r=rand()*3.05
   const x=r*Math.cos(a),z=r*Math.sin(a)
   const size=.44+rand()*.65
   const depth=1.3+rand()*1.7
   drum(land,x,-.22-depth/2,z,size,.05,depth,[0x485d69,0x384355,0x627578][j%3],5)
   const edge=group(land,3.25*Math.cos(a),0,3.25*Math.sin(a))
   mesh(edge,ball,i===5?stone:[0x649733,0x95c24b,0x487833][j%3],0,0,0,.47,.12+rand()*.27,.46)
   if(j%3===0)mesh(edge,ball,j%2?light:0xffdd73,0,.32,0,.09)
   if(j%5===0)drum(edge,0,-.65,0,.12,.02,1.85,0x427048,5)
  }
  for(const x of [-2.4,2.4]){
   const tower=group(land,x,0,-1)
   const h=1+rand()*1.7
   drum(tower,0,h/2,0,.28,.4,h,stone,6)
   drum(tower,0,h,0,.4,.4,.16,gold,6)
   mesh(tower,ball,light,0,h+.3,0,.15,.3,.15)
   for(let j=0;j<3;j++)mesh(tower,cube,teal,0,h-.3-j*.17,.29,.09,.09,.04).rotation.z=.78
  }
  return {root,land,power:0,phase:0}
 })
 const [stars,port,park,shop,forest,lake]=islands.map(obj=>obj.land)
 // Brass armillary sphere
 drum(stars,0,.2,0,1.45,1.85,.45,stone)
 orbit(stars,1.55,.46,light)
 const sphere=group(stars,0,2.23)
 mesh(sphere,ball,light,0,0,0,.72)
 for(let j=0;j<4;j++){
  const axis=group(sphere)
  axis.rotation.set(j*.69,j*.86,.3)
  mesh(axis,ring,j===2?light:gold,0,0,0,1.2+j*.24)
  mesh(axis,ball,j%2?gold:light,1.2+j*.24,0,0,.16)
 }
 islands[0].animate=(t,p,a)=>sphere.rotation.set(t*.13+a,t*.21+a*2,.4)
 // Mooring platform and silk balloon
 for(let j=-5;j<=5;j++)mesh(port,cube,wood,j*.34,.13,0,.32,.21,5)
 const ship=group(port)
 drum(ship,0,.55,0,.65,.52,.65,wood,8)
 drum(ship,0,.85,0,.7,.7,.11,gold,8)
 for(let j=0;j<12;j++){
  const stripe=new T.SphereGeometry(1.34,6,16,j*tau/12,tau/12)
  mesh(ship,stripe,[0xd65339,0xffdb94,teal,0xffdb94][j%4],0,2.92,0,1,1.13,1)
  if(j%3===0)drum(ship,.48*Math.cos(j*tau/12),1.25,.48*Math.sin(j*tau/12),.026,.026,1.2,gold)
 }
 islands[1].animate=(t,p)=>ship.position.set(Math.sin(t)*.24,.12+p*1.35+.1*Math.sin(t*2),0)
 // Carousel with suspended birds
 const wheel=group(park)
 drum(wheel,0,.25,0,2.25,2.35,.35,wood)
 orbit(wheel,2.23,.43,gold)
 drum(wheel,0,1.7,0,.26,.26,3,gold)
 drum(wheel,0,3.31,0,0,2.5,1.28,teal)
 drum(wheel,0,2.66,0,2.52,2.52,.17,gold)
 mesh(wheel,ball,light,0,4,0,.22)
 const birds=[]
 for(let j=0;j<8;j++){
  const seat=group(wheel)
  seat.rotation.y=j*tau/8
  drum(seat,1.78,1.5,0,.035,.035,2.35,gold)
  const bird=group(seat,1.78,1.4)
  birds.push(bird)
  mesh(bird,ball,0xffefcf,0,0,0,.29,.26,.5)
  mesh(bird,ball,0xffefcf,0,.25,.34,.21)
  mesh(bird,ball,gold,0,.25,.55,.09,.06,.15)
  mesh(bird,ball,teal,0,.08,-.09,.52,.08,.23)
 }
 islands[2].animate=(t,p,a)=>{
  wheel.rotation.y=a
  birds.forEach((bird,j)=>bird.position.y=1.4+p*.42*Math.sin(t*3+j))
 }
 function clock(parent,x,y,z,r){
  const face=group(parent,x,y,z)
  face.scale.setScalar(r)
  drum(face,0,0,0,1,1,.28,wood,40).rotation.x=Math.PI/2
  mesh(face,ring,gold,0,0,.16,.96)
  for(let j=0;j<12;j++){
   const tick=group(face)
   tick.rotation.z=j*tau/12
   mesh(tick,cube,gold,0,1,0,.2,.3,.22)
   mesh(tick,cube,light,0,.73,.16,.05,.15,.06)
  }
  return face
 }
 const dial=clock(shop,0,2,0,1.8)
 const gears=[clock(shop,-1.93,1,.7,.74),clock(shop,1.97,.83,.5,.68)]
 const hands=[.58,.38].map(length=>{
  const pivot=group(dial,0,0,.22)
  mesh(pivot,cube,0xffefbf,0,length/2,0,.06,length,.06)
  return pivot
 })
 islands[3].animate=(t,p,a)=>{
  const time=t-a*5
  hands[0].rotation.z=-time
  hands[1].rotation.z=1-time/12
  gears.forEach(gear=>gear.rotation.z=time*.55)
 }
 for(let j=0;j<15;j++){
  const r=j?1.3+rand()*1.5:0,h=j?.4+rand()*1.6:3
  const mushroom=group(forest,r*Math.cos(j*2.4),0,r*Math.sin(j*2.4))
  mushroom.rotation.z=(rand()-.5)*.4
  drum(mushroom,0,h/2,0,h*.07,h*.13,h,0xffe5b3)
  mesh(mushroom,ball,j%2?0xb464ce:0xe6574d,0,h,0,h*.55,h*.29,h*.55)
  orbit(mushroom,h*.48,h-.12*h,light)
  for(let k=0;k<6;k++)mesh(mushroom,ball,0xffefb8,h*.36*Math.cos(k),h*1.21,h*.36*Math.sin(k),h*.065)
 }
 const flies=Array.from({length:44},()=>mesh(forest,ball,light,0,0,0,.05))
 islands[4].animate=(t,p)=>flies.forEach((fly,j)=>{
  fly.position.set(3*Math.sin(j+t*.48),.24+p*(2+1.6*Math.cos(t+j*4)),2*Math.cos(j*7+t))
  fly.scale.setScalar(.018+p*.052)
 })
 drum(lake,0,.05,0,3.15,3.15,.12,0x2488ab,48)
 const gate=group(lake,0,1.65,-.7)
 mesh(gate,ring,stone,0,0,0,2.2)
 mesh(gate,ring,gold,0,0,0,2)
 const moon=mesh(lake,ball,light,0,0,0,.95)
 const ripples=[1,2,3].map(r=>orbit(lake,r,.13,light))
 islands[5].animate=(t,p)=>{
  moon.position.y=-.45+2.55*p+.1*Math.sin(t)
  ripples.forEach((wave,j)=>wave.scale.setScalar(.8+(j*.74+t*.38)%2.22))
 }
 let pointer=0,position=0,last=0,renderTime=0
 addEventListener('pointermove',event=>pointer=event.clientX/innerWidth-.5)
 function fit(){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
  renderer.setSize(innerWidth,innerHeight,false)
 }
 fit()
 addEventListener('resize',fit)
 const dust=new T.BufferGeometry()
 const positions=[]
 for(let j=0;j<800;j++)positions.push((rand()-.5)*60,(rand()-.5)*46,-rand()*16)
 dust.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 const motes=new T.Points(dust,new T.PointsMaterial({color:0xfff9d6,size:.065,transparent:true,opacity:.8}))
 world.add(motes)
 const horizon=group(world)
 const mist=new T.MeshBasicMaterial({color:0xbce7df,transparent:true,opacity:.23,depthWrite:false})
 for(let j=0;j<24;j++){
  const rock=group(horizon,(j%2?1:-1)*(6+rand()*17),rand()*35-24,-10-rand()*12)
  const radius=1+rand()*2
  drum(rock,0,0,0,radius,.1,radius*1.65,stone,7).material=mist
  drum(rock,0,radius,0,.24,.35,radius*1.3,stone,6).material=mist
 }
 const color=new T.Color()
 function blend(colors,index,fraction){
  return color.copy(colors[index]).lerp(colors[Math.min(5,index+1)],fraction).getStyle()
 }
 function frame(ms){
  requestAnimationFrame(frame)
  const dt=Math.min(.08,(ms-last)/1000)
  last=ms
  const target=Math.max(0,Math.min(5,(scrollY/innerHeight-1)/2.5))
  position+=(target-position)*(1-Math.exp(-dt*9))
  visit(position)
  if(!scrollY)return
  if(ms-renderTime<30)return
  renderTime=ms
  const index=Math.floor(position),fraction=position-index
  canvas.style.background='linear-gradient('+blend(skies,index,fraction)+','+blend(haze,index,fraction)+' 85%)'
  islands.forEach((island,j)=>{
   const distance=position-j
   const {root,land}=island
   root.visible=Math.abs(distance)<.93
   if(!root.visible)return
   const scale=Math.min(.91,camera.aspect*1.14)
   root.scale.setScalar(scale)
   root.position.y=.2+distance*10.4+.12*Math.sin(ms*.001+j)
   land.rotation.y=distance*1.6+pointer*.5+.09*Math.sin(ms*.0005)
   island.power+=(Number(enabled[j])-island.power)*(1-Math.exp(-dt*4))
   island.phase+=island.power*dt
   island.animate(ms*.001,island.power,island.phase)
  })
  motes.position.y=position*3+Math.sin(ms*.0004)
  motes.rotation.z=ms*.000018
  horizon.position.set(-pointer*1.4,position*3.4,0)
  renderer.render(world,camera)
 }
 requestAnimationFrame(frame)
}
