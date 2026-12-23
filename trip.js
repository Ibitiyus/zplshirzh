let audio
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
const portrait=document.querySelector('#person .fedya')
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

const lines=[
 'дарова челики короче это мега жесный сайт мой. ура круто!!!',
 'я Федька. тут я показываю, как умею оживлять сайты.',
 'крути вниз, я покажу тебе шесть миров!'
]
let line=0
function dismissible(element){
 element.title='Убрать сообщение'
 element.onclick=()=>element.remove()
 return element
}
function reply(){
 if(line===lines.length){
  scrollTo({top:innerHeight,behavior:'smooth'})
  return
 }
 const row=dismissible(document.createElement('button'))
 row.className='reply'
 const name=document.createElement('span')
 name.textContent='Федька:'
 row.append(name,lines[line])
 messages.append(row)
 line++
 messages.scrollTop=messages.scrollHeight
 speak(portrait, row.lastChild.textContent)
}
advance.onclick=reply
setTimeout(()=>{if(!line)reply()},2600)
function transition(){
 const fraction=Math.min(1,scrollY/innerHeight)
 hero.style.transform='translateY('+(-100*fraction)+'%)'
 journey.style.visibility=fraction>.5?'visible':'hidden'
 journey.style.opacity=fraction
}
onscroll=transition
transition()

const stops=['Обсерватория','Гавань','Сад каруселей','Мастерская','Грибной лес','Затопленный собор']
let current=-1
next.onclick=()=>scrollTo({top:current===5?0:innerHeight*(1+2.5*(current+1)),behavior:'smooth'})
startWorlds(stops.length,index=>{
 if(index===current)return
 current=index
 place.textContent=stops[index]
 count.textContent='0'+(index+1)+' / 06'
 next.textContent=index===5?'↑ В начало':'↓ Дальше'
 tone(440+index*55)
})
