"""
Batch migration script: re-encode all legacy face descriptors to ArcFace 512D.

Reads every record from the faces.json database.  If the record already has
engine == "arcface_buffalo_l" it is skipped.  For all others the script tries
to decode the stored imagePreview (base64 photo) and run it through the
InsightFace engine to produce a fresh 512D normed_embedding.

Usage:
    python migrate_descriptors.py [--db ../../server/data/faces.json]
                                  [--dry-run]

Output:  JSON on stdout with summary statistics.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path
from typing import Any

# Allow running from the `python/` directory as well as from the project root
_HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(_HERE))

from face_service import _get_engine, _strip_data_url, _decode_image, encode_arcface  # noqa: E402

# ---------------------------------------------------------------------------

def migrate(db_path: str, dry_run: bool = False) -> dict[str, Any]:
    if not os.path.isfile(db_path):
        raise FileNotFoundError(f"Database file not found: {db_path}")

    with open(db_path, "r", encoding="utf-8") as fh:
        records: list[dict[str, Any]] = json.load(fh)

    stats: dict[str, Any] = {
        "total": len(records),
        "skipped_already_arcface": 0,
        "migrated": 0,
        "failed_no_preview": 0,
        "failed_no_face": 0,
        "failed_corrupt": 0,
        "errors": [],
    }

    if not records:
        return stats

    engine = _get_engine()  # ensure InsightFace is loaded early

    for idx, record in enumerate(records):
        record_id = record.get("id", f"<index {idx}>")
        engine_current = record.get("engine", "")

        # ---- skip already-modern records -----------------------------------
        if engine_current == "arcface_buffalo_l":
            stats["skipped_already_arcface"] += 1
            continue

        if engine_current == "provided-descriptor":
            stats["skipped_already_arcface"] += 1
            continue

        # ---- extract image source ------------------------------------------
        image_preview: str | None = record.get("imagePreview")
        photo: str = record.get("photo", "")

        source: str = image_preview or photo
        if not source or source == "/images/avatar-placeholder.svg":
            stats["failed_no_preview"] += 1
            stats["errors"].append(
                f"{record_id}: no imagePreview or real photo – skipping"
            )
            continue

        # ---- encode --------------------------------------------------------
        try:
            result = encode_arcface(source)
        except ValueError as exc:
            if "No face detected" in str(exc):
                stats["failed_no_face"] += 1
            else:
                stats["failed_corrupt"] += 1
            stats["errors"].append(f"{record_id}: {exc}")
            continue
        except Exception as exc:
            stats["failed_corrupt"] += 1
            stats["errors"].append(f"{record_id}: unexpected error – {exc}")
            continue

        # ---- update record (in-place) --------------------------------------
        record["descriptor"] = result["descriptor"]
        record["engine"] = "arcface_buffalo_l"
        stats["migrated"] += 1

    # ---- persist ----------------------------------------------------------
    if not dry_run and stats["migrated"] > 0:
        with open(db_path, "w", encoding="utf-8") as fh:
            json.dump(records, fh, indent=2, ensure_ascii=False)
        stats["db_written"] = True
    else:
        stats["db_written"] = False

    return stats


def main() -> int:
    parser = argparse.ArgumentParser(description="Migrate face descriptors to ArcFace 512D")
    parser.add_argument(
        "--db",
        default=str(_HERE.parent / "data" / "faces.json"),
        help="Path to faces.json (default: ../../server/data/faces.json)",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Only scan; do not write changes",
    )
    args = parser.parse_args()

    try:
        stats = migrate(db_path=args.db, dry_run=args.dry_run)
    except Exception as exc:
        print(json.dumps({"ok": False, "error": str(exc)}))
        return 1

    print(json.dumps({"ok": True, "stats": stats}, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
