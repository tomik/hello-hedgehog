import {mistakeLimit} from './public/logic.mjs'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve } from 'node:path'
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
  const source = args[0]
  const files = statSync(source).isDirectory()
    ? readdirSync(source,{withFileTypes:true}).filter(entry=>entry.isDirectory() && !entry.name.startsWith('.'))
        .map(entry=>join(source,entry.name,'card.json')).sort()
    : [source]
  if (!files.length) throw Error('No card folders found in ' + source)
  const cards = files.flatMap(file=>JSON.parse(readFileSync(file,'utf8')).map(prepare))
  const save = db.prepare('INSERT INTO cards VALUES(?,?) ON CONFLICT(word) DO UPDATE SET content=excluded.content')
  db.exec('BEGIN')
  for (const card of cards) save.run(card.word, JSON.stringify(card))
  db.exec('COMMIT')
  console.log('Imported', cards.length)
} else if (command === 'serve') {
  db.exec('CREATE TABLE IF NOT EXISTS archive (word TEXT PRIMARY KEY REFERENCES cards(word) ON DELETE CASCADE)')
  const listCards = db.prepare(`
    SELECT cards.content, archive.word IS NOT NULL AS archived
    FROM cards LEFT JOIN archive USING(word)
    WHERE cards.content IS NOT NULL ORDER BY cards.rowid
  `)
  const archive = db.prepare(`
    INSERT OR IGNORE INTO archive(word)
    SELECT word FROM cards WHERE word = ? AND content IS NOT NULL
  `)
  const restore = db.prepare('DELETE FROM archive WHERE word = ?')
  const exists = db.prepare('SELECT 1 FROM cards WHERE word = ? AND content IS NOT NULL')

  db.exec(`CREATE TABLE IF NOT EXISTS card_progress (
    word TEXT PRIMARY KEY REFERENCES cards(word) ON DELETE CASCADE,
    completed INTEGER NOT NULL CHECK(completed BETWEEN 1 AND 4)
  )`)
  // Keep the existing completed levels intact, including on older databases.
  db.exec(`CREATE TABLE IF NOT EXISTS practice_wins (
    word TEXT PRIMARY KEY REFERENCES cards(word) ON DELETE CASCADE,
    wins INTEGER NOT NULL CHECK(wins BETWEEN 1 AND 2)
  );
  CREATE TEMP VIEW progress AS
    SELECT word, coalesce(completed,0) AS completed, min(coalesce(wins,0),1) AS wins
    FROM cards LEFT JOIN card_progress USING(word) LEFT JOIN practice_wins USING(word)`)
  const progress = db.prepare('SELECT completed, wins FROM progress WHERE word = ?')
  const recordWin = db.prepare('INSERT OR REPLACE INTO practice_wins VALUES (?, ?)')
  const clearWins = db.prepare('DELETE FROM practice_wins WHERE word = ?')
  const advance = db.prepare('INSERT OR REPLACE INTO card_progress VALUES (?, ?)')

  function recordAttempt(word,level,wins,passed) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const current = progress.get(word)
      // Only credit the exact step shown when this exercise started.
      if (level === current.completed + 1 && wins === current.wins) {
        if (!passed) clearWins.run(word)
        else if (wins === 1) {
          advance.run(word,level)
          clearWins.run(word)
        } else recordWin.run(word,1)
      }
      const result = progress.get(word)
      db.exec('COMMIT')
      return result
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }

  async function saveProgress(req,res) {
    if (req.method !== 'PUT') return res.writeHead(405).end()
    if (req.headers['content-type'] !== 'application/json' ||
        (req.headers.origin && req.headers.origin !== 'http://' + req.headers.host)) {
      return res.writeHead(403).end()
    }
    let body = ''
    try {
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body += chunk
        if (body.length > 65536) return res.writeHead(413).end()
      }
      const {word, archived, level, wins, mistakes} = JSON.parse(body)
      if (!valid(word)) return res.writeHead(400).end()
      if (!exists.get(word)) return res.writeHead(404).end()
      if (req.url === '/completions') {
        if (!Number.isInteger(level) || level < 1 || level > 4) return res.writeHead(400).end()
        if (!Number.isInteger(wins) || wins < 0 || wins > 1 ||
            !Number.isInteger(mistakes) || mistakes < 0) {
          return res.writeHead(400).end()
        }
        const passed = mistakes <= mistakeLimit(word)
        const result = recordAttempt(word,level,wins,passed)
        if (result.completed < level-1 || (passed && result.completed === level-1 && result.wins <= wins)) {
          return res.writeHead(409).end()
        }
        res.setHeader('Content-Type','application/json')
        return res.end(JSON.stringify(result))
      } else {
        if (typeof archived !== 'boolean') return res.writeHead(400).end()
        if (archived && progress.get(word)?.completed !== 4) {
          const alreadyArchived = db.prepare('SELECT 1 FROM archive WHERE word=?').get(word)
          if (!alreadyArchived) return res.writeHead(409).end()
        }
        const change = archived ? archive : restore
        change.run(word)
      }
      res.writeHead(204).end()
    } catch (error) {
      res.writeHead(error.code === 'ERR_SQLITE_ERROR' ? 500 : 400).end()
    }
  }

  const files = {'/':'index.html','/app.mjs':'app.mjs','/logic.mjs':'logic.mjs','/style.css':'style.css','/progress.png':'progress.png'}
  const port = Number(process.env.PORT || 3000)
  createServer((req,res)=>{
    if (req.headers.host !== '127.0.0.1:'+port && req.headers.host !== 'localhost:'+port) return res.writeHead(403).end()
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; media-src data:; frame-ancestors 'none'")
    if (['/archive','/completions'].includes(req.url)) return saveProgress(req,res)
    if (req.url === '/cards' || req.url === '/decks') {
      res.setHeader('Content-Type','application/json')
      const decks = {working: [], archive: []}
      for (const row of listCards.iterate()) {
        const deck = row.archived ? decks.archive : decks.working
        deck.push(JSON.parse(row.content))
      }
      if (req.url === '/cards') return res.end(JSON.stringify(decks.working))
      decks.progress = db.prepare('SELECT * FROM progress WHERE completed > 0 OR wins > 0').all()
      return res.end(JSON.stringify(decks))
    }
    if (!Object.hasOwn(files,req.url)) return res.writeHead(404).end()
    const file = files[req.url]
    const types = {'.html':'text/html', '.mjs':'text/javascript', '.css':'text/css', '.png':'image/png'}
    const type = types[extname(file)]
    res.setHeader('Content-Type', type.startsWith('text/') ? type + '; charset=utf-8' : type)
    res.end(readFileSync('public/'+file))
  }).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port))
} else {
  console.error('Use serve, add "phrase" ..., pending or import path.json or import directory')
  process.exitCode = 1
}
