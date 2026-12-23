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

const stops=[
 ['Обсерватория','звёзды помнят дорогу вниз','Вращать орбиты','Замедлить орбиты'],
 ['Гавань','лови попутный ветер!','Поднять аэростат','Спустить аэростат'],
 ['Карусель','билетик у тебя уже есть','Запустить карусель','Остановить карусель'],
 ['Мастерская','а если отмотать время?','Повернуть время вспять','Вернуть ход часов'],
 ['Грибной лес','тише, они ещё спят…','Разбудить светлячков','Усыпить светлячков'],
 ['Озеро','под водой спрятана луна','Поднять луну','Опустить луну']
]
const enabled=stops.map(()=>false)
const dismissed=new Set()
let current=-1
function updateAction(){
 action.textContent=stops[current][enabled[current]?3:2]
 action.setAttribute('aria-pressed',enabled[current])
}
function interact(){
 if(current<0)return
 enabled[current]=!enabled[current]
 updateAction()
 tone(330+current*75)
}
action.onclick=interact
document.querySelector('canvas').onclick=interact
next.onclick=()=>scrollTo({top:current===5?0:innerHeight*(1+2.5*(current+1)),behavior:'smooth'})
function visit(index){
 current=index
 chat.replaceChildren()
 if(index<0)return
 place.textContent=stops[index][0]
 count.textContent='0'+(index+1)+' / 06'
 next.textContent=index===5?'↑ В начало':'↓ Дальше'
 updateAction()
 if(!dismissed.has(index)){
  const bubble=dismissible(document.createElement('button'))
  bubble.textContent=stops[index][1]+'   ×'
  bubble.addEventListener('click',()=>dismissed.add(index))
  chat.append(bubble)
 }
 tone(440+index*55)
}
startWorlds(enabled,position=>{
 const index=scrollY<innerHeight*.5?-1:Math.round(position)
 if(index!==current)visit(index)
})
