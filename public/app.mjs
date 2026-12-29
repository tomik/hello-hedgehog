import {letters,check,remaining,shuffle,shuffleInPlace,isSeparator} from './logic.mjs'
const $ = selector=>document.querySelector(selector)
const answer = $('#answer'), learner = $('#learner'), heading = $('h1')
const accents = $('#accents')
const collection = $('#collection')
const transfer = $('#transfer')
const positions = {working: 0, archive: 0}
let decks, saving = false
try {
  if(localStorage.getItem('accentMode')==='simple') accents.value='simple'
} catch { /* Storage may be disabled. Keep the default for this session. */ }
let deck, index=0, practice=false, pool=[], solved=false, audio, generation=0
const profiles = new Map()
let activeLearner, level
const hints = ['Faint letters and audio', 'Shuffled letters and audio', 'Audio without letter hints', 'Picture and translation only']
const tooltip = element('span','')
tooltip.id = 'levelHint'
tooltip.hidden = true
tooltip.setAttribute('aria-hidden','true')
$('.actions').append(tooltip)
function attachHint(button) {
  button.onmouseenter = button.onfocus = () => {
    tooltip.textContent = button.getAttribute('aria-label')
    tooltip.hidden = false
    const row = tooltip.parentElement.getBoundingClientRect()
    const icon = button.getBoundingClientRect()
    const card = $('article').getBoundingClientRect()
    const center = icon.left + icon.width / 2
    const left = Math.max(card.left + 10, Math.min(
      center - tooltip.offsetWidth / 2, card.right - tooltip.offsetWidth - 10
    ))
    tooltip.style.setProperty('--hint-left', (left - row.left) + 'px')
    tooltip.style.setProperty('--pointer', (center - left) + 'px')
  }
  button.onmouseleave = button.onblur = () => { tooltip.hidden = true }
  button.onkeydown = event => {
    if (event.key === 'Escape') tooltip.hidden = true
  }
}
attachHint(transfer)

const icons = hints.map((hint,index)=>{
  const button = element('button','🦔')
  const value = index + 1
  const description = 'Level ' + value + ' · ' + hint
  button.setAttribute('aria-label',description)
  attachHint(button)
  button.onclick = () => changeLevel(value)
  $('#rating').append(button)
  return button
})

function displayLevel() {
  level = profiles.get(activeLearner).get(deck[index].word) ?? 1
  icons.forEach((button,index)=>{
    button.classList.toggle('dim',index >= level)
    button.setAttribute('aria-pressed',index + 1 === level)
  })
}

async function changeLevel(value) {
  if (saving || value === level) return
  const word = deck[index].word
  if (!await save('/levels',{learner:activeLearner,word,level:value})) return
  profiles.get(activeLearner).set(word,value)
  displayLevel()
  if (practice && !solved) {
    stop()
    prepareExercise()
  } else {
    icons[value-1].focus({preventScroll:true})
  }
}

function addProfile(name) {
  profiles.set(name,new Map())
  learner.add(new Option(name,name))
}

learner.onchange = async () => {
  let name = learner.value
  if (!name) {
    learner.value = activeLearner
    name = window.prompt('New learner name (up to 40 characters)')?.trim()
    if (!name) return
    if (name.length > 40 || profiles.has(name)) {
      $('#result').textContent = 'Use a unique name up to 40 characters long.'
      return
    }
    if (!await save('/learners',{learner:name})) return
    learner.remove(learner.length-1)
    addProfile(name)
    learner.add(new Option('+ Add learner',''))
  }
  activeLearner = learner.value = name
  try { localStorage.setItem('learner',name) } catch { /* Session only */ }
  $('#result').textContent = ''
  show()
}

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
  transfer.hidden=false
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
    const showLetter = count===undefined || i<count || level===1 ||
      (level===2 && isSeparator(char))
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
  tiles.hidden = level !== 2
  if(!tiles.hidden) renderBoxes(tiles,remaining(pool,prefix))
  renderBoxes($('#boxes'),chars,count)
  $('#feedback').textContent=error ? 'Try again.' : chars[count]===' ' ? 'Press space' : ''
}
function show(){
  stop()
  const archived = collection.value === 'archive'
  collection.options[0].textContent = 'Working deck (' + decks.working.length + ')'
  collection.options[1].textContent = 'Archive (' + decks.archive.length + ')'
  $('#deck').hidden = !deck.length
  $('#message').hidden = !!deck.length
  tooltip.hidden = true
  transfer.setAttribute('aria-label',archived ? 'Restore to working deck' : 'Archive this card')
  transfer.classList.toggle('restore',archived)
  $('#browse').setAttribute('aria-pressed',!practice)
  $('#practice').setAttribute('aria-pressed',practice)
  if (!deck.length) {
    $('#message').textContent = archived ? 'Your archive is empty.' :
      'Your working deck is empty. Open the archive to restore a card or add new vocabulary.'
    collection.focus()
    return
  }
  const card = deck[index]
  displayLevel()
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
  answer.value=''
  prepareExercise()
}

function prepareExercise(){
  const card = deck[index]
  transfer.hidden=true
  pool=level===2 ? shuffle(card.word) : []
  heading.className='typing'
  $('#details').hidden=true
  $('#exercise').hidden=false
  $('#listen').hidden=level===4
  update()
  answer.focus()
  if(level!==4) play(card)
}
collection.onchange = () => {
  const previous = collection.value === 'working' ? 'archive' : 'working'
  positions[previous] = index
  deck = decks[collection.value]
  index = positions[collection.value]
  $('#result').textContent = ''
  show()
}

async function save(path,data) {
  saving = true
  $('main').inert = true
  $('nav').inert = true
  try {
    const response = await fetch(path, {
      method: 'PUT',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(10000)
    })
    if (!response.ok) throw Error('Save failed')
    $('#result').textContent = ''
    return true
  } catch {
    $('#result').textContent = 'Could not confirm the change. Try again or reload.'
    return
  } finally {
    saving = false
    $('main').inert = false
    $('nav').inert = false
  }
}

transfer.onclick = async () => {
  if (saving || !deck.length || (practice && !solved)) return
  const card = deck[index]
  const archived = collection.value === 'working'
  if (!await save('/archive',{word:card.word,archived})) return
  deck.splice(index,1)
  const destination = archived ? decks.archive : decks.working
  destination.push(card)
  if (index >= deck.length) index = 0
  $('#result').textContent = archived ? 'Card archived' : 'Card restored'
  show()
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
accents.onchange=()=>{
  try { localStorage.setItem('accentMode',accents.value) } catch { /* Session only */ }
  if(practice && !solved){
    update()
    if(!solved) answer.focus()
  }
}
$('#browse').onclick=()=>{if(!deck) return;practice=false;show()}
$('#practice').onclick=()=>{if(!deck) return;practice=true;show()}
$('#prev').onclick=()=>move(-1)
$('#next').onclick=()=>move(1)
document.onkeydown=e=>{
  if(saving || !deck?.length || e.target===collection || e.target===accents || e.target===learner || e.target===answer || e.altKey || e.metaKey || e.ctrlKey) return
  if(e.key==='ArrowRight') move(1)
  if(e.key==='ArrowLeft') move(-1)
}
try{
  const response = await fetch('/decks')
  if (!response.ok) throw Error('Could not load decks')
  decks = await response.json()
  decks.learners.forEach(addProfile)
  learner.add(new Option('+ Add learner',''))
  activeLearner = decks.learners[0]
  try {
    const saved = localStorage.getItem('learner')
    if (profiles.has(saved)) activeLearner = saved
  } catch { /* Session only */ }
  learner.value = activeLearner
  for (const row of decks.levels) profiles.get(row.learner).set(row.word,row.level)
  if(decks.working.length || decks.archive.length){
    shuffleInPlace(decks.working)
    shuffleInPlace(decks.archive)
    deck = decks.working
    $('#deckBar').hidden = false
    show()
  } else $('#message').textContent='No cards yet. Import a deck with node cards.mjs import data/deck.json and reload. See docs/technical.md.'
}catch(error){
  $('#message').hidden=false
  $('#message').textContent='Could not load cards. Check the local server and reload.'
  console.error(error)
}
