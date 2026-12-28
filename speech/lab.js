const byId = id => document.getElementById(id)
const locale = byId('locale')
const phrase = byId('phrase')
const card = byId('card')
const record = byId('record')
const take = byId('take')
const bar = byId('bar')
const status = byId('status')
const reference = new Audio()
let cards = []
let recording, timer, previewTimer, generation = 0

async function request(path, fields = {}) {
  const response = await fetch(path, {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({locale:locale.value, text:phrase.value.trim(), ...fields})
  })
  if (!response.ok) throw Error((await response.json()).error || 'Check the local server.')
  return response
}

function lock(busy) {
  for (const id of ['phrase','locale','card','listen','record','upload']) byId(id).disabled = busy
  take.controls = !busy
}

function reset() {
  generation++
  clearTimeout(previewTimer)
  reference.pause()
  take.pause()
  if (take.src) URL.revokeObjectURL(take.src)
  take.removeAttribute('src')
  take.hidden = true
  byId('original').textContent = byId('score').textContent = byId('heard').textContent = '—'
  byId('missing').hidden = true
  bar.width = 1200
  bar.onclick = null
  bar.style.cursor = 'default'
}

function preview() {
  reset()
  const current = generation
  byId('expected').textContent = '—'
  status.textContent = 'Record up to 15 seconds. Audio is processed locally.'
  if (!phrase.value.trim()) return
  previewTimer = setTimeout(async ()=>{
    try {
      const result = await (await request('/phones')).json()
      if (current === generation) byId('expected').textContent = result.phones.join(' ')
    } catch (error) {
      if (current === generation) status.textContent = error.message
    }
  }, 250)
}

locale.onchange = ()=>{
  byId('deck').hidden = locale.value !== 'fr-FR'
  card.value = ''
  phrase.value = ''
  preview()
}
card.onchange = ()=>{
  phrase.value = cards[card.value]?.text || ''
  preview()
}
phrase.oninput = ()=>{
  card.value = ''
  preview()
}
byId('listen').onclick = async ()=>{
  take.pause()
  reference.pause()
  lock(true)
  try {
    const source = cards[card.value]?.audio
    if (reference.src.startsWith('blob:')) URL.revokeObjectURL(reference.src)
    reference.src = source || URL.createObjectURL(await (await request('/reference')).blob())
    await reference.play()
    status.textContent = source ? 'Playing the card recording.' : 'Playing a synthesized reference.'
  } catch (error) {
    status.textContent = error.message
  } finally { lock(false) }
}
take.onplay = ()=>reference.pause()

function display({score,original,alignment}, duration) {
  byId('original').textContent = original + '%'
  byId('score').textContent = score + '%'
  byId('expected').textContent = alignment.map(e=>e.target).filter(Boolean).join(' ')
  const timed = alignment.filter(e=>e.phone)
  byId('heard').textContent = timed.map(e=>e.phone).join(' ')
  const missing = alignment.filter(e=>e.status==='missing').map(e=>e.target)
  byId('missing').hidden = !missing.length
  byId('missing').textContent = 'Sounds not detected: ' + missing.join(' ')
  function color(credit) {
    const red = [217,92,80], green = [33,164,120]
    const rgb = red.map((channel,i)=>Math.round(channel+(green[i]-channel)*credit))
    return 'rgb('+rgb.join(',')+')'
  }
  const ctx = bar.getContext('2d')
  // CTC peaks are estimates. Leave long pauses and leading silence uncolored.
  const gradient = ctx.createLinearGradient(0,0,bar.width,0)
  const neutral = '#e6e7ef'
  const stop = (time,color)=>gradient.addColorStop(Math.max(0,Math.min(time/duration,1)),color)
  stop(0,neutral)
  timed.forEach(({time,status,credit},i)=>{
    if (!i || time-timed[i-1].time > .34) stop(time-.15,neutral)
    stop(time,status==='extra' ? '#ecaa36' : color(credit))
    if (i===timed.length-1 || timed[i+1].time-time > .34) stop(time+.15,neutral)
  })
  stop(duration,neutral)
  ctx.fillStyle = gradient
  ctx.fillRect(0,0,bar.width,bar.height)
  bar.style.cursor = 'pointer'
  bar.onclick = async event=>{
    take.currentTime = duration * event.offsetX / bar.clientWidth
    try { await take.play() } catch { status.textContent='Use the audio player to replay.' }
  }
}

// Some browsers omit duration metadata in MediaRecorder output. A WAV copy
// keeps seeking from the heatmap consistent with the assessed samples.
function playbackWave(bytes) {
  const header = new DataView(new ArrayBuffer(44))
  function label(offset, text) {
    for (let i=0;i<text.length;i++) header.setUint8(offset+i,text.charCodeAt(i))
  }
  label(0,'RIFF')
  header.setUint32(4,36+bytes.length,true)
  label(8,'WAVEfmt ')
  header.setUint32(16,16,true)
  header.setUint16(20,1,true)
  header.setUint16(22,1,true)
  header.setUint32(24,16000,true)
  header.setUint32(28,32000,true)
  header.setUint16(32,2,true)
  header.setUint16(34,16,true)
  label(36,'data')
  header.setUint32(40,bytes.length,true)
  return new Blob([header,bytes],{type:'audio/wav'})
}

async function assess(blob) {
  reset()
  lock(true)
  status.textContent = 'Comparing sounds locally…'
  try {
    if (blob.size > 12000000) throw Error('Choose a clip under 12 MB.')
    const decoded = await new OfflineAudioContext(1,1,16000).decodeAudioData(await blob.arrayBuffer())
    if (decoded.duration > 16) throw Error('Choose a clip up to 15 seconds long.')
    const context = new OfflineAudioContext(1,decoded.length,16000)
    const source = context.createBufferSource()
    source.buffer = decoded
    source.connect(context.destination)
    source.start()
    const samples = (await context.startRendering()).getChannelData(0)
    const pcm = Int16Array.from(samples, x=>Math.round(Math.max(-1,Math.min(1,x))*32767))
    const bytes = new Uint8Array(pcm.buffer)
    let binary = ''
    for (let i=0;i<bytes.length;i+=8192) binary += String.fromCharCode(...bytes.subarray(i,i+8192))
    take.src = URL.createObjectURL(playbackWave(bytes))
    take.hidden = false
    const response = await request('/assess',{pcm:btoa(binary)})
    display(await response.json(),decoded.duration)
    status.textContent = 'Comparison complete. Listen back or try again.'
  } catch (error) {
    status.textContent = error.message
  } finally { lock(false) }
}

function stopRecording() {
  if (recording?.state === 'recording') {
    record.disabled = true
    recording.stop()
  }
}
record.onclick = async ()=>{
  if (recording) return stopRecording()
  if (!phrase.value.trim()) return phrase.focus()
  reset()
  lock(true)
  status.textContent = 'Waiting for microphone access…'
  let stream
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}
    })
    recording = new MediaRecorder(stream)
    const chunks = []
    recording.ondataavailable = event=>chunks.push(event.data)
    recording.onstop = ()=>{
      clearTimeout(timer)
      stream.getTracks().forEach(track=>track.stop())
      const blob = new Blob(chunks,{type:recording.mimeType})
      recording = null
      record.classList.remove('active')
      record.textContent = 'Record'
      assess(blob)
    }
    recording.start()
    timer = setTimeout(stopRecording,15000)
    record.disabled = false
    record.classList.add('active')
    record.textContent = 'Stop'
    status.textContent = 'Recording… Press Stop when you finish.'
  } catch {
    stream?.getTracks().forEach(track=>track.stop())
    recording = null
    lock(false)
    status.textContent = 'Microphone unavailable. Allow microphone access or choose a file.'
  }
}
window.addEventListener('pagehide',()=>recording?.stream.getTracks().forEach(track=>track.stop()))
byId('upload').onclick = ()=>{
  if (!phrase.value.trim()) return phrase.focus()
  byId('file').click()
}
byId('file').onchange = event=>{
  const file = event.target.files[0]
  event.target.value = ''
  if (file) assess(file)
}

try {
  const settings = await (await fetch('/settings')).json()
  cards = settings.cards
  for (const [code,name] of Object.entries(settings.languages)) locale.add(new Option(name,code))
  cards.forEach(({text},index)=>card.add(new Option(text,index)))
  if (cards.length) card.value = '0'
  card.onchange()
  lock(false)
} catch {
  status.textContent = 'Could not load the local lab. Check the server and reload.'
}
