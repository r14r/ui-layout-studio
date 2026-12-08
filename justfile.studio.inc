# Optional additional recipes for the initial application (the template's existing justfile is preserved).
studio:
    python3 backend/server.py --host 127.0.0.1 --port 8765

studio-test:
    python3 -m pytest -q tests
