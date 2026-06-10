from __future__ import annotations

import base64
import contextlib
import io
import json
import logging
import math
import os
import sys
import warnings
from pathlib import Path
from typing import Any, Generator, Optional, Union

# ---------------------------------------------------------------------------
# Silence noisy 3rd-party loggers at the environment level BEFORE any import.
# ONNX Runtime prints "Applied provider: …" to stdout via C-level printf;
# these env vars force severity to ERROR-only.
# ---------------------------------------------------------------------------
os.environ.setdefault("ORT_LOGGING_LEVEL", "3")
os.environ.setdefault("ORT_LOG_SEVERITY_LEVEL", "3")

warnings.filterwarnings("ignore", message="urllib3 v2 only supports")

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
_engine: Optional[FaceAnalysis] = None
_MODEL_NAME = "buffalo_l"
_REQUIRED_MODEL_FILES = ("det_10g.onnx", "w600k_r50.onnx")

_HERE = Path(__file__).resolve().parent
_PROVIDER_FILE = _HERE / ".provider"


def _load_providers() -> list[str]:
    """Read providers from .provider file or fall back to CPU."""
    fallback = ["CPUExecutionProvider"]
    try:
        raw = _PROVIDER_FILE.read_text("utf-8").strip()
        if not raw:
            return fallback
        return [p.strip() for p in raw.split(",") if p.strip()]
    except (FileNotFoundError, OSError):
        return fallback


def _resolve_model_root() -> str:
    explicit_root = os.environ.get("KIOSK_INSIGHTFACE_ROOT") or os.environ.get("INSIGHTFACE_HOME")
    if explicit_root:
        return explicit_root
    return "~/.insightface"


def _resolve_model_dir(model_root: str) -> Path:
    return Path(os.path.expanduser(model_root)).resolve() / "models" / _MODEL_NAME


def _missing_model_files(model_root: str) -> list[str]:
    model_dir = _resolve_model_dir(model_root)
    return [name for name in _REQUIRED_MODEL_FILES if not (model_dir / name).exists()]


def _should_require_existing_model() -> bool:
    value = os.environ.get("KIOSK_FACE_REQUIRE_PREWARMED_MODEL", "")
    return value.strip().lower() in {"1", "true", "yes", "on"}


def _get_engine() -> FaceAnalysis:
    global _engine
    if _engine is not None:
        return _engine
    if not _HAS_INSIGHTFACE:
        raise RuntimeError("insightface is not installed")

    providers = _load_providers()
    model_root = _resolve_model_root()
    missing = _missing_model_files(model_root)
    if missing and _should_require_existing_model():
        model_dir = _resolve_model_dir(model_root)
        raise RuntimeError(
            f"InsightFace {_MODEL_NAME} model is not ready at {model_dir}. "
            f"Missing: {', '.join(missing)}. Run first-run install with network access."
        )

    with silence_fd():
        _engine = FaceAnalysis(
            name=_MODEL_NAME,
            providers=providers,
            root=model_root,
            allowed_modules=["detection", "recognition"],
        )
        _engine.prepare(ctx_id=0, det_size=(640, 640))

    return _engine


# ---------------------------------------------------------------------------
# Image decoding helpers
# ---------------------------------------------------------------------------
def _strip_data_url(image_data: str) -> bytes:
    payload = image_data.split(",", 1)[1] if "," in image_data else image_data
    return base64.b64decode(payload)


def _decode_image(source: Union[str, bytes]) -> npt.NDArray[np.uint8]:
    raw: bytes = source if isinstance(source, bytes) else _strip_data_url(source)
    nparr = np.frombuffer(raw, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("Could not decode image – corrupted or unsupported format")
    return img


# ---------------------------------------------------------------------------
# ArcFace descriptor (512D normalized embedding)
# ---------------------------------------------------------------------------
def encode_arcface(source: Union[str, bytes]) -> dict[str, Any]:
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

    best: Optional[dict[str, Any]] = None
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


def _coerce_descriptor(value: Any) -> list[float]:
    if not isinstance(value, list):
        raise ValueError("descriptor must be an array")

    descriptor = [float(item) for item in value]
    if not descriptor or not all(math.isfinite(item) for item in descriptor):
        raise ValueError("descriptor must contain finite numbers")
    return descriptor


# ---------------------------------------------------------------------------
# Command dispatcher — shared by one-shot and persistent modes
# ---------------------------------------------------------------------------
def _dispatch(payload: dict[str, Any]) -> dict[str, Any]:
    command = payload.get("command", "")

    if command == "heartbeat":
        result = {
            "command": "heartbeat",
            "engine": "heartbeat",
            "modelLoaded": _engine is not None,
        }

    elif command == "encode":
        descriptor = payload.get("descriptor")
        if descriptor:
            coerced = _coerce_descriptor(descriptor)
            result = {
                "descriptor": coerced,
                "dimension": len(coerced),
                "engine": "provided_descriptor",
                "faceDetected": True,
            }
        else:
            source: Optional[Union[str, bytes]] = payload.get("imageData")
            if not source:
                raise ValueError("imageData or descriptor is required")
            result = encode_arcface(source)

    elif command == "match":
        descriptor = payload.get("descriptor")
        if descriptor:
            coerced = _coerce_descriptor(descriptor)
            encoded = {
                "descriptor": coerced,
                "engine": "provided_descriptor",
                "dimension": len(coerced),
            }
        else:
            source = payload.get("imageData")
            if not source:
                raise ValueError("imageData or descriptor is required")
            encoded = encode_arcface(source)
        gallery = payload.get("knownFaces") or []
        threshold = float(payload.get("threshold", SIMILARITY_THRESHOLD))
        result = match(encoded["descriptor"], gallery, threshold)
        result["descriptor"] = encoded["descriptor"]
        result["engine"] = encoded["engine"]
        result["dimension"] = encoded["dimension"]

    else:
        raise ValueError(f"Unknown command: {command}")

    return {"ok": True, **result}


def _write_result(obj: dict[str, Any]) -> None:
    sys.stdout.write(json.dumps(obj) + "\n")
    sys.stdout.flush()


def warmup_model() -> int:
    try:
        model_root = _resolve_model_root()
        _get_engine()
        missing = _missing_model_files(model_root)
        if missing:
            _write_result({
                "ok": False,
                "error": f"InsightFace {_MODEL_NAME} model warmup did not create: {', '.join(missing)}",
            })
            return 1

        _write_result({
            "ok": True,
            "command": "warmup-model",
            "model": _MODEL_NAME,
            "modelRoot": model_root,
            "modelDir": str(_resolve_model_dir(model_root)),
            "providers": _load_providers(),
        })
        return 0
    except Exception as exc:
        _write_result({"ok": False, "error": str(exc)})
        return 1


# ---------------------------------------------------------------------------
# One-shot mode (original behaviour — runs once, exits)
# ---------------------------------------------------------------------------
def main() -> int:
    try:
        payload: dict[str, Any] = json.loads(
            (sys.stdin.buffer.read() or b"{}").decode("utf-8-sig")
        )
        result = _dispatch(payload)
        _write_result(result)
        return 0
    except Exception as exc:
        _write_result({"ok": False, "error": str(exc)})
        return 1


# ---------------------------------------------------------------------------
# Persistent mode — keep running, processing one JSON command per line.
# The model stays loaded in memory across requests.
# ---------------------------------------------------------------------------
def main_persistent() -> int:
    """Stay alive, reading one JSON command per stdin line."""
    sys.stdin.reconfigure(line_buffering=True)
    for raw_line in sys.stdin:
        line = raw_line.strip()
        if not line:
            continue
        try:
            payload = json.loads(line)
            result = _dispatch(payload)
            _write_result(result)
        except Exception as exc:
            _write_result({"ok": False, "error": str(exc)})
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(line_buffering=True)
    if "--warmup-model" in sys.argv[1:]:
        raise SystemExit(warmup_model())
    elif "--persistent" in sys.argv[1:]:
        raise SystemExit(main_persistent())
    else:
        raise SystemExit(main())
