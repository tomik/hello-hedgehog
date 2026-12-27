import test from 'node:test'
import assert from 'node:assert/strict'
import {check,letters,remaining,shuffle} from './public/logic.mjs'

test('only a complete match succeeds',()=>{
  assert.deepEqual(check('abc','axc'),{count:1,error:true,done:false})
  assert.equal(check('abc','ab').done,false)
  assert.equal(check('abc','abcd').done,false)
  assert.equal(check('abc','ABC').done,true)
})
test('accent normalization, apostrophes and spaces',()=>{
  assert.equal(check("é’x y","E\u0301'x y").done,true)
  assert.equal(check("é’x y","e'x y").done,false)
  assert.equal(check("é’x y","é'xy").done,false)
})
test('shuffled letters retain duplicates and exclude spaces',()=>{
  const pool=shuffle('aa b')
  assert.deepEqual(pool.slice().sort(),['a','a','b'])
  assert.notEqual(pool.join(''),'aab')
  assert.deepEqual(remaining(pool,letters('a ')).sort(),['a','b'])
  assert.equal(pool.length,3)
})
