import json
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
EXAMPLE = ROOT / "examples/mediastudio"
def test_example():
    data = json.loads((EXAMPLE / "mediastudio-download.uils.json").read_text())
    assert data["viewport"] == {"width": 2048, "height": 1012}
    assert len({e["id"] for e in data["elements"]}) == len(data["elements"])
    assert {"sidebar","page-header","settings-card","download-card"} <= {e["id"] for e in data["elements"]}
def test_svg_editable():
    root = ET.parse(EXAMPLE / "mediastudio-download.svg").getroot()
    ns = {"s":"http://www.w3.org/2000/svg"}
    assert len(root.findall("s:g",ns)) >= 40
    assert root.find(".//s:image",ns) is None
