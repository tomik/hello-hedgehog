const split = new Intl.Segmenter('fr',{granularity:'grapheme'})
export const letters = text => Array.from(split.segment(text.normalize()), part=>part.segment)
export function check(word, input) {
  const target = letters(word)
  const typed = letters(input.replaceAll('’',"'").toLowerCase())
  let count = 0
  while (count < target.length && target[count].toLowerCase().replaceAll('’',"'") === typed[count]) count++
  const error = typed.length > count
  return {count,error,done:!error && count === target.length}
}
export function shuffle(word) {
  const items = letters(word).filter(c=>c.trim())
  for(let i=items.length-1;i>0;i--){
    const j = Math.floor(Math.random()*(i+1))
    ;[items[i],items[j]]=[items[j],items[i]]
  }
  if(items.length>1 && items.join('')===word.replaceAll(' ','')) items.push(items.shift())
  return items
}
export function remaining(pool,prefix) {
  const result = pool.slice()
  for (const letter of prefix) {
    const index = result.indexOf(letter)
    if(index>=0) result.splice(index,1)
  }
  return result
}
