export const clone = v => JSON.parse(JSON.stringify(v))
export const escapeHTML = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const px = v => Number(v || 0) + 'px'
const color = v => /^(#[a-f0-9]{3,8}|none|transparent)$/i.test(v || '') ? v : '#ffffff'
export function legacyToComponents(doc) {
  if (!Array.isArray(doc.elements) || !doc.viewport || !Number.isFinite(doc.viewport.width) || !Number.isFinite(doc.viewport.height) || doc.viewport.width <= 0 || doc.viewport.height <= 0 || doc.elements.length > 5000) throw Error('Invalid legacy UILS')
  const ids = new Set()
  const root = {tagName:'main', name:doc.project || 'Imported screen', attributes:{'data-uils-root':'true'}, style:{position:'relative',width:px(doc.viewport.width),height:px(doc.viewport.height),background:'#fff'}, components:[]}
  for (const e of doc.elements) {
    if (typeof e.id !== 'string' || ids.has(e.id) || !['rect','text','line'].includes(e.type) || !Number.isFinite(e.x) || !Number.isFinite(e.y)) throw Error('Invalid layer')
    ids.add(e.id)
    const style={position:'absolute',left:px(e.x),top:px(e.type==='text'?e.y-(e.font_size||18):e.y),display:e.visible===false?'none':'block'}
    let item={tagName:'div',name:e.id,attributes:{'data-uils-id':e.id},style,resizable:true,dragMode:'absolute',originalLayer:clone(e)}
    if(e.type==='text') Object.assign(item,{type:'text',components:escapeHTML(e.text),style:{...style,'font-family':'Arial, sans-serif','font-size':px(e.font_size||18),'font-weight':String(e.font_weight||400),color:color(e.fill),'white-space':'pre-wrap'}})
    else Object.assign(style,{width:px(e.width),height:px(e.type==='line'?1:e.height),background:color(e.type==='line'?e.stroke:e.fill),'border-radius':px(e.radius),border:e.type==='line'||e.stroke==='none'?'none':px(e.stroke_width||0)+' solid '+color(e.stroke),'box-sizing':'border-box'})
    root.components.push(item)
  }
  return root
}
export function changeSet(before, after) {
  const a=new Map(before.map(e=>[e.id,e])), b=new Map(after.map(e=>[e.id,e]))
  return [...before.filter(e=>!b.has(e.id)).map(e=>({op:'remove',id:e.id,before:e})),...after.flatMap(e=>!a.has(e.id)?[{op:'add',id:e.id,after:e}]:[...new Set([...Object.keys(a.get(e.id)),...Object.keys(e)])].filter(k=>JSON.stringify(a.get(e.id)[k])!==JSON.stringify(e[k])).map(k=>({op:'replace',id:e.id,property:k,before:a.get(e.id)[k],after:e[k]})))]
}
export function legacySVG(doc){
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+doc.viewport.width+'" height="'+doc.viewport.height+'" viewBox="0 0 '+doc.viewport.width+' '+doc.viewport.height+'">'+doc.elements.filter(e=>e.visible!==false).map(e=>{
    const id=escapeHTML(e.id),x=Number(e.x),y=Number(e.y)
    const shape=e.type==='text'?'<text x="'+x+'" y="'+y+'" font-family="Arial" font-size="'+Number(e.font_size||18)+'" font-weight="'+Number(e.font_weight||400)+'" fill="'+color(e.fill)+'">'+escapeHTML(e.text)+'</text>':e.type==='line'?'<line x1="'+x+'" y1="'+y+'" x2="'+(x+Number(e.width))+'" y2="'+y+'" stroke="'+color(e.stroke)+'"/>':'<rect x="'+x+'" y="'+y+'" width="'+Number(e.width)+'" height="'+Number(e.height)+'" rx="'+Number(e.radius||0)+'" fill="'+color(e.fill)+'" stroke="'+color(e.stroke)+'" stroke-width="'+Number(e.stroke_width||0)+'"/>'
    return '<g id="'+id+'">'+shape+'</g>'
  }).join('')+'</svg>'
}
