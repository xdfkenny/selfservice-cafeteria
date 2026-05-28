from __future__ import annotations

import base64
import contextlib
import io
import json
import logging
import os
import sys
from typing import Any, Generator

# ---------------------------------------------------------------------------
# Silence noisy 3rd-party loggers at the environment level BEFORE any import.
# ONNX Runtime prints "Applied provider: …" to stdout via C-level printf;
# these env vars force severity to ERROR-only.
# ---------------------------------------------------------------------------
os.environ.setdefault("ORT_LOGGING_LEVEL", "3")
os.environ.setdefault("ORT_LOG_SEVERITY_LEVEL", "3")

import cv2  # noqa: E402
import numpy as np  # noqa: E402
import numpy.typing as npt  # noqa: E402

try:
    import insightface  # noqa: E402
    from insightface.app import FaceAnalysis  # noqa: E402

    _HAS_INSIGHTFACE = True
except Exception:
    _HAS_INSIGHTFACE = False

# ---------------------------------------------------------------------------
# Silence Python-level loggers from insightface / ONNX
# ---------------------------------------------------------------------------
logging.getLogger("insightface").setLevel(logging.ERROR)
logging.getLogger("onnxruntime").setLevel(logging.ERROR)


# ---------------------------------------------------------------------------
# Force line-buffered mode on stdout so pipe readers receive data
# immediately instead of waiting for the internal 8KB block buffer to fill.
# This is critical on Windows where the pipe buffer is small (4 KB).
# ---------------------------------------------------------------------------
sys.stdout.reconfigure(line_buffering=True)


# ---------------------------------------------------------------------------
# FD-level stdout silencer — context-manager version.
# C-level printf (ONNX Runtime, InsightFace internal, model-download bars)
# bypass Python's `sys.stdout` redirection, so we must dup2 at the OS fd
# level.  Every callable that may trigger C-level output is wrapped with
# this manager so that ONLY the final print(json.dumps(...)) line escapes.
# ---------------------------------------------------------------------------
@contextlib.contextmanager
def silence_fd() -> Generator[None, None, None]:
    """Redirect file-descriptor 1 (stdout) to os.devnull while inside the
    ``with`` block.  Restores the original fd on exit."""
    saved = os.dup(1)
    null_fd = os.open(os.devnull, os.O_WRONLY)
    try:
        os.dup2(null_fd, 1)
        yield
    finally:
        os.close(null_fd)
        os.dup2(saved, 1)
        os.close(saved)


# ---------------------------------------------------------------------------
# Global engine (lazy-init)
# ---------------------------------------------------------------------------
_engine: FaceAnalysis | None = None


def _get_engine() -> FaceAnalysis:
    global _engine
    if _engine is not None:
        return _engine
    if not _HAS_INSIGHTFACE:
        raise RuntimeError("insightface is not installed")

    with silence_fd():
        _engine = FaceAnalysis(
            name="buffalo_l",
            providers=["CUDAExecutionProvider", "CPUExecutionProvider"],
        )
        _engine.prepare(ctx_id=0, det_size=(640, 640))

    return _engine


# ---------------------------------------------------------------------------
# Image decoding helpers
# ---------------------------------------------------------------------------
def _strip_data_url(image_data: str) -> bytes:
    payload = image_data.split(",", 1)[1] if "," in image_data else image_data
    return base64.b64decode(payload)


def _decode_image(source: str | bytes) -> npt.NDArray[np.uint8]:
    raw: bytes = source if isinstance(source, bytes) else _strip_data_url(source)
    nparr = np.frombuffer(raw, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("Could not decode image – corrupted or unsupported format")
    return img


# ---------------------------------------------------------------------------
# ArcFace descriptor (512D normalized embedding)
# ---------------------------------------------------------------------------
def encode_arcface(source: str | bytes) -> dict[str, Any]:
    img = _decode_image(source)
    engine = _get_engine()

    with silence_fd():
        faces = engine.get(img)

    if not faces:
        raise ValueError("No face detected in image")
    if len(faces) > 1:
        raise ValueError(
            f"Multiple faces detected ({len(faces)}). "
            "Please ensure only one person is in frame."
        )

    face = faces[0]
    embedding: npt.NDArray[np.float32] = face.normed_embedding

    return {
        "descriptor": [float(v) for v in embedding.tolist()],
        "dimension": len(embedding),
        "engine": "arcface_buffalo_l",
        "faceDetected": True,
        "detScore": float(face.det_score),
    }


# ---------------------------------------------------------------------------
# Cosine-similarity 1:N matcher
# ---------------------------------------------------------------------------
SIMILARITY_THRESHOLD = 0.40


def match(query_desc: list[float],
          gallery: list[dict[str, Any]],
          threshold: float = SIMILARITY_THRESHOLD) -> dict[str, Any]:
    q = np.array(query_desc, dtype=np.float32)

    best: dict[str, Any] | None = None
    for entry in gallery:
        ref = np.array(entry.get("descriptor", []), dtype=np.float32)
        if ref.size == 0:
            continue

        score = float(np.dot(q, ref))
        if best is None or score > best["score"]:
            best = {
                "userId": entry.get("userId"),
                "name": entry.get("name"),
                "score": score,
            }

    return {
        "matched": best is not None and best["score"] >= threshold,
        "match": best,
        "threshold": threshold,
    }


# ---------------------------------------------------------------------------
# Distance helper (usable by Node bridge)
# ---------------------------------------------------------------------------
def cosine_similarity(a: list[float], b: list[float]) -> float:
    left = np.array(a, dtype=np.float32)
    right = np.array(b, dtype=np.float32)
    if left.size == 0 or right.size == 0:
        return 0.0
    return float(np.dot(left, right))


# ---------------------------------------------------------------------------
# CLI entry-point (stdin / stdout JSON protocol for existing Node bridge)
# ---------------------------------------------------------------------------
def main() -> int:
    try:
        payload: dict[str, Any] = json.loads(
            (sys.stdin.buffer.read() or b"{}").decode("utf-8-sig")
        )
        command = payload.get("command", "")

        if command == "encode":
            source: str | bytes | None = payload.get("imageData")
            if not source:
                raise ValueError("imageData is required")
            result = encode_arcface(source)

        elif command == "match":
            source = payload.get("imageData")
            if not source:
                raise ValueError("imageData is required")
            encoded = encode_arcface(source)
            gallery = payload.get("knownFaces") or []
            threshold = float(payload.get("threshold", SIMILARITY_THRESHOLD))
            result = match(encoded["descriptor"], gallery, threshold)
            result["descriptor"] = encoded["descriptor"]
            result["engine"] = encoded["engine"]
            result["dimension"] = encoded["dimension"]

        else:
            raise ValueError(f"Unknown command: {command}")

        sys.stdout.write(json.dumps({"ok": True, **result}) + "\n")
        return 0

    except Exception as exc:
        sys.stdout.write(json.dumps({"ok": False, "error": str(exc)}) + "\n")
        return 1


if __name__ == "__main__":
    sys.stdout.reconfigure(line_buffering=True)
    raise SystemExit(main())
