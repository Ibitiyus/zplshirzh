const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d')
const scenes=[
 ['ЛУГ','успели до заката!','за холмом уже город.'],
 ['ГОРОД','Слышишь, как гудит город?','А выше крыш уже видны звёзды.'],
 ['СЕВЕР','Смотри, небо танцует!','Ради этого стоило идти.']
]
const palettes=[
 ['7755bd','fc88a9','ffcc83','ffedac','e57692','a35087','603872','34244e','201934'],
 ['25245c','7753b2','f7809c','fff1c8','944d91','573572','382862','231e49','14142c'],
 ['101739','127586','82ddd2','e9ffff','639cba','416798','2c416e','192d52','101830']
]
let width,height,progress=0,scene=-1,audio
function resize(){
 height=240
 width=Math.round(innerWidth*height/innerHeight)
 canvas.width=width
 canvas.height=height
}
resize()
onresize=resize
function rect(x,y,w,h,color){
 ctx.fillStyle=color
 ctx.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))
}
function random(i){let n=Math.sin(i*42.38+31)*43917;return n-Math.floor(n)}
function tone(freq){
 if(!audio)return
 const osc=audio.createOscillator(),gain=audio.createGain()
 osc.type='triangle'
 osc.frequency.value=freq
 gain.gain.setValueAtTime(.09,audio.currentTime)
 gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.32)
 osc.connect(gain).connect(audio.destination)
 osc.start()
 osc.stop(audio.currentTime+.33)
}
sound.onclick=()=>{
 if(audio){audio.close();audio=null}else{audio=new AudioContext();tone(523)}
 sound.textContent=audio?'♫ Звук вкл':'♫ Звук выкл'
 sound.setAttribute('aria-pressed',!!audio)
}
function message(index,line){
 if(index!==scene)return
 const bubble=document.createElement('p')
 bubble.textContent=scenes[index][line]
 chat.append(bubble)
 speak(traveler, bubble.textContent)
 tone(line?660:440)
}
function change(index){
 scene=index
 place.textContent='✦ '+scenes[index][0]
 count.textContent='0'+(index+1)+' / 03'
 next.textContent=index===2?'↑ В начало':'↓ Листай вниз'
 chat.replaceChildren()
 message(index,0)
 setTimeout(()=>message(index,1),1200)
}
next.onclick=()=>scrollTo({top:scene===2?0:(scene*2+3)*innerHeight,behavior:'smooth'})
const portrait=document.querySelector('#person .fedya')
const traveler=portrait.cloneNode(true)
journey.prepend(traveler)

function speak(figure,text){
 const head=figure.querySelector('.head')
 head.getAnimations().forEach(animation=>animation.cancel())
 const beats=text.match(/[аеёиоуыэюя]|[,.!?]+/gi) || []
 const frames=[{transform:'none'}]
 beats.forEach((beat,index)=>{
  if(/[,.!?]/.test(beat)){
   frames.push({transform:'none'},{transform:'none'})
   return
  }
  const lift=[3.5,2.1,4,2.7][index%4]
  const angle=index%2?6:-9
  frames.push({transform:'translateY(-'+lift+'%) rotate('+angle+'deg)'},{transform:'none'})
 })
 head.animate(frames,{duration:(frames.length-1)*78,easing:'linear'})
}

let previous=0
function draw(ms){
 requestAnimationFrame(draw)
 if(ms-previous<30)return
 previous=ms
 const t=ms/1000,target=Math.max(0,(scrollY/innerHeight-1)/2)
 progress+=(target-progress)*.14
 const moving=Math.abs(target-progress)>.005
 let a=Math.min(1,Math.floor(progress)),mix=progress-a
 const c=palettes[a].map((hex,i)=>{
 const rgb=[0,2,4].map(k=>parseInt(hex.slice(k,k+2),16)*(1-mix)+parseInt(palettes[a+1][i].slice(k,k+2),16)*mix)
 return 'rgb('+rgb.join(',')+')'
 })
 traveler.style.left=(50+26*Math.sin(progress*Math.PI))+'%'
 traveler.style.transform=moving?'translateY('+(-Math.abs(Math.sin(progress*36))*10)+'px) rotate('+Math.sin(progress*36)*5+'deg)':'none'
 if(scrollY<innerHeight*.5){
  scene=-1
  return
 }
 if(scene!==Math.round(progress))change(Math.round(progress))
 const sky=ctx.createLinearGradient(0,0,0,154)
 sky.addColorStop(0,c[0]);sky.addColorStop(.58,c[1]);sky.addColorStop(1,c[2])
 rect(0,0,width,240,sky)
 for(let i=0;i<95;i++){
 const x=random(i)*width,y=random(i+101)*119
 ctx.globalAlpha=.55+.4*Math.sin(t*2+i)
 rect(x,y,1,1,'white')
 if(i%11===0){rect(x-1,y,3,1,'white');rect(x,y-1,1,3,'white')}
 }
 ctx.globalAlpha=Math.max(0,progress-1)
 for(let x=0;x<width;x+=2){
 let y=40+18*Math.sin(x*.024+t*.4)+8*Math.cos(x*.05)
 for(let j=0;j<12;j++)rect(x,y-j*4,2,4,'rgba(96,255,183,'+(.35-j*.029)+')')
 }
 ctx.globalAlpha=1
 const sunX=width*.76-progress*width*.24
 for(let j=-22;j<=22;j++){
 const r=Math.sqrt(484-j*j)
 if(j<7||j%4)rect(sunX-r,109+j,2*r,1,c[3])
 }
 ctx.globalAlpha=Math.max(0,1-progress*.8)
 for(let i=0;i<14;i++){
 const x=(random(i)* (width+130)+t*1.6)%(width+130)-65,y=39+random(i+32)*79
 for(let j=-28;j<=28;j+=2){
 const h=1+Math.max(0,(22-Math.abs(j))*(.48+.18*Math.cos(j*.43+i)))
 rect(x+j,y-h,2,h,'#ffb09f')
 rect(x+j,y-h,2,2,'#ffdbab')
 }
 rect(x-38,y,77,1,'#ffd3a1')
 }
 ctx.globalAlpha=1
 for(let l=0;l<4;l++){
 for(let x=0;x<width;x++){
 const u=x+progress*(60+l*70)
 const ridge=12*Math.sin(u*.035+l)+5*Math.cos(u*.088)+2*Math.sin(u*.23)
 const city=Math.max(0,1-Math.abs(progress-1)*2)
 const block=Math.floor(u/(10+l*3))
 const y=141+l*11+ridge*(1-city)-city*random(block+l)*58
 rect(x,y,1,220-y,c[4+l])
 if(city>.5&&Math.floor(u)%4===0)for(let k=4;k<36;k+=5)if(random(block+k+x%3)>.62)rect(x,y+k,1,2,c[3])
 if(l===3&&city<.5&&x%4===0){
 const h=random(Math.floor(u/4))*18
 for(let k=0;k<h;k++)rect(x-k*.23,y-h+k,k*.46+1,2,c[7])
 }
 }
 }
 for(let x=0;x<width;x++){
 const u=Math.floor(x+progress*540),y=175+4*Math.sin(u*.021)
 rect(x,y,1,80,c[8])
 rect(x,y-random(u)*6,1,7,c[7])
 if(random(u)>.88){
 const h=random(u+2)*17+3
 rect(x,y-h,1,h+3,c[7])
 rect(x+Math.sin(t+u),y-h,3,2,random(u+1)>.55?c[3]:'#ff7996')
 }
 }
 for(let i=0;i<28;i++)rect(random(i)*width+Math.sin(t+i)*4,150+random(i+71)*57+Math.cos(t+i)*4,1,1,c[3])
}
requestAnimationFrame(draw)

const lines=[
 'дарова челики короче это мега жесный сайт мой. ура круто!!!',
 'я Федька. тут я показываю, как умею оживлять сайты.',
 'крути вниз, я покажу тебе пару мест!'
]
function reply(){
 if(messages.children.length===lines.length){
  scrollTo({top:innerHeight,behavior:'smooth'})
  return
 }
 const row=document.createElement('article')
 const name=document.createElement('span')
 name.textContent='Федька:'
 row.append(name,lines[messages.children.length])
 messages.append(row)
 messages.scrollTop=messages.scrollHeight
 speak(portrait, row.lastChild.textContent)
}
advance.onclick=reply
setTimeout(()=>{if(!messages.children.length)reply()},2600)
function transition(){
 const fraction=Math.min(1,scrollY/innerHeight)
 hero.style.transform='translateY('+(-100*fraction)+'%)'
 journey.style.visibility=fraction>.5?'visible':'hidden'
 journey.style.opacity=fraction
}
onscroll=transition
transition()
