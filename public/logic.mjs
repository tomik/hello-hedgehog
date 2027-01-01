const split = new Intl.Segmenter('fr',{granularity:'grapheme'})
export const letters = text => Array.from(split.segment(text.normalize()), part=>part.segment)
export function check(word, input, mode='simple') {
  const target = letters(word)
  const typed = letters(input.replaceAll('’',"'").toLowerCase())
  let count = 0
  while (count < target.length && count < typed.length) {
    const expected = target[count].toLowerCase().replaceAll('’',"'")
    const plain = mode === 'simple' ? expected.normalize('NFD').replace(/\p{M}/gu,'') : expected
    if (typed[count] !== expected && typed[count] !== plain) break
    count++
  }
  const error = typed.length > count
  return {count,error,done:!error && count === target.length}
}
export function shuffleInPlace(items) {
  for(let i=items.length-1;i>0;i--){
    const j = Math.floor(Math.random()*(i+1))
    ;[items[i],items[j]]=[items[j],items[i]]
  }
}
const separator = /([ ‐‑-])/
export const isSeparator = char => separator.test(char)
export function shuffle(phrase) {
  return phrase.split(separator).flatMap(word=>{
    const items = letters(word)
    shuffleInPlace(items)
    if(items.length > 1 && items.join('') === word.normalize()) {
      items.push(items.shift())
    }
    return items
  })
}

export function remaining(pool,prefix) {
  const result = pool.slice()
  let wordStart = 0
  prefix.forEach((letter,position)=>{
    if(isSeparator(letter)) {
      wordStart = position + 1
      return
    }
    const index = result.indexOf(letter,wordStart)
    if(index >= 0) result[index] = ''
  })
  return result
}

export function mistakeLimit(word) {
  return Math.floor(letters(word).filter(char => /\p{L}/u.test(char)).length / 7)
}

// Older cards have no part-of-speech metadata. Prefer explicit grammatical cues.
function kind({word,translation,note=""}) {
  if (/^to\s/i.test(translation)) return 'verb'
  if (/^(?:(?:le|la|les|un|une|des)\s|l['’])/i.test(word) ||
      /^(the|an?)\s/i.test(translation) && !word.includes(' ')) return 'noun'
  if (/\s/.test(word)) return 'phrase'
  if (/is (?:a )?(?:masculine|feminine)\b(?! (?:form|plural))|plural of (?:le|la|un|une) |^(?:un|une|le|la) /i.test(note)) return 'noun'
  if (/present[- ]tense|imparfait|future of|imperative|tu form|participle/i.test(note)) return 'conjugated'
  if (/adjective|feminine form|same (?:form|spelling) for/i.test(note) ||
      /(ables?|ibles?|ique|eux|euse|ée?|ant)$/i.test(word) ||
      /(?:y|ful|ous|ive|worthy|ified)\b/i.test(translation.split('/')[0].trim())) return 'adjective'
  return 'word'
}

function meanings(card) {
  return card.translation.toLowerCase().normalize().split(/[/;]/)
    .map(s=>s.trim().replace(/^(the|an?)\s+/, '').replace(/[^\p{L}\p{N}]+/gu,''))
    .filter(Boolean)
}

export function translationOptions(target, deck) {
  const type = kind(target)
  const keys = new Set(meanings(target))
  const candidates = deck.filter(card=>card.word !== target.word)
    .map(card=>({card, keys:meanings(card), type:kind(card)}))
    .filter(item=>item.keys.length && !item.keys.some(key=>keys.has(key)))
  shuffleInPlace(candidates)
  const rank = item=>item.type === type ? 0 :
    (item.type === 'phrase') === (type === 'phrase') ? 1 : 2
  candidates.sort((a,b)=>rank(a)-rank(b))
  // Check pairs so that one multi-meaning card cannot block two usable choices.
  let pair, best = Infinity
  for (const first of candidates) {
    if (rank(first)*2 >= best) break
    const second = candidates.find(other=>!other.keys.some(k=>first.keys.includes(k)))
    if (second && rank(first)+rank(second)<best) {
      best = rank(first)+rank(second)
      pair = [target,first.card,second.card]
    }
  }
  if (!pair) return []
  shuffleInPlace(pair)
  return pair
}

export function translationRound(deck) {
  const shuffled = deck.slice()
  shuffleInPlace(shuffled)
  const round = []
  for (const card of shuffled) {
    const choices = translationOptions(card,deck)
    if (choices.length) round.push({card,choices})
    if (round.length === 12) break
  }
  return round
}
