import {letters,check,remaining,shuffle,shuffleInPlace,isSeparator} from './logic.mjs'
const $ = selector=>document.querySelector(selector)
const answer = $('#answer'), level = $('#level'), heading = $('h1')
const accents = $('#accents')
try {
  if(localStorage.getItem('accentMode')==='simple') accents.value='simple'
} catch { /* Storage may be disabled. Keep the default for this session. */ }
let deck, index=0, practice=false, pool=[], solved=false, audio, generation=0
function stop(){
  generation++
  audio?.pause()
  window.speechSynthesis?.cancel()
  $('#notice').textContent=''
}
function play(item){
  stop()
  const id=generation
  function fail(event){
    if(id===generation) $('#notice').textContent=event?.name==='NotAllowedError' || event?.error==='not-allowed' ? 'Press the speaker button to start audio.' : 'Playback failed. Check your audio or French voice settings.'
  }
  if(item.audio){
    audio=new Audio(item.audio)
    audio.play().catch(fail)
  } else if(window.speechSynthesis){
    const speech=new SpeechSynthesisUtterance(item.fr ?? item.word)
    speech.lang='fr-FR'
    speech.rate=.9
    speech.onerror=fail
    speechSynthesis.speak(speech)
  } else fail()
}
function element(tag,text){
  const node=document.createElement(tag)
  node.textContent=text
  return node
}
function reveal(){
  const card=deck[index]
  heading.className=''
  heading.textContent=card.word
  $('#listen').hidden=false
  $('#exercise').hidden=true
  $('#details').hidden=false
  $('#examples').replaceChildren()
  for (const example of card.examples){
    const row=element('div','')
    row.className='example'
    const line=element('div','')
    const french=element('span',example.fr)
    french.lang='fr'
    line.append(french,element('small',example.en))
    const button=$('#listen').cloneNode(true)
    button.removeAttribute('id')
    button.setAttribute('aria-label','Play example '+example.fr)
    button.onclick=()=>play(example)
    row.append(line,button)
    $('#examples').append(row)
  }
  $('aside span').textContent=card.note
  if(practice){
    $('#hint').textContent='✓ Correct! Press Enter to continue'
    $('#hint').className='success'
    $('#next').focus({preventScroll:true})
  }
  play(card)
}
function renderBoxes(row,chars,count){
  row.replaceChildren()
  let group
  chars.forEach((char,i)=>{
    if(!group || char===' ' || chars[i-1]===' '){
      group=element('span','')
      row.append(group)
    }
    const showLetter = count===undefined || i<count || level.selectedIndex===0 ||
      (level.selectedIndex===1 && isSeparator(char))
    const box=element('span',char===' ' ? '␣' : showLetter ? char : '')
    if(i<count) box.className='filled'
    if(i===count) box.className='current'
    group.append(box)
  })
}
function update(){
  if(solved || !practice) return
  const word=deck[index].word
  const {count,error,done}=check(word,answer.value,accents.value)
  const chars=letters(word)
  const prefix=chars.slice(0,count)
  // Keep only accepted graphemes, including the original French accents.
  answer.value=prefix.join('')
  if(done || count===chars.length){
    solved=true
    reveal()
    return
  }
  heading.replaceChildren()
  const tiles = $('#tiles')
  tiles.hidden = level.selectedIndex !== 1
  if(!tiles.hidden) renderBoxes(tiles,remaining(pool,prefix))
  renderBoxes($('#boxes'),chars,count)
  $('#feedback').textContent=error ? 'Try again.' : chars[count]===' ' ? 'Press space' : ''
}
function show(){
  stop()
  const card=deck[index]
  $('#browse').setAttribute('aria-pressed',!practice)
  $('#practice').setAttribute('aria-pressed',practice)
  $('#settings').hidden=!practice
  $('#counter').textContent='Card '+(index+1)+' of '+deck.length
  $('progress').max=deck.length
  $('progress').value=index+1
  $('img').src=card.image
  $('#meaning').textContent=card.translation
  $('#listen').onclick=()=>{
    play(card)
    if(practice && !solved) answer.focus()
  }
  $('#hint').className=''
  $('#hint').textContent=practice?'Type to reveal the answer':'Use ← and → to switch cards'
  solved=false
  if(!practice) return reveal()
  pool=level.selectedIndex===1 ? shuffle(card.word) : []
  heading.className='typing'
  $('#details').hidden=true
  $('#exercise').hidden=false
  $('#listen').hidden=level.selectedIndex===3
  answer.value=''
  update()
  answer.focus()
  if(level.selectedIndex!==3) play(card)
}
function move(step){
  index=(index+step+deck.length)%deck.length
  show()
}
answer.onclick=answer.onselect=()=>answer.setSelectionRange(answer.value.length,answer.value.length)
answer.onkeydown=e=>{
  if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) e.preventDefault()
}
answer.oninput=e=>{if(!e.isComposing) update()}
answer.oncompositionend=()=>{if(!solved) update()}
level.onchange=show
accents.onchange=()=>{
  try { localStorage.setItem('accentMode',accents.value) } catch { /* Session only */ }
  if(practice && !solved){
    update()
    if(!solved) answer.focus()
  }
}
$('#browse').onclick=()=>{practice=false;show()}
$('#practice').onclick=()=>{practice=true;show()}
$('#prev').onclick=()=>move(-1)
$('#next').onclick=()=>move(1)
document.onkeydown=e=>{
  if(!deck?.length || e.target===accents || e.target===level || e.target===answer || e.altKey || e.metaKey || e.ctrlKey) return
  if(e.key==='ArrowRight') move(1)
  if(e.key==='ArrowLeft') move(-1)
}
try{
  deck=await (await fetch('/cards')).json()
  if(deck.length){
    shuffleInPlace(deck)
    $('#message').hidden=true
    $('#deck').hidden=false
    show()
  } else $('#message').textContent='No cards yet. Import a deck with node cards.mjs import data/deck.json and reload. See docs/technical.md.'
}catch(error){
  $('#message').hidden=false
  $('#message').textContent='Could not load cards. Check the local server and reload.'
  console.error(error)
}
