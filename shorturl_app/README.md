# TinyURL Bulk Shortener (Local App)

This app opens a local HTML page where you can paste a list of URLs and get back shortened TinyURL links (1:1 mapping).

Because the shortening is performed by TinyURL, the resulting shortened links are accessible from any system and typically remain valid for weeks+.

## Why there is a backend

Browsers often block direct calls to 3rd-party APIs due to CORS. So the UI talks to a small local FastAPI server, which then calls TinyURL.

## Run

From the repo root:

```bash
cd shorturl_app

# create venv
python3 -m venv .venv
source .venv/bin/activate

# install deps
pip install fastapi uvicorn httpx

# start server
uvicorn app:app --reload --port 8008
```

Then open:

http://127.0.0.1:8008/

## API

`POST /api/shorten`

```json
{
  "urls": ["https://example.com", "https://openai.com"],
  "concurrency": 5
}
```

Response:

```json
{
  "results": [
    {"input":"https://example.com", "short":"https://tinyurl.com/...", "error": null}
  ]
}
```
