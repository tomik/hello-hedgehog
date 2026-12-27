import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const dir = process.env.CARDS_DIR || 'data'
mkdirSync(dir, {recursive:true})
const db = new DatabaseSync(resolve(dir,'cards.sqlite'))
db.exec('CREATE TABLE IF NOT EXISTS cards (word TEXT PRIMARY KEY, content TEXT)')
const [command='serve', ...args] = process.argv.slice(2)
const valid = value => typeof value === 'string' && value.trim()
function media(path, types) {
  const type = types[extname(path).toLowerCase()]
  if (!type) throw Error('Unsupported media file ' + path)
  return 'data:' + type + ';base64,' + readFileSync(path,'base64')
}
function prepare(card) {
  const {word,translation,image,examples,note} = card
  if (![word, translation, image, note].every(valid) || !Array.isArray(examples)
      || examples.length < 1 || examples.length > 3
      || !examples.every(e=>valid(e?.fr) && valid(e.en))) {
    throw Error('Check card fields in docs/technical.md for ' + word)
  }
  card.word = word.trim().normalize()
  card.image = media(image,{'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'})
  for (const item of [card,...examples]) {
    if (item.audio != null) item.audio = media(item.audio,{'.mp3':'audio/mpeg','.wav':'audio/wav','.m4a':'audio/mp4'})
  }
  return card
}
if (command === 'add' && args.length) {
  const insert = db.prepare('INSERT OR IGNORE INTO cards(word) VALUES(?)')
  for (const word of args) if (valid(word)) insert.run(word.trim().normalize())
} else if (command === 'pending') {
  for (const row of db.prepare('SELECT word FROM cards WHERE content IS NULL').all()) console.log(row.word)
} else if (command === 'import' && args.length === 1) {
  const cards = JSON.parse(readFileSync(args[0],'utf8')).map(prepare)
  const save = db.prepare('INSERT INTO cards VALUES(?,?) ON CONFLICT(word) DO UPDATE SET content=excluded.content')
  db.exec('BEGIN')
  for (const card of cards) save.run(card.word, JSON.stringify(card))
  db.exec('COMMIT')
  console.log('Imported', cards.length)
} else if (command === 'serve') {
  const files = {'/':'index.html','/app.mjs':'app.mjs','/logic.mjs':'logic.mjs','/style.css':'style.css'}
  const port = Number(process.env.PORT || 3000)
  createServer((req,res)=>{
    if (req.headers.host !== '127.0.0.1:'+port && req.headers.host !== 'localhost:'+port) return res.writeHead(403).end()
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Security-Policy',"default-src 'self'; img-src data:; media-src data:; frame-ancestors 'none'")
    if (req.url === '/cards') {
      res.setHeader('Content-Type','application/json')
      return res.end(JSON.stringify(db.prepare('SELECT content FROM cards WHERE content IS NOT NULL ORDER BY rowid').all().map(row=>JSON.parse(row.content))))
    }
    if (!Object.hasOwn(files,req.url)) return res.writeHead(404).end()
    const file = files[req.url]
    res.setHeader('Content-Type', 'text/'+({'.html':'html','.mjs':'javascript','.css':'css'}[extname(file)])+'; charset=utf-8')
    res.end(readFileSync('public/'+file))
  }).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port))
} else {
  console.error('Use serve, add "phrase" ..., pending or import path.json')
  process.exitCode = 1
}
