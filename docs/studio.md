---
title: Studio editor
---

# UI Layout Studio P1–P3

## Architecture

- **P1:** Nuxt 4 SPA with Nuxt UI controls, FastAPI local persistence and example endpoints.
- **P2:** Open-source GrapesJS core owns the component tree, selection, drag/drop,
  styles, traits, responsive device manager, canvas iframe and component undo history.
  The surrounding original Studio UI uses independently resizable inspector panels.
- **P3:** ProseMirror custom RTE using GrapesJS setCustomRte; the active text
  node is parsed into a schema and serialized back on blur. ProseMirror owns
  in-session text history; GrapesJS owns component history. No Studio SDK.

## Workflow

1. Open the preloaded MediaStudio example. Select a layer from the left tree or
   canvas; expand the tree to inspect children. Choose Blocks to drag in components.
2. Use the contextual canvas actions to select parent, move, duplicate or delete.
   Edit CSS with Styles, or component traits with Properties.
3. Double-click text to edit in place. The contextual text bar supports bold,
   italic, code, lists and headings (block text only), and undo/redo. Click another
   canvas element to commit before saving/exporting.
4. Resize panels via their separator or keyboard arrow keys, change device
   and zoom, or preview.
5. Save using a local project ID, reopen with the project menu, or download a
   portable project.

## Formats

| Input / output | Compatibility |
|---|---|
| Legacy UILS 0.1 JSON | Import original pixel coordinates and editable text/shapes |
| Studio UILS 1.0 JSON | Full GrapesJS project data plus optional originalLegacy |
| HTML import | Sanitized static markup; not arbitrary executable applications |
| HTML export | Static HTML and CSS; not original source files |
| Legacy UILS / SVG export | For representable legacy layers; no new components or reparented layers |
| AI changes JSON | Legacy field changes if representable, otherwise full project, HTML/CSS and original baseline |
| FigCraft | Existing native example and CLI SVG conversion retained |

Legacy exports are intentionally limited to the old geometry/text model.
Use Studio project JSON and HTML for rich formatting, new blocks, CSS layout
or responsive changes. The screenshot-derived MediaStudio layout is absolute
and does not acquire responsive layout automatically when switching viewports.

## API and deployment

Run FastAPI on port 8766 and Nuxt on 8765; Nuxt proxies /api to FastAPI.
Set UILS_API_URL at Nuxt build time to change the upstream. Set UILS_DATA_DIR
for local JSON storage. The API exposes health, example, example/figcraft,
and list/get/put projects. IDs are restricted and writes atomic.
This is a local single-user editor: there is no authentication, source-code
execution, collaboration or remote deployment security boundary.

Production build: npm run build in frontend, then
PORT=8765 node frontend/.output/server/index.mjs from the repository root.
Keep FastAPI running alongside it.

## Checks

- just studio-test: Python API/example and Node model compatibility tests.
- just studio-build: Nuxt production bundle.
- Browser smoke: install Python playwright, run python -m playwright install chromium,
  start Studio, then python tests/browser_smoke.py.
- Studio CI runs all three; the existing FigCraft and docs workflows remain separate.

References: [GrapesJS](https://grapesjs.com/docs/), [ProseMirror](https://prosemirror.net/docs/),
[Nuxt UI](https://ui.nuxt.com/), [FastAPI](https://fastapi.tiangolo.com/).

## Layout groups

The built-in MediaStudio example opens with Sidebar, Back button, Page header,
Source card and Right column groups. The right column contains nested Settings
and Download groups. Groups are real absolute-positioned parent components:
moving a group moves all descendants. Existing flow-layout containers already
move their children together.

Ctrl/Cmd-click adjacent absolute-positioned sibling layers, then choose Group
in the Layers panel. Select a group and choose Ungroup to restore its children
at their current canvas coordinates. Adjacent selection preserves stacking order.
Use the top-bar **Show hierarchy boxes** checkbox to see dashed container
outlines; the outlines are editor-only and hidden in Preview and exports.
Native project files preserve the hierarchy. Legacy JSON and SVG flatten group
offsets to their original coordinate format (group metadata is not retained).
