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
 const backdrops=enabled.map((_,i)=>{
  const img=new Image()
  img.src='files/world'+i+'.webp'
  img.className='panorama'
  img.alt=''
  canvas.before(img)
  return img
 })
 // Use a studio reflection map for the polished metal, including when opened offline.
 const studio=document.createElement('canvas')
 studio.width=512
 studio.height=256
 const ctx=studio.getContext('2d')
 const band=ctx.createLinearGradient(0,0,0,256)
 ;['#385073','#ffeaca','#49372f','#171221','#f6a955','#211208'].forEach((c,i)=>band.addColorStop(i/5,c))
 ctx.fillStyle=band
 ctx.fillRect(0,0,512,256)
 ctx.fillStyle='white'
 for(const x of [42,75,180,342,455])ctx.fillRect(x,32,14,140)
 const reflection=new T.CanvasTexture(studio)
 reflection.mapping=T.EquirectangularReflectionMapping
 reflection.colorSpace=T.SRGBColorSpace
 world.environment=reflection
 const gold=0xe6a348,stone=0x9caea1,wood=0x803f2c,teal=0x177678,light=0xffedac
 const tau=Math.PI*2
 const cube=new T.BoxGeometry()
 const ball=new T.SphereGeometry(1,40,28)
 const ring=new T.TorusGeometry(1,.024,12,128)
 const materials=new Map()
 function group(parent,x=0,y=0,z=0){
  const node=new T.Group()
  node.position.set(x,y,z)
  parent.add(node)
  return node
 }
 function mesh(parent,geometry,color,x,y,z,w=1,h=w,d=w){
  if(!materials.has(color)){
   materials.set(color,color===light?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,metalness:color===gold?.91:.28,roughness:color===gold?.21:.58}))
  }
  const node=new T.Mesh(geometry,materials.get(color))
  node.position.set(x,y,z)
  node.scale.set(w,h,d)
  parent.add(node)
  return node
 }
 function drum(parent,x,y,z,top,bottom,h,color,n=80){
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
 const halo=document.createElement('canvas')
 halo.width=halo.height=128
 const brush=halo.getContext('2d')
 const radial=brush.createRadialGradient(64,64,0,64,64,64)
 radial.addColorStop(0,'white')
 radial.addColorStop(.24,'rgba(255,255,255,.48)')
 radial.addColorStop(1,'rgba(255,255,255,0)')
 brush.fillStyle=radial
 brush.fillRect(0,0,128,128)
 const glowMap=new T.CanvasTexture(halo)
 function glow(parent,color,size){
  const sprite=new T.Sprite(new T.SpriteMaterial({map:glowMap,color,depthWrite:false,blending:T.AdditiveBlending}))
  sprite.scale.setScalar(size)
  parent.add(sprite)
  return sprite
 }
 const islands=enabled.map((_,i)=>{
  const root=group(world)
  const land=group(root)
  land.rotation.x=.14
  if(i<4){
   const shade=new T.Mesh(new T.PlaneGeometry(7,4),new T.MeshBasicMaterial({map:glowMap,color:0,transparent:true,opacity:.9,depthWrite:false}))
   shade.rotation.x=-Math.PI/2
   land.add(shade)
  }
  return {root,land,power:0,phase:0}
 })
 const [stars,port,park,shop,forest,lake]=islands.map(obj=>obj.land)
 // Brass armillary sphere
 drum(stars,0,.2,0,1.45,1.85,.45,0x231e21)
 for(let j=0;j<5;j++)orbit(stars,1.85-j*.09,j*.1,gold)
 orbit(stars,1.55,.46,light)
 const sphere=group(stars,0,2.23)
 mesh(sphere,ball,light,0,0,0,.48)
 glow(sphere,0xffac41,3.8)
 const fineRing=new T.TorusGeometry(1,.007,8,128)
 for(let j=0;j<72;j++){
  const mark=group(stars,0,.45)
  mark.rotation.y=j*tau/72
  mesh(mark,cube,gold,1.25,0,0,j%6?.14:.38,.035,.025)
 }
 for(let j=0;j<4;j++){
  const axis=group(sphere)
  axis.rotation.set(j*.69,j*.86,.3)
  mesh(axis,fineRing,gold,0,0,0,1.28+j*.24)
  mesh(axis,ring,gold,0,0,0,1.2+j*.24)
  mesh(axis,ball,j%2?gold:light,1.2+j*.24,0,0,.16)
 }
 islands[0].animate=(t,p,a)=>sphere.rotation.set(t*.13+a,t*.21+a*2,.4)
 // Mooring platform and silk balloon
 const ship=group(port)
 drum(ship,0,.55,0,.65,.52,.65,wood,8)
 drum(ship,0,.85,0,.7,.7,.11,gold,8)
 for(let j=0;j<12;j++){
  const stripe=new T.SphereGeometry(1.34,16,56,j*tau/12,tau/12)
  mesh(ship,stripe,[0x83271c,0xe3bd79,0x14404a,0xe3bd79][j%4],0,2.92,0,1,1.13,1)
  if(j%3===0)drum(ship,.48*Math.cos(j*tau/12),1.25,.48*Math.sin(j*tau/12),.026,.026,1.2,gold)
 }
 for(let j=0;j<9;j++)orbit(ship,.57+j*.01,.27+j*.065,gold)
 for(const y of [-.9,-.84,0,.78,.85]){
  orbit(ship,Math.sqrt(1-(y/1.514)**2)*1.34,2.92+y,gold)
 }
 glow(ship,0xff8c32,1.1).position.y=1.28
 islands[1].animate=(t,p)=>ship.position.set(Math.sin(t)*.24,.12+p*1.35+.1*Math.sin(t*2),0)
 // Carousel with suspended birds
 const wheel=group(park)
 drum(wheel,0,.25,0,2.25,2.35,.35,wood)
 orbit(wheel,2.23,.43,gold)
 drum(wheel,0,1.7,0,.26,.26,3,gold)
 drum(wheel,0,3.31,0,0,2.5,1.28,teal)
 drum(wheel,0,2.66,0,2.52,2.52,.17,gold)
 mesh(wheel,ball,light,0,4,0,.22)
 for(let j=0;j<32;j++){
  const trim=group(wheel)
  trim.rotation.y=j*tau/32
  mesh(trim,ball,light,2.53,2.66,0,.055)
  mesh(trim,cube,gold,1.25,3.33,0,2.83,.032,.032).rotation.z=-.475
  mesh(trim,ball,gold,2.34,2.48,0,.08,.2,.08)
 }
 for(const y of [.12,.4,2.55,2.77])orbit(wheel,y>2?2.49:2.3,y,gold)
 const birds=[]
 for(let j=0;j<8;j++){
  const seat=group(wheel)
  seat.rotation.y=j*tau/8
  drum(seat,1.78,1.5,0,.035,.035,2.35,gold)
  const bird=group(seat,1.78,1.4)
  birds.push(bird)
  for(const side of [-1,1]){
   mesh(bird,ball,0x130c04,side*.16,.3,.44,.032)
   for(let k=0;k<6;k++)mesh(bird,ball,gold,side*.35,.1+k*.02,-.05*k,.24,.023,.05).rotation.z=side*k*.11
  }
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
  for(const r of [.22,.54,.6,.87])mesh(face,fineRing,gold,0,0,.17,r)
  for(let j=0;j<60;j++){
   const tick=group(face)
   tick.rotation.z=j*tau/60
   mesh(tick,cube,gold,0,.91,.16,.012,.05,.04)
  }
  mesh(face,ball,gold,0,0,.25,.085)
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
 const flies=Array.from({length:110},()=>glow(forest,rand()>.5?0x8cfff3:0xffcc56,.25))
 islands[4].animate=(t,p)=>flies.forEach((fly,j)=>{
  fly.position.set(6*Math.sin(j+t*.48),1+Math.sin(j*3)+p*(2.5+2*Math.cos(t+j*4)),4*Math.cos(j*7+t))
  fly.scale.setScalar((.1+p*.27)*(1+.45*Math.sin(t*4+j)))
 })
 const moon=group(lake)
 mesh(moon,ball,light,0,0,0,.72)
 glow(moon,0xffdd85,5)
 for(let j=0;j<3;j++)mesh(moon,fineRing,gold,0,0,0,1+j*.18).rotation.y=j*.6
 const ripples=[1,2,3].map(r=>mesh(lake,fineRing,light,0,.1,0,r))
 islands[5].animate=(t,p)=>{
  moon.position.y=.2+2.35*p+.09*Math.sin(t)
  moon.scale.setScalar(.14+.86*p)
  moon.rotation.y=t*.4
  ripples.forEach(wave=>wave.rotation.x=Math.PI/2)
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
  islands.forEach((island,j)=>{
   const distance=position-j
   const {root,land}=island
   const bg=backdrops[j]
   root.visible=Math.abs(distance)<.83
   bg.style.visibility=Math.abs(distance)<1?'visible':'hidden'
   bg.style.opacity=j===0?1:Math.min(1,Math.max(0,1+distance))
   bg.style.transform='translate('+(-pointer*3)+'%,'+(distance*8)+'%) scale(1.2)'
   if(!root.visible)return
   const scale=Math.min(1.05,camera.aspect*1.35)
   root.scale.setScalar(scale)
   root.position.y=distance*13-2.1*scale
   land.rotation.y=distance*.7+pointer*.35+.035*Math.sin(ms*.0005)
   island.power+=(Number(enabled[j])-island.power)*(1-Math.exp(-dt*4))
   island.phase+=island.power*dt
   island.animate(ms*.001,island.power,island.phase)
  })
  motes.position.y=position*3+Math.sin(ms*.0004)
  motes.rotation.z=ms*.000018

  renderer.render(world,camera)
 }
 requestAnimationFrame(frame)
}
