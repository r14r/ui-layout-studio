import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { bounds, offsetStyle, pixels, groupMediaStudio } from '../app/editor/groups.mjs'
import { legacyToComponents } from '../app/editor/uils.mjs'
const example=JSON.parse(readFileSync(new URL('../../examples/mediastudio/mediastudio-download.uils.json',import.meta.url)))
test('group bounds and offset preserve pixel positions',()=>{
 const r=bounds([{x:10,y:20,width:30,height:40},{x:100,y:5,width:10,height:20}])
 assert.deepEqual(r,{x:10,y:5,width:100,height:55})
 const style={position:'absolute',left:'100px',top:'5px',color:'red'}
 assert.deepEqual(offsetStyle(offsetStyle(style,-r.x,-r.y),r.x,r.y),style)
 assert.throws(()=>pixels('50%'))
})
test('example hierarchy preserves all layer order and absolute geometry',()=>{
 const root=groupMediaStudio(legacyToComponents(example)), flat=[]
 const walk=(c,x=0,y=0)=>{
   if(c.attributes['data-uils-group']){x+=pixels(c.style.left);y+=pixels(c.style.top);c.components.forEach(child=>walk(child,x,y))}
   else flat.push([c.attributes['data-uils-id'],x+pixels(c.style.left),y+pixels(c.style.top)])
 }
 root.components.forEach(c=>walk(c))
 assert.deepEqual(flat,example.elements.map(e=>[e.id,e.x,e.type==='text'?e.y-(e.font_size||18):e.y]))
 const right=root.components.find(c=>c.name==='Right column')
 assert.equal(right.components.filter(c=>c.attributes['data-uils-group']).length,2)
})
test('nested group translation moves all descendants by the same amount',()=>{
 const root=groupMediaStudio(legacyToComponents(example))
 const right=root.components.find(c=>c.name==='Right column')
 const settings=right.components.find(c=>c.name==='Settings card')
 const child=settings.components[0]
 const absolute=()=>[right,settings,child].reduce(([x,y],c)=>[x+pixels(c.style.left),y+pixels(c.style.top)],[0,0])
 const before=absolute()
 right.style=offsetStyle(right.style,48,-12)
 assert.deepEqual(absolute(),[before[0]+48,before[1]-12])
})
