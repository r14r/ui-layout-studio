from fastapi.testclient import TestClient
from backend import api

def test_example_and_native_file():
    client = TestClient(api.app)
    assert client.get('/api/health').json() == {'status': 'ok'}
    assert len(client.get('/api/example').json()['elements']) > 40
    response = client.get('/api/example/figcraft')
    assert response.status_code == 200
    assert 'mediastudio-download.figcraft' in response.headers['content-disposition']

def test_project_storage(tmp_path, monkeypatch):
    monkeypatch.setattr(api, 'DATA', tmp_path)
    client = TestClient(api.app)
    data = {'schema_version': '1.0', 'grapesjsProject': {'pages': []}}
    assert client.get('/api/projects/demo').status_code == 404
    assert client.put('/api/projects/demo', json=data).status_code == 200
    assert client.get('/api/projects').json() == ['demo']
    assert client.get('/api/projects/demo').json() == data
    assert client.put('/api/projects/demo', json={}).status_code == 422
    assert client.put('/api/projects/invalid.name', json=data).status_code == 400
    assert client.put('/api/projects/too-large', content=b'x'*10_000_001).status_code == 413
