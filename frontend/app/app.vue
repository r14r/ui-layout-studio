<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { groupSelection, ungroupSelection, isGroup, pixels, groupMediaStudio } from './editor/groups.mjs'
import { legacyToComponents, clone, changeSet, legacySVG } from './editor/uils.mjs'

const canvas=ref(), layers=ref(), blocks=ref(), styles=ref(), traits=ref()
const leftTab=ref('Layers'), rightTab=ref('Styles'), device=ref('Desktop'), zoom=ref(50)
const leftWidth=ref(260), rightWidth=ref(300), selected=ref('Nothing selected'), status=ref('Starting editor…')
const activeText=ref(false), projectName=ref('mediastudio'), projects=ref([]), file=ref(), preview=ref(false)
const showHierarchy=ref(false), selectionCount=ref(0), selectedGroup=ref(false)
let editor, original, rte, purifier, resizeCleanup
const devices=[{id:'Desktop',name:'Desktop',width:''},{id:'Tablet',name:'Tablet',width:'768px',widthMedia:'992px'},{id:'Mobile',name:'Mobile',width:'375px',widthMedia:'480px'}]
const sectors=[
 {name:'Layout',open:true,buildProps:['display','flex-direction','justify-content','align-items','gap','grid-template-columns']},
 {name:'Size & position',open:true,buildProps:['position','top','left','right','bottom','width','height','min-width','max-width','z-index']},
 {name:'Spacing',buildProps:['margin','padding']},
 {name:'Typography',buildProps:['font-family','font-size','font-weight','line-height','letter-spacing','color','text-align']},
 {name:'Appearance',buildProps:['background-color','border','border-radius','box-shadow','opacity'] }]
function updateSelection(){const c=editor.getSelected();selected.value=c?.getName()||'Nothing selected';selectionCount.value=editor.getSelectedAll().length;selectedGroup.value=isGroup(c)}
function groupAction(ungroup=false){try{if(activeText.value||preview.value)return;ungroup?ungroupSelection(editor):groupSelection(editor);updateSelection();status.value=ungroup?'Group dissolved':'Layers grouped'}catch(e){error(e)}}
function applyHierarchy(){
 const doc=editor?.Canvas.getDocument();if(!doc?.head)return
 let style=doc.getElementById('uils-hierarchy-view')
 if(!style){style=doc.createElement('style');style.id='uils-hierarchy-view';doc.head.append(style)}
 style.textContent=showHierarchy.value&&!preview.value?'[data-uils-group], [data-uils-root], [data-gjs-type]:not([data-gjs-type="textnode"]):has(> [data-gjs-type]) {outline:1px dashed #6366f1 !important;outline-offset:-1px;} [data-uils-group]{outline:2px dashed #6366f1 !important;}':''
}
function error(e){status.value=e.message||String(e)}
function startResize(e,side){
 e.preventDefault();const start=e.clientX, initial=side==='left'?leftWidth.value:rightWidth.value
 const move=ev=>{const width=Math.max(180,Math.min(440,initial+(ev.clientX-start)*(side==='left'?1:-1)));if(side==='left')leftWidth.value=width;else rightWidth.value=width}
 const end=()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);resizeCleanup=null}
 resizeCleanup?.();resizeCleanup=end;window.addEventListener('pointermove',move);window.addEventListener('pointerup',end)
}
function load(data, groupExample=false){
 if(data.grapesjsProject){validateProject(data.grapesjsProject);editor.loadProjectData(data.grapesjsProject);original=data.originalLegacy||null;editor.UndoManager.clear()}
 else {original=clone(data);editor.setStyle('');editor.setComponents(groupExample?groupMediaStudio(legacyToComponents(data)):legacyToComponents(data));editor.UndoManager.clear()}
 status.value='Project loaded';editor.select(null);updateSelection();applyHierarchy()
}
// Project files are local, but never execute imported component scripts or event attributes.
function validateProject(data){
 let count=0
 function walk(v,depth=0){
  if(depth>100||++count>200000)throw Error('Project too complex')
  if(typeof v==='string'&&/<\s*(script|iframe|object|embed)\b|\bon[a-z]+\s*=|javascript\s*:/i.test(v))throw Error('Unsafe project markup')
  if(!v||typeof v!=='object')return
  for(const [k,val] of Object.entries(v)){
   if(/^script(?:-export)?$|^on[a-z]+$/i.test(k)&&val)throw Error('Executable attributes are not allowed')
   if(k==='tagName'&&/^(script|iframe|object|embed)$/i.test(val))throw Error('Unsafe component')
   walk(val,depth+1)
  }
 }
 walk(data)
}
function envelope(){return {schema_version:'1.0',name:projectName.value,grapesjsProject:editor.getProjectData(),originalLegacy:original}}
function download(name,content,type='application/json'){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status.value='Exported '+name}
function legacy(){
 if(!original)throw Error('Legacy export requires a legacy source document')
 const elements=[]
 const originalById=new Map(original.elements.map(e=>[e.id,e]))
 const used=new Set()
 const walk=(c,ox=0,oy=0,hidden=false)=>{
  const id=c.getAttributes()['data-uils-id']
  if(id){
   const base=originalById.get(id)
   if(!base||used.has(id))throw Error('Legacy export cannot represent new or duplicated layers')
   used.add(id)
   const s=c.getStyle(), n=(k,f)=>{const v=s[k];if(v==null)return f;if(!/^-?[\d.]+px$/.test(String(v)))throw Error('Legacy export requires pixel geometry: '+id);return parseFloat(v)}
   if(!isGroup(c.parent())&&c.parent()?.getAttributes()['data-uils-root']!=='true')throw Error('Legacy export cannot represent reparented layers')
   const e={...base,x:ox+n('left',base.x),y:oy+n('top',base.y),...(base.visible!==undefined||s.display==='none'||hidden?{visible:!hidden&&s.display!=='none'}:{})}
   if(base.type==='text'){if(c.getEl()?.querySelector('strong,em,code,a,br,p,ul,ol'))throw Error('Legacy export cannot represent rich-text formatting: '+id);e.font_size=n('font-size',base.font_size);e.y+=e.font_size;e.text=c.getEl()?.textContent??base.text;e.font_weight=Number(s['font-weight']||base.font_weight);e.fill=s.color||base.fill}
   else {e.width=n('width',base.width);if(base.type==='rect'){e.height=n('height',base.height);e.radius=n('border-radius',base.radius);e.fill=s['background-color']||s.background||base.fill}else e.stroke=s['background-color']||s.background||base.stroke}
   elements.push(e)
  }else if(isGroup(c)){const s=c.getStyle();if(s.position!=='absolute')throw Error('Legacy export requires absolute group geometry');ox+=pixels(s.left);oy+=pixels(s.top);hidden=hidden||s.display==='none'}else if(c!==editor.getWrapper()&&!c.getAttributes()['data-uils-root']&&!['textnode'].includes(c.get('type'))&&!c.parent()?.getAttributes()['data-uils-id'])throw Error('Legacy export cannot represent newly inserted blocks')
  if(!id)c.components().forEach(child=>walk(child,ox,oy,hidden))
 };walk(editor.getWrapper())
 return {...original,elements}
}
function exportFile(kind){try{
 if(activeText.value)throw Error('Finish editing text before exporting')
 if(kind==='project')download('project.uils.json',JSON.stringify(envelope(),null,2))
 if(kind==='legacy')download('layout.uils.json',JSON.stringify(legacy(),null,2))
 if(kind==='svg')download('layout.svg',legacySVG(legacy()),'image/svg+xml')
 if(kind==='html')download('layout.html','<!doctype html><html><head><meta charset="utf-8"><style>'+editor.getCss()+'</style></head><body>'+editor.getHtml()+'</body></html>','text/html')
 if(kind==='changes'){let data;try{data={schema_version:'0.1.0',changes:changeSet(original?.elements||[],legacy().elements)}}catch{data={schema_version:'1.0',originalLegacy:original,project:editor.getProjectData(),html:editor.getHtml(),css:editor.getCss()}}download('changes.json',JSON.stringify(data,null,2))}
}catch(e){error(e)}}
async function upload(e){try{const f=e.target.files[0];if(!f)return;if(f.size>10000000)throw Error('File too large');if(f.name.endsWith('.html')){editor.setComponents(purifier.sanitize(await f.text(),{FORBID_TAGS:['script','iframe','object','embed','style'],FORBID_ATTR:['srcdoc']}));original=null}else load(JSON.parse(await f.text()))}catch(e){error(e)}finally{e.target.value=''}}
async function save(){try{if(activeText.value)throw Error('Finish editing text first');await $fetch('/api/projects/'+encodeURIComponent(projectName.value),{method:'PUT',body:envelope()});projects.value=await $fetch('/api/projects');status.value='Saved '+projectName.value}catch(e){error(e)}}
async function openProject(name){try{projectName.value=name;load(await $fetch('/api/projects/'+encodeURIComponent(name)))}catch(e){error(e)}}
function setDevice(){editor?.setDevice(device.value)}
function setZoom(){editor?.Canvas.setZoom(Number(zoom.value))}
function togglePreview(){if(!editor)return;preview.value=!preview.value;preview.value?editor.runCommand('preview'):editor.stopCommand('preview');applyHierarchy()}
onMounted(async()=>{
 try{
 const [{default:grapesjs},{installRTE},{default:DOMPurify}]=await Promise.all([import('grapesjs'),import('./editor/rte.js'),import('dompurify')])
 purifier=DOMPurify
 editor=grapesjs.init({container:canvas.value,height:'100%',width:'100%',storageManager:false,panels:{defaults:[]},layerManager:{appendTo:layers.value},blockManager:{appendTo:blocks.value},styleManager:{appendTo:styles.value,sectors},traitManager:{appendTo:traits.value},deviceManager:{devices},canvas:{scripts:[]},allowScripts:false})
 rte=installRTE(editor,v=>activeText.value=v)
 editor.on('component:selected',updateSelection)
 editor.on('component:deselected',updateSelection)
 editor.on('canvas:frame:load',applyHierarchy)
 for(const [id,label,content] of [
 ['container','Container',{tagName:'section',style:{padding:'16px',border:'1px solid #cbd5e1'},components:'Container'}],
 ['columns','Columns',{tagName:'div',style:{display:'flex',gap:'16px'},components:[{tagName:'div',components:'Column 1'},{tagName:'div',components:'Column 2'}]}],
 ['grid','Grid',{tagName:'div',style:{display:'grid','grid-template-columns':'1fr 1fr',gap:'12px'},components:'Grid'}],
 ['heading','Heading',{type:'text',tagName:'h2',components:'Heading'}],['paragraph','Rich text',{type:'text',tagName:'div',components:'<p>Write here</p>'}],
 ['button','Button',{type:'text',tagName:'button',components:'Button',style:{padding:'8px 16px',background:'#2563eb',color:'#fff'}}],
 ['card','Card',{tagName:'section',style:{padding:'20px',border:'1px solid #cbd5e1','border-radius':'8px'},components:[{type:'text',tagName:'h3',components:'Card title'},{type:'text',tagName:'p',components:'Card description'}]}],
 ['input','Input',{tagName:'input',attributes:{placeholder:'Enter text'}}],['textarea','Textarea',{tagName:'textarea',attributes:{placeholder:'Enter text'}}],['checkbox','Checkbox',{tagName:'label',components:[{tagName:'input',attributes:{type:'checkbox'}},' Checkbox']}]
 ])editor.BlockManager.add(id,{label,content,category:['container','columns','grid'].includes(id)?'Layout':'Components'})
 editor.on('load',()=>{setDevice();setZoom();applyHierarchy()})
 load(await $fetch('/api/example'),true);projects.value=await $fetch('/api/projects');setDevice();setZoom()
 }catch(e){error(e)}
})
onBeforeUnmount(()=>{resizeCleanup?.();editor?.destroy()})
</script>
<template>
<UApp>
<div class="studio">
 <header class="topbar"><div class="brand"><span class="brand-mark">▦</span> UI Layout Studio <small>0.2</small></div>
 <div class="actions"><UButton color="neutral" variant="ghost" @click="file.click()">Import</UButton><input ref="file" hidden type="file" accept=".json,.html" @change="upload">
 <UInput v-model="projectName" size="sm" aria-label="Project ID" class="project-input"/><UButton @click="save">Save</UButton>
 <select aria-label="Open project" @change="openProject($event.target.value)"><option disabled selected>Open…</option><option v-for="p in projects" :key="p">{{p}}</option></select>
 <UButton color="neutral" variant="outline" :disabled="activeText" @click="editor?.UndoManager.undo()">Undo</UButton><UButton color="neutral" variant="outline" :disabled="activeText" @click="editor?.UndoManager.redo()">Redo</UButton>
 <label class="hierarchy-toggle"><input type="checkbox" v-model="showHierarchy" @change="applyHierarchy"> Show hierarchy boxes</label>
 <select aria-label="Export format" @change="exportFile($event.target.value); $event.target.selectedIndex=0"><option disabled selected>Export…</option><option value="project">UILS project</option><option value="legacy">Legacy UILS JSON</option><option value="svg">Editable SVG</option><option value="html">HTML / CSS</option><option value="changes">AI changes</option></select>
 </div></header>
 <div class="work" :style="{'--left':leftWidth+'px','--right':rightWidth+'px'}">
 <aside class="panel left"><div class="panel-head"><b>Workspace</b><span class="pill">Design</span></div><div class="tabs"><button v-for="t in ['Layers','Blocks']" :key="t" :class="{active:leftTab===t}" @click="leftTab=t">{{t}}</button></div><div v-if="leftTab==='Layers'" class="group-actions"><UButton size="xs" color="neutral" variant="outline" :disabled="selectionCount<2||activeText||preview" @click="groupAction()">Group</UButton><UButton size="xs" color="neutral" variant="outline" :disabled="!selectedGroup||activeText||preview" @click="groupAction(true)">Ungroup</UButton><small>Ctrl/⌘-click to select layers</small></div><div class="panel-scroll"><div v-show="leftTab==='Layers'" ref="layers"/><div v-show="leftTab==='Blocks'" ref="blocks"/></div></aside>
 <div class="split" role="separator" aria-label="Resize layers" tabindex="0" @pointerdown="startResize($event,'left')" @keydown.left="leftWidth=Math.max(180,leftWidth-10)" @keydown.right="leftWidth=Math.min(440,leftWidth+10)"/>
 <main class="center"><div class="canvas-bar"><select v-model="device" aria-label="Viewport" @change="setDevice"><option v-for="d in devices" :key="d.id">{{d.name}}</option></select><label>Zoom <input v-model.number="zoom" type="range" min="20" max="150" step="5" @input="setZoom"> {{zoom}}%</label><UButton color="neutral" variant="ghost" @click="togglePreview">{{preview?'Edit':'Preview'}}</UButton></div>
 <div v-if="activeText" class="rte-bar"><span>Text editing</span><button v-for="c in ['bold','italic','code','list','heading','undo','redo']" :key="c" @mousedown.prevent @click="rte(c)">{{c}}</button></div>
 <div ref="canvas" class="canvas"/></main>
 <div class="split" role="separator" aria-label="Resize properties" tabindex="0" @pointerdown="startResize($event,'right')" @keydown.left="rightWidth=Math.min(440,rightWidth+10)" @keydown.right="rightWidth=Math.max(180,rightWidth-10)"/>
 <aside class="panel right"><div class="panel-head"><b>Inspector</b></div><div class="selection">{{selected}}</div><div class="tabs"><button v-for="t in ['Styles','Properties']" :key="t" :class="{active:rightTab===t}" @click="rightTab=t">{{t}}</button></div><div class="panel-scroll"><div v-show="rightTab==='Styles'" ref="styles"/><div v-show="rightTab==='Properties'" ref="traits"/></div></aside>
 </div><footer><span role="status">{{status}}</span><a href="/api/example/figcraft" download>Native FigCraft example</a><span>GrapesJS · ProseMirror · UILS</span></footer>
</div>
</UApp>
</template>
