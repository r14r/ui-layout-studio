import { Schema, DOMParser, DOMSerializer } from 'prosemirror-model'
import { schema as basic } from 'prosemirror-schema-basic'
import { addListNodes, wrapInList } from 'prosemirror-schema-list'
import { EditorState } from 'prosemirror-state'
import { EditorView } from 'prosemirror-view'
import { baseKeymap, toggleMark, setBlockType } from 'prosemirror-commands'
import { history, undo, redo } from 'prosemirror-history'
import { keymap } from 'prosemirror-keymap'

const inline = new Schema({nodes:{doc:{content:'inline*'},text:{group:'inline'},hard_break:basic.spec.nodes.get('hard_break')},marks:basic.spec.marks})
const block = new Schema({nodes:addListNodes(basic.spec.nodes,'paragraph block*','block'),marks:basic.spec.marks})
export function installRTE(editor, onActive) {
  let active=null
  function html(view) {
    const doc=view.dom.ownerDocument, box=doc.createElement('div')
    box.append(DOMSerializer.fromSchema(view.state.schema).serializeFragment(view.state.doc.content,{document:doc}))
    return box.innerHTML
  }
  editor.setCustomRte({
    enable(el, existing) {
      if(existing && !existing.isDestroyed){existing.focus();return existing}
      const schema=/^(P|H[1-6]|SPAN|BUTTON|LABEL|A)$/.test(el.tagName)||el.dataset.uilsId?inline:block
      const doc=DOMParser.fromSchema(schema).parse(el)
      el.replaceChildren()
      el.contentEditable='false'
      const view=new EditorView(el,{state:EditorState.create({doc,plugins:[history(),keymap({'Mod-z':undo,'Mod-Shift-z':redo,'Mod-y':redo,'Mod-b':toggleMark(schema.marks.strong),'Mod-i':toggleMark(schema.marks.em)}),keymap(baseKeymap)]})})
      active=view;onActive(true);view.focus();return view
    },
    getContent(el,view){return view&&!view.isDestroyed?html(view):el.innerHTML},
    disable(el,view){if(view&&!view.isDestroyed){const content=html(view);view.destroy();el.innerHTML=content}el.contentEditable='false';active=null;onActive(false)},
    destroy(view){if(view&&!view.isDestroyed)view.destroy();active=null;onActive(false)}
  })
  return (command)=>{
    if(!active||active.isDestroyed)return
    const {state,dispatch}=active, {marks,nodes}=state.schema
    const commands={bold:toggleMark(marks.strong),italic:toggleMark(marks.em),code:toggleMark(marks.code),undo,redo}
    if(nodes.bullet_list)commands.list=wrapInList(nodes.bullet_list)
    if(nodes.heading)commands.heading=setBlockType(nodes.heading,{level:2})
    commands[command]?.(state,dispatch);active.focus()
  }
}
