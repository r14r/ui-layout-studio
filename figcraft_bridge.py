"""Convert an editable design to a genuine native FigCraft document."""
from __future__ import annotations
import argparse
import shutil
import subprocess
from pathlib import Path

def main():
    p = argparse.ArgumentParser()
    p.add_argument("source", type=Path)
    p.add_argument("destination", type=Path)
    args = p.parse_args()
    cli = shutil.which("figcraft-cli")
    if not cli:
        p.error("figcraft-cli not installed: see https://github.com/storytold/figcraft")
    if not args.source.is_file() or args.source.resolve() == args.destination.resolve():
        p.error("Input must exist and differ from output")
    args.destination.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([cli, "convert", str(args.source), str(args.destination)], check=True)
    subprocess.run([cli, "info", str(args.destination)], check=True)

if __name__ == "__main__":
    main()
