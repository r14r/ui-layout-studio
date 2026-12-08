"""Local Studio project API. Project identifiers never resolve to arbitrary paths."""
import json
import os
import re
from pathlib import Path
from tempfile import NamedTemporaryFile
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse

ROOT = Path(__file__).resolve().parents[1]
DATA = Path(os.environ.get("UILS_DATA_DIR", ROOT / "data" / "projects"))
EXAMPLE = ROOT / "examples/mediastudio/mediastudio-download.uils.json"
app = FastAPI(title="UI Layout Studio")

@app.get("/api/health")
def health():
    return {"status": "ok"}

@app.get("/api/example")
def example():
    return json.loads(EXAMPLE.read_text())

@app.get("/api/example/figcraft")
def figcraft():
    return FileResponse(EXAMPLE.with_suffix("").with_suffix(".figcraft"), filename="mediastudio-download.figcraft")

def project_path(name):
    if not re.fullmatch(r"[a-zA-Z0-9_-]{1,80}", name):
        raise HTTPException(400, "Invalid project ID")
    return DATA / (name + ".json")

@app.get("/api/projects")
def projects():
    return sorted(p.stem for p in DATA.glob("*.json"))

@app.get("/api/projects/{name}")
def load(name: str):
    path = project_path(name)
    if not path.is_file():
        raise HTTPException(404, "Project not found")
    return json.loads(path.read_text())

@app.put("/api/projects/{name}")
async def save(name: str, request: Request):
    path = project_path(name)
    raw = bytearray()
    async for chunk in request.stream():
        raw.extend(chunk)
        if len(raw) > 10_000_000:
            raise HTTPException(413, "Project exceeds 10 MB")
    try:
        data = json.loads(raw)
    except ValueError:
        raise HTTPException(400, "Invalid JSON")
    if not isinstance(data, dict) or not isinstance(data.get("grapesjsProject"), dict):
        raise HTTPException(422, "Expected UILS project envelope")
    DATA.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=DATA, delete=False) as f:
        f.write(json.dumps(data, ensure_ascii=False).encode())
        tmp = Path(f.name)
    tmp.replace(path)
    return {"id": name}
