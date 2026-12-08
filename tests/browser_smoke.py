"""Run against the Studio on port 8765 (see justfile/CI)."""
import json
import time
from urllib.request import urlopen
from playwright.sync_api import sync_playwright, expect

for attempt in range(60):
    try:
        with urlopen('http://127.0.0.1:8765/api/health', timeout=2) as response:
            assert json.load(response)['status'] == 'ok'
        break
    except (OSError, ValueError, AssertionError):
        time.sleep(1)
else:
    raise RuntimeError('Studio API did not start')

with sync_playwright() as p:
    with p.chromium.launch() as browser:
        page = browser.new_page(viewport={'width': 1600, 'height': 1000}, accept_downloads=True)
        page.goto('http://127.0.0.1:8765')
        expect(page.get_by_role('status')).to_have_text('Project loaded', timeout=30000)
        frame = page.frame_locator('.gjs-frame')
        target = frame.locator('[data-uils-id="nav-text-0"]')
        expect(target).to_have_text('Startseite')
        group = frame.locator('[data-uils-group]').first
        expect(group).to_be_attached()
        page.get_by_label('Show hierarchy boxes').check()
        expect(group).to_have_css('outline-style', 'dashed')
        page.get_by_label('Show hierarchy boxes').uncheck()
        expect(group).not_to_have_css('outline-style', 'dashed')
        page.get_by_role('button', name='Blocks', exact=True).click()
        expect(page.get_by_text('Rich text', exact=True)).to_be_visible()
        page.get_by_role('button', name='Layers', exact=True).click()
        target.dblclick(force=True)
        expect(page.get_by_text('Text editing', exact=True)).to_be_visible()
        pm = frame.locator('.ProseMirror')
        pm.fill('Edited title')
        frame.locator('[data-uils-id="sidebar"]').click(position={'x': 5, 'y': 5}, force=True)
        expect(target).to_have_text('Edited title')
        page.get_by_label('Project ID').fill('browser-smoke')
        page.get_by_role('button', name='Save', exact=True).click()
        expect(page.get_by_role('status')).to_have_text('Saved browser-smoke')
        with page.expect_download() as download:
            page.get_by_label('Export format').select_option('project')
        data = json.loads(download.value.path().read_text())
        assert data['schema_version'] == '1.0'
        assert 'Edited title' in json.dumps(data['grapesjsProject'])
