from __future__ import annotations

import asyncio
from typing import Any
from urllib.parse import urlparse

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles


TINYURL_ENDPOINT = "https://tinyurl.com/api-create.php"


app = FastAPI(title="Short URL App", version="0.1.0")


@app.get("/")
def index() -> FileResponse:
    return FileResponse("static/index.html")


app.mount("/static", StaticFiles(directory="static"), name="static")


def _normalize_lines(text: str) -> list[str]:
    # Accept newline or comma-separated URLs; ignore blanks.
    raw = [part.strip() for part in text.replace(",", "\n").splitlines()]
    return [u for u in raw if u]


def _is_probably_url(url: str) -> bool:
    try:
        parsed = urlparse(url)
    except Exception:
        return False
    return parsed.scheme in {"http", "https"} and bool(parsed.netloc)


async def _shorten_one(client: httpx.AsyncClient, url: str) -> dict[str, Any]:
    """Shorten a single URL via TinyURL.

    TinyURL's `api-create.php` returns plain text.
    """

    try:
        resp = await client.get(TINYURL_ENDPOINT, params={"url": url}, timeout=20)
    except httpx.HTTPError as e:
        return {"input": url, "short": None, "error": f"network_error: {e}"}

    if resp.status_code != 200:
        return {
            "input": url,
            "short": None,
            "error": f"tinyurl_http_{resp.status_code}: {resp.text.strip()}",
        }

    short = resp.text.strip()
    # TinyURL sometimes returns an error string as body; be conservative.
    if not short.startswith("http"):
        return {"input": url, "short": None, "error": f"tinyurl_error: {short}"}
    return {"input": url, "short": short, "error": None}


@app.post("/api/shorten")
async def shorten(payload: dict[str, Any]) -> dict[str, Any]:
    """Shorten a list of URLs.

    Request JSON:
      {"urls": ["https://...", ...]}  OR  {"text": "one-per-line"}

    Response JSON:
      {"results": [{"input":..., "short":..., "error":...}, ...]}
    """

    urls: list[str] | None = None
    if isinstance(payload.get("urls"), list):
        urls = [str(u).strip() for u in payload["urls"] if str(u).strip()]
    elif isinstance(payload.get("text"), str):
        urls = _normalize_lines(payload["text"])

    if not urls:
        raise HTTPException(status_code=400, detail="Provide 'urls' list or 'text'.")

    # Validate format early so users get clear feedback.
    invalid = [u for u in urls if not _is_probably_url(u)]
    if invalid:
        raise HTTPException(
            status_code=400,
            detail={
                "message": "Some inputs are not valid http(s) URLs.",
                "invalid": invalid[:20],
            },
        )

    # Basic safety limits.
    if len(urls) > 200:
        raise HTTPException(status_code=400, detail="Max 200 URLs per request.")

    concurrency = int(payload.get("concurrency") or 5)
    concurrency = max(1, min(concurrency, 20))

    semaphore = asyncio.Semaphore(concurrency)

    async with httpx.AsyncClient(follow_redirects=True) as client:

        async def bounded(u: str):
            async with semaphore:
                return await _shorten_one(client, u)

        results = await asyncio.gather(*(bounded(u) for u in urls))

    return {"results": results}
