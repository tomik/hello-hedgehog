import test from 'node:test'
import assert from 'node:assert/strict'
import {mistakeLimit,check,letters,remaining,shuffle} from './public/logic.mjs'

test('only a complete match succeeds',()=>{
  assert.deepEqual(check('abc','axc'),{count:1,error:true,done:false})
  assert.equal(check('abc','ab').done,false)
  assert.equal(check('abc','abcd').done,false)
  assert.equal(check('abc','ABC').done,true)
})
test('accent normalization, apostrophes and spaces',()=>{
  assert.equal(check("é’x y","E\u0301'x y").done,true)
  assert.equal(check("é’x y","e'x y").done,true)
  assert.equal(check("é’x y","é'xy").done,false)
})
test('shuffle keeps spaces and shuffles each word separately',()=>{
  assert.equal(shuffle('ab  c dé').join(''),'ba  c éd')
  assert.deepEqual(shuffle('x'),['x'])
})
test('hyphens separate shuffled groups and stay visible after typing',()=>{
  const pool=shuffle('ab-ba cd')
  assert.equal(pool.join(''),'ba-ab dc')
  assert.deepEqual(remaining(pool,letters('ab-b')),['','','-','a','',' ','d','c'])
  assert.equal(shuffle('ab‐cd‑ef').join(''),'ba‐dc‑fe')
})
test('using repeated letters leaves gaps in the same word and supports backspace',()=>{
  const pool=letters('aba ba')
  assert.deepEqual(remaining(pool,letters('aab a')),['','','',' ','b',''])
  assert.deepEqual(remaining(pool,letters('a')),['','b','a',' ','b','a'])
  assert.equal(pool.join(''),'aba ba')
})
test('simple accepts plain letters or correct accents, strict requires accents',()=>{
  const target='àâçéèêëîïôùûüÿ'
  const plain='aaceeeeiiouuuy'
  assert.equal(check(target,plain,'strict').done,false)
  assert.equal(check(target,plain.toUpperCase()).done,true)
  assert.equal(check(target,target,'simple').done,true)
  assert.equal(check('é','è','simple').done,false)
  assert.equal(check('ç x','cx','simple').done,false)
})
test('simple counts original accented tiles and reports the first error',()=>{
  const word='ééx'
  const result=check(word,'ez','simple')
  assert.deepEqual(result,{count:1,error:true,done:false})
  assert.deepEqual(remaining(letters(word),letters(word).slice(0,result.count)),['','é','x'])
  assert.equal(check(word,'eéx','simple').done,true)
})

test('one mistake per seven letters, excluding punctuation and spaces', () => {
  for (const [word,limit] of [['abcdef',0],['abc-de f!',0],['abcdefé',1],
    ['abcdefe\u0301',1],['abcdefghijklm',1],['abcdefg hijklmn',2]]) {
    assert.equal(mistakeLimit(word),limit)
  }
})
