// Groups are real parent components, not overlays or duplicated elements.
export function pixels(value) {
  if (!/^-?(?:\d+\.?\d*|\.\d+)px$/.test(String(value))) throw Error('Grouping requires pixel-positioned elements')
  return parseFloat(value)
}
const px = n => n + 'px'
export function bounds(rects) {
  if (!rects.length || rects.some(r => ![r.x,r.y,r.width,r.height].every(Number.isFinite))) throw Error('Invalid group bounds')
  const x=Math.min(...rects.map(r=>r.x)), y=Math.min(...rects.map(r=>r.y))
  return {x,y,width:Math.max(1,...rects.map(r=>r.x+r.width-x)),height:Math.max(1,...rects.map(r=>r.y+r.height-y))}
}
export function groupDefinition(name, r) {
  return {tagName:'div',name,attributes:{'data-uils-group':'true'},style:{position:'absolute',left:px(r.x),top:px(r.y),width:px(r.width),height:px(r.height)},dragMode:'absolute',droppable:true,resizable:false,components:[]}
}
export function offsetStyle(style, x, y) {
  if(style.position!=='absolute') throw Error('Grouping requires absolute positioning')
  return {...style,left:px(pixels(style.left)+x),top:px(pixels(style.top)+y)}
}
export function isGroup(c) { return c?.getAttributes()['data-uils-group']==='true' }
export function groupSelection(editor, name='Group') {
  const items=editor.getSelectedAll()
  if(items.length<2) throw Error('Select at least two sibling layers (Ctrl/Cmd-click)')
  const parent=items[0].parent()
  if(!parent || items.some(c=>c.parent()!==parent || c.getAttributes()['data-uils-root'])) throw Error('Select sibling layers in the same container')
  const siblings=parent.components().models
  const ordered=items.slice().sort((a,b)=>siblings.indexOf(a)-siblings.indexOf(b))
  const at=siblings.indexOf(ordered[0])
  if(ordered.some((c,i)=>siblings[at+i]!==c)) throw Error('Select adjacent layers to preserve stacking order')
  const rects=ordered.map(c=>{
    const s=c.getStyle(), el=c.getEl()
    if(s.position!=='absolute'||!el) throw Error('Select absolute-positioned layers')
    return {x:pixels(s.left),y:pixels(s.top),width:el.offsetWidth,height:el.offsetHeight}
  })
  const r=bounds(rects), group=parent.append(groupDefinition(name,r),{at})[0]
  for(const c of ordered){const style=offsetStyle(c.getStyle(),-r.x,-r.y);c.move(group);c.setStyle(style)}
  editor.select(group)
  return group
}
export function ungroupSelection(editor) {
  const group=editor.getSelected()
  if(!isGroup(group)) throw Error('Select a group first')
  const parent=group.parent(), at=parent.components().models.indexOf(group), s=group.getStyle()
  const children=group.components().models.slice()
  const styles=children.map(c=>offsetStyle(c.getStyle(),pixels(s.left),pixels(s.top)))
  children.forEach((c,i)=>{c.move(parent,{at:at+i});c.setStyle(styles[i])})
  group.remove()
  editor.select(children[0]||parent)
}

// Explicit semantic grouping for the supplied screenshot; no heuristics on other files.
export function groupMediaStudio(root) {
  const groupRange=(parent,name,first,last)=>{
    const children=parent.components
    const i=children.findIndex(c=>c.attributes['data-uils-id']===first)
    const j=children.findIndex(c=>c.attributes['data-uils-id']===last)
    if(i<0||j<i)return null
    const members=children.slice(i,j+1)
    const rects=members.map(c=>{
      const s=c.style,e=c.originalLayer
      return {x:pixels(s.left),y:pixels(s.top),width:e.type==='text'?Math.max(1,String(e.text).length*(e.font_size||18)*0.6):pixels(s.width),height:e.type==='text'?(e.font_size||18)*1.2:pixels(s.height)}
    })
    const r=bounds(rects), group=groupDefinition(name,r)
    group.components=members.map(c=>({...c,style:offsetStyle(c.style,-r.x,-r.y)}))
    children.splice(i,members.length,group)
    return group
  }
  groupRange(root,'Sidebar','sidebar','nav-icon-20')
  groupRange(root,'Back button','back-button','back-label')
  groupRange(root,'Page header','page-header','page-description-2')
  groupRange(root,'Source card','source-card','source-help')
  const right=groupRange(root,'Right column','right-container','dependency-2')
  if(right){
    groupRange(right,'Settings card','settings-card','checkbox-label-3')
    groupRange(right,'Download card','download-card','dependency-2')
  }
  return root
}
