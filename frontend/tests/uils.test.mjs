import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { legacyToComponents, changeSet, legacySVG } from '../app/editor/uils.mjs'
const example=JSON.parse(readFileSync(new URL('../../examples/mediastudio/mediastudio-download.uils.json',import.meta.url)))
test('all legacy layers retain order, identifiers and coordinate metadata',()=>{
 const root=legacyToComponents(example)
 assert.equal(root.components.length,example.elements.length)
 assert.equal(root.style.width,'2048px')
 root.components.forEach((c,i)=>{assert.equal(c.attributes['data-uils-id'],example.elements[i].id);assert.deepEqual(c.originalLayer,example.elements[i])})
})
test('invalid legacy documents rejected',()=>{
 assert.throws(()=>legacyToComponents({...example,viewport:{width:-1,height:12}}))
 assert.throws(()=>legacyToComponents({...example,elements:[example.elements[0],example.elements[0]]}))
})
test('changes distinguish removed, added and updated layers',()=>{
 assert.deepEqual(changeSet([{id:'a',x:1},{id:'b'}],[{id:'a',x:2},{id:'c'}]).map(x=>x.op),['remove','replace','add'])
})
test('SVG preserves editable shapes and escapes text',()=>{
 const svg=legacySVG({...example,elements:[{id:'test',type:'text',x:1,y:2,text:'<script>&',fill:'#fff'}]})
 assert.match(svg,/&lt;script&gt;&amp;/);assert.doesNotMatch(svg,/<script>/)
})
