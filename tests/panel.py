"""Validate four independently authored reports for one frozen Casa d'Alpe build."""
import argparse
import hashlib
import json
import sys
from decimal import Decimal, InvalidOperation
from pathlib import Path


DEFAULT_BUILD = Path(__file__).resolve().parents[1] / "Casa-dAlpe.html"
CRITICS = ("gameplay", "environment", "assets", "textures")
LISTS = ("evidence", "fixes", "verify", "hard_flags", "missing_checks")
FIELDS = {"round_id", "candidate_sha256", "critic", "reviewer", "score", *LISTS}


def unique_object(pairs):
    obj = {}
    for key, value in pairs:
        if key in obj:
            raise ValueError(f"duplicate key {key!r}")
        obj[key] = value
    return obj


def readable(value):
    return isinstance(value, str) and bool(value.strip()) and value.isprintable()


def review(path, digest):
    data = json.loads(path.read_text(encoding="utf-8-sig"), object_pairs_hook=unique_object,
                      parse_float=Decimal, parse_int=Decimal)
    if not isinstance(data, dict):
        raise ValueError("expected one JSON object")
    if data.keys() != FIELDS:
        raise ValueError(f"missing {sorted(FIELDS - data.keys())}, unexpected {sorted(data.keys() - FIELDS)}")
    if data["critic"] != path.stem or data["round_id"] != path.parent.name:
        raise ValueError("critic or round_id does not match path")
    sha = data["candidate_sha256"]
    if not isinstance(sha, str) or sha.lower() != digest:
        raise ValueError("candidate_sha256 does not match build")
    if not readable(data["reviewer"]):
        raise ValueError("expected a reviewer ID")
    score = data["score"]
    if not isinstance(score, Decimal) or not score.is_finite() or not 0 <= score <= 10:
        raise ValueError("expected a numeric score from 0 to 10")
    for key in LISTS:
        if not isinstance(data[key], list) or not all(map(readable, data[key])):
            raise ValueError(f"{key} must be an array of nonblank single-line strings")
    if not data["evidence"] or not data["verify"]:
        raise ValueError("both evidence and verify need entries")
    if (score < 10 or data["hard_flags"] or data["missing_checks"]) and not data["fixes"]:
        raise ValueError("fixes required for open issues or a score below 10")
    return data


def evaluate(folder, digest):
    reports = {}
    reviewers = set()
    for critic in CRITICS:
        path = folder / f"{critic}.json"
        try:
            report = review(path, digest)
            reviewer = report["reviewer"].strip().casefold()
            if reviewer in reviewers:
                raise ValueError("each critic needs a different reviewer")
            reviewers.add(reviewer)
            reports[critic] = report
        except (OSError, ValueError, InvalidOperation, RecursionError) as exc:
            print(f"{path.name} | {exc}", file=sys.stderr)
    if len(reports) != len(CRITICS):
        print("INCOMPLETE | Four valid independent reports required")
        return 2

    print("Critic      | Score / 10 | Flags | Missing | Fixes | Reviewer")
    for critic, r in reports.items():
        print(f"{critic:11} | {str(r['score']):>10} | {len(r['hard_flags']):5} | "
              f"{len(r['missing_checks']):7} | {len(r['fixes']):5} | {r['reviewer']}")
    low = min(r["score"] for r in reports.values())
    weakest = [k for k, r in reports.items() if r["score"] == low]
    print(f"Lowest score | {low}/10 | {', '.join(weakest)}")
    blocked = False
    for critic in sorted(reports, key=lambda c: reports[c]["score"]):
        r = reports[critic]
        if r["hard_flags"] or r["missing_checks"] or r["fixes"]:
            blocked = True
            for key in ("hard_flags", "missing_checks", "fixes", "verify"):
                for item in r[key]:
                    print(f"{critic} | {key} | {item}")
    if blocked or low < 10:
        print("REVISE | Resolve open items and review a new round")
        return 1
    print("UNANIMOUS | Four clean 10/10 reviews")
    return 0


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("round_dir", type=Path, nargs="?", help="e.g. rounds/r01")
    parser.add_argument("--candidate", type=Path, default=DEFAULT_BUILD, help="frozen standalone HTML")
    parser.add_argument("--digest", action="store_true", help="print only the build SHA-256")
    args = parser.parse_args()
    if not args.digest and args.round_dir is None:
        parser.error("provide a round directory or --digest")
    try:
        with args.candidate.open("rb") as stream:
            if not stream.peek(1):
                parser.error("candidate is empty")
            digest = hashlib.file_digest(stream, "sha256").hexdigest()
    except OSError as exc:
        parser.error(str(exc))
    if args.digest:
        print(digest)
        return 0
    folder = args.round_dir.resolve()
    print(f"{folder.name} | SHA-256 {digest}")
    return evaluate(folder, digest)


if __name__ == "__main__":
    # Preserve reviewer names and findings when redirecting output on Windows.
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8", errors="backslashreplace")
    sys.exit(main())
