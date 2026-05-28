"""
FastAPI-based face recognition service for the Kiosk system.

Provides two endpoints:
  1. POST /api/face/register   — enroll a student's face (512D ArcFace)
  2. POST /api/face/recognize   — 1:N lookup returning matched identity

Run with:
    uvicorn api_server:app --host 0.0.0.0 --port 8100 --reload
or directly:
    python api_server.py
"""

from __future__ import annotations

import asyncio
import json
import os
import warnings
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any, Optional

warnings.filterwarnings("ignore", message="urllib3 v2 only supports")

from filelock import FileLock

import numpy as np
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

_HERE = Path(__file__).resolve().parent
_DB_PATH = _HERE.parent / "data" / "faces.json"
_DB_LOCK = _DB_PATH.with_suffix(".json.lock")
_EXECUTOR = ThreadPoolExecutor(max_workers=2)

# ---------------------------------------------------------------------------
# Lazy-load the InsightFace engine (imported from face_service)
# ---------------------------------------------------------------------------
_engine: Any = None


def _ensure_engine():
    global _engine
    if _engine is not None:
        return _engine
    from face_service import _get_engine as _get
    _engine = _get()
    return _engine


# ---------------------------------------------------------------------------
# Database helpers
# ---------------------------------------------------------------------------
def _read_db() -> list[dict[str, Any]]:
    with FileLock(str(_DB_LOCK)):
        if not _DB_PATH.exists():
            return []
        raw = _DB_PATH.read_text("utf-8")
        records = json.loads(raw)
        return records if isinstance(records, list) else []


def _write_db(records: list[dict[str, Any]]) -> None:
    _DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with FileLock(str(_DB_LOCK)):
        tmp = _DB_PATH.with_suffix(".json.tmp")
        tmp.write_text(
            json.dumps(records, indent=2, ensure_ascii=False), "utf-8"
        )
        tmp.replace(_DB_PATH)


# ---------------------------------------------------------------------------
# Request / Response schemas
# ---------------------------------------------------------------------------
class RegisterRequest(BaseModel):
    userId: str = Field(..., min_length=1, description="Unique student identifier")
    name: str = Field(..., min_length=1, description="Student display name")
    grade: str = Field("", description="Grade / class")
    pin: str = Field("123456", description="4-6 digit PIN")
    balance: float = Field(0.0, ge=0)
    imageData: str = Field(..., description="Base64 data-URL of face photo")


class RegisterResponse(BaseModel):
    ok: bool = True
    userId: str
    name: str
    dimension: int
    engine: str
    detScore: float


class RecognizeRequest(BaseModel):
    imageData: str = Field(..., description="Base64 data-URL of live scan photo")
    threshold: float = Field(0.40, ge=0.0, le=1.0)


class RecognizeResponse(BaseModel):
    matched: bool
    userId: Optional[str] = None
    name: Optional[str] = None
    score: float = 0.0
    threshold: float


class MigrateRecord(BaseModel):
    userId: str
    name: str
    grade: str
    descriptor: list[float]
    engine: str
    dimension: int

# ---------------------------------------------------------------------------
# Application lifespan
# ---------------------------------------------------------------------------
@asynccontextmanager
async def lifespan(_app: FastAPI):
    _ensure_engine()
    yield


app = FastAPI(
    title="Kiosk Face Recognition API",
    version="2.0.0",
    lifespan=lifespan,
)

# Allow CORS for the Nuxt dev server
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

def _encode_or_raise(image_data: str) -> dict[str, Any]:
    from face_service import encode_arcface
    return encode_arcface(image_data)


async def _offload(fn, *args):
    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(_EXECUTOR, fn, *args)


@app.post("/api/face/register", response_model=RegisterResponse)
async def register_face(body: RegisterRequest):
    """Enroll a new student face into the gallery."""
    try:
        result = await _offload(_encode_or_raise, body.imageData)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

    records = await _offload(_read_db)
    existing_idx = next(
        (i for i, r in enumerate(records) if r.get("userId") == body.userId),
        None,
    )

    now = __import__("datetime").datetime.now().isoformat()
    if existing_idx is not None:
        records[existing_idx].update(
            name=body.name,
            grade=body.grade,
            descriptor=result["descriptor"],
            engine="arcface_buffalo_l",
            imagePreview=body.imageData,
            pinHash=_hash_pin(body.pin),
            balance=body.balance,
            updatedAt=now,
        )
    else:
        records.append({
            "id": f"face_{int(__import__('time').time() * 1000)}_{os.urandom(4).hex()}",
            "userId": body.userId,
            "name": body.name,
            "grade": body.grade,
            "photo": "/images/avatar-placeholder.svg",
            "imagePreview": body.imageData,
            "descriptor": result["descriptor"],
            "engine": "arcface_buffalo_l",
            "pinHash": _hash_pin(body.pin),
            "balance": body.balance,
            "createdAt": now,
            "updatedAt": now,
        })

    await _offload(_write_db, records)

    return RegisterResponse(
        userId=body.userId,
        name=body.name,
        dimension=len(result["descriptor"]),
        engine=result["engine"],
        detScore=result["detScore"],
    )


@app.post("/api/face/recognize", response_model=RecognizeResponse)
async def recognize_face(body: RecognizeRequest):
    """1:N lookup – find the best match for a live face scan."""
    # 1 — extract query embedding (offloaded to thread pool)
    try:
        query = await _offload(_encode_or_raise, body.imageData)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

    q_vec = np.array(query["descriptor"], dtype=np.float32)

    # 2 — load gallery from DB (offloaded)
    records = await _offload(_read_db)
    if not records:
        raise HTTPException(status_code=404, detail="No faces enrolled in gallery")

    # 3 — cosine-similarity scan (all vectors are L2-normalised)
    best: Optional[dict[str, Any]] = None
    for rec in records:
        ref = np.array(rec.get("descriptor", []), dtype=np.float32)
        if ref.size == 0:
            continue
        score = float(np.dot(q_vec, ref))
        if best is None or score > best["score"]:
            best = {
                "userId": rec.get("userId"),
                "name": rec.get("name"),
                "score": score,
            }

    matched = best is not None and best["score"] >= body.threshold

    if not matched:
        return RecognizeResponse(
            matched=False,
            score=best["score"] if best else 0.0,
            threshold=body.threshold,
        )

    return RecognizeResponse(
        matched=True,
        userId=best["userId"],
        name=best["name"],
        score=best["score"],
        threshold=body.threshold,
    )


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------
def _hash_pin(pin: str) -> str:
    h = 0
    for ch in pin:
        h = ((h << 5) - h) + ord(ch)
        h &= 0xFFFFFFFF
    return hex(h)[2:]


# ---------------------------------------------------------------------------
# Direct entry-point
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("api_server:app", host="0.0.0.0", port=8100, reload=True)
