set shell := ["bash", "-eu", "-o", "pipefail", "-c"]
set dotenv-load := false

host := "127.0.0.1"
port := "4000"

default:
    @just --list

bootstrap:
    @command -v ruby >/dev/null || { echo 'Ruby required' >&2; exit 1; }
    @command -v bundle >/dev/null || { echo 'Bundler required: gem install bundler' >&2; exit 1; }
    @cd docs && (bundle check >/dev/null 2>&1 || bundle install)

install: bootstrap

setup:
    @test -f docs/_config.yml && test -f docs/Gemfile && test -f VERSION

fmt-check:
    @ruby -e 'require "yaml"; %w[docs/_config.yml docs/_data/navigation.yml update-cli.yaml].each { |f| YAML.parse_file(f) }'
    @ruby -e 'abort "Invalid SemVer" unless File.read("VERSION").strip.match?(/\A\d+\.\d+\.\d+\z/)'

lint: bootstrap fmt-check
    cd docs && bundle exec jekyll doctor

test: lint
    cd docs && bundle exec jekyll build --strict_front_matter --destination _site

build: test
    @test -s docs/_site/index.html
    @test -s docs/_site/assets/css/main.css

ci: build
    @test -s docs/_site/index.html

precommit: test

run: bootstrap
    cd docs && bundle exec jekyll serve --host {{host}} --port {{port}} --livereload --destination _site

serve: run

clean:
    cd docs && bundle exec jekyll clean

# UI Layout Studio development server
studio:
    @.venv/bin/python -m uvicorn backend.api:app --host 127.0.0.1 --port 8766 & pid=$!; trap 'kill "$pid" 2>/dev/null || true' EXIT; cd frontend && npm run dev -- --host 127.0.0.1 --port 8765

studio-test:
    .venv/bin/python -m pytest -q tests
    cd frontend && npm test

studio-install:
    python3 -m venv .venv
    .venv/bin/pip install -r backend/requirements.txt
    cd frontend && npm ci

studio-api:
    .venv/bin/python -m uvicorn backend.api:app --host 127.0.0.1 --port 8766

studio-web:
    cd frontend && npm run dev -- --host 127.0.0.1 --port 8765

studio-build:
    cd frontend && npm run build

studio-legacy:
    python3 backend/server.py --host 127.0.0.1 --port 8765
