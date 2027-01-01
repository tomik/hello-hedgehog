import {translationRound,mistakeLimit,letters,check,remaining,shuffle,shuffleInPlace,isSeparator} from './logic.mjs'
const $ = selector=>document.querySelector(selector)
const answer = $('#answer'), heading = $('.heading h1')
const transfer = $('#transfer')
let saving = false
let deck, index=0, practice=false, pool=[], finished=false, audio, generation=0
const progress = new Map()
let level, mistakes, limit, streakReset, attempt = 0
const watcher = $('#watcher'), feedback = $('#feedback')
const hints = ['Faint letters and audio', 'Shuffled letters and audio', 'Audio without letter hints', 'Picture and translation only']
// Horizontal bounds of the five illustrations in progress.png.
const spriteEdges = [0, 434, 862, 1298, 1724, 2172]
const rating = $('#rating')
function clearPromotion() {
  rating.classList.remove('promoting','gain-star','lose-star')
  rating.querySelector('.previous-level')?.remove()
}
$('.star-burst').addEventListener('animationend', clearPromotion)

function displayLevel(previous = null) {
  const {completed=0,wins=0} = progress.get(deck[index].word) ?? {}
  transfer.hidden = completed !== 4 || (practice && !finished)
  level = Math.min(completed + 1, 4)
  const left = spriteEdges[completed]
  const width = spriteEdges[completed+1] - left
  const icon = rating.querySelector('svg')
  const animate = finished && practice && matchMedia('(prefers-reduced-motion: no-preference)').matches
  const hadStar = rating.classList.contains('one-pass')
  if (animate && previous !== null && completed > previous) {
    const oldIcon = icon.cloneNode(true)
    oldIcon.classList.add('previous-level')
    rating.append(oldIcon)
    rating.classList.add('promoting')
    if (hadStar) rating.classList.add('lose-star')
  } else if (animate && hadStar !== (wins === 1)) {
    rating.classList.add(wins ? 'gain-star' : 'lose-star')
  }
  icon.setAttribute('viewBox', `${left} 140 ${width} 524`)
  rating.classList.toggle('one-pass', wins === 1 && completed < 4)
  const description = completed === 4 ? 'All 4 levels complete' :
    completed + '/4 complete · Level ' + level + ' · ' + wins + '/2 consecutive passes · ' + hints[completed]
  rating.setAttribute('aria-label',description)
}

async function finishAttempt() {
  finished = true
  $('#reveal').disabled = true
  answer.readOnly = true
  const id = attempt
  const word = deck[index].word
  const {completed=0,wins=0} = progress.get(word) ?? {}
  const passed = mistakes <= limit
  if (passed) watcher.dataset.gesture = 'yes'
  feedback.textContent = passed ? 'Well done!' : 'Too many mistakes. Try again.'
  const pause = new Promise(resolve => setTimeout(resolve,1000))
  if (passed && completed < 4) {
    const result = await save('/completions',{word,level,wins,mistakes})
    if (result) progress.set(word,result)
  }
  await Promise.all([pause,streakReset])
  if (id !== attempt) return
  showPracticeCard(completed)
}

function showPracticeCard(previous = null) {
  finished = true
  $('#reveal').hidden = true
  $('#again').hidden = false
  displayLevel(previous)
  reveal()
  $('#hint').textContent = 'Press Enter to continue'
  $('#next').focus({preventScroll:true})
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
    audio.onerror = fail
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
  play(card)
}
function renderBoxes(row,chars,count,error=false){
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
    if(i===count) box.className=error ? 'current mistake' : 'current'
    group.append(box)
  })
}
function update(){
  if(finished || !practice) return
  const word=deck[index].word
  const {count,error,done}=check(word,answer.value)
  const chars=letters(word)
  const prefix=chars.slice(0,count)
  // Keep only accepted graphemes, including the original French accents.
  answer.value=prefix.join('')
  if (error) mistakes++
  const failed = mistakes > limit
  if (error && mistakes === limit + 1) {
    watcher.dataset.gesture = 'no'
    if (progress.get(word)?.wins === 1) streakReset = resetStreak(word)
  }
  watcher.style.setProperty('--look', (count/chars.length * 4 - 2) + 'px')
  heading.replaceChildren()
  const tiles = $('#tiles')
  tiles.hidden = level !== 2
  if(!tiles.hidden) renderBoxes(tiles,remaining(pool,prefix))
  renderBoxes($('#boxes'),chars,count,error)
  if (done || count === chars.length) return finishAttempt()
  feedback.textContent = failed ? 'Too many mistakes. Finish for review or try again.' :
    error ? 'Try again.' : chars[count]===' ' ? 'Press space' : ''
}
function show(){
  attempt++
  clearPromotion()
  stop()
  $('#deck').hidden = !deck.length
  $('#message').hidden = !!deck.length
  if (!deck.length) {
    transfer.hidden = true
    $('#message').textContent = 'Your working deck is empty. Add new vocabulary to continue.'
    $('#backHome').focus()
    return
  }
  const card = deck[index]
  finished=false
  displayLevel()
  $('#again').hidden = true
  $('#reveal').hidden = !practice
  $('#reveal').disabled = false
  $('#counter').textContent='Card '+(index+1)+' of '+deck.length
  $('progress').max=deck.length
  $('progress').value=index+1
  $('img').src=card.image
  $('#meaning').textContent=card.translation
  $('#listen').onclick=()=>{
    play(card)
    if(practice && !finished) answer.focus()
  }
  $('#hint').className=''
  $('#hint').textContent=practice?'':'Use ← and → to switch cards'
  if(!practice) return reveal()
  answer.value=''
  prepareExercise()
}

function prepareExercise(){
  const card = deck[index]
  answer.readOnly = false
  streakReset = null
  mistakes = 0
  limit = mistakeLimit(card.word)
  delete watcher.dataset.gesture
  pool=level===2 ? shuffle(card.word) : []
  heading.className='typing'
  $('#details').hidden=true
  $('#exercise').hidden=false
  $('#listen').hidden=level===4
  update()
  answer.focus()
  if(level!==4) play(card)
}
async function resetStreak(word) {
  // Save immediately, even if the learner leaves before finishing the word.
  const result = await save('/completions',{word,level,wins:1,mistakes},$('footer'))
  if (result) progress.set(word,result)
}

async function save(path,data,controls=$('main')) {
  saving = true
  controls.inert = true
  try {
    const response = await fetch(path, {
      method: 'PUT',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(10000)
    })
    if (!response.ok) throw Error('Save failed')
    $('#result').textContent = ''
    return response.status === 204 ? true : await response.json()
  } catch {
    $('#result').textContent = 'Could not confirm the change. Try again or reload.'
    return
  } finally {
    saving = false
    controls.inert = false
  }
}

transfer.onclick = async () => {
  if (saving || !deck.length || (practice && !finished)) return
  const card = deck[index]
  if (progress.get(card.word)?.completed !== 4) return
  if (!await save('/archive',{word:card.word, archived:true})) return
  deck.splice(index,1)
  if (index >= deck.length) index = 0
  $('#result').textContent = 'Card archived'
  show()
}

function move(step){
  index=(index+step+deck.length)%deck.length
  show()
}
answer.onclick=answer.onselect=()=>answer.setSelectionRange(answer.value.length,answer.value.length)
answer.onkeydown=e=>{
  if(['Home','End'].includes(e.key)) e.preventDefault()
}
answer.oninput=e=>{if(!e.isComposing) update()}
answer.oncompositionend=()=>{if(!finished) update()}
function openMode(isPractice) {
  practice = isPractice
  $('#home').hidden = true
  $('#lesson').hidden = false
  show()
  if (!practice && deck.length) $('#listen').focus({preventScroll:true})
  window.scrollTo(0,0)
}

$('#startBrowse').onclick = () => openMode(false)
$('#startPractice').onclick = () => openMode(true)
function goHome() {
  attempt++
  clearPromotion()
  stop()
  $('#message').hidden = true
  $('#result').textContent = ''
  $('#lesson').hidden = true
  $('#home').hidden = false
  $(practice ? '#startPractice' : '#startBrowse').focus({preventScroll:true})
  window.scrollTo(0,0)
}
$('#backHome').onclick = goHome
$('#prev').onclick=()=>move(-1)
$('#reveal').onclick = () => showPracticeCard()
$('#again').onclick=show
$('#next').onclick=()=>move(1)
document.onkeydown=e=>{
  if ($('#lesson').hidden || saving || e.isComposing) return
  if (e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return
  if (e.key === 'Escape') {
    e.preventDefault()
    goHome()
    return
  }
  if (e.key === 'Delete' && !transfer.hidden) {
    e.preventDefault()
    if (!e.repeat) transfer.click()
    return
  }
  if(e.key!=='ArrowLeft' && e.key!=='ArrowRight') return
  if(!deck?.length) return
  e.preventDefault()
  move(e.key==='ArrowRight' ? 1 : -1)
}
try{
  const response = await fetch('/decks')
  if (!response.ok) throw Error('Could not load decks')
  const decks = await response.json()
  for (const {word, completed, wins} of decks.progress) progress.set(word,{completed,wins})
  if(decks.working.length || decks.archive.length){
    shuffleInPlace(decks.working)
    deck = decks.working
    $('#message').hidden = true
    $('#startBrowse').disabled = false
    $('#startPractice').disabled = false
    $("#startCircle").disabled = false
  } else $('#message').textContent='No cards yet. Import a deck with node cards.mjs import data/deck.json and reload. See docs/technical.md.'
}catch(error){
  $('#message').hidden=false
  $('#message').textContent='Could not load cards. Check the local server and reload.'
  console.error(error)
}

const options = [...document.querySelectorAll('.option')]
const circle = $('#circle')
let round, current, choices, correct, answered

function fitCaption() {
  const caption = $('#circle figcaption span')
  const sizes = caption.clientWidth < 140 ? [[1,17,16],[2,15,14],[3,13,12]] : [[1,23,21],[2,20,18],[3,16,14]]
  for (const [lines,max,min] of sizes) {
    for (let size=max; size>=min; size--) {
      caption.style.fontSize = size+'px'
      const height = parseFloat(getComputedStyle(caption).lineHeight)
      if (caption.scrollHeight <= Math.ceil(height*lines) &&
          caption.scrollWidth <= caption.clientWidth) return
    }
  }
}

new ResizeObserver(() => {
  if (!circle.hidden) fitCaption()
}).observe($('#board'))

const circleNext = $('#circleNext')
function nextQuestion() {
  stop()
  circleNext.disabled = true
  $('#instruction').textContent = 'Click an answer or use ← → ↓.'
  $('#verdict').textContent = ''
  if (answered === round.length) return showResults()
  current = round[answered].card
  choices = round[answered].choices
  $('#score').textContent = 'Card '+(answered+1)+' of '+round.length
  $('#circleNext span').textContent = answered+1 === round.length ? 'See results' : 'Next card'
  $('#circle img').src = current.image
  $('#circle figcaption span').textContent = current.word
  fitCaption()
  options.forEach((button,i)=>{
    button.disabled = false
    button.className = 'option'
    button.removeAttribute('aria-hidden')
    button.replaceChildren(element('b',['←','→','↓'][i]),element('span',choices[i].translation))
  })
  $('#replay').focus({preventScroll:true})
  play(current)
}

function choose(i) {
  if (!choices.length || !circleNext.disabled) return
  const won = choices[i] === current
  round[answered].selected = choices[i]
  answered++
  if (won) correct++
  $('#score').textContent = correct+' correct · '+answered+'/'+round.length
  options.forEach((button,n)=>{
    button.disabled = true
    if (choices[n] === current) {
      button.classList.add('right')
      button.querySelector('b').textContent = '✓'
    } else if (n === i) {
      button.classList.add('wrong')
      button.querySelector('b').textContent = '×'
    } else {
      button.classList.add('face-down')
      button.setAttribute('aria-hidden','true')
      button.append($('#home .mascot').cloneNode(true))
    }
  })
  $('#verdict').textContent = won ? 'Correct!' : 'Incorrect.'
  circleNext.disabled = false
  $('#instruction').textContent = 'Press → or click '+$('#circleNext span').textContent+'.'
  play(current)
}

circleNext.onclick = nextQuestion
function showResults() {
  $('#circlePlay').hidden = true
  $('#circleResults').hidden = false
  $('#question').textContent = 'Round complete'
  $('#score').textContent = correct+' / '+round.length+' correct'
  $('#summary').textContent = correct+' correct · '+(round.length-correct)+' incorrect'
  const review = $('#review')
  review.replaceChildren()
  for (const {card,selected} of round) {
    const won = card === selected
    const row = element('li','')
    const image = element('img','')
    image.alt = ''
    image.src = card.image
    const text = element('div','')
    const word = element('b',card.word)
    word.lang = 'fr'
    text.append(word,element('div',card.translation))
    if (!won) text.append(element('small','Your answer: '+selected.translation))
    row.className = won ? 'hit' : 'miss'
    row.append(image,text,element('span',won ? '✓ Correct' : '× Incorrect'))
    review.append(row)
  }
  $('#playAgain').focus({preventScroll:true})
  window.scrollTo(0,0)
}

function startRound() {
  $('#home').hidden = true
  circle.hidden = false
  $('#circlePlay').hidden = false
  $('#circleResults').hidden = true
  $('#question').textContent = 'Which translation matches?'
  correct = answered = 0
  round = translationRound(deck)
  $('#board').hidden = $('#resolution').hidden = !round.length
  if (round.length) nextQuestion()
  else {
    $('#score').textContent = '0 cards'
    $('#instruction').textContent = 'You need three distinct translations in your working deck.'
    $('#circleHome').focus()
  }
  window.scrollTo(0,0)
}
$('#startCircle').onclick = startRound
$('#playAgain').onclick = startRound
$('#circleHome').onclick = ()=>{
  stop()
  circle.hidden = true
  $('#home').hidden = false
  $('#startCircle').focus()
}
$('#replay').onclick = ()=>play(current)
options.forEach((button,i)=>button.onclick = ()=>choose(i))
document.addEventListener('keydown',e=>{
  if (circle.hidden || e.isComposing || e.altKey || e.ctrlKey || e.metaKey) return
  if (e.key === 'Escape') return $('#circleHome').click()
  if (!round.length || $('#circlePlay').hidden) return
  if (!circleNext.disabled) {
    if (e.key !== 'ArrowRight') return
    e.preventDefault()
    if (!e.repeat) circleNext.click()
    return
  }
  const index = options.findIndex(button=>button.getAttribute('aria-keyshortcuts') === e.key)
  if (index !== -1) {
    e.preventDefault()
    if (!e.repeat) choose(index)
  }
})
