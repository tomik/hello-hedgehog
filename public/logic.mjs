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
