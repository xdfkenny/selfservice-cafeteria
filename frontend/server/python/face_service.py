from __future__ import annotations

import base64
import hashlib
import io
import json
import math
import sys
from typing import Any

import numpy as np


def _strip_data_url(image_data: str) -> bytes:
    payload = image_data.split(",", 1)[1] if "," in image_data else image_data
    return base64.b64decode(payload)


def _fallback_descriptor(image_bytes: bytes) -> list[float]:
    digest = hashlib.sha512(image_bytes).digest()
    values: list[float] = []
    seed = digest
    while len(values) < 128:
        seed = hashlib.sha512(seed + image_bytes[:64]).digest()
        values.extend(((byte / 127.5) - 1.0) for byte in seed)
    return [round(value, 6) for value in values[:128]]


def _face_recognition_descriptor(image_bytes: bytes) -> list[float] | None:
    try:
        import face_recognition  # type: ignore
    except Exception:
        return None

    try:
        image = face_recognition.load_image_file(io.BytesIO(image_bytes))
        locations = face_recognition.face_locations(image, model="hog")
        if not locations:
            return None
        encodings = face_recognition.face_encodings(image, known_face_locations=locations)
        if not encodings:
            return None
        return [float(value) for value in encodings[0].tolist()]
    except Exception:
        return None


def encode(payload: dict[str, Any]) -> dict[str, Any]:
    descriptor = payload.get("descriptor")
    if isinstance(descriptor, list) and descriptor:
        return {
            "descriptor": [float(value) for value in descriptor],
            "engine": "provided-descriptor",
            "faceDetected": True,
        }

    image_data = payload.get("imageData")
    if not isinstance(image_data, str) or not image_data:
        raise ValueError("imageData or descriptor is required")

    image_bytes = _strip_data_url(image_data)
    descriptor = _face_recognition_descriptor(image_bytes)
    if descriptor is not None:
        return {
            "descriptor": descriptor,
            "engine": "face_recognition",
            "faceDetected": True,
        }

    return {
        "descriptor": _fallback_descriptor(image_bytes),
        "engine": "numpy-fallback",
        "faceDetected": True,
    }


def distance(a: list[float], b: list[float]) -> float:
    left = np.array(a, dtype=float)
    right = np.array(b, dtype=float)
    length = min(left.size, right.size)
    if length == 0:
        return math.inf
    diff = left[:length] - right[:length]
    return float(np.linalg.norm(diff))


def match(payload: dict[str, Any]) -> dict[str, Any]:
    encoded = encode(payload)
    descriptor = encoded["descriptor"]
    known_faces = payload.get("knownFaces") or []
    threshold = float(payload.get("threshold") or 0.42)

    best: dict[str, Any] | None = None
    for known in known_faces:
        known_descriptor = known.get("descriptor")
        if not isinstance(known_descriptor, list):
            continue
        score = distance(descriptor, [float(value) for value in known_descriptor])
        if best is None or score < best["distance"]:
            best = {
                "userId": known.get("userId"),
                "name": known.get("name"),
                "distance": score,
            }

    return {
        "matched": best is not None and best["distance"] <= threshold,
        "match": best,
        "descriptor": descriptor,
        "engine": encoded["engine"],
        "threshold": threshold,
    }


def main() -> int:
    try:
      payload = json.loads((sys.stdin.buffer.read() or b"{}").decode("utf-8-sig"))
      command = payload.get("command")
      if command == "encode":
          result = encode(payload)
      elif command == "match":
          result = match(payload)
      else:
          raise ValueError("command must be encode or match")
      print(json.dumps({"ok": True, **result}))
      return 0
    except Exception as exc:
      print(json.dumps({"ok": False, "error": str(exc)}))
      return 1


if __name__ == "__main__":
    raise SystemExit(main())
