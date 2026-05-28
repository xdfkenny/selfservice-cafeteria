#!/usr/bin/env python3
"""
Pipe stress-tester for the Face-Recognition Node ↔ Python bridge.

Simulates a camera by sending `match` commands (with large in-memory
galleries) to the real face_service.py (or a built-in mock that always
returns a 512‑D descriptor) and validates the JSON round-trip.

Usage
-----
    python test_pipe_stress.py [--count N] [--gallery N] [--parallel N]
                              [--mock-only] [--service PATH]

Defaults (quick smoke-test):
    --count    25         # iterations per test
    --gallery  50         # known-faces in gallery (each ≈5 KB)
    --parallel 5          # concurrent subprocesses
    --mock-only           # use built-in mock (no insightface needed)
    --service  auto       # path to face_service.py (auto = sibling file)
"""

from __future__ import annotations

import argparse
import json
import math
import os
import random
import subprocess
import sys
import textwrap
import threading
import time
from dataclasses import dataclass, field
from typing import Any, TextIO

# ---------------------------------------------------------------------------
# Synthetic 512‑D descriptor (simulates ArcFace output)
# ---------------------------------------------------------------------------

SEED = 42
_random = random.Random(SEED)


def _fake_descriptor() -> list[float]:
    """Return a list of 512 floats that sum to ≈1.0 (unit‑like)."""
    raw = [_random.gauss(0, 0.1) for _ in range(512)]
    norm = math.sqrt(sum(x * x for x in raw)) or 1.0
    return [round(x / norm, 12) for x in raw]


def _fake_gallery(size: int) -> list[dict[str, Any]]:
    """Generate *size* fake face records, each ≈5 KB of JSON."""
    return [
        {
            "userId": f"user_{i:04d}",
            "name": f"Usuario {i}",
            "descriptor": _fake_descriptor(),
        }
        for i in range(size)
    ]


# ---------------------------------------------------------------------------
# Built‑in mock face service (no insightface / cv2 dependency)
# ---------------------------------------------------------------------------

_MOCK_DESCRIPTOR = _fake_descriptor()


def _mock_process(request: dict[str, Any]) -> dict[str, Any]:
    """Synthetic face-service handler — returns large payloads immediately."""
    command = request.get("command")

    if command == "encode":
        return {
            "ok": True,
            "descriptor": _MOCK_DESCRIPTOR,
            "dimension": 512,
            "engine": "arcface_mock",
            "faceDetected": True,
            "detScore": 0.99,
        }

    if command == "match":
        gallery: list = request.get("knownFaces") or []
        q = _MOCK_DESCRIPTOR
        best: dict[str, Any] | None = None
        threshold = float(request.get("threshold", 0.40))

        for entry in gallery:
            ref: list[float] = entry.get("descriptor", [])
            if len(ref) < 512:
                continue
            dot = sum(a * b for a, b in zip(q, ref))
            if best is None or dot > best["score"]:
                best = {
                    "userId": entry.get("userId"),
                    "name": entry.get("name"),
                    "score": round(dot, 6),
                }

        return {
            "ok": True,
            "matched": best is not None and best["score"] >= threshold,
            "match": best,
            "threshold": threshold,
            "descriptor": q,
            "engine": "arcface_mock",
            "dimension": 512,
        }

    return {"ok": False, "error": f"Unknown command: {command}"}


# ---------------------------------------------------------------------------
# Pipe test runner — spawns a subprocess and validates the protocol
# ---------------------------------------------------------------------------


@dataclass
class PipeResult:
    ok: bool
    elapsed_ms: float
    stdout_size: int
    stderr_size: int
    exit_code: int
    error_msg: str = ""


def run_single(
    payload: dict[str, Any],
    *,
    service_path: str,
    python_exe: str = sys.executable,
) -> PipeResult:
    """Spawn *service_path*, send *payload* as JSON via stdin, read back.

    Returns a ``PipeResult`` that is ``ok == True`` only when the subprocess
    exits with code 0 *and* stdout contains parseable JSON with ``ok: True``.
    """
    stdin_bytes = json.dumps(payload).encode("utf-8")
    t0 = time.perf_counter()

    try:
        proc = subprocess.Popen(
            [python_exe, service_path],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )
        stdout_raw, stderr_raw = proc.communicate(stdin_bytes, timeout=60)
    except subprocess.TimeoutExpired:
        proc.kill()
        proc.wait()
        return PipeResult(
            ok=False,
            elapsed_ms=(time.perf_counter() - t0) * 1000,
            stdout_size=0,
            stderr_size=0,
            exit_code=-1,
            error_msg="TIMEOUT (>60 s)",
        )
    except Exception as exc:
        return PipeResult(
            ok=False,
            elapsed_ms=(time.perf_counter() - t0) * 1000,
            stdout_size=0,
            stderr_size=0,
            exit_code=-1,
            error_msg=str(exc),
        )

    elapsed = (time.perf_counter() - t0) * 1000
    stdout_text = stdout_raw.decode("utf-8-sig", errors="replace")
    stderr_text = stderr_raw.decode("utf-8", errors="replace")

    # ---- extract JSON via same backward‑scan algorithm as facePython.ts ----
    result = _backward_scan_parse(stdout_text)
    if result is None:
        return PipeResult(
            ok=False,
            elapsed_ms=elapsed,
            stdout_size=len(stdout_raw),
            stderr_size=len(stderr_raw),
            exit_code=proc.returncode,
            error_msg=(
                f"No parseable JSON in stdout "
                f"(exit={proc.returncode}, stderr={stderr_text[:200]})"
            ),
        )

    if not result.get("ok", False):
        return PipeResult(
            ok=False,
            elapsed_ms=elapsed,
            stdout_size=len(stdout_raw),
            stderr_size=len(stderr_raw),
            exit_code=proc.returncode,
            error_msg=result.get("error", "ok=false") or "ok=false",
        )

    return PipeResult(
        ok=True,
        elapsed_ms=elapsed,
        stdout_size=len(stdout_raw),
        stderr_size=len(stderr_raw),
        exit_code=proc.returncode,
    )


def _backward_scan_parse(text: str) -> dict[str, Any] | None:
    """Replicate facePython.ts backward‑{ scan → JSON.parse logic."""
    positions = [i for i, ch in enumerate(text) if ch == "{"] if text else []
    for pos in reversed(positions):
        candidate = text[pos:]
        try:
            return json.loads(candidate)
        except json.JSONDecodeError:
            continue
    return None


# ---------------------------------------------------------------------------
# Orchestrator
# ---------------------------------------------------------------------------


@dataclass
class TestReport:
    label: str
    total: int
    passed: int
    failed: int
    elapsed_ms: float
    results: list[PipeResult] = field(default_factory=list)


def run_stress_test(
    *,
    label: str,
    count: int,
    gallery_size: int,
    service_path: str,
    python_exe: str = sys.executable,
    parallel: int = 1,
) -> TestReport:
    """Run *count* ``match`` calls against the service / mock.

    Payload size is proportional to *gallery_size* (≈ 5 KB per entry →
    ≈ 500 KB for 100 entries).  When *parallel* > 1 the calls are
    dispatched concurrently via threads.
    """
    payload: dict[str, Any] = {
        "command": "match",
        "imageData": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAE"
        "AAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
        "knownFaces": _fake_gallery(gallery_size),
        "threshold": 0.40,
    }

    stdin_kb = len(json.dumps(payload)) / 1024
    estimated_stdout_kb = 6.0  # 512 floats + wrapper

    print(
        f"  [{label}]  {count} calls  |  "
        f"gallery={gallery_size} ({stdin_kb:.0f} KB stdin)  |  "
        f"~{estimated_stdout_kb:.0f} KB stdout/call  |  "
        f"parallel={parallel}"
    )

    results: list[PipeResult] = []
    t0 = time.perf_counter()

    if parallel <= 1:
        # Sequential
        for i in range(count):
            results.append(
                run_single(
                    payload,
                    service_path=service_path,
                    python_exe=python_exe,
                )
            )
            _progress(i + 1, count)
    else:
        # Parallel via threads
        _lock = threading.Lock()
        _completed = 0

        def worker() -> None:
            nonlocal _completed
            r = run_single(
                payload,
                service_path=service_path,
                python_exe=python_exe,
            )
            with _lock:
                results.append(r)
                _completed += 1
                _progress(_completed, count)

        threads = [
            threading.Thread(target=worker, daemon=True)
            for _ in range(count)
        ]
        # Launch in waves of *parallel*
        for batch_start in range(0, count, parallel):
            batch = threads[batch_start : batch_start + parallel]
            for t in batch:
                t.start()
            for t in batch:
                t.join()

    elapsed = (time.perf_counter() - t0) * 1000
    passed = sum(1 for r in results if r.ok)
    failed = count - passed

    print()  # newline after progress dots

    return TestReport(
        label=label,
        total=count,
        passed=passed,
        failed=failed,
        elapsed_ms=elapsed,
        results=results,
    )


def _progress(done: int, total: int) -> None:
    pct = done / total * 100
    bar_len = 40
    filled = int(bar_len * done / total)
    bar = "█" * filled + "░" * (bar_len - filled)
    print(f"\r    [{bar}] {done}/{total} ({pct:.0f}%)", end="", flush=True)


# ---------------------------------------------------------------------------
# Report helpers
# ---------------------------------------------------------------------------


def _fmt_ms(ms: float) -> str:
    if ms < 1000:
        return f"{ms:.0f} ms"
    return f"{ms / 1000:.2f} s"


def print_report(report: TestReport, stream: TextIO = sys.stdout) -> None:
    times = [r.elapsed_ms for r in report.results]
    avg = sum(times) / len(times) if times else 0
    worst = max(times) if times else 0
    best = min(times) if times else 0

    s = report.elapsed_ms
    wall = _fmt_ms(s)

    s_inner = _fmt_ms(sum(times)) if times else "0 ms"

    print(
        textwrap.dedent(f"""
        ┌─ {report.label}
        ├─ Calls     {report.total:>6}   │  Passed  {report.passed:>4}   │  Failed  {report.failed:>4}
        ├─ Wall      {wall:>10}   │  CPU     {s_inner:>10}
        ├─ Avg call  {_fmt_ms(avg):>10}   │  Fastest {_fmt_ms(best):>10}   │  Slowest {_fmt_ms(worst):>10}
        """),
        file=stream,
    )

    if report.failed:
        print("  └─ FAILURES", file=stream)
        for i, r in enumerate(report.results):
            if not r.ok:
                print(
                    f"       #{i}: exit={r.exit_code} "
                    f"stdout={r.stdout_size}B "
                    f"stderr={r.stderr_size}B  {r.error_msg[:120]}",
                    file=stream,
                )
    else:
        print("  └─ ✓ ALL PASSED", file=stream)


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------


def _resolve_service_path(provided: str | None) -> str:
    if provided:
        if os.path.isfile(provided):
            return os.path.abspath(provided)
        raise FileNotFoundError(f"Service not found: {provided}")
    # Default: sibling of this script
    candidate = os.path.join(os.path.dirname(__file__), "face_service.py")
    if os.path.isfile(candidate):
        return candidate
    raise FileNotFoundError(
        f"No face_service.py found at {candidate}. "
        "Pass --service PATH to point to the real script, "
        "or use --mock-only."
    )


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(
        description="Stress-test the Node ↔ Python face‑recognition pipe.",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=textwrap.dedent("""
        Examples:
          # Quick smoke test (mock, 25 calls, default params)
          python test_pipe_stress.py --mock-only

          # Heavy stress against real face_service.py
          python test_pipe_stress.py --count 200 --gallery 100 --parallel 10

          # Validate a specific install
          python test_pipe_stress.py --service ../.venv/.../face_service.py
        """),
    )
    p.add_argument(
        "--count",
        type=int,
        default=25,
        help="Iterations per test (default: 25)",
    )
    p.add_argument(
        "--gallery",
        type=int,
        default=50,
        help="Gallery size (known faces per call, default: 50)",
    )
    p.add_argument(
        "--parallel",
        type=int,
        default=5,
        help="Max concurrent subprocesses (default: 5)",
    )
    p.add_argument(
        "--mock-only",
        action="store_true",
        help="Use built-in mock instead of real face_service.py",
    )
    p.add_argument(
        "--service",
        default=None,
        help="Path to face_service.py (default: auto-detect sibling)",
    )
    return p


def main() -> int:
    args = build_parser().parse_args()

    if args.mock_only:
        service_path = "__mock__"
        python_exe = sys.executable
    else:
        service_path = _resolve_service_path(args.service)
        python_exe = sys.executable

    print(
        f"\n  Face‑Pipe Stress Test\n"
        f"  Python:     {python_exe}\n"
        f"  Service:    {service_path}\n"
        f"  Iterations: {args.count}\n"
        f"  Gallery:    {args.gallery} faces\n"
        f"  Parallel:   {args.parallel}\n"
        f"  {'─' * 50}\n"
    )

    if args.mock_only:

        def mock_runner(label: str) -> TestReport:
            """In‑process mock — no subprocess overhead, tests JSON generation only."""
            payload: dict[str, Any] = {
                "command": "match",
                "imageData": "mock",
                "knownFaces": _fake_gallery(args.gallery),
                "threshold": 0.40,
            }
            results: list[PipeResult] = []
            t0 = time.perf_counter()
            for i in range(args.count):
                _progress(i + 1, args.count)
                try:
                    resp = _mock_process(payload)
                    ok = resp.get("ok", False)
                    r = PipeResult(
                        ok=ok,
                        elapsed_ms=(time.perf_counter() - t0) * 1000,
                        stdout_size=len(json.dumps(resp)),
                        stderr_size=0,
                        exit_code=0,
                        error_msg="" if ok else resp.get("error", "unknown"),
                    )
                except Exception as exc:
                    r = PipeResult(
                        ok=False,
                        elapsed_ms=(time.perf_counter() - t0) * 1000,
                        stdout_size=0,
                        stderr_size=0,
                        exit_code=-1,
                        error_msg=str(exc),
                    )
                results.append(r)
            elapsed = (time.perf_counter() - t0) * 1000
            print()
            return TestReport(
                label=label,
                total=args.count,
                passed=sum(1 for r in results if r.ok),
                failed=sum(1 for r in results if not r.ok),
                elapsed_ms=elapsed,
                results=results,
            )

        report = mock_runner("mock (in‑process)")
    else:
        # --- Sequential test ---
        report = run_stress_test(
            label="sequential",
            count=args.count,
            gallery_size=args.gallery,
            service_path=service_path,
            python_exe=python_exe,
            parallel=1,
        )

        # --- Parallel test (only if count > 1) ---
        report2 = None
        if args.count > 1 and args.parallel > 1:
            report2 = run_stress_test(
                label=f"parallel (×{args.parallel})",
                count=min(args.count, 50),  # cap to avoid OOM
                gallery_size=args.gallery,
                service_path=service_path,
                python_exe=python_exe,
                parallel=args.parallel,
            )

        print_report(report)
        if report2:
            print_report(report2)

        # Summarize
        combined_ok = report.passed + (report2.passed if report2 else 0)
        combined_total = report.total + (report2.total if report2 else 0)
        if combined_ok == combined_total:
            print("  ✓  ALL TESTS PASSED  ✓\n")
            return 0
        else:
            print(
                f"  ✗  {combined_total - combined_ok}/{combined_total} FAILED  ✗\n"
            )
            return 1

    # Mock mode report
    print_report(report)
    if report.passed == report.total:
        print("  ✓  MOCK TESTS PASSED  ✓\n")
        return 0
    else:
        print(f"  ✗  {report.failed}/{report.total} FAILED  ✗\n")
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
