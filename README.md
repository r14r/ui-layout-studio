# UI Layout Studio

An initial working UI editor for imported interface reconstructions. The first example recreates the supplied **MediaStudio → Download Video** screenshot as 85 separate editable SVG shapes and text layers.

## Run (standard Python 3, no dependencies)

```bash
python3 backend/server.py --host 127.0.0.1 --port 8765
# Open http://127.0.0.1:8765
```

Or use `just studio` from the repository after installing the changes. Select layers in the left panel, drag elements on the canvas, change properties on the right, undo/redo and export JSON, SVG or AI Changes JSON. Import a previously exported UILS JSON to keep editing.

## Example files

- `examples/mediastudio/mediastudio-download.svg`: vector reconstruction with editable groups, native text and shapes, no embedded screenshot.
- `examples/mediastudio/mediastudio-download.uils.json`: structured UILS layout for the browser editor.
- `examples/mediastudio/mediastudio-download.figcraft`: **generated with FigCraft CLI only** when installed (not checked in until validated).

The screenshot is an image, not a DOM dump: event handlers, source paths and original responsive rules cannot be inferred. The vector recreation preserves the main interface visually but simplifies some icons. AI/DOM importers, source mapping, FastAPI APIs and Nuxt UI migration are planned work; this MVP deliberately has no stub integrations that pretend to work.

## Convert the SVG into a genuine FigCraft file

FigCraft's official CLI documents the conversion command:

```bash
figcraft-cli convert examples/mediastudio/mediastudio-download.svg examples/mediastudio/mediastudio-download.figcraft
figcraft-cli info examples/mediastudio/mediastudio-download.figcraft
```

or use the safe bridge:

```bash
python3 figcraft_bridge.py examples/mediastudio/mediastudio-download.svg examples/mediastudio/mediastudio-download.figcraft
```

The original SVG may be opened directly in FigCraft, which imports groups, shapes, text and paths as editable layers. A `.figcraft` is a native document and **must not** be created by renaming an SVG or using an undocumented imitation. Conversion requires a locally installed FigCraft CLI. Source: https://github.com/storytold/figcraft/blob/main/docs/cli.md

## Tests

```bash
python3 -m pytest -q tests
```

The application uses a minimal Python HTTP server plus vanilla frontend for a dependency-free first iteration; a Nuxt 4 + Nuxt UI frontend and FastAPI backend are natural next steps. The existing Jekyll docs site under `docs/` should remain in the repository.